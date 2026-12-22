const ROLES = Object.freeze({
  CUSTOMER: "customer",
  RESTAURANT: "restaurant",
  ADMIN: "admin",
  SUPER_ADMIN: "super-admin",
});

const APPROVAL_STATUS = Object.freeze({
  NONE: "none",
  PENDING: "pending",
  APPROVED: "approved",
  REJECTED: "rejected",
});

const OTP_PURPOSES = Object.freeze({
  EMAIL_VERIFICATION: "email_verification",
  PASSWORD_RESET: "password_reset",
});

// Who can approve each elevated role request (used by admin/super-admin modules)
const ROLE_APPROVERS = Object.freeze({
  [ROLES.RESTAURANT]: [ROLES.ADMIN, ROLES.SUPER_ADMIN],
  [ROLES.ADMIN]: [ROLES.SUPER_ADMIN],
});

const ALL_ROLES = Object.freeze(Object.values(ROLES));

module.exports = {
  ROLES,
  ALL_ROLES,
  APPROVAL_STATUS,
  OTP_PURPOSES,
  ROLE_APPROVERS,
};
