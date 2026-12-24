const { body, query } = require("express-validator");
const { USERNAME_REGEX, RESERVED_USERNAMES } = require("../utils/username");
const authConfig = require("../config/env");

const passwordRules = (fieldName = "password") =>
  body(fieldName)
    .isString()
    .withMessage(`${fieldName} must be a string.`)
    .isLength({ min: 8, max: 128 })
    .withMessage("Password must be between 8 and 128 characters.")
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).+$/)
    .withMessage(
      "Password must contain at least one uppercase letter, one lowercase letter, and one number."
    );

const otpRule = body("otp")
  .trim()
  .matches(new RegExp(`^\\d{${authConfig.otp.length}}$`))
  .withMessage(`OTP must be a ${authConfig.otp.length}-digit code.`);

const registerValidator = [
  body("name")
    .trim()
    .notEmpty()
    .withMessage("Name is required.")
    .isLength({ min: 2, max: 80 })
    .withMessage("Name must be between 2 and 80 characters."),
  body("email")
    .trim()
    .notEmpty()
    .withMessage("Email is required.")
    .isEmail()
    .withMessage("Please provide a valid email address.")
    .toLowerCase(),
  body("phoneno")
    .trim()
    .notEmpty()
    .withMessage("Phone number is required.")
    .custom((value) => {
      const cleaned = String(value).replace(/[\s\-()]/g, "");
      if (!/^\+?\d{7,15}$/.test(cleaned)) {
        throw new Error("Please provide a valid phone number (7-15 digits).");
      }
      return true;
    }),
  passwordRules("password"),
  body("address").optional().isString().trim().isLength({ max: 200 }),
  body("sector").optional().isString().trim().isLength({ max: 100 }),
  body("city").optional().isString().trim().isLength({ max: 100 }),
];

const updatePendingEmailValidator = [
  body("registrationToken")
    .isString()
    .trim()
    .notEmpty()
    .withMessage("registrationToken is required."),
  body("newEmail")
    .trim()
    .notEmpty()
    .withMessage("New email is required.")
    .isEmail()
    .withMessage("Please provide a valid email address.")
    .toLowerCase(),
];

const verifyEmailValidator = [
  body().custom((value) => {
    const hasEmail = Boolean(value?.email && String(value.email).trim());
    const hasToken = Boolean(value?.registrationToken && String(value.registrationToken).trim());
    if (!hasEmail && !hasToken) {
      throw new Error("Provide either email or registrationToken.");
    }
    return true;
  }),
  body("email")
    .optional()
    .trim()
    .isEmail()
    .withMessage("Please provide a valid email address.")
    .toLowerCase(),
  body("registrationToken").optional().isString().trim(),
  otpRule,
];

const resendOtpValidator = [
  body().custom((value) => {
    const hasEmail = Boolean(value?.email && String(value.email).trim());
    const hasToken = Boolean(value?.registrationToken && String(value.registrationToken).trim());
    if (!hasEmail && !hasToken) {
      throw new Error("Provide either email or registrationToken.");
    }
    return true;
  }),
  body("email")
    .optional()
    .trim()
    .isEmail()
    .withMessage("Please provide a valid email address.")
    .toLowerCase(),
  body("registrationToken").optional().isString().trim(),
];

const loginValidator = [
  body().custom((value) => {
    const id = value?.identifier || value?.email || value?.username || value?.phoneno;
    if (!id || !String(id).trim()) {
      throw new Error("Please provide email, username, or phone number.");
    }
    return true;
  }),
  body("password").isString().notEmpty().withMessage("Password is required."),
];

const forgotPasswordValidator = [
  body().custom((value) => {
    const id = value?.identifier || value?.email;
    if (!id || !String(id).trim()) {
      throw new Error("Please provide your email, username, or phone number.");
    }
    return true;
  }),
];

const verifyResetOtpValidator = [
  body("email")
    .trim()
    .notEmpty()
    .withMessage("Email is required.")
    .isEmail()
    .withMessage("Please provide a valid email address."),
  otpRule,
];

const resetPasswordValidator = [
  body().custom((value) => {
    const hasToken = Boolean(value?.resetToken && String(value.resetToken).trim());
    const hasEmailOtp = Boolean(
      value?.email && String(value.email).trim() && value?.otp && String(value.otp).trim()
    );
    if (!hasToken && !hasEmailOtp) {
      throw new Error("Provide either resetToken or both email and otp.");
    }
    return true;
  }),
  body("email").optional().isEmail().withMessage("Please provide a valid email address."),
  body("otp")
    .optional()
    .trim()
    .matches(new RegExp(`^\\d{${authConfig.otp.length}}$`))
    .withMessage(`OTP must be a ${authConfig.otp.length}-digit code.`),
  passwordRules("newPassword"),
];

const changePasswordValidator = [
  body("currentPassword")
    .isString()
    .notEmpty()
    .withMessage("Current password is required."),
  passwordRules("newPassword"),
];

const updateUsernameValidator = [
  body("username")
    .trim()
    .toLowerCase()
    .isLength({ min: 3, max: 30 })
    .withMessage("Username must be between 3 and 30 characters.")
    .matches(USERNAME_REGEX)
    .withMessage(
      "Username may contain only lowercase letters, numbers, dots, underscores, and hyphens, and must start and end with a letter or number."
    )
    .custom((val) => {
      if (RESERVED_USERNAMES.has(val)) {
        throw new Error("This username is reserved. Please choose another.");
      }
      return true;
    }),
];

const checkUsernameValidator = [
  query("username").trim().notEmpty().withMessage("username query param is required."),
];

const updateProfileValidator = [
  body("name").optional().trim().isLength({ min: 2, max: 80 }),
  body("address").optional().isString().trim().isLength({ max: 200 }),
  body("sector").optional().isString().trim().isLength({ max: 100 }),
  body("city").optional().isString().trim().isLength({ max: 100 }),
  body("pic")
    .optional()
    .isString()
    .trim()
    .custom((val) => {
      if (!val) return true;
      if (!/^https?:\/\/.+/i.test(val)) {
        throw new Error("Profile picture must be a valid HTTP(S) URL.");
      }
      return true;
    }),
];

module.exports = {
  registerValidator,
  updatePendingEmailValidator,
  verifyEmailValidator,
  resendOtpValidator,
  loginValidator,
  forgotPasswordValidator,
  verifyResetOtpValidator,
  resetPasswordValidator,
  changePasswordValidator,
  updateUsernameValidator,
  checkUsernameValidator,
  updateProfileValidator,
};
