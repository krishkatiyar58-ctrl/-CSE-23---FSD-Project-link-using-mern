const { verifyToken } = require("../utils/crypto");
const { AppError } = require("../utils/errors");

function extractBearerToken(req) {
  const header = req.headers.authorization || "";
  if (header.startsWith("Bearer ")) {
    return header.slice(7).trim();
  }
  return null;
}

function attachUser(req, _res, next) {
  const token = extractBearerToken(req);
  if (token) {
    const payload = verifyToken(token);
    if (payload) {
      req.user = payload;
    }
  }
  next();
}

function requireAuth(req, _res, next) {
  const token = extractBearerToken(req);
  if (!token) {
    return next(new AppError("Authentication token required", 401, "AUTH_REQUIRED"));
  }

  const payload = verifyToken(token);
  if (!payload) {
    return next(new AppError("Invalid or expired authentication token", 401, "INVALID_TOKEN"));
  }

  req.user = payload;
  next();
}

function requireRole(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError("Authentication required", 401, "AUTH_REQUIRED"));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(new AppError("Insufficient permissions for this action", 403, "FORBIDDEN"));
    }
    next();
  };
}

module.exports = {
  extractBearerToken,
  attachUser,
  requireAuth,
  requireRole,
};
