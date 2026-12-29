const Grade = require("../models/Grade");
const Student = require("../models/Student");
const Course = require("../models/Course");
const AuditLog = require("../models/AuditLog");
const { AppError, asyncHandler } = require("../utils/errors");
const { isValidObjectId, validateGradePayload } = require("../utils/validators");
const {
  computePercentage,
  getGradeFromPercentage,
  calculateWeightedAverage,
  buildGradeDistribution,
  getAcademicStanding,
} = require("../utils/gpa");
const { parsePagination, buildPaginationMeta } = require("../utils/pagination");
const { toCsv, sendCsvResponse } = require("../utils/csv");
const { logAudit } = require("../middleware/logger");

const getGrades = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.studentId && isValidObjectId(req.query.studentId)) {
    filter.student = req.query.studentId;
  }
  if (req.query.courseId && isValidObjectId(req.query.courseId)) {
    filter.course = req.query.courseId;
  }
  if (req.query.examType && req.query.examType !== "All") {
    filter.examType = req.query.examType;
  }

  const { page, limit, skip } = parsePagination(req.query, { limit: 40 });
  const [grades, total, allMatching] = await Promise.all([
    Grade.find(filter)
      .populate("student", "name rollNumber course section")
      .populate("course", "code title credits")
      .sort({ evaluatedAt: -1, createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Grade.countDocuments(filter),
    Grade.find(filter).select("score maxScore examType"),
  ]);

  res.status(200).json({
    count: grades.length,
    distribution: buildGradeDistribution(allMatching),
    average: calculateWeightedAverage(allMatching),
    pagination: buildPaginationMeta(total, page, limit),
    grades,
  });
});

const getStudentTranscript = asyncHandler(async (req, res) => {
  const { studentId } = req.params;
  if (!isValidObjectId(studentId)) {
    throw new AppError(`Invalid student ID: '${studentId}'`, 400, "INVALID_ID");
  }

  const [student, grades] = await Promise.all([
    Student.findById(studentId),
    Grade.find({ student: studentId }).populate("course", "code title credits").sort({ semester: 1 }),
  ]);

  if (!student) {
    throw new AppError("Student not found", 404, "NOT_FOUND");
  }

  const summary = calculateWeightedAverage(grades);
  res.status(200).json({
    student,
    summary: {
      ...summary,
      standing: getAcademicStanding(summary.gpa),
    },
    grades,
  });
});

const createGrade = asyncHandler(async (req, res) => {
  const check = validateGradePayload(req.body);
  if (!check.valid) {
    throw new AppError(check.errors.join("; "), 400, "VALIDATION_ERROR", check.errors);
  }

  const [student, course] = await Promise.all([
    Student.findById(req.body.studentId),
    Course.findById(req.body.courseId),
  ]);
  if (!student) throw new AppError("Student not found", 404, "STUDENT_NOT_FOUND");
  if (!course) throw new AppError("Course not found", 404, "COURSE_NOT_FOUND");

  const grade = await Grade.create({
    student: req.body.studentId,
    course: req.body.courseId,
    examType: req.body.examType,
    score: Number(req.body.score),
    maxScore: Number(req.body.maxScore || 100),
    semester: Number(req.body.semester || course.semester || 3),
    remarks: req.body.remarks || "",
    evaluatedAt: req.body.evaluatedAt || new Date(),
  });

  await logAudit(AuditLog, {
    action: "CREATE",
    entity: "Grade",
    entityId: grade._id,
    req,
    summary: `Recorded ${grade.examType} grade (${grade.score}/${grade.maxScore}, ${grade.gradeLetter}) for ${student.rollNumber}`,
  });

  const populated = await Grade.findById(grade._id)
    .populate("student", "name rollNumber course section")
    .populate("course", "code title credits");
  res.status(201).json(populated);
});

const updateGrade = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    throw new AppError(`Invalid grade ID: '${id}'`, 400, "INVALID_ID");
  }

  const grade = await Grade.findById(id);
  if (!grade) {
    throw new AppError("Grade record not found", 404, "NOT_FOUND");
  }

  const merged = {
    studentId: String(grade.student),
    courseId: String(grade.course),
    examType: req.body.examType ?? grade.examType,
    score: req.body.score !== undefined ? Number(req.body.score) : grade.score,
    maxScore: req.body.maxScore !== undefined ? Number(req.body.maxScore) : grade.maxScore,
  };
  const check = validateGradePayload(merged);
  if (!check.valid) {
    throw new AppError(check.errors.join("; "), 400, "VALIDATION_ERROR", check.errors);
  }

  grade.examType = merged.examType;
  grade.score = merged.score;
  grade.maxScore = merged.maxScore;
  if (req.body.semester !== undefined) grade.semester = Number(req.body.semester);
  if (req.body.remarks !== undefined) grade.remarks = req.body.remarks;
  grade.percentage = computePercentage(grade.score, grade.maxScore);
  const band = getGradeFromPercentage(grade.percentage);
  grade.gradeLetter = band.letter;
  grade.gradePoints = band.points;

  await grade.save();

  const populated = await Grade.findById(grade._id)
    .populate("student", "name rollNumber course section")
    .populate("course", "code title credits");
  res.status(200).json(populated);
});

const deleteGrade = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    throw new AppError(`Invalid grade ID: '${id}'`, 400, "INVALID_ID");
  }

  const deleted = await Grade.findByIdAndDelete(id);
  if (!deleted) {
    throw new AppError("Grade record not found", 404, "NOT_FOUND");
  }

  await logAudit(AuditLog, {
    action: "DELETE",
    entity: "Grade",
    entityId: deleted._id,
    req,
    summary: `Deleted grade record (${deleted.examType})`,
  });

  res.status(200).json({ message: "Grade deleted successfully" });
});

const exportGradesCsv = asyncHandler(async (req, res) => {
  const grades = await Grade.find()
    .populate("student", "name rollNumber")
    .populate("course", "code title")
    .sort({ evaluatedAt: -1 });

  const csv = toCsv(grades, [
    { key: "rollNumber", label: "Roll Number", value: (g) => g.student?.rollNumber || "" },
    { key: "studentName", label: "Student", value: (g) => g.student?.name || "" },
    { key: "course", label: "Course", value: (g) => (g.course ? `${g.course.code} - ${g.course.title}` : "") },
    { key: "examType", label: "Exam Type" },
    { key: "score", label: "Score" },
    { key: "maxScore", label: "Max Score" },
    { key: "percentage", label: "Percentage" },
    { key: "gradeLetter", label: "Grade" },
    { key: "semester", label: "Semester" },
  ]);

  await logAudit(AuditLog, {
    action: "EXPORT",
    entity: "Grade",
    req,
    summary: `Exported ${grades.length} grade records to CSV`,
  });

  sendCsvResponse(res, "grades-report.csv", csv);
});

module.exports = {
  getGrades,
  getStudentTranscript,
  createGrade,
  updateGrade,
  deleteGrade,
  exportGradesCsv,
};
