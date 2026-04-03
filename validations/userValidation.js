const { body, param } = require("express-validator");
const User = require("../models/User");

const registerValidation = [
  body("name")
    .trim()
    .notEmpty().withMessage("Name is required.")
    .isLength({ min: 2, max: 50 }).withMessage("Name must be between 2 and 50 characters."),

  body("email")
    .trim()
    .notEmpty().withMessage("Email is required.")
    .isEmail().withMessage("Please provide a valid email address.")
    .normalizeEmail(),

  body("password")
    .notEmpty().withMessage("Password is required.")
    .isLength({ min: 6 }).withMessage("Password must be at least 6 characters.")
    .matches(/\d/).withMessage("Password must contain at least one number."),

  body("role")
    .optional()
    .isIn(User.getRoles ? ["viewer", "analyst", "admin"] : ["viewer", "analyst", "admin"])
    .withMessage("Role must be one of: viewer, analyst, admin."),
];

const loginValidation = [
  body("email")
    .trim()
    .notEmpty().withMessage("Email is required.")
    .isEmail().withMessage("Please provide a valid email address.")
    .normalizeEmail(),

  body("password")
    .notEmpty().withMessage("Password is required."),
];

const updateUserValidation = [
  body("name")
    .optional()
    .trim()
    .isLength({ min: 2, max: 50 }).withMessage("Name must be between 2 and 50 characters."),

  body("email")
    .optional()
    .trim()
    .isEmail().withMessage("Please provide a valid email address.")
    .normalizeEmail(),

  body("role")
    .optional()
    .isIn(["viewer", "analyst", "admin"])
    .withMessage("Role must be one of: viewer, analyst, admin."),

  body("isActive")
    .optional()
    .isBoolean().withMessage("isActive must be a boolean value."),
];

const mongoIdValidation = (field = "id") => [
  param(field)
    .isMongoId()
    .withMessage(`Invalid ${field} format.`),
];

module.exports = {
  registerValidation,
  loginValidation,
  updateUserValidation,
  mongoIdValidation,
};