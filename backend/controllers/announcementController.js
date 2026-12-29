const Announcement = require("../models/Announcement");
const AuditLog = require("../models/AuditLog");
const { AppError, asyncHandler } = require("../utils/errors");
const { isValidObjectId, validateAnnouncementPayload } = require("../utils/validators");
const { escapeRegex } = require("../utils/pagination");
const { logAudit } = require("../middleware/logger");

const getAnnouncements = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.category && req.query.category !== "All") {
    filter.category = req.query.category;
  }
  if (req.query.priority && req.query.priority !== "All") {
    filter.priority = req.query.priority;
  }
  if (req.query.search && req.query.search.trim()) {
    const regex = new RegExp(escapeRegex(req.query.search.trim()), "i");
    filter.$or = [{ title: regex }, { content: regex }, { author: regex }];
  }

  const announcements = await Announcement.find(filter).sort({ pinned: -1, publishedAt: -1 });
  res.status(200).json({ count: announcements.length, announcements });
});

const createAnnouncement = asyncHandler(async (req, res) => {
  const check = validateAnnouncementPayload(req.body);
  if (!check.valid) {
    throw new AppError(check.errors.join("; "), 400, "VALIDATION_ERROR", check.errors);
  }

  const announcement = await Announcement.create({
    title: req.body.title,
    content: req.body.content,
    category: req.body.category || "Notice",
    priority: req.body.priority || "Normal",
    audience: req.body.audience || "All",
    author: req.body.author || req.user?.name || "Admin",
    pinned: Boolean(req.body.pinned),
    expiresAt: req.body.expiresAt || null,
  });

  await logAudit(AuditLog, {
    action: "CREATE",
    entity: "Announcement",
    entityId: announcement._id,
    req,
    summary: `Published announcement: ${announcement.title}`,
  });

  res.status(201).json(announcement);
});

const updateAnnouncement = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    throw new AppError(`Invalid announcement ID: '${id}'`, 400, "INVALID_ID");
  }

  const check = validateAnnouncementPayload(req.body, { partial: true });
  if (!check.valid) {
    throw new AppError(check.errors.join("; "), 400, "VALIDATION_ERROR", check.errors);
  }

  const updates = {};
  const allowed = ["title", "content", "category", "priority", "audience", "author", "pinned", "expiresAt"];
  for (const key of allowed) {
    if (req.body[key] !== undefined) {
      updates[key] = key === "pinned" ? Boolean(req.body[key]) : req.body[key];
    }
  }

  const updated = await Announcement.findByIdAndUpdate(id, { $set: updates }, { new: true, runValidators: true });
  if (!updated) throw new AppError("Announcement not found", 404, "NOT_FOUND");

  await logAudit(AuditLog, {
    action: "UPDATE",
    entity: "Announcement",
    entityId: updated._id,
    req,
    summary: `Updated announcement: ${updated.title}`,
  });

  res.status(200).json(updated);
});

const togglePin = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    throw new AppError(`Invalid announcement ID: '${id}'`, 400, "INVALID_ID");
  }

  const announcement = await Announcement.findById(id);
  if (!announcement) throw new AppError("Announcement not found", 404, "NOT_FOUND");

  announcement.pinned = !announcement.pinned;
  await announcement.save();

  res.status(200).json(announcement);
});

const deleteAnnouncement = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    throw new AppError(`Invalid announcement ID: '${id}'`, 400, "INVALID_ID");
  }

  const deleted = await Announcement.findByIdAndDelete(id);
  if (!deleted) throw new AppError("Announcement not found", 404, "NOT_FOUND");

  await logAudit(AuditLog, {
    action: "DELETE",
    entity: "Announcement",
    entityId: deleted._id,
    req,
    summary: `Deleted announcement: ${deleted.title}`,
  });

  res.status(200).json({ message: "Announcement deleted successfully" });
});

module.exports = {
  getAnnouncements,
  createAnnouncement,
  updateAnnouncement,
  togglePin,
  deleteAnnouncement,
};
