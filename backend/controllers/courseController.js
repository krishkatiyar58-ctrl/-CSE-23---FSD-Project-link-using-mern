const Course = require("../models/Course");
const AuditLog = require("../models/AuditLog");
const { AppError, asyncHandler } = require("../utils/errors");
const { isValidObjectId, validateCoursePayload } = require("../utils/validators");
const { escapeRegex, parsePagination, parseSort, buildPaginationMeta } = require("../utils/pagination");
const { logAudit } = require("../middleware/logger");

const getCourses = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.department && req.query.department !== "All") {
    filter.department = req.query.department.trim();
  }
  if (req.query.semester && req.query.semester !== "All") {
    const sem = Number(req.query.semester);
    if (Number.isInteger(sem)) filter.semester = sem;
  }
  if (req.query.status && req.query.status !== "All") {
    filter.status = req.query.status.trim();
  }
  if (req.query.search && req.query.search.trim()) {
    const regex = new RegExp(escapeRegex(req.query.search.trim()), "i");
    filter.$or = [{ code: regex }, { title: regex }, { department: regex }];
  }

  const { page, limit, skip } = parsePagination(req.query, { limit: 30 });
  const sort = parseSort(req.query, ["code", "title", "credits", "semester", "createdAt"], { code: 1 });

  const [courses, total, departments] = await Promise.all([
    Course.find(filter).populate("faculty", "name email designation").sort(sort).skip(skip).limit(limit),
    Course.countDocuments(filter),
    Course.distinct("department"),
  ]);

  res.status(200).json({
    count: courses.length,
    pagination: buildPaginationMeta(total, page, limit),
    departments: departments.filter(Boolean).sort(),
    courses,
  });
});

const getCourseById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    throw new AppError(`Invalid course ID: '${id}'`, 400, "INVALID_ID");
  }

  const course = await Course.findById(id).populate("faculty", "name email department designation");
  if (!course) {
    throw new AppError("Course not found", 404, "NOT_FOUND");
  }

  res.status(200).json(course);
});

const createCourse = asyncHandler(async (req, res) => {
  const check = validateCoursePayload(req.body);
  if (!check.valid) {
    throw new AppError(check.errors.join("; "), 400, "VALIDATION_ERROR", check.errors);
  }

  const topics = Array.isArray(req.body.syllabusTopics)
    ? req.body.syllabusTopics.map((t) => String(t).trim()).filter(Boolean)
    : typeof req.body.syllabusTopics === "string"
      ? req.body.syllabusTopics.split(",").map((t) => t.trim()).filter(Boolean)
      : [];

  const course = await Course.create({
    code: req.body.code,
    title: req.body.title,
    department: req.body.department,
    credits: req.body.credits !== undefined ? Number(req.body.credits) : 4,
    semester: req.body.semester !== undefined ? Number(req.body.semester) : 3,
    capacity: req.body.capacity !== undefined ? Number(req.body.capacity) : 60,
    faculty: isValidObjectId(req.body.faculty) ? req.body.faculty : null,
    description: req.body.description || "",
    syllabusTopics: topics,
    status: req.body.status || "Active",
  });

  await logAudit(AuditLog, {
    action: "CREATE",
    entity: "Course",
    entityId: course._id,
    req,
    summary: `Created course ${course.code} — ${course.title}`,
  });

  const populated = await Course.findById(course._id).populate("faculty", "name email designation");
  res.status(201).json(populated);
});

const updateCourse = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    throw new AppError(`Invalid course ID: '${id}'`, 400, "INVALID_ID");
  }

  const check = validateCoursePayload(req.body, { partial: true });
  if (!check.valid) {
    throw new AppError(check.errors.join("; "), 400, "VALIDATION_ERROR", check.errors);
  }

  const updates = {};
  const allowed = ["code", "title", "department", "credits", "semester", "capacity", "description", "status"];
  for (const key of allowed) {
    if (req.body[key] !== undefined) {
      updates[key] = ["credits", "semester", "capacity"].includes(key)
        ? Number(req.body[key])
        : req.body[key];
    }
  }
  if (req.body.faculty !== undefined) {
    updates.faculty = isValidObjectId(req.body.faculty) ? req.body.faculty : null;
  }
  if (req.body.syllabusTopics !== undefined) {
    updates.syllabusTopics = Array.isArray(req.body.syllabusTopics)
      ? req.body.syllabusTopics.map((t) => String(t).trim()).filter(Boolean)
      : String(req.body.syllabusTopics).split(",").map((t) => t.trim()).filter(Boolean);
  }

  const updated = await Course.findByIdAndUpdate(id, { $set: updates }, { new: true, runValidators: true })
    .populate("faculty", "name email designation");
  if (!updated) {
    throw new AppError("Course not found", 404, "NOT_FOUND");
  }

  await logAudit(AuditLog, {
    action: "UPDATE",
    entity: "Course",
    entityId: updated._id,
    req,
    summary: `Updated course ${updated.code} — ${updated.title}`,
  });

  res.status(200).json(updated);
});

const deleteCourse = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    throw new AppError(`Invalid course ID: '${id}'`, 400, "INVALID_ID");
  }

  const deleted = await Course.findByIdAndDelete(id);
  if (!deleted) {
    throw new AppError("Course not found", 404, "NOT_FOUND");
  }

  await logAudit(AuditLog, {
    action: "DELETE",
    entity: "Course",
    entityId: deleted._id,
    req,
    summary: `Deleted course ${deleted.code}`,
  });

  res.status(200).json({ message: "Course deleted successfully", course: deleted });
});

module.exports = {
  getCourses,
  getCourseById,
  createCourse,
  updateCourse,
  deleteCourse,
};
