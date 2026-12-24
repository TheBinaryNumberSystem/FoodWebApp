const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const PendingRegistration = require("../models/PendingRegistration");
const authConfig = require("../config/env");
const { ROLES, OTP_PURPOSES } = require("../constants/roles");
const { cacheService, cacheKeys } = require("./cache.service");
const { otpService } = require("./otp.service");
const { emailService } = require("./email.service");
const { tokenService, hashToken } = require("./token.service");
const { sanitizeUser } = require("../utils/sanitizeUser");
const {
  normalizeEmail,
  normalizeUsername,
  normalizePhone,
  isEmail,
  isPhone,
  generateUniqueUsername,
  validateUsernameFormat,
} = require("../utils/username");
const { AppError } = require("../utils/AppError");

function getUserModel() {
  return mongoose.model("User");
}

function getPendingExpiryDate() {
  return new Date(
    Date.now() + authConfig.otp.pendingRegistrationExpiresMinutes * 60 * 1000
  );
}

function sanitizePending(pending) {
  return {
    name: pending.name,
    email: pending.email,
    phoneno: pending.phoneno,
    role: ROLES.CUSTOMER,
    address: pending.address || "",
    sector: pending.sector || "",
    city: pending.city || "",
    isEmailVerified: false,
  };
}

function buildIdentifierQuery(rawIdentifier) {
  const trimmed = String(rawIdentifier || "").trim();
  if (!trimmed) {
    throw new AppError(
      "Please provide your email, username, or phone number.",
      422,
      "IDENTIFIER_REQUIRED"
    );
  }

  if (isEmail(trimmed)) {
    return { email: normalizeEmail(trimmed) };
  }

  if (isPhone(trimmed)) {
    const normalizedPhone = normalizePhone(trimmed);
    const normalizedUser = normalizeUsername(trimmed);
    return {
      $or: [{ phoneno: normalizedPhone }, { username: normalizedUser }],
    };
  }

  return { username: normalizeUsername(trimmed) };
}

class AuthService {
  async cacheUserSnapshot(user) {
    if (!user) return null;
    const sanitized = sanitizeUser(user);
    await cacheService.set(
      cacheKeys.user(String(user._id)),
      {
        user: sanitized,
        tokenVersion: user.tokenVersion || 0,
      },
      authConfig.cache.userTtlSeconds
    );
    return sanitized;
  }

  async invalidateUserCache(userId) {
    if (!userId) return;
    await cacheService.del(cacheKeys.user(String(userId)));
  }

  async getCachedUserById(userId) {
    const cached = await cacheService.get(cacheKeys.user(String(userId)));
    if (cached && cached.user) {
      return { snapshot: cached, cacheHit: true };
    }

    const User = getUserModel();
    const user = await User.findById(userId);
    if (!user) {
      return { snapshot: null, cacheHit: false };
    }

    const sanitized = await this.cacheUserSnapshot(user);
    return {
      snapshot: { user: sanitized, tokenVersion: user.tokenVersion || 0 },
      cacheHit: false,
    };
  }

  /**
   * Register a new user using the Pending Registration (TTL) pattern:
   * - Validates email & phone are not already registered in goodness_users.
   * - Stores signup payload (with bcrypt-hashed password) temporarily in pending_registrations.
   * - Inserts into goodness_users (and generates username) ONLY after OTP verification.
   * - Role defaults strictly to "customer".
   */
  async register({ name, email, phoneno, password, address = "", sector = "", city = "" }) {
    const User = getUserModel();
    const normalizedEmail = normalizeEmail(email);
    const normalizedPhone = normalizePhone(phoneno);

    if (!isPhone(normalizedPhone)) {
      throw new AppError("Please provide a valid phone number.", 422, "INVALID_PHONE");
    }

    const existingByEmail = await User.findOne({ email: normalizedEmail });
    if (existingByEmail) {
      if (!existingByEmail.isEmailVerified) {
        throw new AppError(
          "This email is already registered but not yet verified. Please verify using the OTP sent to your email or request a new OTP.",
          409,
          "EMAIL_PENDING_VERIFICATION",
          { requiresVerification: true, email: normalizedEmail }
        );
      }
      throw new AppError(
        "An account with this email already exists.",
        409,
        "EMAIL_EXISTS"
      );
    }

    const existingByPhone = await User.findOne({ phoneno: normalizedPhone });
    if (existingByPhone) {
      throw new AppError(
        "An account with this phone number already exists.",
        409,
        "PHONE_EXISTS"
      );
    }

    const hashedPassword = await bcrypt.hash(password, authConfig.security.bcryptSaltRounds);
    const registrationId = crypto.randomUUID();
    const expiresAt = getPendingExpiryDate();

    // Replace any stale pending signup for the exact same email so OTP lookup stays deterministic
    await PendingRegistration.deleteMany({ email: normalizedEmail });

    const pending = await PendingRegistration.create({
      registrationId,
      name: String(name).trim(),
      email: normalizedEmail,
      phoneno: normalizedPhone,
      password: hashedPassword,
      address: String(address || "").trim(),
      sector: String(sector || "").trim(),
      city: String(city || "").trim(),
      expiresAt,
    });

    try {
      const otpData = await otpService.createOtp({
        email: normalizedEmail,
        userId: null,
        purpose: OTP_PURPOSES.EMAIL_VERIFICATION,
        skipCooldown: true,
      });

      await emailService.sendVerificationOtp({
        to: normalizedEmail,
        name: pending.name,
        otp: otpData.otp,
        expiresMinutes: otpData.expiresMinutes,
      });

      const { registrationToken, expiresInSeconds: pendingExpiresInSeconds } =
        tokenService.signRegistrationToken({
          registrationId: pending.registrationId,
          email: normalizedEmail,
        });

      return {
        message:
          "Registration initiated. Please verify your email using the OTP sent to your inbox.",
        requiresVerification: true,
        registrationToken,
        pendingExpiresInSeconds,
        otpExpiresInSeconds: otpData.expiresMinutes * 60,
        resendAfterSeconds: otpData.resendAfterSeconds,
        pendingUser: sanitizePending(pending),
      };
    } catch (err) {
      // Avoid leaving a pending record orphaned if OTP dispatch fails immediately
      await PendingRegistration.deleteOne({ registrationId }).catch(() => {});
      await otpService
        .clearOtps({ email: normalizedEmail, purpose: OTP_PURPOSES.EMAIL_VERIFICATION })
        .catch(() => {});
      throw err;
    }
  }

  /**
   * Edit email on an active pending registration (requires signed registrationToken).
   * Prevents hijacking someone else's pending signup while fixing typos on the OTP screen.
   */
  async updatePendingRegistrationEmail({ registrationToken, newEmail }) {
    const payload = tokenService.verifyRegistrationToken(registrationToken);
    const normalizedNewEmail = normalizeEmail(newEmail);

    const pending = await PendingRegistration.findOne({
      registrationId: payload.registrationId,
    });
    if (!pending || pending.expiresAt.getTime() <= Date.now()) {
      throw new AppError(
        "Your pending registration has expired. Please register again.",
        410,
        "REGISTRATION_EXPIRED"
      );
    }

    const User = getUserModel();
    const existingVerified = await User.exists({ email: normalizedNewEmail });
    if (existingVerified) {
      throw new AppError(
        "An account with this email already exists.",
        409,
        "EMAIL_EXISTS"
      );
    }

    const oldEmail = pending.email;
    const isSameEmail = oldEmail === normalizedNewEmail;

    if (!isSameEmail) {
      await otpService.clearOtps({
        email: oldEmail,
        purpose: OTP_PURPOSES.EMAIL_VERIFICATION,
      });
      await PendingRegistration.deleteMany({
        email: normalizedNewEmail,
        registrationId: { $ne: pending.registrationId },
      });
      pending.email = normalizedNewEmail;
    }

    pending.expiresAt = getPendingExpiryDate();
    await pending.save();

    const otpData = await otpService.createOtp({
      email: normalizedNewEmail,
      userId: null,
      purpose: OTP_PURPOSES.EMAIL_VERIFICATION,
      skipCooldown: !isSameEmail,
    });

    await emailService.sendVerificationOtp({
      to: normalizedNewEmail,
      name: pending.name,
      otp: otpData.otp,
      expiresMinutes: otpData.expiresMinutes,
    });

    const { registrationToken: updatedToken, expiresInSeconds: pendingExpiresInSeconds } =
      tokenService.signRegistrationToken({
        registrationId: pending.registrationId,
        email: normalizedNewEmail,
      });

    return {
      message: isSameEmail
        ? "A new verification OTP has been sent to your email."
        : "Email updated. A new verification OTP has been sent to your updated email.",
      requiresVerification: true,
      registrationToken: updatedToken,
      pendingExpiresInSeconds,
      otpExpiresInSeconds: otpData.expiresMinutes * 60,
      resendAfterSeconds: otpData.resendAfterSeconds,
      pendingUser: sanitizePending(pending),
    };
  }

  /**
   * Verify email OTP:
   * - Promotes the matching PendingRegistration into goodness_users (generating unique username).
   * - Also supports verifying legacy unverified accounts already stored in goodness_users.
   */
  async verifyEmail({ email, otp, registrationToken }, meta = {}) {
    const User = getUserModel();
    let pending = null;
    let targetEmail = email ? normalizeEmail(email) : "";

    if (registrationToken) {
      const payload = tokenService.verifyRegistrationToken(registrationToken);
      pending = await PendingRegistration.findOne({
        registrationId: payload.registrationId,
      }).select("+password");

      if (!pending || pending.expiresAt.getTime() <= Date.now()) {
        throw new AppError(
          "Your pending registration has expired. Please register again.",
          410,
          "REGISTRATION_EXPIRED"
        );
      }
      targetEmail = pending.email;
    }

    if (!targetEmail) {
      throw new AppError(
        "Email or registrationToken is required.",
        422,
        "EMAIL_REQUIRED"
      );
    }

    // Legacy compatibility: handle accounts already present in goodness_users
    const existingUser = await User.findOne({ email: targetEmail });
    if (existingUser) {
      if (existingUser.isEmailVerified) {
        if (pending) {
          await PendingRegistration.deleteOne({ registrationId: pending.registrationId }).catch(
            () => {}
          );
        }
        throw new AppError(
          "Email is already verified. You can log in directly.",
          400,
          "EMAIL_ALREADY_VERIFIED"
        );
      }

      await otpService.verifyOtp({
        email: targetEmail,
        purpose: OTP_PURPOSES.EMAIL_VERIFICATION,
        otp,
      });

      existingUser.isEmailVerified = true;
      existingUser.emailVerifiedAt = new Date();
      existingUser.lastLoginAt = new Date();
      await existingUser.save();

      const sanitized = await this.cacheUserSnapshot(existingUser);
      const tokens = await tokenService.issueAuthTokens(existingUser, meta);

      return {
        message: "Email verified successfully. Your account is now active.",
        user: sanitized,
        tokens,
      };
    }

    if (!pending) {
      pending = await PendingRegistration.findOne({ email: targetEmail })
        .sort({ createdAt: -1 })
        .select("+password");
    }

    if (!pending || pending.expiresAt.getTime() <= Date.now()) {
      throw new AppError(
        "Pending registration not found or expired. Please register again.",
        404,
        "REGISTRATION_NOT_FOUND"
      );
    }

    await otpService.verifyOtp({
      email: targetEmail,
      purpose: OTP_PURPOSES.EMAIL_VERIFICATION,
      otp,
    });

    // Race-condition guard before inserting into goodness_users
    const conflict = await User.findOne({
      $or: [{ email: pending.email }, { phoneno: pending.phoneno }],
    });
    if (conflict) {
      await PendingRegistration.deleteOne({ registrationId: pending.registrationId }).catch(
        () => {}
      );
      throw new AppError(
        conflict.email === pending.email
          ? "An account with this email already exists."
          : "An account with this phone number already exists.",
        409,
        conflict.email === pending.email ? "EMAIL_EXISTS" : "PHONE_EXISTS"
      );
    }

    const now = new Date();
    const maxUsernameRetries = 5;
    const triedUsernames = new Set();
    let user;

    for (let attempt = 0; attempt < maxUsernameRetries; attempt += 1) {
      const username = await generateUniqueUsername(User, pending.email, triedUsernames);
      triedUsernames.add(username);
      try {
        user = await User.create({
          name: pending.name,
          username,
          email: pending.email,
          phoneno: pending.phoneno,
          password: pending.password,
          role: ROLES.CUSTOMER,
          isEmailVerified: true,
          emailVerifiedAt: now,
          lastLoginAt: now,
          address: pending.address || "",
          sector: pending.sector || "",
          city: pending.city || "",
        });
        break;
      } catch (err) {
        const isDuplicate = Boolean(err && err.code === 11000);
        const isUsernameCollision = Boolean(
          isDuplicate &&
            (err.keyPattern?.username || err.keyValue?.username !== undefined)
        );

        if (isUsernameCollision && attempt < maxUsernameRetries - 1) {
          continue;
        }
        if (isUsernameCollision) {
          throw new AppError(
            "Could not finish creating your account right now. Please request a new OTP and try again.",
            503,
            "USERNAME_GENERATION_RETRY_EXHAUSTED"
          );
        }
        if (isDuplicate) {
          const isEmailCollision = Boolean(
            err.keyPattern?.email || err.keyValue?.email !== undefined
          );
          const isPhoneCollision = Boolean(
            err.keyPattern?.phoneno || err.keyValue?.phoneno !== undefined
          );
          throw new AppError(
            isEmailCollision
              ? "An account with this email already exists."
              : isPhoneCollision
              ? "An account with this phone number already exists."
              : "An account with these details already exists. Please log in or register again.",
            409,
            isEmailCollision
              ? "EMAIL_EXISTS"
              : isPhoneCollision
              ? "PHONE_EXISTS"
              : "DUPLICATE_ACCOUNT"
          );
        }
        throw err;
      }
    }

    // Remove the verified pending registration (and any abandoned duplicates with same email/phone)
    await PendingRegistration.deleteMany({
      $or: [{ email: pending.email }, { phoneno: pending.phoneno }],
    }).catch(() => {});

    const sanitized = await this.cacheUserSnapshot(user);
    const tokens = await tokenService.issueAuthTokens(user, meta);

    return {
      message: "Email verified successfully. Your account is now active.",
      user: sanitized,
      tokens,
    };
  }

  /**
   * Resend email verification OTP (subject to cooldown).
   */
  async resendVerificationOtp({ email, registrationToken }) {
    const User = getUserModel();
    let pending = null;
    let targetEmail = email ? normalizeEmail(email) : "";

    if (registrationToken) {
      const payload = tokenService.verifyRegistrationToken(registrationToken);
      pending = await PendingRegistration.findOne({
        registrationId: payload.registrationId,
      });
      if (!pending || pending.expiresAt.getTime() <= Date.now()) {
        throw new AppError(
          "Your pending registration has expired. Please register again.",
          410,
          "REGISTRATION_EXPIRED"
        );
      }
      targetEmail = pending.email;
    }

    if (!targetEmail) {
      throw new AppError(
        "Email or registrationToken is required.",
        422,
        "EMAIL_REQUIRED"
      );
    }

    if (!pending) {
      pending = await PendingRegistration.findOne({ email: targetEmail }).sort({
        createdAt: -1,
      });
    }

    if (pending && pending.expiresAt.getTime() > Date.now()) {
      // Extend pending registration window while the user is actively verifying
      pending.expiresAt = getPendingExpiryDate();
      await pending.save();

      const otpData = await otpService.createOtp({
        email: pending.email,
        userId: null,
        purpose: OTP_PURPOSES.EMAIL_VERIFICATION,
      });

      await emailService.sendVerificationOtp({
        to: pending.email,
        name: pending.name,
        otp: otpData.otp,
        expiresMinutes: otpData.expiresMinutes,
      });

      return {
        message: "A new verification OTP has been sent to your email.",
        otpExpiresInSeconds: otpData.expiresMinutes * 60,
        resendAfterSeconds: otpData.resendAfterSeconds,
      };
    }

    // Legacy compatibility: check goodness_users for unverified accounts
    const user = await User.findOne({ email: targetEmail });
    if (!user) {
      // Generic message to prevent email enumeration
      return {
        message: "If an unverified registration exists for this email, a new OTP has been sent.",
      };
    }

    if (user.isEmailVerified) {
      throw new AppError(
        "This email is already verified. Please log in.",
        400,
        "EMAIL_ALREADY_VERIFIED"
      );
    }

    const otpData = await otpService.createOtp({
      email: targetEmail,
      userId: user._id,
      purpose: OTP_PURPOSES.EMAIL_VERIFICATION,
    });

    await emailService.sendVerificationOtp({
      to: targetEmail,
      name: user.name,
      otp: otpData.otp,
      expiresMinutes: otpData.expiresMinutes,
    });

    return {
      message: "A new verification OTP has been sent to your email.",
      otpExpiresInSeconds: otpData.expiresMinutes * 60,
      resendAfterSeconds: otpData.resendAfterSeconds,
    };
  }

  /**
   * Login via email, username, or phone number + password.
   */
  async login({ identifier, email, username, phoneno, password }, meta = {}) {
    const User = getUserModel();
    const rawIdentifier = identifier || email || username || phoneno;
    const query = buildIdentifierQuery(rawIdentifier);

    const user = await User.findOne(query).select("+password");
    if (!user) {
      // If inside the pending-registration TTL window, ONLY disclose after password matches
      const trimmedId = String(rawIdentifier || "").trim();
      const pendingQuery = isEmail(trimmedId)
        ? { email: normalizeEmail(trimmedId) }
        : isPhone(trimmedId)
        ? { phoneno: normalizePhone(trimmedId) }
        : null;

      if (pendingQuery) {
        const pending = await PendingRegistration.findOne(pendingQuery)
          .sort({ createdAt: -1 })
          .select("+password");
        if (pending && pending.expiresAt.getTime() > Date.now()) {
          const matchesPendingPassword = await bcrypt.compare(password, pending.password);
          if (matchesPendingPassword) {
            const { registrationToken } = tokenService.signRegistrationToken({
              registrationId: pending.registrationId,
              email: pending.email,
            });
            throw new AppError(
              "Your registration is pending email verification. Please verify the OTP sent to your email or update your email address.",
              403,
              "EMAIL_NOT_VERIFIED",
              {
                requiresVerification: true,
                email: pending.email,
                registrationToken,
              }
            );
          }
        }
      }

      throw new AppError("Invalid credentials.", 401, "INVALID_CREDENTIALS");
    }

    if (user.isActive === false) {
      throw new AppError(
        "Your account has been suspended. Please contact support.",
        403,
        "ACCOUNT_DISABLED"
      );
    }

    if (user.isLocked()) {
      const retryAfterSeconds = Math.max(
        1,
        Math.ceil((user.lockUntil.getTime() - Date.now()) / 1000)
      );
      throw new AppError(
        `Account is temporarily locked due to too many failed attempts. Try again in ${Math.ceil(
          retryAfterSeconds / 60
        )} minute(s).`,
        423,
        "ACCOUNT_LOCKED",
        { retryAfterSeconds }
      );
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      const nextAttempts = (user.failedLoginAttempts || 0) + 1;
      if (nextAttempts >= authConfig.security.maxFailedLoginAttempts) {
        user.failedLoginAttempts = 0;
        user.lockUntil = new Date(
          Date.now() + authConfig.security.loginLockMinutes * 60 * 1000
        );
      } else {
        user.failedLoginAttempts = nextAttempts;
      }
      await user.save();
      throw new AppError("Invalid credentials.", 401, "INVALID_CREDENTIALS");
    }

    if (!user.isEmailVerified) {
      throw new AppError(
        "Please verify your email address with the OTP before logging in.",
        403,
        "EMAIL_NOT_VERIFIED",
        { requiresVerification: true, email: user.email }
      );
    }

    user.failedLoginAttempts = 0;
    user.lockUntil = null;
    user.lastLoginAt = new Date();
    await user.save();

    const sanitized = await this.cacheUserSnapshot(user);
    const tokens = await tokenService.issueAuthTokens(user, meta);

    return {
      message: "Login successful.",
      user: sanitized,
      tokens,
    };
  }

  /**
   * Rotate refresh token and issue new access + refresh token pair.
   */
  async refreshTokens(rawRefreshToken, meta = {}) {
    if (!rawRefreshToken) {
      throw new AppError("Refresh token is required.", 401, "REFRESH_TOKEN_MISSING");
    }

    const payload = tokenService.verifyRefreshTokenJwt(rawRefreshToken);
    const User = getUserModel();
    const user = await User.findById(payload._id);

    if (!user || user.isActive === false) {
      throw new AppError("Account not found or inactive.", 401, "UNAUTHORIZED");
    }

    if ((user.tokenVersion || 0) !== (payload.tokenVersion || 0)) {
      throw new AppError(
        "Session has been invalidated. Please log in again.",
        401,
        "SESSION_INVALIDATED"
      );
    }

    const tokens = await tokenService.rotateRefreshToken(rawRefreshToken, user, meta);
    const sanitized = await this.cacheUserSnapshot(user);

    return {
      user: sanitized,
      tokens,
    };
  }

  /**
   * Logout current session: revoke refresh token and blacklist access token JTI.
   */
  async logout({ accessPayload, rawRefreshToken }) {
    if (rawRefreshToken) {
      await tokenService.revokeRefreshToken(rawRefreshToken);
    }
    if (accessPayload?.jti) {
      await tokenService.blacklistAccessToken(accessPayload);
    }
    return { message: "Logged out successfully." };
  }

  /**
   * Logout from every device by incrementing tokenVersion and clearing refresh tokens.
   */
  async logoutAll(userId, accessPayload) {
    const User = getUserModel();
    await User.findByIdAndUpdate(userId, { $inc: { tokenVersion: 1 } });
    await tokenService.revokeAllUserRefreshTokens(userId);
    if (accessPayload?.jti) {
      await tokenService.blacklistAccessToken(accessPayload);
    }
    await this.invalidateUserCache(userId);
    return { message: "Logged out from all devices successfully." };
  }

  /**
   * Return current authenticated user profile (served via cache-aside).
   */
  async getMe(userId) {
    const { snapshot, cacheHit } = await this.getCachedUserById(userId);
    if (!snapshot) {
      throw new AppError("User not found.", 404, "USER_NOT_FOUND");
    }
    return { user: snapshot.user, cacheHit };
  }

  /**
   * Check whether a username is valid and available (for profile editor).
   */
  async checkUsernameAvailability(username, currentUserId = null) {
    const check = validateUsernameFormat(username);
    if (!check.valid) {
      return { available: false, username: normalizeUsername(username), reason: check.error };
    }

    const User = getUserModel();
    const filter = { username: check.value };
    if (currentUserId) {
      filter._id = { $ne: currentUserId };
    }

    const existing = await User.exists(filter);
    return {
      available: !existing,
      username: check.value,
      reason: existing ? "Username is already taken." : null,
    };
  }

  /**
   * Edit the user's username inside the profile menu.
   */
  async updateUsername(userId, newUsername) {
    const check = validateUsernameFormat(newUsername);
    if (!check.valid) {
      throw new AppError(check.error, 422, "INVALID_USERNAME");
    }

    const User = getUserModel();
    const taken = await User.exists({
      username: check.value,
      _id: { $ne: userId },
    });
    if (taken) {
      throw new AppError("This username is already taken.", 409, "USERNAME_TAKEN");
    }

    const user = await User.findByIdAndUpdate(
      userId,
      { $set: { username: check.value } },
      { new: true, runValidators: true }
    );
    if (!user) {
      throw new AppError("User not found.", 404, "USER_NOT_FOUND");
    }

    const sanitized = await this.cacheUserSnapshot(user);
    const access = tokenService.signAccessToken(user);

    return {
      message: "Username updated successfully.",
      user: sanitized,
      accessToken: access.token,
      accessTokenExpiresIn: access.expiresInSeconds,
    };
  }

  /**
   * Update safe basic profile fields (cannot mutate role, verification, or approval state).
   */
  async updateProfile(userId, updates = {}) {
    const allowedFields = ["name", "address", "sector", "city", "pic"];
    const $set = {};

    for (const field of allowedFields) {
      if (updates[field] !== undefined) {
        $set[field] = String(updates[field]).trim();
      }
    }

    if (Object.keys($set).length === 0) {
      throw new AppError("No valid profile fields provided.", 422, "NO_UPDATES");
    }

    const User = getUserModel();
    const user = await User.findByIdAndUpdate(
      userId,
      { $set },
      { new: true, runValidators: true }
    );

    if (!user) {
      throw new AppError("User not found.", 404, "USER_NOT_FOUND");
    }

    const sanitized = await this.cacheUserSnapshot(user);
    return {
      message: "Profile updated successfully.",
      user: sanitized,
    };
  }

  /**
   * Initiate forgot-password flow by sending an OTP to the account's registered email.
   * Always returns a generic success message to avoid account enumeration.
   */
  async forgotPassword({ identifier, email }) {
    const rawIdentifier = identifier || email;
    const query = buildIdentifierQuery(rawIdentifier);
    const User = getUserModel();

    const user = await User.findOne(query);
    if (!user || user.isActive === false) {
      return {
        message:
          "If an account matching those details exists, a password reset OTP has been sent to its registered email.",
      };
    }

    const otpData = await otpService.createOtp({
      email: user.email,
      userId: user._id,
      purpose: OTP_PURPOSES.PASSWORD_RESET,
    });

    await emailService.sendPasswordResetOtp({
      to: user.email,
      name: user.name,
      otp: otpData.otp,
      expiresMinutes: otpData.expiresMinutes,
    });

    return {
      message:
        "If an account matching those details exists, a password reset OTP has been sent to its registered email.",
      otpExpiresInSeconds: otpData.expiresMinutes * 60,
      resendAfterSeconds: otpData.resendAfterSeconds,
    };
  }

  /**
   * Step 2 of forgot-password (optional two-step flow):
   * verify reset OTP and exchange it for a short-lived single-use resetToken.
   */
  async verifyResetOtp({ email, otp }) {
    const User = getUserModel();
    const normalizedEmail = normalizeEmail(email);

    const user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      throw new AppError("Invalid OTP or email.", 400, "OTP_INVALID");
    }

    await otpService.verifyOtp({
      email: normalizedEmail,
      purpose: OTP_PURPOSES.PASSWORD_RESET,
      otp,
    });

    const { resetToken, expiresInSeconds } = tokenService.signPasswordResetToken(user);
    user.resetToken = hashToken(resetToken);
    user.expireToken = new Date(Date.now() + expiresInSeconds * 1000);
    await user.save();

    return {
      message: "OTP verified. You may now reset your password.",
      resetToken,
      expiresInSeconds,
    };
  }

  /**
   * Reset password using either:
   *  - { resetToken, newPassword } (after calling /verify-reset-otp), OR
   *  - { email, otp, newPassword } (direct single-step reset)
   */
  async resetPassword({ email, otp, resetToken, newPassword }) {
    const User = getUserModel();
    let user;

    if (resetToken) {
      const payload = tokenService.verifyPasswordResetToken(resetToken);
      user = await User.findById(payload._id).select("+password +resetToken +expireToken");
      if (!user) {
        throw new AppError("Invalid password reset token.", 400, "INVALID_RESET_TOKEN");
      }

      const tokenHash = hashToken(resetToken);
      if (
        !user.resetToken ||
        user.resetToken !== tokenHash ||
        !user.expireToken ||
        user.expireToken.getTime() <= Date.now()
      ) {
        throw new AppError(
          "Password reset token has already been used or expired.",
          400,
          "RESET_TOKEN_EXPIRED"
        );
      }
    } else if (email && otp) {
      const normalizedEmail = normalizeEmail(email);
      user = await User.findOne({ email: normalizedEmail }).select(
        "+password +resetToken +expireToken"
      );
      if (!user) {
        throw new AppError("Invalid OTP or email.", 400, "OTP_INVALID");
      }

      await otpService.verifyOtp({
        email: normalizedEmail,
        purpose: OTP_PURPOSES.PASSWORD_RESET,
        otp,
      });
    } else {
      throw new AppError(
        "Provide either resetToken or both email and otp to reset your password.",
        422,
        "RESET_PROOF_REQUIRED"
      );
    }

    const hashedPassword = await bcrypt.hash(
      newPassword,
      authConfig.security.bcryptSaltRounds
    );

    user.password = hashedPassword;
    user.resetToken = undefined;
    user.expireToken = undefined;
    user.failedLoginAttempts = 0;
    user.lockUntil = null;
    user.tokenVersion = (user.tokenVersion || 0) + 1;
    // Proving mailbox control via OTP also confirms email ownership
    if (!user.isEmailVerified) {
      user.isEmailVerified = true;
      user.emailVerifiedAt = new Date();
    }
    await user.save();

    await tokenService.revokeAllUserRefreshTokens(user._id);
    await otpService.clearOtps({ email: user.email, purpose: OTP_PURPOSES.PASSWORD_RESET });
    await this.invalidateUserCache(user._id);

    return {
      message: "Password reset successful. Please log in with your new password.",
    };
  }

  /**
   * Change password while logged in, rotating all existing sessions.
   */
  async changePassword(userId, { currentPassword, newPassword }, meta = {}) {
    const User = getUserModel();
    const user = await User.findById(userId).select("+password");
    if (!user) {
      throw new AppError("User not found.", 404, "USER_NOT_FOUND");
    }

    const matches = await bcrypt.compare(currentPassword, user.password);
    if (!matches) {
      throw new AppError("Current password is incorrect.", 400, "INVALID_CURRENT_PASSWORD");
    }

    if (currentPassword === newPassword) {
      throw new AppError(
        "New password must be different from your current password.",
        422,
        "PASSWORD_UNCHANGED"
      );
    }

    user.password = await bcrypt.hash(newPassword, authConfig.security.bcryptSaltRounds);
    user.tokenVersion = (user.tokenVersion || 0) + 1;
    await user.save();

    await tokenService.revokeAllUserRefreshTokens(user._id);
    await this.invalidateUserCache(user._id);

    const sanitized = await this.cacheUserSnapshot(user);
    const tokens = await tokenService.issueAuthTokens(user, meta);

    return {
      message: "Password changed successfully.",
      user: sanitized,
      tokens,
    };
  }

  getCacheStats() {
    return cacheService.stats();
  }
}

module.exports = {
  AuthService,
  authService: new AuthService(),
};
