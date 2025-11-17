const mongoose = require("mongoose");

const DeletedUserSchema = new mongoose.Schema(
  {
    name: {
      // match controller
      type: String,
      required: true,
    },
    email: { type: String, required: true },
    phone: { type: String, required: true },
    address: { type: [String], default: [] },
    deletionReason: {
      type: String,
      default: "User-initiated or admin deletion",
    },
    deletedAt: { type: Date, default: Date.now },
    deletedByAdmin: { type: Boolean, default: false },
    adminId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Admin",
      required: function () {
        return this.deletedByAdmin;
      },
    },
    adminName: {
      type: String,
      required: function () {
        return this.deletedByAdmin;
      },
    },
  },
  { timestamps: true }
);

const DeletedUser = mongoose.model("DeletedUser", DeletedUserSchema);
module.exports = DeletedUser;
