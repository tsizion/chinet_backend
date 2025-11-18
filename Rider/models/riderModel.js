const mongoose = require("mongoose");

const riderSchema = new mongoose.Schema(
  {
    riderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },

    // Rider Status
    isActive: { type: Boolean, default: true },
    lastActive: { type: Date, default: null },

    // Ride History & Preferences
    totalRides: { type: Number, default: 0 },
    preferredPaymentMethod: {
      type: String,
      enum: ["cash", "card", "wallet"],
      default: "cash",
    },

    // Saved Locations
    savedLocations: {
      home: { type: String, default: null },
      work: { type: String, default: null },
      favorites: { type: [String], default: [] },
    },

    // Rider Preferences
    preferences: {
      language: { type: String, default: "en" },
      notifications: {
        push: { type: Boolean, default: true },
        sms: { type: Boolean, default: true },
        email: { type: Boolean, default: true },
      },
      ridePreferences: {
        vehicleType: { type: [String], default: ["small", "medium", "large"] },
        maxWaitTime: { type: Number, default: 15 },
        autoAccept: { type: Boolean, default: false },
      },
    },
  },
  { timestamps: true }
);

const Rider = mongoose.model("Rider", riderSchema);
module.exports = Rider;
