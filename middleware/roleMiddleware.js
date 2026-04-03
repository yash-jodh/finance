const { createError } = require("../utils/helpers");

/**
 * Role hierarchy — higher index = more permissions
 */
const ROLE_HIERARCHY = {
  viewer: 0,
  analyst: 1,
  admin: 2,
};

/**
 * Permission matrix — maps actions to the minimum role required
 */
const PERMISSIONS = {
  // Records
  "records:read": "viewer",
  "records:create": "admin",
  "records:update": "admin",
  "records:delete": "admin",

  // Summary / Analytics
  "summary:read": "viewer",
  "summary:insights": "analyst",

  // Users
  "users:read": "admin",
  "users:create": "admin",
  "users:update": "admin",
  "users:delete": "admin",
  "users:manage-roles": "admin",
};

/**
 * Check if a role meets the minimum requirement
 */
const hasPermission = (userRole, requiredRole) => {
  return (ROLE_HIERARCHY[userRole] ?? -1) >= (ROLE_HIERARCHY[requiredRole] ?? 99);
};

/**
 * Middleware: restrict access to specific roles (exact match or higher)
 * Usage: authorize("admin") or authorize("analyst", "admin")
 */
const authorize = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return next(createError("Authentication required.", 401));
    }

    const userRole = req.user.role;
    const isAllowed = allowedRoles.some((role) => hasPermission(userRole, role));

    if (!isAllowed) {
      return next(
        createError(
          `Access denied. Your role '${userRole}' does not have permission for this action.`,
          403
        )
      );
    }

    next();
  };
};

/**
 * Middleware: check a specific named permission from the matrix
 * Usage: can("records:create")
 */
const can = (action) => {
  return (req, res, next) => {
    if (!req.user) {
      return next(createError("Authentication required.", 401));
    }

    const requiredRole = PERMISSIONS[action];
    if (!requiredRole) {
      return next(createError(`Unknown permission action: ${action}`, 500));
    }

    if (!hasPermission(req.user.role, requiredRole)) {
      return next(
        createError(
          `Access denied. Action '${action}' requires at least '${requiredRole}' role.`,
          403
        )
      );
    }

    next();
  };
};

module.exports = { authorize, can, hasPermission, PERMISSIONS, ROLE_HIERARCHY };