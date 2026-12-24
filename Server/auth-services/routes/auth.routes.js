const express = require("express");
const router = express.Router();

const controller = require("../controllers/auth.controller");
const { authenticate } = require("../middleware/authenticate");
const { authorizeRoles } = require("../middleware/authorize");
const { createRateLimiter } = require("../middleware/rateLimiter");
const { validate } = require("../middleware/validate");
const { ROLES } = require("../constants/roles");
const validators = require("../validators/auth.validators");

// Never allow browsers or shared proxies to cache auth/token responses
router.use((req, res, next) => {
  res.set("Cache-Control", "no-store, no-cache, must-revalidate, private");
  res.set("Pragma", "no-cache");
  res.set("Expires", "0");
  next();
});

const registerLimiter = createRateLimiter({
  scope: "register",
  windowSeconds: 15 * 60,
  max: 10,
  message: "Too many registration attempts. Please try again later.",
});

const loginLimiter = createRateLimiter({
  scope: "login",
  windowSeconds: 15 * 60,
  max: 20,
  keyGenerator: (req) => {
    const id =
      req.body?.identifier || req.body?.email || req.body?.username || req.body?.phoneno || "";
    return `${req.ip}:${String(id).trim().toLowerCase()}`;
  },
  message: "Too many login attempts. Please wait before trying again.",
});

const otpVerifyLimiter = createRateLimiter({
  scope: "otp-verify",
  windowSeconds: 15 * 60,
  max: 15,
  message: "Too many OTP verification attempts. Please try again later.",
});

const otpSendLimiter = createRateLimiter({
  scope: "otp-send",
  windowSeconds: 15 * 60,
  max: 8,
  message: "Too many OTP requests. Please try again later.",
});

const refreshLimiter = createRateLimiter({
  scope: "refresh",
  windowSeconds: 5 * 60,
  max: 30,
  message: "Too many token refresh requests. Please slow down.",
});

// Registration & Email OTP verification
router.post(
  "/register",
  registerLimiter,
  validators.registerValidator,
  validate,
  controller.register
);
router.patch(
  "/register/email",
  otpSendLimiter,
  validators.updatePendingEmailValidator,
  validate,
  controller.updatePendingEmail
);
router.post(
  "/verify-email",
  otpVerifyLimiter,
  validators.verifyEmailValidator,
  validate,
  controller.verifyEmail
);
router.post(
  "/resend-verification-otp",
  otpSendLimiter,
  validators.resendOtpValidator,
  validate,
  controller.resendVerificationOtp
);

// Login & JWT session lifecycle
router.post("/login", loginLimiter, validators.loginValidator, validate, controller.login);
router.post("/refresh", refreshLimiter, controller.refresh);
router.post("/logout", authenticate, controller.logout);
router.post("/logout-all", authenticate, controller.logoutAll);

// Forgot / Reset / Change Password (Email OTP via nodemailer)
router.post(
  "/forgot-password",
  otpSendLimiter,
  validators.forgotPasswordValidator,
  validate,
  controller.forgotPassword
);
router.post(
  "/verify-reset-otp",
  otpVerifyLimiter,
  validators.verifyResetOtpValidator,
  validate,
  controller.verifyResetOtp
);
router.post(
  "/reset-password",
  otpVerifyLimiter,
  validators.resetPasswordValidator,
  validate,
  controller.resetPassword
);
router.post(
  "/change-password",
  authenticate,
  validators.changePasswordValidator,
  validate,
  controller.changePassword
);

// Current User Profile & Editable Username
router.get("/me", authenticate, controller.me);
router.get(
  "/profile/username/check",
  authenticate,
  validators.checkUsernameValidator,
  validate,
  controller.checkUsername
);
router.patch(
  "/profile/username",
  authenticate,
  validators.updateUsernameValidator,
  validate,
  controller.updateUsername
);
router.patch(
  "/profile",
  authenticate,
  validators.updateProfileValidator,
  validate,
  controller.updateProfile
);

// Internal observability for admins
router.get(
  "/cache/stats",
  authenticate,
  authorizeRoles(ROLES.ADMIN, ROLES.SUPER_ADMIN),
  controller.cacheStats
);

module.exports = router;
