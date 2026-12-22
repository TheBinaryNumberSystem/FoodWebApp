const { cacheService, cacheKeys } = require("../services/cache.service");

/**
 * Cache-backed fixed-window rate limiter middleware.
 * Sets standard RateLimit-* headers and fails gracefully if cache errors.
 */
function createRateLimiter({
  scope,
  windowSeconds = 60,
  max = 10,
  keyGenerator = (req) => req.ip || req.socket?.remoteAddress || "unknown",
  message = "Too many requests. Please try again later.",
}) {
  return async (req, res, next) => {
    try {
      const id = String(keyGenerator(req) || "unknown").toLowerCase().slice(0, 120);
      const key = cacheKeys.rateLimit(scope, id);
      const { count, ttlSeconds } = await cacheService.incr(key, windowSeconds);
      const remaining = Math.max(0, max - count);

      res.set("X-RateLimit-Limit", String(max));
      res.set("X-RateLimit-Remaining", String(remaining));
      res.set("X-RateLimit-Reset", String(ttlSeconds));

      if (count > max) {
        res.set("Retry-After", String(ttlSeconds));
        return res.status(429).json({
          success: false,
          code: "RATE_LIMIT_EXCEEDED",
          error: message,
          retryAfterSeconds: ttlSeconds,
        });
      }

      return next();
    } catch (err) {
      // Never lock out users because of a transient rate-limit cache error
      console.error(`Rate limiter error (${scope}):`, err.message);
      return next();
    }
  };
}

module.exports = { createRateLimiter };
