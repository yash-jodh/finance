const jwt = require("jsonwebtoken");

/**
 * Create a structured API error with a status code
 */
const createError = (message, statusCode = 500) => {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
};

/**
 * Send a consistent success response
 */
const sendSuccess = (res, data = {}, message = "Success", statusCode = 200) => {
  return res.status(statusCode).json({
    success: true,
    message,
    ...data,
  });
};

/**
 * Generate a signed JWT token for a user
 */
const generateToken = (userId) => {
  return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  });
};

/**
 * Parse and validate pagination query params
 */
const getPagination = (query) => {
  const page = Math.max(1, parseInt(query.page) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit) || 20));
  const skip = (page - 1) * limit;
  return { page, limit, skip };
};

/**
 * Build a MongoDB date range filter from query string
 * Expects: ?startDate=YYYY-MM-DD&endDate=YYYY-MM-DD
 */
const buildDateFilter = (query) => {
  const filter = {};
  if (query.startDate || query.endDate) {
    filter.date = {};
    if (query.startDate) {
      const start = new Date(query.startDate);
      if (!isNaN(start)) filter.date.$gte = start;
    }
    if (query.endDate) {
      const end = new Date(query.endDate);
      if (!isNaN(end)) {
        end.setHours(23, 59, 59, 999); // include full end day
        filter.date.$lte = end;
      }
    }
  }
  return filter;
};

/**
 * Round a number to 2 decimal places (safe for currency)
 */
const roundCurrency = (value) => Math.round(value * 100) / 100;

/**
 * Check if running in development mode
 */
const isDev = () => process.env.NODE_ENV === "development";

/**
 * Build a paginated response meta object
 */
const paginationMeta = (total, page, limit) => ({
  total,
  page,
  limit,
  totalPages: Math.ceil(total / limit),
  hasNextPage: page * limit < total,
  hasPrevPage: page > 1,
});

module.exports = {
  createError,
  sendSuccess,
  generateToken,
  getPagination,
  buildDateFilter,
  roundCurrency,
  isDev,
  paginationMeta,
};