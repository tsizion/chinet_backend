const { validationResult } = require("express-validator");
const AppError = require("../../ErrorHandlers/appError");
const catchAsync = require("../../ErrorHandlers/catchAsync");
const User = require("../models/usermodel");
const DeletedUser = require("../models/deletedUser");
const authUtils = require("../../Utils/authUtils");
const bcrypt = require("bcryptjs");
const Admin = require("../../admin/models/adminModel");

// ----------------------------------------------------------------------
// Create User (Public)
// ----------------------------------------------------------------------
exports.Create = catchAsync(async (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return next(new AppError("Validation failed", 400, errors.array()));
  }

  const { email, phone } = req.body;

  // Check if any user already exists with same email or phone
  const existingUser = await User.findOne({
    $or: [{ email }, { phone }],
  });

  if (existingUser) {
    return next(
      new AppError("A user with this email or phone already exists", 400)
    );
  }

  // Create new user if no duplicates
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
// Read Logged-In User (User Only)
// ----------------------------------------------------------------------
exports.ReadMe = catchAsync(async (req, res, next) => {
  const user = await User.findById(req.userId); // fixed
  if (!user) return next(new AppError("User not found", 404));

  res.status(200).json({
    status: "success",
    data: { user },
  });
});

// ----------------------------------------------------------------------
// Update Logged-In User (User Only)
// ----------------------------------------------------------------------
exports.Update = catchAsync(async (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return next(new AppError("Validation failed", 400, errors.array()));
  }

  const updatedUser = await User.findByIdAndUpdate(req.userId, req.body, {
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
// Delete Account (User deletes themselves)
// ----------------------------------------------------------------------
exports.Delete = catchAsync(async (req, res, next) => {
  const user = await User.findById(req.userId); // fixed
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

  // Delete admin metadata if the user is an admin
  if (user.role === "admin") {
    await Admin.deleteOne({ adminId: user._id });
  }

  await User.findByIdAndDelete(req.userId);

  res.status(200).json({
    status: "success",
    message: "User deleted successfully",
  });
});

// ----------------------------------------------------------------------
// Admin Deletes Any User (Admin Only)
// ----------------------------------------------------------------------
exports.DeleteByAdmin = catchAsync(async (req, res, next) => {
  const user = await User.findById(req.params.id);
  if (!user) return next(new AppError("User not found", 404));

  const admin = await User.findById(req.adminId);
  if (!admin) return next(new AppError("Admin not found", 404));

  const deletionReason = req.body.deletionReason || "Deleted by admin";

  await DeletedUser.create({
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    address: user.address,
    deletionReason,
    deletedByAdmin: true,
    adminId: admin._id,
    adminName: `${admin.name}`,
  });

  // Delete admin metadata if the user is an admin
  if (user.role === "admin") {
    await Admin.deleteOne({ adminId: user._id });
  }

  await User.findByIdAndDelete(user._id);

  res.status(200).json({
    status: "success",
    message: "User deleted by admin successfully",
  });
});

// ----------------------------------------------------------------------
// Delete All Users (Admin Only)
// ----------------------------------------------------------------------
exports.DeleteAllUsers = catchAsync(async (req, res, next) => {
  const users = await User.find();
  if (!users.length) return next(new AppError("No users to delete", 404));

  const deletedRecords = users.map((user) => ({
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    address: user.address,
    deletionReason: "Deleted by public (bulk)",
    deletedByAdmin: false,
  }));

  await DeletedUser.insertMany(deletedRecords);

  // Delete admin metadata for all users who are admins
  const adminIds = users.filter((u) => u.role === "admin").map((u) => u._id);
  if (adminIds.length > 0) {
    await Admin.deleteMany({ adminId: { $in: adminIds } });
  }

  await User.deleteMany();

  res.status(200).json({
    status: "success",
    message: "All users deleted successfully",
  });
});

// ----------------------------------------------------------------------
// Extra Features (Admin Only)
// ----------------------------------------------------------------------
exports.getByRole = catchAsync(async (req, res, next) => {
  const { role } = req.params;

  const users = await User.find({ role: new RegExp(`^${role}$`, "i") }).sort({
    createdAt: -1,
  });

  res.status(200).json({
    status: "success",
    results: users.length,
    data: { users },
  });
});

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
// Update FCM Token (User Only)
// ----------------------------------------------------------------------
exports.updateFCMToken = catchAsync(async (req, res, next) => {
  const { fcmToken } = req.body;

  if (!fcmToken) return next(new AppError("FCM token is required", 400));

  const user = await User.findByIdAndUpdate(
    req.userId, // fixed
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
// Update Password (User Only)
// ----------------------------------------------------------------------
exports.updatePassword = catchAsync(async (req, res, next) => {
  const { currentPassword, newPassword } = req.body;

  if (!currentPassword || !newPassword) {
    return next(new AppError("Provide currentPassword and newPassword", 400));
  }

  const user = await User.findById(req.userId).select("+password"); // fixed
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
