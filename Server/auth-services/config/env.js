const crypto = require("crypto");
const keys = require("../../Key");

function toInt(value, fallback) {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function toBool(value, fallback = false) {
  if (value === undefined || value === null || value === "") return fallback;
  return String(value).toLowerCase() === "true" || String(value) === "1";
}

function deriveSecret(base, label) {
  if (!base) {
    // Ephemeral fallback strictly for local/test runs if env wasn't provided
    return crypto.randomBytes(32).toString("hex");
  }
  return crypto.createHmac("sha256", base).update(label).digest("hex");
}

const isProduction = process.env.NODE_ENV === "production";
const jwtSecret = keys.JWT_SECRET || process.env.JWT_SECRET;
const jwtRefreshSecret =
  keys.JWT_REFRESH_SECRET ||
  process.env.JWT_REFRESH_SECRET ||
  deriveSecret(jwtSecret, "goodness:refresh-token");
const otpSecret =
  keys.OTP_SECRET ||
  process.env.OTP_SECRET ||
  deriveSecret(jwtSecret, "goodness:otp-hmac");

if (!jwtSecret && isProduction) {
  throw new Error("JWT_SECRET must be set in production.");
}

const authConfig = {
  isProduction,
  jwt: {
    accessSecret: jwtSecret || deriveSecret("dev-fallback", "access"),
    refreshSecret: jwtRefreshSecret,
    accessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN || "15m",
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || "7d",
    issuer: process.env.JWT_ISSUER || "goodness-food-app",
    audience: process.env.JWT_AUDIENCE || "goodness-users",
  },
  otp: {
    secret: otpSecret,
    length: toInt(process.env.OTP_LENGTH, 6),
    expiresMinutes: toInt(process.env.OTP_EXPIRES_MINUTES, 5),
    resendCooldownSeconds: toInt(process.env.OTP_RESEND_COOLDOWN_SECONDS, 60),
    maxAttempts: toInt(process.env.OTP_MAX_ATTEMPTS, 5),
    resetTokenExpiresMinutes: toInt(process.env.RESET_TOKEN_EXPIRES_MINUTES, 15),
    pendingRegistrationExpiresMinutes: toInt(
      process.env.PENDING_REGISTRATION_EXPIRES_MINUTES,
      30
    ),
  },
  security: {
    bcryptSaltRounds: toInt(process.env.BCRYPT_SALT_ROUNDS, 12),
    maxFailedLoginAttempts: toInt(process.env.MAX_FAILED_LOGIN_ATTEMPTS, 5),
    loginLockMinutes: toInt(process.env.LOGIN_LOCK_MINUTES, 15),
  },
  cache: {
    defaultTtlSeconds: toInt(process.env.CACHE_DEFAULT_TTL_SECONDS, 300),
    maxEntries: toInt(process.env.CACHE_MAX_ENTRIES, 2000),
    userTtlSeconds: toInt(process.env.USER_CACHE_TTL_SECONDS, 300),
  },
  cookie: {
    refreshCookieName: "goodness_rt",
    secure: toBool(process.env.COOKIE_SECURE, isProduction),
    sameSite: process.env.COOKIE_SAME_SITE || "lax",
    httpOnly: true,
    path: "/api/auth",
  },
  smtp: {
    host: process.env.SMTP_HOST || "",
    port: toInt(process.env.SMTP_PORT, 587),
    secure: toBool(process.env.SMTP_SECURE, false),
    user: process.env.SMTP_USER || "",
    pass: process.env.SMTP_PASS || "",
    from: process.env.SMTP_FROM || "Goodness <no-reply@goodness.app>",
  },
  cors: {
    origin: process.env.CLIENT_ORIGIN || true,
  },
};

module.exports = authConfig;
