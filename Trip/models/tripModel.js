const mongoose = require("mongoose");

const tripSchema = new mongoose.Schema(
  {
    riderId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    driverId: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },

    origin: {
      latitude: { type: Number, required: true },
      longitude: { type: Number, required: true },
      address: { type: String, default: null },
      placeId: { type: String, default: null }
    },
    destination: {
      latitude: { type: Number, required: true },
      longitude: { type: Number, required: true },
      address: { type: String, default: null },
      placeId: { type: String, default: null }
    },

    status: {
      type: String,
      enum: ["pending", "accepted", "driver_arriving", "arrived", "in_progress", "completed", "cancelled", "no_drivers_available"],
      default: "pending"
    },

    acceptedAt: { type: Date, default: null },
    startedAt: { type: Date, default: null },
    completedAt: { type: Date, default: null },
    cancelledAt: { type: Date, default: null },
    cancelledBy: { type: String, enum: ["rider", "driver", "system", "admin"], default: null },
    cancellationReason: { type: String, default: null },

    paymentMethod: { type: String, enum: ["cash", "card", "wallet"], default: "cash" },
    paymentStatus: { type: String, enum: ["pending", "processing", "completed", "failed", "refunded"], default: "pending" },
    estimatedFare: { type: Number, default: 0 },
    finalFare: { type: Number, default: 0 },

    fareBreakdown: {
      baseFare: { type: Number, default: 0 },
      distanceFare: { type: Number, default: 0 },
      timeFare: { type: Number, default: 0 },
      surgeFare: { type: Number, default: 0 },
      discount: { type: Number, default: 0 },
      totalFare: { type: Number, default: 0 }
    },
    currency: { type: String, default: "ETB" },

    estimatedDistance: { type: String, default: null },
    estimatedDuration: { type: String, default: null },
    actualDistance: { type: Number, default: null },
    actualDuration: { type: Number, default: null },

    vehicleType: { type: String, enum: ["sedan", "suv", "motorcycle"], default: "sedan" },
    notes: { type: String, default: null },
    numberOfPassengers: { type: Number, default: 1 },

    driverLocation: {
      latitude: { type: Number, default: null },
      longitude: { type: Number, default: null }
    },

    riderRating: { type: Number, default: null },
    driverRating: { type: Number, default: null },
    riderFeedback: { type: String, default: null },
    driverFeedback: { type: String, default: null },

    potentialDrivers: { type: [mongoose.Schema.Types.ObjectId], default: [] },
    driverETA: { type: String, default: null },
    driverDistance: { type: Number, default: null }
  },
  { timestamps: true }
);

const Trip = mongoose.model("Trip", tripSchema);
module.exports = Trip;
