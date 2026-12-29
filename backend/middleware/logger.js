const mongoose = require("mongoose");

function requestLogger(req, res, next) {
  const start = Date.now();
  res.on("finish", () => {
    if (req.path === "/api/health" && res.statusCode === 200) return;
    const duration = Date.now() - start;
    const timestamp = new Date().toISOString();
    console.log(`[${timestamp}] ${req.method} ${req.originalUrl} ${res.statusCode} ${duration}ms`);
  });
  next();
}

function requireDatabase(req, res, next) {
  if (mongoose.connection.readyState !== 1) {
    return res.status(503).json({
      success: false,
      code: "DB_DISCONNECTED",
      message: "Database not connected yet. Configure MONGO_URI and ensure MongoDB is reachable.",
    });
  }
  next();
}

async function logAudit(AuditLog, { action, entity, entityId, summary, req, metadata = {} }) {
  try {
    if (mongoose.connection.readyState !== 1) return;
    await AuditLog.create({
      action,
      entity,
      entityId: entityId ? String(entityId) : undefined,
      actor: req?.user?.email || req?.user?.name || "system",
      actorRole: req?.user?.role || "admin",
      summary,
      metadata,
    });
  } catch (err) {
    console.warn("Audit log write skipped:", err.message);
  }
}

module.exports = {
  requestLogger,
  requireDatabase,
  logAudit,
};
