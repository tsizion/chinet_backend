const { validationResult } = require("express-validator");
const AppError = require("../../ErrorHandlers/appError");
const catchAsync = require("../../ErrorHandlers/catchAsync");
const Admin = require("../models/adminModel");
const User = require("../../User/models/usermodel");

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

  // 1️⃣ Check if user already exists
  let existingUser = await User.findOne({ $or: [{ email }, { phone }] });

  if (existingUser) {
    // Check if user is already an admin
    const existingAdmin = await Admin.findOne({ adminId: existingUser._id });
    if (existingAdmin)
      return next(
        new AppError("This user is already registered as an admin", 400)
      );
  } else {
    // Create the user if not existing
    existingUser = await User.create({
      name: `${firstName} ${lastName}`,
      email,
      phone,
      password,
      role: "admin",
      isActive: true,
      isApproved: true,
      isVerified: true,
    });
  }

  // 2️⃣ Create the admin record linked to the user
  const newAdmin = await Admin.create({
    adminId: existingUser._id,
    adminRole: adminRole || "SupportAgent",
    permissions: permissions || [],
    department: department || null,
    supervisor: supervisor || null, // optional: reference another Admin
    isActive: true,
  });

  res.status(201).json({
    status: "success",
    data: { user: existingUser, admin: newAdmin },
  });
});

// Create admin metadata for existing user
exports.CreateWithUserId = catchAsync(async (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty())
    return next(new AppError("Validation failed", 400, errors.array()));

  const { userId, adminRole, permissions, department, supervisor } = req.body;

  // 1️⃣ Check if user exists and is admin
  const user = await User.findById(userId);
  if (!user) return next(new AppError("User not found", 404));
  if (user.role !== "admin")
    return next(new AppError("User is not an admin", 400));

  // 2️⃣ Prevent duplicate admin record
  const existingAdmin = await Admin.findOne({ adminId: userId });
  if (existingAdmin)
    return next(new AppError("Admin record for this user already exists", 400));

  // 3️⃣ Create admin metadata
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


exports.ReadAll = catchAsync(async (req, res, next) => {
  const admins = await Admin.find().select("-password").sort({ createdAt: -1 });
  res
    .status(200)
    .json({ status: "success", results: admins.length, data: { admins } });
});

// ==============================
// Read logged-in admin
// ==============================
exports.ReadOne = catchAsync(async (req, res, next) => {
  const admin = await Admin.findById(req.admin.id).select("-password");
  if (!admin) return next(new AppError("Admin not found", 404));
  res.status(200).json({ status: "success", data: { admin } });
});

// ==============================
// Update logged-in admin
// ==============================
exports.Update = catchAsync(async (req, res, next) => {
  const updateFields = req.body;

  if (updateFields.password)
    return next(
      new AppError("Use a separate endpoint to update passwords", 400)
    );

  if (updateFields.role && !["SuperAdmin", "Admin"].includes(updateFields.role))
    return next(new AppError("Invalid role", 400));

  const validPermissions = [
    "user_management",
    "driver_approval",
    "analytics",
    "ride_management",
    "payment_management",
    "notification_management",
    "system_settings",
  ];
  if (updateFields.permissions) {
    for (const p of updateFields.permissions) {
      if (!validPermissions.includes(p))
        return next(new AppError(`Invalid permission: ${p}`, 400));
    }
  }

  const updatedAdmin = await Admin.findByIdAndUpdate(
    req.admin.id,
    updateFields,
    { new: true, runValidators: true, select: "-password" }
  );
  if (!updatedAdmin) return next(new AppError("Admin not found", 404));

  res.status(200).json({ status: "success", data: { admin: updatedAdmin } });
});

// ==============================
// Soft delete logged-in admin
// ==============================
exports.Delete = catchAsync(async (req, res, next) => {
  const admin = await Admin.findById(req.admin.id);
  if (!admin) return next(new AppError("Admin not found", 404));

  admin.isActive = false;
  await admin.save();

  res.status(200).json({
    status: "success",
    message: `Admin "${admin.email || admin.phoneNumber}" deactivated`,
  });
});

// ==============================
// Update permissions for logged-in admin
// ==============================
exports.UpdatePermissions = catchAsync(async (req, res, next) => {
  const { permissions } = req.body;

  const validPermissions = [
    "user_management",
    "driver_approval",
    "analytics",
    "ride_management",
    "payment_management",
    "notification_management",
    "system_settings",
  ];
  for (const p of permissions) {
    if (!validPermissions.includes(p))
      return next(new AppError(`Invalid permission: ${p}`, 400));
  }

  const admin = await Admin.findByIdAndUpdate(
    req.admin.id,
    { permissions, updatedAt: Date.now() },
    { new: true, runValidators: true, select: "-password" }
  );
  if (!admin) return next(new AppError("Admin not found", 404));

  res.status(200).json({ status: "success", data: { admin } });
});

// ==============================
// Log admin action
// ==============================
exports.LogAction = catchAsync(async (req, res, next) => {
  const { action, details } = req.body;

  const admin = await Admin.findById(req.admin.id);
  if (!admin) return next(new AppError("Admin not found", 404));

  admin.actionsPerformed += 1;
  admin.lastAction = new Date();
  await admin.save();

  res.status(200).json({ status: "success", message: "Action logged" });
});

// ==============================
// Update last active
// ==============================
exports.UpdateLastActive = catchAsync(async (req, res, next) => {
  const admin = await Admin.findById(req.admin.id);
  if (!admin) return next(new AppError("Admin not found", 404));

  admin.lastActive = new Date();
  await admin.save();

  res.status(200).json({ status: "success", message: "Last active updated" });
});

// ==============================
// Check if logged-in admin has permission
// ==============================
exports.HasPermission = catchAsync(async (req, res, next) => {
  const { permission } = req.body;

  const admin = await Admin.findById(req.admin.id);
  if (!admin) return next(new AppError("Admin not found", 404));

  const hasPerm = admin.permissions.includes(permission);
  res.status(200).json({ status: "success", hasPermission: hasPerm });
});
