const mongoose = require("mongoose");

const locationSchema = new mongoose.Schema(
  {
    driverId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },

    // Geospatial data
    latitude: { type: Number, required: true },
    longitude: { type: Number, required: true },
    geohash: { type: String },
    
    // Metadata
    heading: { type: Number, default: 0 },
    speed: { type: Number, default: 0 },
    accuracy: { type: Number, default: 0 },

    // Status
    isAvailable: { type: Boolean, default: true },
    isOnline: { type: Boolean, default: true },
    currentTripId: { type: mongoose.Schema.Types.ObjectId, ref: "Trip", default: null },

    // Address cache
    address: { type: String, default: null },
    addressUpdatedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

const Location = mongoose.model("Location", locationSchema);
module.exports = Location;
