const { authenticate } = require("../auth-services");

// Shared auth middleware backed by JWT verification, blacklist cache, and user cache
module.exports = authenticate;
