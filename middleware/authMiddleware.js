const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { createError } = require("../utils/helpers");

/**
 * Protect routes — verifies JWT and attaches user to req.user
 */
const protect = async (req, res, next) => {
  try {
    let token;

    // Accept token from Authorization header (Bearer <token>)
    if (
      req.headers.authorization &&
      req.headers.authorization.startsWith("Bearer ")
    ) {
      token = req.headers.authorization.split(" ")[1];
    }

    if (!token) {
      return next(createError("Access denied. No token provided.", 401));
    }

    // Verify token
    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch (err) {
      if (err.name === "TokenExpiredError") {
        return next(createError("Token has expired. Please log in again.", 401));
      }
      return next(createError("Invalid token. Please log in again.", 401));
    }

    // Fetch user from DB (ensures user still exists and is active)
    const user = await User.findById(decoded.id).select("-password");
    if (!user) {
      return next(createError("User belonging to this token no longer exists.", 401));
    }

    if (!user.isActive) {
      return next(createError("Your account has been deactivated. Contact an administrator.", 403));
    }

    req.user = user;
    next();
  } catch (error) {
    next(error);
  }
};

module.exports = { protect };