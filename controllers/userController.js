const { validationResult } = require("express-validator");
const User = require("../models/User");
const { createError, sendSuccess, generateToken, getPagination, paginationMeta } = require("../utils/helpers");

const VALID_ROLES = ["viewer", "analyst", "admin"];

/**
 * @route   POST /api/users/register
 * @access  Public
 * @desc    Register a new user
 *
 * Role assignment rules:
 *  - Public registration  → role from body is accepted (defaults to "viewer" if omitted/invalid)
 *  - Logged-in admin      → can assign any role
 *  - Logged-in non-admin  → always forced to "viewer"
 */
const register = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(422).json({ success: false, errors: errors.array() });
    }

    const { name, email, password, role } = req.body;

    let assignedRole;

    if (!req.user) {
      // Public registration — accept the role from body if valid, else default to "viewer"
      assignedRole = VALID_ROLES.includes(role) ? role : "viewer";
    } else if (req.user.role === "admin") {
      // Admin is creating a user — can assign any role
      assignedRole = VALID_ROLES.includes(role) ? role : "viewer";
    } else {
      // Non-admin authenticated user — always viewer
      assignedRole = "viewer";
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return next(createError("An account with this email already exists.", 409));
    }

    const user = await User.create({ name, email, password, role: assignedRole });
    const token = generateToken(user._id);

    return sendSuccess(
      res,
      { token, user: user.toPublicProfile() },
      "User registered successfully.",
      201
    );
  } catch (error) {
    next(error);
  }
};

/**
 * @route   POST /api/users/login
 * @access  Public
 */
const login = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(422).json({ success: false, errors: errors.array() });
    }

    const { email, password } = req.body;

    const user = await User.findOne({ email }).select("+password");
    if (!user || !(await user.comparePassword(password))) {
      return next(createError("Invalid email or password.", 401));
    }

    if (!user.isActive) {
      return next(createError("Your account has been deactivated. Contact an administrator.", 403));
    }

    user.lastLogin = new Date();
    await user.save({ validateBeforeSave: false });

    const token = generateToken(user._id);

    return sendSuccess(res, { token, user: user.toPublicProfile() }, "Login successful.");
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/users/me
 * @access  Protected
 */
const getMe = async (req, res, next) => {
  try {
    return sendSuccess(res, { user: req.user.toPublicProfile() }, "Profile fetched successfully.");
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/users
 * @access  Admin
 */
const getAllUsers = async (req, res, next) => {
  try {
    const { page, limit, skip } = getPagination(req.query);
    const filter = {};

    if (req.query.role) filter.role = req.query.role;
    if (req.query.isActive !== undefined) filter.isActive = req.query.isActive === "true";

    const [users, total] = await Promise.all([
      User.find(filter).skip(skip).limit(limit).sort({ createdAt: -1 }),
      User.countDocuments(filter),
    ]);

    return sendSuccess(res, {
      users: users.map((u) => u.toPublicProfile()),
      pagination: paginationMeta(total, page, limit),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/users/:id
 * @access  Admin
 */
const getUserById = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return next(createError("User not found.", 404));
    return sendSuccess(res, { user: user.toPublicProfile() });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   PATCH /api/users/:id
 * @access  Admin
 */
const updateUser = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(422).json({ success: false, errors: errors.array() });
    }

    const { name, email, role, isActive } = req.body;

    if (req.params.id === req.user._id.toString() && role && role !== "admin") {
      return next(createError("You cannot change your own role.", 403));
    }

    const user = await User.findByIdAndUpdate(
      req.params.id,
      { name, email, role, isActive },
      { new: true, runValidators: true, omitUndefined: true }
    );

    if (!user) return next(createError("User not found.", 404));
    return sendSuccess(res, { user: user.toPublicProfile() }, "User updated successfully.");
  } catch (error) {
    next(error);
  }
};

/**
 * @route   DELETE /api/users/:id
 * @access  Admin
 */
const deleteUser = async (req, res, next) => {
  try {
    if (req.params.id === req.user._id.toString()) {
      return next(createError("You cannot delete your own account.", 403));
    }

    const user = await User.findByIdAndUpdate(
      req.params.id,
      { isActive: false },
      { new: true }
    );

    if (!user) return next(createError("User not found.", 404));
    return sendSuccess(res, {}, "User deactivated successfully.");
  } catch (error) {
    next(error);
  }
};

module.exports = { register, login, getMe, getAllUsers, getUserById, updateUser, deleteUser };