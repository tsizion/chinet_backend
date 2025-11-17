const mongoose = require("mongoose");

const notificationSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    userRole: { type: String, enum: ["rider", "driver", "admin"], default: "rider" },
    fcmToken: { type: String, default: null },

    tripId: { type: mongoose.Schema.Types.ObjectId, ref: "Trip", default: null },
    relatedEntityId: { type: mongoose.Schema.Types.ObjectId, default: null },
    relatedEntityType: { type: String, enum: ["trip", "vehicle", "user", "payment"], default: null },

    type: {
      type: String,
      enum: [
        "ride_request", "driver_accepted", "driver_arriving", "trip_started",
        "trip_completed", "trip_cancelled", "payment_received", "rating_request",
        "vehicle_verified", "vehicle_rejected", "promotion", "general"
      ],
      default: "general"
    },
    title: { type: String },
    body: { type: String },
    imageUrl: { type: String },
    data: { type: mongoose.Schema.Types.Mixed, default: {} },

    platform: { type: String, enum: ["android", "ios", "web", "all"], default: "all" },
    priority: { type: String, enum: ["high", "normal", "low"], default: "high" },
    sound: { type: String, default: "default" },
    badge: { type: Number },
    channelId: { type: String, default: "default" },

    status: {
      type: String,
      enum: ["pending", "sent", "delivered", "opened", "failed", "expired"],
      default: "pending"
    },
    sentAt: { type: Date, default: null },
    deliveredAt: { type: Date, default: null },
    openedAt: { type: Date, default: null },
    failedAt: { type: Date, default: null },

    messageId: { type: String, default: null },
    error: { type: String, default: null },
    errorCode: { type: String, default: null },

    action: { type: String, default: null },
    actionTaken: { type: Boolean, default: false },
    actionTakenAt: { type: Date, default: null },

    scheduledFor: { type: Date, default: null },
    isScheduled: { type: Boolean, default: false },

    campaignId: { type: String, default: null },
    segment: { type: String, default: null },

    expiresAt: { type: Date, default: null }
  },
  { timestamps: true }
);

const Notification = mongoose.model("Notification", notificationSchema);
module.exports = Notification;
