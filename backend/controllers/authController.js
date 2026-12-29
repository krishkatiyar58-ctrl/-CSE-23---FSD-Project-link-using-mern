const User = require("../models/User");
const AuditLog = require("../models/AuditLog");
const { AppError, asyncHandler } = require("../utils/errors");
const { isValidEmail, isNonEmptyString } = require("../utils/validators");
const { hashPassword, verifyPassword, signToken } = require("../utils/crypto");
const { logAudit } = require("../middleware/logger");

const register = asyncHandler(async (req, res) => {
  const { name, email, password, role, department } = req.body;

  if (!isNonEmptyString(name)) {
    throw new AppError("Name is required", 400, "VALIDATION_ERROR");
  }
  if (!isValidEmail(email)) {
    throw new AppError("Valid email address is required", 400, "VALIDATION_ERROR");
  }
  if (!password || String(password).length < 6) {
    throw new AppError("Password must be at least 6 characters", 400, "VALIDATION_ERROR");
  }

  const normalizedEmail = email.trim().toLowerCase();
  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    throw new AppError("An account with this email already exists", 400, "DUPLICATE_EMAIL");
  }

  const allowedRoles = ["admin", "faculty", "staff"];
  const user = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    passwordHash: hashPassword(password),
    role: allowedRoles.includes(role) ? role : "staff",
    department: department || "Administration",
    lastLoginAt: new Date(),
  });

  const token = signToken({
    sub: String(user._id),
    name: user.name,
    email: user.email,
    role: user.role,
  });

  await logAudit(AuditLog, {
    action: "CREATE",
    entity: "User",
    entityId: user._id,
    req: { user: { email: user.email, role: user.role } },
    summary: `Registered account for ${user.email} (${user.role})`,
  });

  res.status(201).json({ token, user: user.toSafeJSON() });
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!isValidEmail(email) || !password) {
    throw new AppError("Email and password are required", 400, "VALIDATION_ERROR");
  }

  const user = await User.findOne({ email: email.trim().toLowerCase() }).select("+passwordHash");
  if (!user || !verifyPassword(password, user.passwordHash)) {
    throw new AppError("Invalid email or password", 401, "INVALID_CREDENTIALS");
  }
  if (!user.active) {
    throw new AppError("This account is disabled", 403, "ACCOUNT_DISABLED");
  }

  user.lastLoginAt = new Date();
  await user.save();

  const token = signToken({
    sub: String(user._id),
    name: user.name,
    email: user.email,
    role: user.role,
  });

  await logAudit(AuditLog, {
    action: "LOGIN",
    entity: "User",
    entityId: user._id,
    req: { user: { email: user.email, role: user.role } },
    summary: `${user.email} signed in`,
  });

  res.status(200).json({ token, user: user.toSafeJSON() });
});

const me = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.sub);
  if (!user) {
    throw new AppError("User account not found", 404, "NOT_FOUND");
  }
  res.status(200).json({ user: user.toSafeJSON() });
});

const listUsers = asyncHandler(async (req, res) => {
  const users = await User.find().sort({ createdAt: -1 });
  res.status(200).json({
    count: users.length,
    users: users.map((u) => u.toSafeJSON()),
  });
});

module.exports = {
  register,
  login,
  me,
  listUsers,
};
