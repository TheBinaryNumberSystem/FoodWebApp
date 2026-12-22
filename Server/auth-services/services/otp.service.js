const crypto = require("crypto");
const AuthOtp = require("../models/Otp");
const authConfig = require("../config/env");
const { cacheService, cacheKeys } = require("./cache.service");
const { AppError } = require("../utils/AppError");
const { normalizeEmail } = require("../utils/username");

class OtpService {
  _generateNumericOtp(length = authConfig.otp.length) {
    const min = 10 ** (length - 1);
    const max = 10 ** length;
    return String(crypto.randomInt(min, max));
  }

  _hashOtp(email, purpose, otp) {
    const normalized = normalizeEmail(email);
    return crypto
      .createHmac("sha256", authConfig.otp.secret)
      .update(`${purpose}:${normalized}:${String(otp).trim()}`)
      .digest("hex");
  }

  _safeCompare(a, b) {
    const bufA = Buffer.from(String(a), "hex");
    const bufB = Buffer.from(String(b), "hex");
    if (bufA.length !== bufB.length) return false;
    return crypto.timingSafeEqual(bufA, bufB);
  }

  async _enforceCooldown(email, purpose) {
    const cooldownKey = cacheKeys.otpCooldown(purpose, email);
    const ttl = await cacheService.ttl(cooldownKey);
    if (ttl > 0) {
      throw new AppError(
        `Please wait ${ttl} seconds before requesting another OTP.`,
        429,
        "OTP_COOLDOWN",
        { retryAfterSeconds: ttl }
      );
    }
  }

  /**
   * Create and store a new hashed OTP, invalidating any prior active OTP
   * for the same email and purpose.
   */
  async createOtp({ email, userId = null, purpose, skipCooldown = false }) {
    const normalizedEmail = normalizeEmail(email);

    if (!skipCooldown) {
      await this._enforceCooldown(normalizedEmail, purpose);
    }

    // Invalidate previous unused OTPs for this email + purpose
    await AuthOtp.deleteMany({ email: normalizedEmail, purpose, usedAt: null });

    const otp = this._generateNumericOtp(authConfig.otp.length);
    const otpHash = this._hashOtp(normalizedEmail, purpose, otp);
    const expiresMinutes = authConfig.otp.expiresMinutes;
    const expiresAt = new Date(Date.now() + expiresMinutes * 60 * 1000);

    await AuthOtp.create({
      email: normalizedEmail,
      userId,
      purpose,
      otpHash,
      attempts: 0,
      maxAttempts: authConfig.otp.maxAttempts,
      expiresAt,
    });

    await cacheService.set(
      cacheKeys.otpCooldown(purpose, normalizedEmail),
      true,
      authConfig.otp.resendCooldownSeconds
    );

    return {
      otp,
      expiresAt,
      expiresMinutes,
      resendAfterSeconds: authConfig.otp.resendCooldownSeconds,
    };
  }

  /**
   * Verify a submitted OTP. Consumes the OTP on success and enforces max attempts.
   */
  async verifyOtp({ email, purpose, otp }) {
    const normalizedEmail = normalizeEmail(email);
    const record = await AuthOtp.findOne({
      email: normalizedEmail,
      purpose,
      usedAt: null,
    }).sort({ createdAt: -1 });

    if (!record) {
      throw new AppError(
        "OTP not found or already used. Please request a new code.",
        400,
        "OTP_INVALID"
      );
    }

    if (record.expiresAt.getTime() <= Date.now()) {
      await AuthOtp.deleteOne({ _id: record._id });
      throw new AppError(
        "OTP has expired. Please request a new code.",
        400,
        "OTP_EXPIRED"
      );
    }

    if (record.attempts >= record.maxAttempts) {
      await AuthOtp.deleteOne({ _id: record._id });
      throw new AppError(
        "Maximum OTP attempts exceeded. Please request a new code.",
        429,
        "OTP_MAX_ATTEMPTS"
      );
    }

    const candidateHash = this._hashOtp(normalizedEmail, purpose, otp);
    const isMatch = this._safeCompare(record.otpHash, candidateHash);

    if (!isMatch) {
      record.attempts += 1;
      const remaining = Math.max(0, record.maxAttempts - record.attempts);
      if (remaining === 0) {
        await AuthOtp.deleteOne({ _id: record._id });
        throw new AppError(
          "Maximum OTP attempts exceeded. Please request a new code.",
          429,
          "OTP_MAX_ATTEMPTS"
        );
      }
      await record.save();
      throw new AppError(
        `Invalid OTP. ${remaining} attempt(s) remaining.`,
        400,
        "OTP_INVALID",
        { remainingAttempts: remaining }
      );
    }

    // Consume OTP on success and clear cooldown for cleanliness
    await AuthOtp.deleteOne({ _id: record._id });
    await cacheService.del(cacheKeys.otpCooldown(purpose, normalizedEmail));

    return { verified: true, userId: record.userId };
  }

  async clearOtps({ email, purpose }) {
    const normalizedEmail = normalizeEmail(email);
    const filter = { email: normalizedEmail };
    if (purpose) filter.purpose = purpose;
    await AuthOtp.deleteMany(filter);
  }
}

module.exports = {
  OtpService,
  otpService: new OtpService(),
};
