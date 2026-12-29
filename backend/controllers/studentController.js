const Student = require("../models/Student");
const Attendance = require("../models/Attendance");
const Grade = require("../models/Grade");
const Fee = require("../models/Fee");
const AuditLog = require("../models/AuditLog");
const { AppError, asyncHandler } = require("../utils/errors");
const { isValidObjectId, validateStudentPayload } = require("../utils/validators");
const { escapeRegex, parsePagination, parseSort, buildPaginationMeta } = require("../utils/pagination");
const { toCsv, parseCsv, sendCsvResponse } = require("../utils/csv");
const { calculateAttendanceStats, calculateWeightedAverage, getAcademicStanding } = require("../utils/gpa");
const { logAudit } = require("../middleware/logger");

const getStudents = asyncHandler(async (req, res) => {
  const filter = {};

  if (req.query.course && req.query.course !== "All") {
    filter.course = req.query.course.trim();
  }
  if (req.query.department && req.query.department !== "All") {
    filter.department = req.query.department.trim();
  }
  if (req.query.status && req.query.status !== "All") {
    filter.status = req.query.status.trim();
  }
  if (req.query.section && req.query.section !== "All") {
    filter.section = req.query.section.trim().toUpperCase();
  }
  if (req.query.minAge !== undefined && req.query.minAge !== "") {
    const minAge = Number(req.query.minAge);
    if (Number.isFinite(minAge)) {
      filter.age = { ...(filter.age || {}), $gte: minAge };
    }
  }
  if (req.query.maxAge !== undefined && req.query.maxAge !== "") {
    const maxAge = Number(req.query.maxAge);
    if (Number.isFinite(maxAge)) {
      filter.age = { ...(filter.age || {}), $lte: maxAge };
    }
  }
  if (req.query.search && req.query.search.trim()) {
    const regex = new RegExp(escapeRegex(req.query.search.trim()), "i");
    filter.$or = [
      { name: regex },
      { email: regex },
      { rollNumber: regex },
      { section: regex },
      { course: regex },
    ];
  }

  const { page, limit, skip } = parsePagination(req.query, { limit: 25 });
  const sort = parseSort(req.query, ["name", "rollNumber", "age", "course", "createdAt", "enrollmentDate"]);

  const [students, total, courses, sections, departments] = await Promise.all([
    Student.find(filter).sort(sort).skip(skip).limit(limit),
    Student.countDocuments(filter),
    Student.distinct("course"),
    Student.distinct("section"),
    Student.distinct("department"),
  ]);

  res.status(200).json({
    count: students.length,
    pagination: buildPaginationMeta(total, page, limit),
    courses: courses.filter(Boolean).sort(),
    sections: sections.filter(Boolean).sort(),
    departments: departments.filter(Boolean).sort(),
    students,
  });
});

const getStudentById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    throw new AppError(`Invalid student ID: '${id}'`, 400, "INVALID_ID");
  }

  const student = await Student.findById(id);
  if (!student) {
    throw new AppError("Student not found", 404, "NOT_FOUND");
  }

  res.status(200).json(student);
});

const getStudentProfile = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    throw new AppError(`Invalid student ID: '${id}'`, 400, "INVALID_ID");
  }

  const student = await Student.findById(id);
  if (!student) {
    throw new AppError("Student not found", 404, "NOT_FOUND");
  }

  const [attendanceRecords, grades, fees] = await Promise.all([
    Attendance.find({ student: id }).populate("course", "code title").sort({ date: -1 }).limit(60),
    Grade.find({ student: id }).populate("course", "code title credits").sort({ evaluatedAt: -1 }),
    Fee.find({ student: id }).sort({ dueDate: -1 }),
  ]);

  const attendanceSummary = calculateAttendanceStats(attendanceRecords);
  const academicSummary = calculateWeightedAverage(grades);
  const totalFeeAmount = fees.reduce((sum, f) => sum + Number(f.amount || 0), 0);
  const totalFeePaid = fees.reduce((sum, f) => sum + Number(f.paidAmount || 0), 0);

  res.status(200).json({
    student,
    attendanceSummary,
    recentAttendance: attendanceRecords.slice(0, 15),
    academicSummary: {
      ...academicSummary,
      standing: getAcademicStanding(academicSummary.gpa),
    },
    grades,
    feeSummary: {
      totalAmount: totalFeeAmount,
      totalPaid: totalFeePaid,
      balance: Math.max(0, totalFeeAmount - totalFeePaid),
      invoicesCount: fees.length,
    },
    fees,
  });
});

const createStudent = asyncHandler(async (req, res) => {
  const check = validateStudentPayload(req.body);
  if (!check.valid) {
    throw new AppError(check.errors.join("; "), 400, "VALIDATION_ERROR", check.errors);
  }

  const payload = {
    rollNumber: req.body.rollNumber,
    name: req.body.name,
    email: req.body.email,
    phone: req.body.phone || "",
    gender: req.body.gender || "Prefer not to say",
    dateOfBirth: req.body.dateOfBirth || null,
    age: Number(req.body.age),
    course: req.body.course,
    department: req.body.department || "Computer Science",
    semester: req.body.semester !== undefined ? Number(req.body.semester) : 3,
    section: req.body.section || "CSE-23",
    status: req.body.status || "Active",
    address: req.body.address || {},
    guardian: req.body.guardian || {},
    notes: req.body.notes || "",
    ...(req.body.enrollmentDate && { enrollmentDate: req.body.enrollmentDate }),
  };

  const student = await Student.create(payload);

  await logAudit(AuditLog, {
    action: "CREATE",
    entity: "Student",
    entityId: student._id,
    req,
    summary: `Added student ${student.name} (${student.rollNumber})`,
    metadata: { course: student.course, section: student.section },
  });

  res.status(201).json(student);
});

const updateStudent = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    throw new AppError(`Invalid student ID: '${id}'`, 400, "INVALID_ID");
  }

  const check = validateStudentPayload(req.body, { partial: true });
  if (!check.valid) {
    throw new AppError(check.errors.join("; "), 400, "VALIDATION_ERROR", check.errors);
  }

  const allowed = [
    "rollNumber",
    "name",
    "email",
    "phone",
    "gender",
    "dateOfBirth",
    "age",
    "course",
    "department",
    "semester",
    "section",
    "status",
    "address",
    "guardian",
    "notes",
    "enrollmentDate",
  ];

  const updates = {};
  for (const key of allowed) {
    if (req.body[key] !== undefined) {
      if (key === "age" || key === "semester") {
        updates[key] = Number(req.body[key]);
      } else {
        updates[key] = req.body[key];
      }
    }
  }

  if (Object.keys(updates).length === 0) {
    throw new AppError("Provide at least one field to update", 400, "EMPTY_UPDATE");
  }

  const updated = await Student.findByIdAndUpdate(
    id,
    { $set: updates },
    { new: true, runValidators: true }
  );

  if (!updated) {
    throw new AppError("Student not found", 404, "NOT_FOUND");
  }

  await logAudit(AuditLog, {
    action: "UPDATE",
    entity: "Student",
    entityId: updated._id,
    req,
    summary: `Updated student ${updated.name} (${updated.rollNumber})`,
    metadata: { fields: Object.keys(updates) },
  });

  res.status(200).json(updated);
});

const deleteStudent = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    throw new AppError(`Invalid student ID: '${id}'`, 400, "INVALID_ID");
  }

  const deleted = await Student.findByIdAndDelete(id);
  if (!deleted) {
    throw new AppError("Student not found", 404, "NOT_FOUND");
  }

  await Promise.all([
    Attendance.deleteMany({ student: id }),
    Grade.deleteMany({ student: id }),
    Fee.deleteMany({ student: id }),
  ]);

  await logAudit(AuditLog, {
    action: "DELETE",
    entity: "Student",
    entityId: deleted._id,
    req,
    summary: `Deleted student ${deleted.name} (${deleted.rollNumber}) and related records`,
  });

  res.status(200).json({ message: "Student deleted successfully", student: deleted });
});

const exportStudentsCsv = asyncHandler(async (req, res) => {
  const students = await Student.find().sort({ rollNumber: 1 });
  const csv = toCsv(students, [
    { key: "rollNumber", label: "Roll Number" },
    { key: "name", label: "Name" },
    { key: "email", label: "Email" },
    { key: "phone", label: "Phone" },
    { key: "gender", label: "Gender" },
    { key: "age", label: "Age" },
    { key: "course", label: "Course" },
    { key: "department", label: "Department" },
    { key: "semester", label: "Semester" },
    { key: "section", label: "Section" },
    { key: "status", label: "Status" },
    {
      key: "enrollmentDate",
      label: "Enrollment Date",
      value: (row) => (row.enrollmentDate ? new Date(row.enrollmentDate).toISOString().slice(0, 10) : ""),
    },
  ]);

  await logAudit(AuditLog, {
    action: "EXPORT",
    entity: "Student",
    req,
    summary: `Exported ${students.length} students to CSV`,
  });

  sendCsvResponse(res, "students-report.csv", csv);
});

const importStudentsCsv = asyncHandler(async (req, res) => {
  const { csvText } = req.body;
  if (!csvText || typeof csvText !== "string") {
    throw new AppError("Provide 'csvText' string in request body", 400, "INVALID_CSV");
  }

  const rows = parseCsv(csvText);
  if (rows.length === 0) {
    throw new AppError("CSV contains no data rows", 400, "EMPTY_CSV");
  }

  const inserted = [];
  const errors = [];

  for (let i = 0; i < rows.length; i += 1) {
    const raw = rows[i];
    const candidate = {
      rollNumber: raw.rollNumber || raw["Roll Number"],
      name: raw.name || raw.Name,
      email: raw.email || raw.Email,
      phone: raw.phone || raw.Phone || "",
      age: Number(raw.age || raw.Age || 18),
      course: raw.course || raw.Course || "B.Tech CSE",
      department: raw.department || raw.Department || "Computer Science",
      semester: Number(raw.semester || raw.Semester || 3),
      section: raw.section || raw.Section || "CSE-23",
      status: raw.status || raw.Status || "Active",
    };

    const validation = validateStudentPayload(candidate);
    if (!validation.valid) {
      errors.push({ row: i + 2, reason: validation.errors.join("; ") });
      continue;
    }

    try {
      const doc = await Student.create(candidate);
      inserted.push(doc);
    } catch (err) {
      errors.push({ row: i + 2, reason: err.message });
    }
  }

  await logAudit(AuditLog, {
    action: "IMPORT",
    entity: "Student",
    req,
    summary: `Imported ${inserted.length} students via CSV (${errors.length} skipped)`,
  });

  res.status(200).json({
    importedCount: inserted.length,
    errorCount: errors.length,
    errors,
    students: inserted,
  });
});

module.exports = {
  getStudents,
  getStudentById,
  getStudentProfile,
  createStudent,
  updateStudent,
  deleteStudent,
  exportStudentsCsv,
  importStudentsCsv,
};
