const { isDev } = require("../utils/helpers");

/**
 * Handle Mongoose CastError (invalid ObjectId)
 */
const handleCastError = (err) => ({
  message: `Invalid value for field '${err.path}': ${err.value}`,
  statusCode: 400,
});

/**
 * Handle Mongoose duplicate key error
 */
const handleDuplicateKeyError = (err) => {
  const field = Object.keys(err.keyValue)[0];
  const value = err.keyValue[field];
  return {
    message: `Duplicate value: '${value}' already exists for field '${field}'.`,
    statusCode: 409,
  };
};

/**
 * Handle Mongoose validation errors
 */
const handleValidationError = (err) => {
  const messages = Object.values(err.errors).map((e) => e.message);
  return {
    message: `Validation failed: ${messages.join(". ")}`,
    statusCode: 422,
  };
};

/**
 * Handle JWT errors
 */
const handleJWTError = () => ({
  message: "Invalid token. Please log in again.",
  statusCode: 401,
});

const handleJWTExpiredError = () => ({
  message: "Your session has expired. Please log in again.",
  statusCode: 401,
});

/**
 * Global error handler middleware
 * Must be the last middleware registered in app.js
 */
const errorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || "Internal Server Error";

  // Transform known error types into clean API responses
  if (err.name === "CastError") {
    ({ message, statusCode } = handleCastError(err));
  } else if (err.code === 11000) {
    ({ message, statusCode } = handleDuplicateKeyError(err));
  } else if (err.name === "ValidationError") {
    ({ message, statusCode } = handleValidationError(err));
  } else if (err.name === "JsonWebTokenError") {
    ({ message, statusCode } = handleJWTError());
  } else if (err.name === "TokenExpiredError") {
    ({ message, statusCode } = handleJWTExpiredError());
  }

  const response = {
    success: false,
    message,
    ...(isDev() && err.stack ? { stack: err.stack } : {}),
  };

  // Log unexpected server errors
  if (statusCode === 500) {
    console.error("🔴 Unexpected error:", err);
  }

  res.status(statusCode).json(response);
};

/**
 * Handle requests to undefined routes
 */
const notFound = (req, res, next) => {
  const err = new Error(`Route not found: ${req.method} ${req.originalUrl}`);
  err.statusCode = 404;
  next(err);
};

module.exports = { errorHandler, notFound };