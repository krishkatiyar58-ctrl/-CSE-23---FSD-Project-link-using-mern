const Student = require("../models/Student");
const Course = require("../models/Course");
const Faculty = require("../models/Faculty");
const Attendance = require("../models/Attendance");
const Grade = require("../models/Grade");
const Fee = require("../models/Fee");
const Announcement = require("../models/Announcement");
const AuditLog = require("../models/AuditLog");
const { asyncHandler } = require("../utils/errors");
const { calculateAttendanceStats, buildGradeDistribution, calculateWeightedAverage } = require("../utils/gpa");

const getDashboardAnalytics = asyncHandler(async (req, res) => {
  const [
    students,
    totalCourses,
    totalFaculty,
    attendanceRecords,
    grades,
    fees,
    pinnedAnnouncements,
    recentLogs,
  ] = await Promise.all([
    Student.find().select("course department status age section enrollmentDate"),
    Course.countDocuments(),
    Faculty.countDocuments(),
    Attendance.find().select("status date"),
    Grade.find().select("score maxScore examType"),
    Fee.find().select("amount paidAmount status category"),
    Announcement.find({ pinned: true }).sort({ publishedAt: -1 }).limit(4),
    AuditLog.find().sort({ createdAt: -1 }).limit(8),
  ]);

  const byCourseMap = {};
  const byStatusMap = {};
  let ageSum = 0;

  for (const s of students) {
    byCourseMap[s.course] = (byCourseMap[s.course] || 0) + 1;
    byStatusMap[s.status || "Active"] = (byStatusMap[s.status || "Active"] || 0) + 1;
    ageSum += Number(s.age || 0);
  }

  const courseBreakdown = Object.entries(byCourseMap)
    .map(([label, value]) => ({ label, value }))
    .sort((a, b) => b.value - a.value);

  const statusBreakdown = Object.entries(byStatusMap).map(([label, value]) => ({ label, value }));

  const attendanceSummary = calculateAttendanceStats(attendanceRecords);
  const gradeDistribution = buildGradeDistribution(grades);
  const academicAverage = calculateWeightedAverage(grades);

  let totalBilled = 0;
  let totalCollected = 0;
  let overdueCount = 0;
  const feeByStatus = {};

  for (const fee of fees) {
    totalBilled += Number(fee.amount || 0);
    totalCollected += Number(fee.paidAmount || 0);
    feeByStatus[fee.status] = (feeByStatus[fee.status] || 0) + 1;
    if (fee.status === "Overdue") overdueCount += 1;
  }

  const feeBreakdown = Object.entries(feeByStatus).map(([label, value]) => ({ label, value }));

  // Build monthly enrollment trend for the last 6 months
  const months = [];
  const now = new Date();
  for (let i = 5; i >= 0; i -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const label = d.toLocaleString("en-US", { month: "short" });
    months.push({ key, label, value: 0 });
  }
  for (const s of students) {
    if (!s.enrollmentDate) continue;
    const d = new Date(s.enrollmentDate);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const bucket = months.find((m) => m.key === key);
    if (bucket) bucket.value += 1;
  }

  res.status(200).json({
    kpis: {
      totalStudents: students.length,
      activeStudents: byStatusMap.Active || 0,
      averageAge: students.length > 0 ? Number((ageSum / students.length).toFixed(1)) : 0,
      totalCourses,
      totalFaculty,
      attendanceRate: attendanceSummary.percentage,
      averageGpa: academicAverage.gpa,
      feeCollectionRate: totalBilled > 0 ? Math.round((totalCollected / totalBilled) * 100) : 0,
      totalBilled,
      totalCollected,
      totalPending: Math.max(0, totalBilled - totalCollected),
      overdueCount,
    },
    charts: {
      courseBreakdown,
      statusBreakdown,
      gradeDistribution,
      feeBreakdown,
      enrollmentTrend: months.map(({ label, value }) => ({ label, value })),
      attendanceBreakdown: [
        { label: "Present", value: attendanceSummary.present },
        { label: "Late", value: attendanceSummary.late },
        { label: "Absent", value: attendanceSummary.absent },
        { label: "Excused", value: attendanceSummary.excused },
      ],
    },
    pinnedAnnouncements,
    recentLogs,
  });
});

module.exports = { getDashboardAnalytics };
