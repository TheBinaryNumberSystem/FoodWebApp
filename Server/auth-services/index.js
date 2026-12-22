const authRoutes = require("./routes/auth.routes");
const { authenticate } = require("./middleware/authenticate");
const { authorizeRoles } = require("./middleware/authorize");
const { createRateLimiter } = require("./middleware/rateLimiter");
const { authErrorHandler } = require("./middleware/errorHandler");
const { authService } = require("./services/auth.service");
const { cacheService, cacheKeys } = require("./services/cache.service");
const { tokenService } = require("./services/token.service");
const { otpService } = require("./services/otp.service");
const { emailService } = require("./services/email.service");
const {
  ROLES,
  ALL_ROLES,
  APPROVAL_STATUS,
  OTP_PURPOSES,
  ROLE_APPROVERS,
} = require("./constants/roles");
const { sanitizeUser } = require("./utils/sanitizeUser");
const { AppError } = require("./utils/AppError");

module.exports = {
  authRoutes,
  authenticate,
  authorizeRoles,
  createRateLimiter,
  authErrorHandler,
  authService,
  cacheService,
  cacheKeys,
  tokenService,
  otpService,
  emailService,
  ROLES,
  ALL_ROLES,
  APPROVAL_STATUS,
  OTP_PURPOSES,
  ROLE_APPROVERS,
  sanitizeUser,
  AppError,
};
