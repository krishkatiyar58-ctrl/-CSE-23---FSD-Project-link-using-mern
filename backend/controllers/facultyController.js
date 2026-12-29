const Faculty = require("../models/Faculty");
const Course = require("../models/Course");
const AuditLog = require("../models/AuditLog");
const { AppError, asyncHandler } = require("../utils/errors");
const { isValidObjectId, validateFacultyPayload } = require("../utils/validators");
const { escapeRegex, parsePagination, parseSort, buildPaginationMeta } = require("../utils/pagination");
const { logAudit } = require("../middleware/logger");

const getFaculty = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.department && req.query.department !== "All") {
    filter.department = req.query.department.trim();
  }
  if (req.query.designation && req.query.designation !== "All") {
    filter.designation = req.query.designation.trim();
  }
  if (req.query.status && req.query.status !== "All") {
    filter.status = req.query.status.trim();
  }
  if (req.query.search && req.query.search.trim()) {
    const regex = new RegExp(escapeRegex(req.query.search.trim()), "i");
    filter.$or = [{ name: regex }, { email: regex }, { employeeId: regex }, { specialization: regex }];
  }

  const { page, limit, skip } = parsePagination(req.query, { limit: 30 });
  const sort = parseSort(req.query, ["name", "employeeId", "department", "experienceYears", "createdAt"], { name: 1 });

  const [faculty, total, departments] = await Promise.all([
    Faculty.find(filter).sort(sort).skip(skip).limit(limit),
    Faculty.countDocuments(filter),
    Faculty.distinct("department"),
  ]);

  res.status(200).json({
    count: faculty.length,
    pagination: buildPaginationMeta(total, page, limit),
    departments: departments.filter(Boolean).sort(),
    faculty,
  });
});

const getFacultyById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    throw new AppError(`Invalid faculty ID: '${id}'`, 400, "INVALID_ID");
  }

  const member = await Faculty.findById(id);
  if (!member) {
    throw new AppError("Faculty member not found", 404, "NOT_FOUND");
  }

  const assignedCourses = await Course.find({ faculty: id }).sort({ code: 1 });
  res.status(200).json({ faculty: member, assignedCourses });
});

const createFaculty = asyncHandler(async (req, res) => {
  const check = validateFacultyPayload(req.body);
  if (!check.valid) {
    throw new AppError(check.errors.join("; "), 400, "VALIDATION_ERROR", check.errors);
  }

  const member = await Faculty.create({
    employeeId: req.body.employeeId,
    name: req.body.name,
    email: req.body.email,
    phone: req.body.phone || "",
    department: req.body.department,
    designation: req.body.designation || "Assistant Professor",
    specialization: req.body.specialization || "",
    qualification: req.body.qualification || "M.Tech",
    officeRoom: req.body.officeRoom || "",
    experienceYears: Number(req.body.experienceYears || 0),
    status: req.body.status || "Active",
  });

  await logAudit(AuditLog, {
    action: "CREATE",
    entity: "Faculty",
    entityId: member._id,
    req,
    summary: `Added faculty member ${member.name} (${member.employeeId})`,
  });

  res.status(201).json(member);
});

const updateFaculty = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    throw new AppError(`Invalid faculty ID: '${id}'`, 400, "INVALID_ID");
  }

  const check = validateFacultyPayload(req.body, { partial: true });
  if (!check.valid) {
    throw new AppError(check.errors.join("; "), 400, "VALIDATION_ERROR", check.errors);
  }

  const allowed = [
    "employeeId",
    "name",
    "email",
    "phone",
    "department",
    "designation",
    "specialization",
    "qualification",
    "officeRoom",
    "experienceYears",
    "status",
  ];
  const updates = {};
  for (const key of allowed) {
    if (req.body[key] !== undefined) {
      updates[key] = key === "experienceYears" ? Number(req.body[key]) : req.body[key];
    }
  }

  const updated = await Faculty.findByIdAndUpdate(id, { $set: updates }, { new: true, runValidators: true });
  if (!updated) {
    throw new AppError("Faculty member not found", 404, "NOT_FOUND");
  }

  await logAudit(AuditLog, {
    action: "UPDATE",
    entity: "Faculty",
    entityId: updated._id,
    req,
    summary: `Updated faculty member ${updated.name}`,
  });

  res.status(200).json(updated);
});

const deleteFaculty = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    throw new AppError(`Invalid faculty ID: '${id}'`, 400, "INVALID_ID");
  }

  const deleted = await Faculty.findByIdAndDelete(id);
  if (!deleted) {
    throw new AppError("Faculty member not found", 404, "NOT_FOUND");
  }

  await Course.updateMany({ faculty: id }, { $set: { faculty: null } });

  await logAudit(AuditLog, {
    action: "DELETE",
    entity: "Faculty",
    entityId: deleted._id,
    req,
    summary: `Removed faculty member ${deleted.name} (${deleted.employeeId})`,
  });

  res.status(200).json({ message: "Faculty member deleted successfully", faculty: deleted });
});

module.exports = {
  getFaculty,
  getFacultyById,
  createFaculty,
  updateFaculty,
  deleteFaculty,
};
