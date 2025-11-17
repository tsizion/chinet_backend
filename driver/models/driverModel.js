const mongoose = require("mongoose");

const driverSchema = new mongoose.Schema(
  {
    // Reference to User
    driverId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },

    // Driver Identity
    licenseNo: {
      type: String,
      required: true,
    },
    licenseExpiry: {
      type: Date,
      required: true,
    },

    // Vehicle Reference
    vehicleId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Vehicle",
      default: null,
    },

    // Driver Status
    isOnline: {
      type: Boolean,
      default: false,
    },
    isAvailable: {
      type: Boolean,
      default: false,
    },
    status: {
      type: String,
      enum: [
        "pending_verification",
        "active",
        "suspended",
        "inactive"
      ],
      default: "pending_verification",
    },

    // Financial Data
    totalEarnings: {
      type: Number,
      default: 0,
    },
    walletBalance: {
      type: Number,
      default: 0,
    },

    // Performance Metrics
    rating: {
      type: Number,
      default: 0,
    },
    totalRides: {
      type: Number,
      default: 0,
    },
    totalDistance: {
      type: Number,
      default: 0,
    },

    // Location
    currentLocation: {
      type: {
        lat: Number,
        lng: Number,
      },
      default: null,
    },

    // Preferences
    preferences: {
      maxDistance: { type: Number, default: 50 },

      workingHours: {
        start: { type: String, default: "08:00" },
        end: { type: String, default: "18:00" },
        days: {
          type: [String],
          default: [
            "monday",
            "tuesday",
            "wednesday",
            "thursday",
            "friday",
            "saturday",
            "sunday",
          ],
        },
      },

      notifications: {
        push: { type: Boolean, default: true },
        sms: { type: Boolean, default: true },
        email: { type: Boolean, default: true },
      },
    },

    // Documents & Verification
    documents: {
      licenseImage: { type: String, default: null },
      insuranceImage: { type: String, default: null },
      backgroundCheck: { type: String, default: null },
      vehicleInspection: { type: String, default: null },
    },

    // Timestamps
    lastActive: { type: Date, default: null },
    approvedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

const Driver = mongoose.model("Driver", driverSchema);

module.exports = Driver;
