const authConfig = require("../config/env");

/**
 * In-memory LRU + TTL cache with atomic-style counters and prefix invalidation.
 * Designed behind a simple async interface so a Redis driver can be swapped in
 * without changing any callers.
 */
class CacheService {
  constructor(options = {}) {
    this.defaultTtlMs = (options.defaultTtlSeconds || authConfig.cache.defaultTtlSeconds) * 1000;
    this.maxEntries = options.maxEntries || authConfig.cache.maxEntries;
    this.store = new Map();
    this.metrics = {
      hits: 0,
      misses: 0,
      sets: 0,
      deletes: 0,
      evictions: 0,
    };

    // Sweep expired keys every 60 seconds without keeping the process alive
    this.cleanupTimer = setInterval(() => this.pruneExpired(), 60 * 1000);
    if (typeof this.cleanupTimer.unref === "function") {
      this.cleanupTimer.unref();
    }
  }

  _isExpired(entry) {
    return entry.expiresAt !== null && Date.now() >= entry.expiresAt;
  }

  _touch(key, entry) {
    // Re-insert to maintain LRU order in Map
    this.store.delete(key);
    this.store.set(key, entry);
  }

  _evictIfNeeded() {
    while (this.store.size >= this.maxEntries) {
      const oldestKey = this.store.keys().next().value;
      if (oldestKey === undefined) break;
      this.store.delete(oldestKey);
      this.metrics.evictions += 1;
    }
  }

  pruneExpired() {
    const now = Date.now();
    for (const [key, entry] of this.store.entries()) {
      if (entry.expiresAt !== null && now >= entry.expiresAt) {
        this.store.delete(key);
        this.metrics.evictions += 1;
      }
    }
  }

  async get(key) {
    const entry = this.store.get(key);
    if (!entry) {
      this.metrics.misses += 1;
      return null;
    }
    if (this._isExpired(entry)) {
      this.store.delete(key);
      this.metrics.misses += 1;
      return null;
    }
    this._touch(key, entry);
    this.metrics.hits += 1;
    return entry.value;
  }

  async set(key, value, ttlSeconds = null) {
    if (this.store.has(key)) {
      this.store.delete(key);
    } else {
      this._evictIfNeeded();
    }
    const ttlMs =
      ttlSeconds === null || ttlSeconds === undefined
        ? this.defaultTtlMs
        : Math.max(1, ttlSeconds) * 1000;

    this.store.set(key, {
      value,
      expiresAt: Date.now() + ttlMs,
    });
    this.metrics.sets += 1;
    return true;
  }

  async del(key) {
    const deleted = this.store.delete(key);
    if (deleted) this.metrics.deletes += 1;
    return deleted;
  }

  async delByPrefix(prefix) {
    let count = 0;
    for (const key of this.store.keys()) {
      if (key.startsWith(prefix)) {
        this.store.delete(key);
        count += 1;
      }
    }
    this.metrics.deletes += count;
    return count;
  }

  async exists(key) {
    const val = await this.get(key);
    return val !== null;
  }

  async ttl(key) {
    const entry = this.store.get(key);
    if (!entry) return -2;
    if (this._isExpired(entry)) {
      this.store.delete(key);
      return -2;
    }
    return Math.max(0, Math.ceil((entry.expiresAt - Date.now()) / 1000));
  }

  /**
   * Increment a counter key with fixed-window TTL set on creation.
   * Returns { count, ttlSeconds }.
   */
  async incr(key, windowSeconds) {
    const existing = this.store.get(key);
    const now = Date.now();
    if (!existing || this._isExpired(existing)) {
      this._evictIfNeeded();
      const expiresAt = now + Math.max(1, windowSeconds) * 1000;
      this.store.set(key, { value: 1, expiresAt });
      this.metrics.sets += 1;
      return { count: 1, ttlSeconds: Math.max(1, windowSeconds) };
    }

    const nextCount = Number(existing.value || 0) + 1;
    existing.value = nextCount;
    this._touch(key, existing);
    const ttlSeconds = Math.max(1, Math.ceil((existing.expiresAt - now) / 1000));
    return { count: nextCount, ttlSeconds };
  }

  async clear() {
    this.store.clear();
  }

  stats() {
    return {
      driver: "memory-lru",
      entries: this.store.size,
      maxEntries: this.maxEntries,
      ...this.metrics,
    };
  }
}

const cacheKeys = {
  user: (userId) => `auth:user:${userId}`,
  blacklist: (jti) => `auth:blacklist:${jti}`,
  otpCooldown: (purpose, email) => `auth:otp:cooldown:${purpose}:${email}`,
  rateLimit: (scope, key) => `auth:rl:${scope}:${key}`,
};

const cacheService = new CacheService();

module.exports = {
  CacheService,
  cacheService,
  cacheKeys,
};
