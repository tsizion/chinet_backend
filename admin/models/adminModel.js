const mongoose = require("mongoose");

const adminSchema = new mongoose.Schema(
  {
    // Reference to the User document
    adminId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true, // every admin must have a user account
      unique: true,   // prevent multiple admin docs for the same user
    },

    // Admin Role
    adminRole: {
      type: String,
      enum: ["SuperAdmin", "Manager", "SupportAgent", "CallCenterAgent"],
      default: "SupportAgent",
    },

    // Permissions & Access
    permissions: {
      type: [String],
      default: [],
    },

    department: {
      type: String,
      default: null,
    },

    supervisor: {
      type: mongoose.Schema.Types.ObjectId, // reference another admin
      ref: "Admin",
      default: null,
    },

    // Admin Status
    isActive: {
      type: Boolean,
      default: true,
    },

    lastActive: {
      type: Date,
      default: null,
    },

    // Admin Actions (Audit)
    actionsPerformed: {
      type: Number,
      default: 0,
    },

    lastAction: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

const Admin = mongoose.model("Admin", adminSchema);

module.exports = Admin;
