const { validationResult } = require("express-validator");
const AppError = require("../../ErrorHandlers/appError");
const catchAsync = require("../../ErrorHandlers/catchAsync");
const Driver = require("../models/driverModel");
const User = require("../../User/models/usermodel");

// ========================================
// Create Driver (User + Driver metadata)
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
    licenseNo,
    licenseExpiry,
    vehicleId,
  } = req.body;

  // Check if user already exists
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
    role: "driver",
    isActive: true,
    isApproved: false,
    isVerified: false,
  });

  // Create Driver Metadata
  const newDriver = await Driver.create({
    driverId: newUser._id,
    licenseNo,
    licenseExpiry,
    vehicleId: vehicleId || null,
    status: "pending_verification",
  });

  res.status(201).json({
    status: "success",
    data: { user: newUser, driver: newDriver },
  });
});

// ========================================
// Create Driver Using Existing User
// ========================================
exports.CreateWithUserId = catchAsync(async (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty())
    return next(new AppError("Validation failed", 400, errors.array()));

  const { userId, licenseNo, licenseExpiry, vehicleId } = req.body;

  const user = await User.findById(userId);
  if (!user) return next(new AppError("User not found", 404));
  if (user.role !== "driver")
    return next(new AppError("User is not a driver", 400));

  const existingDriver = await Driver.findOne({ driverId: userId });
  if (existingDriver)
    return next(new AppError("Driver record already exists", 400));

  const newDriver = await Driver.create({
    driverId: userId,
    licenseNo,
    licenseExpiry,
    vehicleId: vehicleId || null,
  });

  res.status(201).json({ status: "success", data: { user, driver: newDriver } });
});

// ========================================
// Read All Drivers
// ========================================
exports.ReadAll = catchAsync(async (req, res) => {
  const drivers = await Driver.find().populate("driverId", "name email phone");
  res.status(200).json({
    status: "success",
    results: drivers.length,
    data: { drivers },
  });
});

// ========================================
// Read One Driver By User ID
// ========================================
exports.ReadOne = catchAsync(async (req, res, next) => {
  const { id } = req.params;
  const driver = await Driver.findOne({ driverId: id }).populate(
    "driverId",
    "name email phone"
  );
  if (!driver) return next(new AppError("Driver not found", 404));

  res.status(200).json({ status: "success", data: { driver } });
});

// ========================================
// Read Logged-in Driver
// ========================================
exports.ReadMe = catchAsync(async (req, res, next) => {
  const driver = await Driver.findOne({ driverId: req.driverId }).populate(
    "driverId",
    "name email phone"
  );
  if (!driver) return next(new AppError("Driver not found", 404));

  res.status(200).json({ status: "success", data: { driver } });
});

// ========================================
// Update Driver
// ========================================
exports.Update = catchAsync(async (req, res, next) => {
  if (req.body.password)
    return next(
      new AppError("Password updates must use a dedicated endpoint", 400)
    );

  const updatedDriver = await Driver.findOneAndUpdate(
    { driverId: req.driverId },
    req.body,
    { new: true, runValidators: true }
  ).populate("driverId", "name email phone");

  if (!updatedDriver) return next(new AppError("Driver not found", 404));

  res.status(200).json({ status: "success", data: { driver: updatedDriver } });
});

// ========================================
// Soft Delete Driver
// ========================================
exports.Delete = catchAsync(async (req, res, next) => {
  const driver = await Driver.findOne({ driverId: req.driverId });
  if (!driver) return next(new AppError("Driver not found", 404));

  driver.status = "inactive";
  driver.isOnline = false;
  driver.isAvailable = false;
  await driver.save();

  res.status(200).json({ status: "success", message: "Driver deactivated" });
});

// ========================================
// Delete All Drivers (Development Only)
// ========================================
exports.DeleteAll = catchAsync(async (req, res) => {
  await Driver.deleteMany({});
  await User.deleteMany({ role: "driver" });

  res.status(200).json({ status: "success", message: "All drivers deleted" });
});

// ========================================
// Update Driver Location
// ========================================
exports.UpdateLocation = catchAsync(async (req, res, next) => {
  const driver = await Driver.findOne({ driverId: req.driverId });
  if (!driver) return next(new AppError("Driver not found", 404));

  driver.currentLocation = req.body;
  driver.lastActive = new Date();
  await driver.save();

  res.status(200).json({ status: "success", message: "Location updated" });
});

// ========================================
// Update Earnings
// ========================================
exports.UpdateEarnings = catchAsync(async (req, res, next) => {
  const { amount, operation } = req.body;

  const driver = await Driver.findOne({ driverId: req.driverId });
  if (!driver) return next(new AppError("Driver not found", 404));

  driver.totalEarnings =
    operation === "subtract"
      ? driver.totalEarnings - amount
      : driver.totalEarnings + amount;

  await driver.save();
  res.status(200).json({ status: "success", message: "Earnings updated" });
});

// ========================================
// Approve Driver
// ========================================
exports.Approve = catchAsync(async (req, res, next) => {
  const { driverId } = req.body;

  const driver = await Driver.findOne({ driverId });
  if (!driver) return next(new AppError("Driver not found", 404));

  driver.status = "active";
  driver.approvedAt = new Date();
  await driver.save();

  await User.findByIdAndUpdate(driverId, { isApproved: true });

  res.status(200).json({ status: "success", message: "Driver approved" });
});

// ========================================
// Suspend Driver
// ========================================
exports.Suspend = catchAsync(async (req, res, next) => {
  const { driverId } = req.body;

  const driver = await Driver.findOne({ driverId });
  if (!driver) return next(new AppError("Driver not found", 404));

  driver.status = "suspended";
  driver.isOnline = false;
  driver.isAvailable = false;
  await driver.save();

  res.status(200).json({ status: "success", message: "Driver suspended" });
});

// ========================================
// Get Drivers By Status
// ========================================
exports.GetByStatus = catchAsync(async (req, res) => {
  const { status, isOnline, isAvailable } = req.query;

  const filter = {};
  if (status) filter.status = status;
  if (isOnline !== undefined) filter.isOnline = isOnline === "true";
  if (isAvailable !== undefined) filter.isAvailable = isAvailable === "true";

  const drivers = await Driver.find(filter).populate(
    "driverId",
    "name email phone"
  );

  res.status(200).json({ status: "success", results: drivers.length, data: { drivers } });
});

// ========================================
// Get Online Drivers
// ========================================
exports.GetOnlineDrivers = catchAsync(async (req, res) => {
  const drivers = await Driver.find({
    isOnline: true,
    isAvailable: true,
    status: "active",
  }).populate("driverId", "name email phone");

  res.status(200).json({ status: "success", results: drivers.length, data: { drivers } });
});
