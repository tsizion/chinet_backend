const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const userSchema = new mongoose.Schema(
  {
    phone: {
      type: String,
      default: null,
      unique: true, // ensures phone is unique
      sparse: true, // allows multiple docs with null
    },
    email: {
      type: String,
      default: null,
      lowercase: true,
      trim: true,
      unique: true, // ensures email is unique
      sparse: true, // allows multiple docs with null
    },
    password: {
      type: String,
      default: null,
      select: false,
    },
    name: { type: String, default: null },
    displayName: { type: String, default: null },
    profilePicURL: { type: String, default: null },
    address: {
      city: { type: String, default: null },
      street: { type: String, default: null },
      region: { type: String, default: null },
      coordinates: {
        lat: { type: Number, default: null },
        lng: { type: Number, default: null },
      },
    },
    role: {
      type: String,
      enum: ["rider", "driver", "admin"],
      default: "rider",
    },
    isActive: { type: Boolean, default: true },
    isVerified: { type: Boolean, default: false },
    isApproved: { type: Boolean, default: false },
    fcmToken: { type: String, default: null },
    verificationId: { type: String, default: null },
    lastLoginAt: { type: Date, default: null },
  },
  { timestamps: true }
);

userSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

// Check password correctness
userSchema.methods.correctPassword = async function (candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

const User = mongoose.model("User", userSchema);

module.exports = User;
