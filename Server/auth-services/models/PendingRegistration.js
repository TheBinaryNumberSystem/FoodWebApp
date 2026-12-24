const mongoose = require("mongoose");

const pendingRegistrationSchema = new mongoose.Schema(
  {
    registrationId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    phoneno: {
      type: String,
      required: true,
      trim: true,
      // Intentionally NOT unique: a typo email signup must never block re-registering with the same phone
      index: true,
    },
    password: {
      type: String,
      required: true,
      select: false,
    },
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
    expiresAt: {
      type: Date,
      required: true,
      // MongoDB TTL index automatically purges abandoned unverified registrations
      index: { expires: 0 },
    },
  },
  {
    collection: "pending_registrations",
    timestamps: true,
  }
);

module.exports =
  mongoose.models.PendingRegistration ||
  mongoose.model("PendingRegistration", pendingRegistrationSchema);
