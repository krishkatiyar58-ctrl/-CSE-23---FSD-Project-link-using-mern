class AppError extends Error {
  constructor(message, statusCode = 500, code = "APP_ERROR", details = null) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    this.isOperational = true;
    Error.captureStackTrace?.(this, this.constructor);
  }
}

function asyncHandler(fn) {
  return function wrappedHandler(req, res, next) {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

function formatDuplicateKeyError(error) {
  const fields = Object.keys(error.keyValue || {});
  const field = fields[0] || "field";
  const value = error.keyValue?.[field];
  return new AppError(
    `Duplicate ${field}: '${value}' is already registered.`,
    400,
    "DUPLICATE_KEY",
    { field, value }
  );
}

function formatValidationError(error) {
  const errors = Object.values(error.errors || {}).map((item) => ({
    field: item.path,
    message: item.message,
  }));
  return new AppError(
    errors.map((e) => e.message).join("; ") || "Validation failed",
    400,
    "VALIDATION_ERROR",
    errors
  );
}

function errorMiddleware(err, req, res, _next) {
  let normalized = err;

  if (err?.code === 11000) {
    normalized = formatDuplicateKeyError(err);
  } else if (err?.name === "ValidationError") {
    normalized = formatValidationError(err);
  } else if (err?.name === "CastError") {
    normalized = new AppError(`Invalid ${err.path}: '${err.value}'`, 400, "CAST_ERROR");
  } else if (err?.type === "entity.parse.failed") {
    normalized = new AppError("Malformed JSON request body", 400, "INVALID_JSON");
  } else if (!(err instanceof AppError)) {
    normalized = new AppError(err?.message || "Internal server error", err?.statusCode || 500);
  }

  const payload = {
    success: false,
    code: normalized.code,
    message: normalized.message,
  };

  if (normalized.details) {
    payload.details = normalized.details;
  }

  if (process.env.NODE_ENV !== "production" && normalized.statusCode >= 500) {
    payload.stack = err?.stack;
  }

  res.status(normalized.statusCode).json(payload);
}

function notFoundMiddleware(req, res) {
  res.status(404).json({
    success: false,
    code: "NOT_FOUND",
    message: `Route ${req.method} ${req.originalUrl} not found`,
  });
}

module.exports = {
  AppError,
  asyncHandler,
  formatDuplicateKeyError,
  formatValidationError,
  errorMiddleware,
  notFoundMiddleware,
};
