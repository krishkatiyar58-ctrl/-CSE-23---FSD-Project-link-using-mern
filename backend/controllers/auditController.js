const AuditLog = require("../models/AuditLog");
const { asyncHandler } = require("../utils/errors");
const { parsePagination, buildPaginationMeta } = require("../utils/pagination");
const { escapeRegex } = require("../utils/pagination");

const getAuditLogs = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.entity && req.query.entity !== "All") {
    filter.entity = req.query.entity;
  }
  if (req.query.action && req.query.action !== "All") {
    filter.action = req.query.action;
  }
  if (req.query.search && req.query.search.trim()) {
    const regex = new RegExp(escapeRegex(req.query.search.trim()), "i");
    filter.$or = [{ summary: regex }, { actor: regex }, { entity: regex }];
  }

  const { page, limit, skip } = parsePagination(req.query, { limit: 30 });
  const [logs, total, entities] = await Promise.all([
    AuditLog.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    AuditLog.countDocuments(filter),
    AuditLog.distinct("entity"),
  ]);

  res.status(200).json({
    count: logs.length,
    entities: entities.filter(Boolean).sort(),
    pagination: buildPaginationMeta(total, page, limit),
    logs,
  });
});

module.exports = { getAuditLogs };
