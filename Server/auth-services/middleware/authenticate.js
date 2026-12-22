const { tokenService } = require("../services/token.service");
const { authService } = require("../services/auth.service");
const { AppError } = require("../utils/AppError");

function extractBearerToken(req) {
  const header = req.headers.authorization || "";
  if (!header) return null;
  if (header.startsWith("Bearer ")) {
    return header.slice(7).trim();
  }
  return null;
}

/**
 * Verifies the JWT access token, checks the revocation blacklist cache,
 * resolves the user profile through the cache-aside layer, and verifies tokenVersion.
 */
async function authenticate(req, res, next) {
  try {
    const token = extractBearerToken(req);
    if (!token) {
      return next(new AppError("Authentication required. Please log in.", 401, "UNAUTHORIZED"));
    }

    const payload = tokenService.verifyAccessToken(token);

    if (await tokenService.isAccessTokenBlacklisted(payload.jti)) {
      return next(
        new AppError("Token has been revoked. Please log in again.", 401, "TOKEN_REVOKED")
      );
    }

    const { snapshot, cacheHit } = await authService.getCachedUserById(payload._id);
    if (!snapshot || !snapshot.user) {
      return next(new AppError("Authentication required. User not found.", 401, "UNAUTHORIZED"));
    }

    if (snapshot.user.isActive === false) {
      return next(new AppError("Account has been suspended.", 403, "ACCOUNT_DISABLED"));
    }

    if ((snapshot.tokenVersion || 0) !== (payload.tokenVersion || 0)) {
      return next(
        new AppError("Session expired. Please log in again.", 401, "SESSION_INVALIDATED")
      );
    }

    req.user = snapshot.user;
    req.auth = payload;
    req.cacheHit = cacheHit;
    res.set("X-Cache", cacheHit ? "HIT" : "MISS");
    return next();
  } catch (err) {
    return next(err);
  }
}

module.exports = { authenticate, extractBearerToken };
