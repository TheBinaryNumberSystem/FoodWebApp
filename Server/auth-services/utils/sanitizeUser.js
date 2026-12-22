const { APPROVAL_STATUS } = require("../constants/roles");

/**
 * Strip sensitive/internal fields before returning user data via API or storing in cache.
 */
function sanitizeUser(user) {
  if (!user) return null;
  const obj = typeof user.toObject === "function" ? user.toObject() : { ...user };

  return {
    _id: obj._id,
    name: obj.name,
    username: obj.username,
    email: obj.email,
    phoneno: obj.phoneno,
    role: obj.role,
    isEmailVerified: Boolean(obj.isEmailVerified),
    emailVerifiedAt: obj.emailVerifiedAt || null,
    isActive: obj.isActive !== false,
    pic: obj.pic || "",
    address: obj.address || "",
    sector: obj.sector || "",
    city: obj.city || "",
    followers: obj.followers || [],
    following: obj.following || [],
    sellerRequest: obj.sellerRequest || { status: APPROVAL_STATUS.NONE },
    adminRequest: obj.adminRequest || { status: APPROVAL_STATUS.NONE },
    lastLoginAt: obj.lastLoginAt || null,
    createdAt: obj.createdAt || null,
    updatedAt: obj.updatedAt || null,
  };
}

module.exports = { sanitizeUser };
