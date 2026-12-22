const mongoose = require("mongoose");
const { ObjectId } = mongoose.Schema.Types;
const { ROLES, APPROVAL_STATUS } = require("../auth-services/constants/roles");

const roleRequestSchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: Object.values(APPROVAL_STATUS),
      default: APPROVAL_STATUS.NONE,
    },
    businessName: {
      type: String,
      trim: true,
      default: "",
    },
    note: {
      type: String,
      trim: true,
      default: "",
    },
    rejectionReason: {
      type: String,
      trim: true,
      default: "",
    },
    requestedAt: {
      type: Date,
      default: null,
    },
    reviewedAt: {
      type: Date,
      default: null,
    },
    reviewedBy: {
      type: ObjectId,
      ref: "User",
      default: null,
    },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    username: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      minlength: 3,
      maxlength: 30,
      index: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    phoneno: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      index: true,
    },
    password: {
      type: String,
      required: true,
      select: false,
    },
    role: {
      type: String,
      enum: Object.values(ROLES),
      default: ROLES.CUSTOMER,
      index: true,
    },
    // Future modular profile approval workflows
    // - "Sell at Goodness" (restaurant) requires approval from admin or super-admin
    // - Admin profile requires approval from super-admin
    sellerRequest: {
      type: roleRequestSchema,
      default: () => ({ status: APPROVAL_STATUS.NONE }),
    },
    adminRequest: {
      type: roleRequestSchema,
      default: () => ({ status: APPROVAL_STATUS.NONE }),
    },
    isEmailVerified: {
      type: Boolean,
      default: false,
      index: true,
    },
    emailVerifiedAt: {
      type: Date,
      default: null,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    tokenVersion: {
      type: Number,
      default: 0,
    },
    failedLoginAttempts: {
      type: Number,
      default: 0,
    },
    lockUntil: {
      type: Date,
      default: null,
    },
    lastLoginAt: {
      type: Date,
      default: null,
    },
    resetToken: {
      type: String,
      select: false,
    },
    expireToken: {
      type: Date,
      select: false,
    },
    pic: {
      type: String,
      default: process.env.DEFAULT_USER_PIC || "",
    },
    followers: [{ type: ObjectId, ref: "User" }],
    following: [{ type: ObjectId, ref: "User" }],
    addCart: [{ type: ObjectId, ref: "Post" }],
    address: {
      type: String,
      trim: true,
      default: "",
    },
    sector: {
      type: String,
      trim: true,
      default: "",
    },
    city: {
      type: String,
      trim: true,
      default: "",
    },
  },
  {
    collection: "goodness_users",
    timestamps: true,
  }
);

userSchema.index({ "sellerRequest.status": 1 });
userSchema.index({ "adminRequest.status": 1 });

userSchema.methods.isLocked = function () {
  return Boolean(this.lockUntil && this.lockUntil.getTime() > Date.now());
};

mongoose.model("User", userSchema);
