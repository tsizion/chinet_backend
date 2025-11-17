const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {

    phone: {
      type: String,
      default: null,
    },
    email: {
      type: String,
      default: null,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      default: null,
      select: false, // optional but recommended
    },

    // Basic Profile Fields
    name: {
      type: String,
      default: null,
    },
    displayName: {
      type: String,
      default: null,
    },
    profilePicURL: {
      type: String,
      default: null,
    },

    // Address Fields
    address: {
      city: { type: String, default: null },
      street: { type: String, default: null },
      region: { type: String, default: null },
      coordinates: {
        lat: { type: Number, default: null },
        lng: { type: Number, default: null },
      },
    },

    // Role and Status
    role: {
      type: String,
      enum: ["rider", "driver", "admin"],
      default: "rider",
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    isVerified: {
      type: Boolean,
      default: false,
    },
    isApproved: {
      type: Boolean,
      default: false,
    },

    // Authentication Tokens
    fcmToken: {
      type: String,
      default: null,
    },
    verificationId: {
      type: String,
      default: null,
    },

    // Activity Tracking
    lastLoginAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true, // creates createdAt & updatedAt automatically
  }
);

const User = mongoose.model("User", userSchema);

module.exports = User;
