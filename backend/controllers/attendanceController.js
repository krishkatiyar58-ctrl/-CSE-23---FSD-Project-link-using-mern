const Attendance = require("../models/Attendance");
const Student = require("../models/Student");
const Course = require("../models/Course");
const AuditLog = require("../models/AuditLog");
const { AppError, asyncHandler } = require("../utils/errors");
const { isValidObjectId, validateAttendancePayload } = require("../utils/validators");
const { buildDateRangeFilter, parsePagination, buildPaginationMeta } = require("../utils/pagination");
const { calculateAttendanceStats } = require("../utils/gpa");
const { toCsv, sendCsvResponse } = require("../utils/csv");
const { logAudit } = require("../middleware/logger");

function normalizeDay(value) {
  const date = new Date(value);
  date.setUTCHours(0, 0, 0, 0);
  return date;
}

const getAttendance = asyncHandler(async (req, res) => {
  const filter = {};

  if (req.query.studentId && isValidObjectId(req.query.studentId)) {
    filter.student = req.query.studentId;
  }
  if (req.query.courseId && isValidObjectId(req.query.courseId)) {
    filter.course = req.query.courseId;
  }
  if (req.query.status && req.query.status !== "All") {
    filter.status = req.query.status;
  }
  if (req.query.date) {
    filter.date = normalizeDay(req.query.date);
  } else {
    const range = buildDateRangeFilter(req.query.from, req.query.to);
    if (range) filter.date = range;
  }

  const { page, limit, skip } = parsePagination(req.query, { limit: 40 });
  const [records, total] = await Promise.all([
    Attendance.find(filter)
      .populate("student", "name rollNumber section course")
      .populate("course", "code title")
      .sort({ date: -1, createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Attendance.countDocuments(filter),
  ]);

  res.status(200).json({
    count: records.length,
    summary: calculateAttendanceStats(records),
    pagination: buildPaginationMeta(total, page, limit),
    records,
  });
});

const markAttendance = asyncHandler(async (req, res) => {
  const check = validateAttendancePayload(req.body);
  if (!check.valid) {
    throw new AppError(check.errors.join("; "), 400, "VALIDATION_ERROR", check.errors);
  }

  const [student, course] = await Promise.all([
    Student.findById(req.body.studentId),
    Course.findById(req.body.courseId),
  ]);
  if (!student) throw new AppError("Student not found", 404, "STUDENT_NOT_FOUND");
  if (!course) throw new AppError("Course not found", 404, "COURSE_NOT_FOUND");

  const day = normalizeDay(req.body.date);
  const record = await Attendance.findOneAndUpdate(
    { student: req.body.studentId, course: req.body.courseId, date: day },
    {
      $set: {
        status: req.body.status,
        remarks: req.body.remarks || "",
        markedBy: req.body.markedBy || req.user?.name || "Faculty",
      },
    },
    { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
  )
    .populate("student", "name rollNumber")
    .populate("course", "code title");

  res.status(201).json(record);
});

const bulkMarkAttendance = asyncHandler(async (req, res) => {
  const { courseId, date, entries } = req.body;
  if (!isValidObjectId(courseId)) {
    throw new AppError("Valid courseId is required", 400, "INVALID_ID");
  }
  if (!date || Number.isNaN(new Date(date).getTime())) {
    throw new AppError("Valid date is required", 400, "INVALID_DATE");
  }
  if (!Array.isArray(entries) || entries.length === 0) {
    throw new AppError("Provide a non-empty 'entries' array", 400, "EMPTY_ENTRIES");
  }

  const course = await Course.findById(courseId);
  if (!course) throw new AppError("Course not found", 404, "COURSE_NOT_FOUND");

  const day = normalizeDay(date);
  const allowedStatuses = ["Present", "Absent", "Late", "Excused"];
  const operations = [];

  for (const entry of entries) {
    if (!isValidObjectId(entry.studentId) || !allowedStatuses.includes(entry.status)) {
      continue;
    }
    operations.push({
      updateOne: {
        filter: { student: entry.studentId, course: courseId, date: day },
        update: {
          $set: {
            status: entry.status,
            remarks: entry.remarks || "",
            markedBy: req.user?.name || "Faculty",
          },
        },
        upsert: true,
      },
    });
  }

  if (operations.length === 0) {
    throw new AppError("No valid attendance entries provided", 400, "INVALID_ENTRIES");
  }

  await Attendance.bulkWrite(operations);

  await logAudit(AuditLog, {
    action: "BULK_MARK",
    entity: "Attendance",
    entityId: courseId,
    req,
    summary: `Marked attendance for ${operations.length} students in ${course.code} on ${day.toISOString().slice(0, 10)}`,
  });

  res.status(200).json({
    message: `Attendance saved for ${operations.length} students`,
    count: operations.length,
    date: day,
  });
});

const getAttendanceSummary = asyncHandler(async (req, res) => {
  const [students, allRecords] = await Promise.all([
    Student.find().select("name rollNumber course section").sort({ rollNumber: 1 }),
    Attendance.find().select("student status"),
  ]);

  const grouped = new Map();
  for (const rec of allRecords) {
    const key = String(rec.student);
    if (!grouped.has(key)) grouped.set(key, []);
    grouped.get(key).push(rec);
  }

  const report = students.map((student) => {
    const records = grouped.get(String(student._id)) || [];
    const stats = calculateAttendanceStats(records);
    return {
      studentId: student._id,
      rollNumber: student.rollNumber,
      name: student.name,
      course: student.course,
      section: student.section,
      ...stats,
    };
  });

  const lowAttendance = report.filter((item) => item.total > 0 && item.percentage < 75);

  res.status(200).json({
    overall: calculateAttendanceStats(allRecords),
    lowAttendanceCount: lowAttendance.length,
    lowAttendance,
    students: report,
  });
});

const deleteAttendance = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    throw new AppError(`Invalid attendance ID: '${id}'`, 400, "INVALID_ID");
  }

  const deleted = await Attendance.findByIdAndDelete(id);
  if (!deleted) {
    throw new AppError("Attendance record not found", 404, "NOT_FOUND");
  }

  res.status(200).json({ message: "Attendance record deleted" });
});

const exportAttendanceCsv = asyncHandler(async (req, res) => {
  const records = await Attendance.find()
    .populate("student", "name rollNumber section")
    .populate("course", "code title")
    .sort({ date: -1 });

  const csv = toCsv(records, [
    { key: "date", label: "Date", value: (r) => new Date(r.date).toISOString().slice(0, 10) },
    { key: "rollNumber", label: "Roll Number", value: (r) => r.student?.rollNumber || "" },
    { key: "studentName", label: "Student", value: (r) => r.student?.name || "" },
    { key: "course", label: "Course", value: (r) => (r.course ? `${r.course.code} - ${r.course.title}` : "") },
    { key: "status", label: "Status" },
    { key: "remarks", label: "Remarks" },
  ]);

  await logAudit(AuditLog, {
    action: "EXPORT",
    entity: "Attendance",
    req,
    summary: `Exported ${records.length} attendance records to CSV`,
  });

  sendCsvResponse(res, "attendance-report.csv", csv);
});

module.exports = {
  getAttendance,
  markAttendance,
  bulkMarkAttendance,
  getAttendanceSummary,
  deleteAttendance,
  exportAttendanceCsv,
};
