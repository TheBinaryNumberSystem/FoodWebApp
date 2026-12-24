const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const AuthRefreshToken = require("../models/RefreshToken");
const authConfig = require("../config/env");
const { cacheService, cacheKeys } = require("./cache.service");
const { AppError } = require("../utils/AppError");

function hashToken(token) {
  return crypto
    .createHash("sha256")
    .update(String(token))
    .digest("hex");
}

function parseDurationToSeconds(duration, fallbackSeconds) {
  if (typeof duration === "number" && Number.isFinite(duration)) {
    return duration;
  }
  const match = String(duration || "").trim().match(/^(\d+)([smhd])$/i);
  if (!match) return fallbackSeconds;
  const amount = Number.parseInt(match[1], 10);
  const unit = match[2].toLowerCase();
  const multipliers = { s: 1, m: 60, h: 3600, d: 86400 };
  return amount * (multipliers[unit] || 1);
}

class TokenService {
  signAccessToken(user) {
    const jti = crypto.randomUUID();
    const payload = {
      _id: String(user._id),
      role: user.role,
      username: user.username,
      tokenVersion: user.tokenVersion || 0,
      type: "access",
      jti,
    };

    const token = jwt.sign(payload, authConfig.jwt.accessSecret, {
      expiresIn: authConfig.jwt.accessExpiresIn,
      issuer: authConfig.jwt.issuer,
      audience: authConfig.jwt.audience,
    });

    const expiresInSeconds = parseDurationToSeconds(authConfig.jwt.accessExpiresIn, 900);
    return { token, jti, expiresInSeconds };
  }

  async issueRefreshToken(user, { userAgent = "", ip = "", familyId = null } = {}) {
    const jti = crypto.randomUUID();
    const tokenFamilyId = familyId || crypto.randomUUID();
    const payload = {
      _id: String(user._id),
      role: user.role,
      tokenVersion: user.tokenVersion || 0,
      type: "refresh",
      jti,
      familyId: tokenFamilyId,
    };

    const token = jwt.sign(payload, authConfig.jwt.refreshSecret, {
      expiresIn: authConfig.jwt.refreshExpiresIn,
      issuer: authConfig.jwt.issuer,
      audience: authConfig.jwt.audience,
    });

    const expiresInSeconds = parseDurationToSeconds(
      authConfig.jwt.refreshExpiresIn,
      7 * 86400
    );
    const expiresAt = new Date(Date.now() + expiresInSeconds * 1000);

    await AuthRefreshToken.create({
      userId: user._id,
      jti,
      familyId: tokenFamilyId,
      tokenHash: hashToken(token),
      userAgent: String(userAgent || "").slice(0, 300),
      ip: String(ip || "").slice(0, 64),
      expiresAt,
    });

    return { token, jti, familyId: tokenFamilyId, expiresAt, expiresInSeconds };
  }

  async issueAuthTokens(user, meta = {}) {
    const access = this.signAccessToken(user);
    const refresh = await this.issueRefreshToken(user, meta);
    return {
      accessToken: access.token,
      accessTokenExpiresIn: access.expiresInSeconds,
      refreshToken: refresh.token,
      refreshTokenExpiresIn: refresh.expiresInSeconds,
      refreshExpiresAt: refresh.expiresAt,
    };
  }

  verifyAccessToken(token) {
    try {
      const payload = jwt.verify(token, authConfig.jwt.accessSecret, {
        issuer: authConfig.jwt.issuer,
        audience: authConfig.jwt.audience,
      });
      if (payload.type && payload.type !== "access") {
        throw new AppError("Invalid token type.", 401, "INVALID_TOKEN");
      }
      return payload;
    } catch (err) {
      if (err instanceof AppError) throw err;
      if (err.name === "TokenExpiredError") {
        throw new AppError("Access token expired.", 401, "TOKEN_EXPIRED");
      }
      throw new AppError("Invalid access token.", 401, "INVALID_TOKEN");
    }
  }

  verifyRefreshTokenJwt(token) {
    try {
      const payload = jwt.verify(token, authConfig.jwt.refreshSecret, {
        issuer: authConfig.jwt.issuer,
        audience: authConfig.jwt.audience,
      });
      if (payload.type !== "refresh") {
        throw new AppError("Invalid refresh token.", 401, "INVALID_REFRESH_TOKEN");
      }
      return payload;
    } catch (err) {
      if (err instanceof AppError) throw err;
      if (err.name === "TokenExpiredError") {
        throw new AppError(
          "Refresh token expired. Please log in again.",
          401,
          "REFRESH_TOKEN_EXPIRED"
        );
      }
      throw new AppError("Invalid refresh token.", 401, "INVALID_REFRESH_TOKEN");
    }
  }

  /**
   * Rotate a refresh token with reuse detection. If an already-revoked token is replayed,
   * revoke the entire token family immediately.
   */
  async rotateRefreshToken(rawToken, user, meta = {}) {
    const payload = this.verifyRefreshTokenJwt(rawToken);
    const tokenHash = hashToken(rawToken);

    const stored = await AuthRefreshToken.findOne({ tokenHash });
    if (!stored) {
      // Possible token reuse after revocation/deletion
      await AuthRefreshToken.updateMany(
        { familyId: payload.familyId, revokedAt: null },
        { $set: { revokedAt: new Date() } }
      );
      throw new AppError(
        "Refresh token is invalid or has been revoked.",
        401,
        "REFRESH_TOKEN_REVOKED"
      );
    }

    if (stored.revokedAt) {
      // Token reuse detected — compromise protection: revoke entire family
      await AuthRefreshToken.updateMany(
        { familyId: stored.familyId, revokedAt: null },
        { $set: { revokedAt: new Date() } }
      );
      throw new AppError(
        "Refresh token reuse detected. Please log in again.",
        401,
        "REFRESH_TOKEN_REUSED"
      );
    }

    if (stored.expiresAt.getTime() <= Date.now()) {
      stored.revokedAt = new Date();
      await stored.save();
      throw new AppError(
        "Refresh token expired. Please log in again.",
        401,
        "REFRESH_TOKEN_EXPIRED"
      );
    }

    const nextAccess = this.signAccessToken(user);
    const nextRefresh = await this.issueRefreshToken(user, {
      ...meta,
      familyId: stored.familyId,
    });

    stored.revokedAt = new Date();
    stored.replacedByJti = nextRefresh.jti;
    await stored.save();

    return {
      accessToken: nextAccess.token,
      accessTokenExpiresIn: nextAccess.expiresInSeconds,
      refreshToken: nextRefresh.token,
      refreshTokenExpiresIn: nextRefresh.expiresInSeconds,
      refreshExpiresAt: nextRefresh.expiresAt,
    };
  }

  async revokeRefreshToken(rawToken) {
    if (!rawToken) return;
    const tokenHash = hashToken(rawToken);
    await AuthRefreshToken.updateOne(
      { tokenHash, revokedAt: null },
      { $set: { revokedAt: new Date() } }
    );
  }

  async revokeAllUserRefreshTokens(userId) {
    await AuthRefreshToken.updateMany(
      { userId, revokedAt: null },
      { $set: { revokedAt: new Date() } }
    );
  }

  async blacklistAccessToken(accessTokenPayload) {
    if (!accessTokenPayload?.jti) return;
    const nowSec = Math.floor(Date.now() / 1000);
    const remainingSec = accessTokenPayload.exp
      ? Math.max(1, accessTokenPayload.exp - nowSec)
      : parseDurationToSeconds(authConfig.jwt.accessExpiresIn, 900);

    await cacheService.set(cacheKeys.blacklist(accessTokenPayload.jti), true, remainingSec);
  }

  async isAccessTokenBlacklisted(jti) {
    if (!jti) return false;
    return cacheService.exists(cacheKeys.blacklist(jti));
  }

  signPasswordResetToken(user) {
    const jti = crypto.randomUUID();
    const expiresIn = `${authConfig.otp.resetTokenExpiresMinutes}m`;
    const token = jwt.sign(
      {
        _id: String(user._id),
        email: user.email,
        tokenVersion: user.tokenVersion || 0,
        type: "password_reset",
        jti,
      },
      authConfig.otp.secret,
      {
        expiresIn,
        issuer: authConfig.jwt.issuer,
        audience: authConfig.jwt.audience,
      }
    );

    return {
      resetToken: token,
      jti,
      expiresInSeconds: authConfig.otp.resetTokenExpiresMinutes * 60,
    };
  }

  verifyPasswordResetToken(token) {
    try {
      const payload = jwt.verify(token, authConfig.otp.secret, {
        issuer: authConfig.jwt.issuer,
        audience: authConfig.jwt.audience,
      });
      if (payload.type !== "password_reset") {
        throw new AppError("Invalid password reset token.", 400, "INVALID_RESET_TOKEN");
      }
      return payload;
    } catch (err) {
      if (err instanceof AppError) throw err;
      if (err.name === "TokenExpiredError") {
        throw new AppError(
          "Password reset token has expired. Please request a new OTP.",
          400,
          "RESET_TOKEN_EXPIRED"
        );
      }
      throw new AppError("Invalid password reset token.", 400, "INVALID_RESET_TOKEN");
    }
  }

  signRegistrationToken({ registrationId, email }) {
    const expiresInSeconds = authConfig.otp.pendingRegistrationExpiresMinutes * 60;
    const token = jwt.sign(
      {
        registrationId,
        email,
        type: "pending_registration",
      },
      authConfig.otp.secret,
      {
        expiresIn: `${authConfig.otp.pendingRegistrationExpiresMinutes}m`,
        issuer: authConfig.jwt.issuer,
        audience: authConfig.jwt.audience,
      }
    );

    return {
      registrationToken: token,
      expiresInSeconds,
    };
  }

  verifyRegistrationToken(token) {
    try {
      const payload = jwt.verify(token, authConfig.otp.secret, {
        issuer: authConfig.jwt.issuer,
        audience: authConfig.jwt.audience,
      });
      if (payload.type !== "pending_registration" || !payload.registrationId) {
        throw new AppError("Invalid registration token.", 401, "INVALID_REGISTRATION_TOKEN");
      }
      return payload;
    } catch (err) {
      if (err instanceof AppError) throw err;
      if (err.name === "TokenExpiredError") {
        throw new AppError(
          "Your pending registration has expired. Please register again.",
          410,
          "REGISTRATION_EXPIRED"
        );
      }
      throw new AppError("Invalid registration token.", 401, "INVALID_REGISTRATION_TOKEN");
    }
  }
}

module.exports = {
  TokenService,
  tokenService: new TokenService(),
  hashToken,
};
