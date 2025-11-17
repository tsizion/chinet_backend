const { validationResult } = require("express-validator");
const AppError = require("../../ErrorHandlers/appError");
const catchAsync = require("../../ErrorHandlers/catchAsync");
const User = require("../models/usermodel");
const DeletedUser = require("../models/deletedUser");
const authUtils = require("../../Utils/authUtils");
const bcrypt = require("bcryptjs");

// ----------------------------------------------------------------------
// Create User
// ----------------------------------------------------------------------
exports.Create = catchAsync(async (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return next(new AppError("Validation failed", 400, errors.array()));
  }

  const newUser = await User.create(req.body);
  const token = await authUtils.signToken(newUser._id);

  res.status(201).json({
    status: "success",
    token,
    data: { user: newUser },
  });
});

// ----------------------------------------------------------------------
// Get All Users (Admin Only)
// ----------------------------------------------------------------------
exports.ReadAll = catchAsync(async (req, res, next) => {
  const users = await User.find().sort({ createdAt: -1 });

  res.status(200).json({
    status: "success",
    results: users.length,
    data: { users },
  });
});

// ----------------------------------------------------------------------
// Get Single User by ID (Admin Only)
// ----------------------------------------------------------------------
exports.ReadOne = catchAsync(async (req, res, next) => {
  const user = await User.findById(req.params.id);
  if (!user) return next(new AppError("User not found", 404));

  res.status(200).json({
    status: "success",
    data: { user },
  });
});

// ----------------------------------------------------------------------
// Read Logged-In User (req.user from middleware)
// ----------------------------------------------------------------------
exports.ReadMe = catchAsync(async (req, res, next) => {
  const user = await User.findById(req.user);
  if (!user) return next(new AppError("User not found", 404));

  res.status(200).json({
    status: "success",
    data: { user },
  });
});

// ----------------------------------------------------------------------
// Update Logged-In User (req.user)
// ----------------------------------------------------------------------
exports.Update = catchAsync(async (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return next(new AppError("Validation failed", 400, errors.array()));
  }

  const updatedUser = await User.findByIdAndUpdate(req.user, req.body, {
    new: true,
    runValidators: true,
  });

  if (!updatedUser) return next(new AppError("User not found", 404));

  res.status(200).json({
    status: "success",
    data: { user: updatedUser },
  });
});

// ----------------------------------------------------------------------
// Delete Account (User deletes themselves) – uses req.user
// ----------------------------------------------------------------------
exports.Delete = catchAsync(async (req, res, next) => {
  const user = await User.findById(req.user);
  if (!user) return next(new AppError("User not found", 404));

  const deletionReason = req.body.deletionReason || "No reason provided";

  await DeletedUser.create({
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    address: user.address,
    deletionReason,
    deletedByAdmin: false,
  });

  await User.findByIdAndDelete(req.user);

  res.status(200).json({
    status: "success",
    message: "User deleted successfully",
  });
});

// ----------------------------------------------------------------------
// Admin Deletes Any User (req.params.id + req.admin)
// ----------------------------------------------------------------------
exports.DeleteByAdmin = catchAsync(async (req, res, next) => {
  const user = await User.findById(req.params.id);
  if (!user) return next(new AppError("User not found", 404));

  const deletionReason = req.body.deletionReason || "Deleted by admin";

  await DeletedUser.create({
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    address: user.address,
    deletionReason,
    deletedByAdmin: true,
    adminId: req.admin.id,
    adminName: `${req.admin.firstName} ${req.admin.lastName}`,
  });

  await User.findByIdAndDelete(user._id);

  res.status(200).json({
    status: "success",
    message: "User deleted by admin successfully",
  });
});

// ======================================================================
// 🚀 EXTRA FEATURES
// ======================================================================

// ----------------------------------------------------------------------
// Get Users By Role (Admin Only)
// ----------------------------------------------------------------------
exports.getByRole = catchAsync(async (req, res, next) => {
  const { role } = req.params;

  const users = await User.find({ role }).sort({ createdAt: -1 });

  res.status(200).json({
    status: "success",
    results: users.length,
    data: { users },
  });
});

// ----------------------------------------------------------------------
// Get User By Phone (Admin Only)
// ----------------------------------------------------------------------
exports.getByPhone = catchAsync(async (req, res, next) => {
  const { phone } = req.params;

  const user = await User.findOne({ phone });
  if (!user) return next(new AppError("User not found", 404));

  res.status(200).json({
    status: "success",
    data: { user },
  });
});

// ----------------------------------------------------------------------
// Update FCM Token (User)
// ----------------------------------------------------------------------
exports.updateFCMToken = catchAsync(async (req, res, next) => {
  const { fcmToken } = req.body;

  if (!fcmToken) return next(new AppError("FCM token is required", 400));

  const user = await User.findByIdAndUpdate(
    req.user,
    { fcmToken },
    { new: true }
  );

  if (!user) return next(new AppError("User not found", 404));

  res.status(200).json({
    status: "success",
    message: "FCM token updated",
    data: { user },
  });
});

// ----------------------------------------------------------------------
// Update Password (User)
// ----------------------------------------------------------------------
exports.updatePassword = catchAsync(async (req, res, next) => {
  const { currentPassword, newPassword } = req.body;

  if (!currentPassword || !newPassword) {
    return next(new AppError("Provide currentPassword and newPassword", 400));
  }

  const user = await User.findById(req.user).select("+password");
  if (!user) return next(new AppError("User not found", 404));

  const isMatch = await bcrypt.compare(currentPassword, user.password);
  if (!isMatch) return next(new AppError("Incorrect current password", 401));

  user.password = newPassword;
  await user.save();

  res.status(200).json({
    status: "success",
    message: "Password updated successfully",
  });
});
