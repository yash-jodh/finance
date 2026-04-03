const { body, query, param } = require("express-validator");
const Record = require("../models/Record");

const createRecordValidation = [
  body("amount")
    .notEmpty().withMessage("Amount is required.")
    .isFloat({ min: 0.01 }).withMessage("Amount must be a positive number greater than 0."),

  body("type")
    .notEmpty().withMessage("Type is required.")
    .isIn(["income", "expense"]).withMessage("Type must be either 'income' or 'expense'."),

  body("category")
    .notEmpty().withMessage("Category is required.")
    .isIn([
      "salary", "freelance", "investment", "rental", "business",
      "food", "transport", "utilities", "entertainment", "healthcare",
      "education", "shopping", "travel", "insurance", "taxes", "other",
    ]).withMessage("Invalid category selected."),

  body("date")
    .optional()
    .isISO8601().withMessage("Date must be a valid ISO 8601 date (e.g. 2024-01-15).")
    .toDate(),

  body("description")
    .optional()
    .trim()
    .isLength({ max: 500 }).withMessage("Description cannot exceed 500 characters."),
];

const updateRecordValidation = [
  body("amount")
    .optional()
    .isFloat({ min: 0.01 }).withMessage("Amount must be a positive number greater than 0."),

  body("type")
    .optional()
    .isIn(["income", "expense"]).withMessage("Type must be either 'income' or 'expense'."),

  body("category")
    .optional()
    .isIn([
      "salary", "freelance", "investment", "rental", "business",
      "food", "transport", "utilities", "entertainment", "healthcare",
      "education", "shopping", "travel", "insurance", "taxes", "other",
    ]).withMessage("Invalid category selected."),

  body("date")
    .optional()
    .isISO8601().withMessage("Date must be a valid ISO 8601 date.")
    .toDate(),

  body("description")
    .optional()
    .trim()
    .isLength({ max: 500 }).withMessage("Description cannot exceed 500 characters."),
];

const recordFilterValidation = [
  query("type")
    .optional()
    .isIn(["income", "expense"]).withMessage("Type filter must be 'income' or 'expense'."),

  query("category")
    .optional()
    .isIn([
      "salary", "freelance", "investment", "rental", "business",
      "food", "transport", "utilities", "entertainment", "healthcare",
      "education", "shopping", "travel", "insurance", "taxes", "other",
    ]).withMessage("Invalid category filter."),

  query("startDate")
    .optional()
    .isISO8601().withMessage("startDate must be a valid date (YYYY-MM-DD)."),

  query("endDate")
    .optional()
    .isISO8601().withMessage("endDate must be a valid date (YYYY-MM-DD)."),

  query("minAmount")
    .optional()
    .isFloat({ min: 0 }).withMessage("minAmount must be a non-negative number."),

  query("maxAmount")
    .optional()
    .isFloat({ min: 0 }).withMessage("maxAmount must be a non-negative number."),

  query("page")
    .optional()
    .isInt({ min: 1 }).withMessage("Page must be a positive integer."),

  query("limit")
    .optional()
    .isInt({ min: 1, max: 100 }).withMessage("Limit must be between 1 and 100."),

  query("sortBy")
    .optional()
    .isIn(["date", "amount", "category", "type", "createdAt"])
    .withMessage("sortBy must be one of: date, amount, category, type, createdAt."),

  query("order")
    .optional()
    .isIn(["asc", "desc"]).withMessage("order must be 'asc' or 'desc'."),
];

const mongoIdParamValidation = (field = "id") => [
  param(field).isMongoId().withMessage(`Invalid ${field}.`),
];

module.exports = {
  createRecordValidation,
  updateRecordValidation,
  recordFilterValidation,
  mongoIdParamValidation,
};