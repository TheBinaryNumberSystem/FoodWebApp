const crypto = require("crypto");

const USERNAME_REGEX = /^[a-z0-9](?:[a-z0-9._-]{1,28}[a-z0-9])$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const RESERVED_USERNAMES = new Set([
  "admin",
  "superadmin",
  "super-admin",
  "root",
  "system",
  "support",
  "help",
  "goodness",
  "restaurant",
  "api",
  "auth",
  "login",
  "logout",
  "register",
  "signup",
  "signin",
  "profile",
  "me",
  "null",
  "undefined",
]);

/**
 * Normalize an email address for lookup and storage.
 */
function normalizeEmail(email = "") {
  return String(email).trim().toLowerCase();
}

/**
 * Normalize a username for lookup and storage.
 */
function normalizeUsername(username = "") {
  return String(username).trim().toLowerCase();
}

/**
 * Normalize a phone number: keep leading '+' if present and digits only,
 * so "+91 98765-43210" and "+919876543210" match consistently.
 */
function normalizePhone(phone = "") {
  const trimmed = String(phone).trim();
  const hasPlus = trimmed.startsWith("+");
  const digits = trimmed.replace(/\D/g, "");
  return hasPlus ? `+${digits}` : digits;
}

/**
 * Check if a string looks like an email address.
 */
function isEmail(value = "") {
  return EMAIL_REGEX.test(normalizeEmail(value));
}

/**
 * Check if a string looks like a phone number (7-15 digits, optional leading +).
 */
function isPhone(value = "") {
  const normalized = normalizePhone(value);
  return /^\+?\d{7,15}$/.test(normalized);
}

/**
 * Derive a clean base username from an email local part.
 * e.g., "abhi2872@gmail.com" -> "abhi2872"
 *       "John.Doe+food@example.com" -> "john.doe_food"
 */
function extractBaseUsername(email) {
  const localPart = normalizeEmail(email).split("@")[0] || "user";
  let cleaned = localPart
    .replace(/\+/g, "_")
    .replace(/[^a-z0-9._-]/g, "")
    .replace(/^[._-]+|[._-]+$/g, "")
    .replace(/([._-]){2,}/g, "$1");

  if (!cleaned) cleaned = "user";
  if (cleaned.length < 3) {
    cleaned = `${cleaned}${crypto.randomInt(100, 999)}`;
  }
  if (cleaned.length > 24) {
    cleaned = cleaned.slice(0, 24).replace(/[._-]+$/g, "") || "user";
  }
  if (RESERVED_USERNAMES.has(cleaned)) {
    cleaned = `${cleaned}_${crypto.randomInt(10, 99)}`;
  }
  return cleaned;
}

/**
 * Generate a unique username from an email address, checking the User model.
 */
async function generateUniqueUsername(UserModel, email, exclude = new Set()) {
  const base = extractBaseUsername(email);

  const isTaken = async (candidate) => {
    if (exclude.has(candidate)) return true;
    return Boolean(await UserModel.exists({ username: candidate }));
  };

  // First try exact email local-part (e.g. abhi2872)
  if (!(await isTaken(base))) return base;

  // Next try sequential short suffixes (abhi28721, abhi28722, ...)
  for (let i = 1; i <= 20; i += 1) {
    const suffix = String(i);
    const candidate = `${base.slice(0, 30 - suffix.length)}${suffix}`;
    if (!(await isTaken(candidate))) return candidate;
  }

  // Fallback to random numeric suffix
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const suffix = String(crypto.randomInt(1000, 999999));
    const candidate = `${base.slice(0, 30 - suffix.length)}${suffix}`;
    if (!(await isTaken(candidate))) return candidate;
  }

  return `u${Date.now().toString(36)}`;
}

/**
 * Validate user-chosen username format and reserved words.
 */
function validateUsernameFormat(username) {
  const normalized = normalizeUsername(username);
  if (!normalized || normalized.length < 3 || normalized.length > 30) {
    return {
      valid: false,
      error: "Username must be between 3 and 30 characters.",
    };
  }
  if (!USERNAME_REGEX.test(normalized)) {
    return {
      valid: false,
      error:
        "Username may contain only lowercase letters, numbers, dots, underscores, and hyphens, and must start and end with a letter or number.",
    };
  }
  if (RESERVED_USERNAMES.has(normalized)) {
    return {
      valid: false,
      error: "This username is reserved. Please choose another.",
    };
  }
  return { valid: true, value: normalized };
}

module.exports = {
  USERNAME_REGEX,
  RESERVED_USERNAMES,
  normalizeEmail,
  normalizeUsername,
  normalizePhone,
  isEmail,
  isPhone,
  extractBaseUsername,
  generateUniqueUsername,
  validateUsernameFormat,
};
