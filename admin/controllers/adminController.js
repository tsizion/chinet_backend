const { validationResult } = require("express-validator");
const AppError = require("../../ErrorHandlers/appError");
const catchAsync = require("../../ErrorHandlers/catchAsync");
const Admin = require("../models/adminModel");
const User = require("../../User/models/usermodel");

// ========================================
// CREATE (New User + Admin Metadata)
// ========================================
exports.Create = catchAsync(async (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty())
    return next(new AppError("Validation failed", 400, errors.array()));

  const {
    firstName,
    lastName,
    email,
    phone,
    password,
    adminRole,
    permissions,
    department,
    supervisor,
  } = req.body;

  // Reject if user already exists
  const existingUser = await User.findOne({ $or: [{ email }, { phone }] });
  if (existingUser)
    return next(
      new AppError("User already exists. Use CreateWithUserId instead.", 400)
    );

  // Create User
  const newUser = await User.create({
    name: `${firstName} ${lastName}`,
    email,
    phone,
    password,
    role: "admin",
    isActive: true,
    isApproved: true,
    isVerified: true,
  });

  // Create Admin metadata
  const newAdmin = await Admin.create({
    adminId: newUser._id,
    adminRole: adminRole || "SupportAgent",
    permissions: permissions || [],
    department: department || null,
    supervisor: supervisor || null,
    isActive: true,
  });

  res.status(201).json({
    status: "success",
    data: { user: newUser, admin: newAdmin },
  });
});

// ========================================
// Create Admin Metadata for Existing User
// ========================================
exports.CreateWithUserId = catchAsync(async (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty())
    return next(new AppError("Validation failed", 400, errors.array()));

  const { userId, adminRole, permissions, department, supervisor } = req.body;

  const user = await User.findById(userId);
  if (!user) return next(new AppError("User not found", 404));

  if (user.role !== "admin")
    return next(new AppError("User is not an admin", 400));

  const existingAdmin = await Admin.findOne({ adminId: userId });
  if (existingAdmin)
    return next(new AppError("Admin record already exists", 400));

  const newAdmin = await Admin.create({
    adminId: userId,
    adminRole: adminRole || "SupportAgent",
    permissions: permissions || [],
    department: department || null,
    supervisor: supervisor || null,
    isActive: true,
  });

  res.status(201).json({
    status: "success",
    data: { user, admin: newAdmin },
  });
});

// ========================================
// Read All Admins
// ========================================
exports.ReadAll = catchAsync(async (req, res, next) => {
  const admins = await Admin.find().populate("adminId", "name email phone");
  res
    .status(200)
    .json({ status: "success", results: admins.length, data: { admins } });
});

// ========================================
// Read Logged-in Admin
// ========================================
exports.ReadOne = catchAsync(async (req, res, next) => {
  const { id } = req.params;

  const admin = await Admin.findOne({ id }).populate(
    "adminId",
    "name email phone"
  );

  if (!admin) return next(new AppError("Admin not found", 404));

  res.status(200).json({
    status: "success",
    data: { admin },
  });
});

exports.ReadMe = catchAsync(async (req, res, next) => {
  const admin = await Admin.findOne({ adminId: req.adminId }).populate(
    "adminId",
    "name email phone"
  );

  if (!admin) return next(new AppError("Admin not found", 404));

  res.status(200).json({
    status: "success",
    data: { admin },
  });
});

// ========================================
// Update Logged-in Admin
// ========================================
exports.Update = catchAsync(async (req, res, next) => {
  if (req.body.password)
    return next(
      new AppError("Password updates must use a dedicated endpoint", 400)
    );

  const updatedAdmin = await Admin.findOneAndUpdate(
    { adminId: req.adminId },
    req.body,
    { new: true, runValidators: true }
  ).populate("adminId", "name email phone");

  if (!updatedAdmin) return next(new AppError("Admin not found", 404));

  res.status(200).json({ status: "success", data: { admin: updatedAdmin } });
});

// ========================================
// Soft Delete Admin
// ========================================
exports.Delete = catchAsync(async (req, res, next) => {
  const admin = await Admin.findOne({ adminId: req.adminId });
  if (!admin) return next(new AppError("Admin not found", 404));

  admin.isActive = false;
  await admin.save();

  res.status(200).json({
    status: "success",
    message: "Admin deactivated",
  });
});
exports.DeleteAll = catchAsync(async (req, res, next) => {
  // Delete all admin metadata
  await Admin.deleteMany({});
  // Delete all users with role 'admin'
  await User.deleteMany({ role: "admin" });

  res.status(200).json({
    status: "success",
    message: "All admins deleted",
  });
});
// ========================================
// Update Permissions
// ========================================
exports.UpdatePermissions = catchAsync(async (req, res, next) => {
  const updated = await Admin.findOneAndUpdate(
    { adminId: req.adminId },
    { permissions: req.body.permissions },
    { new: true, runValidators: true }
  );

  if (!updated) return next(new AppError("Admin not found", 404));

  res.status(200).json({ status: "success", data: { admin: updated } });
});

// ========================================
// Log Action
// ========================================
exports.LogAction = catchAsync(async (req, res, next) => {
  const admin = await Admin.findOne({ adminId: req.adminId });
  if (!admin) return next(new AppError("Admin not found", 404));

  admin.actionsPerformed += 1;
  admin.lastAction = new Date();
  await admin.save();

  res.status(200).json({ status: "success", message: "Action logged" });
});

// ========================================
// Update Last Active
// ========================================
exports.UpdateLastActive = catchAsync(async (req, res, next) => {
  const admin = await Admin.findOne({ adminId: req.adminId });
  if (!admin) return next(new AppError("Admin not found", 404));

  admin.lastActive = new Date();
  await admin.save();

  res.status(200).json({ status: "success", message: "Last active updated" });
});

// ========================================
// Check Permission
// ========================================
exports.HasPermission = catchAsync(async (req, res, next) => {
  const admin = await Admin.findOne({ adminId: req.adminId });
  if (!admin) return next(new AppError("Admin not found", 404));

  const hasPermission = admin.permissions.includes(req.body.permission);

  res.status(200).json({ status: "success", hasPermission });
});
