function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function parsePagination(query = {}, defaults = {}) {
  const defaultLimit = defaults.limit || 25;
  const maxLimit = defaults.maxLimit || 200;

  let page = Number.parseInt(query.page, 10);
  if (!Number.isFinite(page) || page < 1) page = 1;

  let limit = Number.parseInt(query.limit, 10);
  if (!Number.isFinite(limit) || limit < 1) limit = defaultLimit;
  if (limit > maxLimit) limit = maxLimit;

  const skip = (page - 1) * limit;
  return { page, limit, skip };
}

function parseSort(query = {}, allowedFields = ["createdAt"], fallback = { createdAt: -1 }) {
  const sortBy = query.sortBy ? String(query.sortBy).trim() : "";
  const order = String(query.order || "desc").toLowerCase() === "asc" ? 1 : -1;

  if (!sortBy || !allowedFields.includes(sortBy)) {
    return fallback;
  }

  return { [sortBy]: order };
}

function buildPaginationMeta(total, page, limit) {
  const totalPages = Math.max(1, Math.ceil(total / limit));
  return {
    total,
    page,
    limit,
    totalPages,
    hasNext: page < totalPages,
    hasPrev: page > 1,
  };
}

function buildDateRangeFilter(from, to) {
  const filter = {};
  if (from) {
    const startDate = new Date(from);
    if (!Number.isNaN(startDate.getTime())) {
      startDate.setHours(0, 0, 0, 0);
      filter.$gte = startDate;
    }
  }
  if (to) {
    const endDate = new Date(to);
    if (!Number.isNaN(endDate.getTime())) {
      endDate.setHours(23, 59, 59, 999);
      filter.$lte = endDate;
    }
  }
  return Object.keys(filter).length > 0 ? filter : null;
}

module.exports = {
  escapeRegex,
  parsePagination,
  parseSort,
  buildPaginationMeta,
  buildDateRangeFilter,
};
