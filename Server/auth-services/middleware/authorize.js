const { AppError } = require("../utils/AppError");

/**
 * Role-based access control guard for modular services:
 * customer, restaurant, admin, super-admin.
 * Usage: router.get('/admin/requests', authenticate, authorizeRoles(ROLES.ADMIN, ROLES.SUPER_ADMIN), handler)
 */
function authorizeRoles(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return next(new AppError("Authentication required.", 401, "UNAUTHORIZED"));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new AppError(
          "You do not have permission to access this resource.",
          403,
          "FORBIDDEN"
        )
      );
    }
    return next();
  };
}

module.exports = { authorizeRoles };
