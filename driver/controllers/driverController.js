const { validationResult } = require("express-validator");
const AppError = require("../../ErrorHandlers/appError");
const catchAsync = require("../../ErrorHandlers/catchAsync");
const Driver = require("../models/driverModel");
const User = require("../../User/models/usermodel");
const Vehicle = require("../../Vehicle/models/vehicleModel");

// ========================================
// Create Driver (User + Driver metadata)
// ========================================
exports.Create = catchAsync(async (req, res, next) => {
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

  // Basic field validation
  if (
    !firstName ||
    !lastName ||
    !email ||
    !phone ||
    !password ||
    !licenseNo ||
    !licenseExpiry
  ) {
    return next(new AppError("All required fields must be provided", 400));
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email))
    return next(new AppError("Invalid email format", 400));

  const phoneRegex = /^\+?\d{10,15}$/;
  if (!phoneRegex.test(phone))
    return next(new AppError("Invalid phone number format", 400));

  if (isNaN(Date.parse(licenseExpiry))) {
    return next(new AppError("License expiry must be a valid date", 400));
  }

  // Check if user already exists
  const existingUser = await User.findOne({ $or: [{ email }, { phone }] });
  if (existingUser) {
    return next(
      new AppError("User already exists. Use CreateWithUserId instead.", 400)
    );
  }

  // Check if vehicle exists (if provided)
  let vehicle = null;
  if (vehicleId) {
    vehicle = await Vehicle.findById(vehicleId);
    if (!vehicle) return next(new AppError("Invalid vehicle ID", 400));
  }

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
    vehicleId: vehicle ? vehicle._id : null,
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
  const { userId, licenseNo, licenseExpiry, vehicleId } = req.body;

  // Check if user exists
  const user = await User.findById(userId);
  if (!user) return next(new AppError("User not found", 404));
  if (user.role !== "driver")
    return next(new AppError("User is not a driver", 400));

  // Check if driver record already exists
  const existingDriver = await Driver.findOne({ driverId: userId });
  if (existingDriver)
    return next(new AppError("Driver record already exists", 400));

  // Check if vehicle exists (if provided)
  let vehicle = null;
  if (vehicleId) {
    vehicle = await Vehicle.findById(vehicleId);
    if (!vehicle) return next(new AppError("Invalid vehicle ID", 400));
  }

  const newDriver = await Driver.create({
    driverId: userId,
    licenseNo,
    licenseExpiry,
    vehicleId: vehicle ? vehicle._id : null,
  });

  res
    .status(201)
    .json({ status: "success", data: { user, driver: newDriver } });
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
  // 1️⃣ Block password update completely
  if (req.body.password || req.body.passwordConfirm) {
    return next(
      new AppError("Password updates must use a dedicated endpoint", 400)
    );
  }

  // 2️⃣ Find driver to get userId
  const driver = await Driver.findOne({ driverId: req.driverId });
  if (!driver) return next(new AppError("Driver not found", 404));

  const userId = driver.driverId;

  // 3️⃣ Strict allowed user fields
  const allowedUserFields = [
    "phone",
    "email",
    "name",
    "displayName",
    "profilePicURL",
    "address.city",
    "address.street",
    "address.region",
    "address.coordinates.lat",
    "address.coordinates.lng",
  ];

  const userUpdate = {};

  // Flattened address handling
  if (req.body.address && typeof req.body.address === "object") {
    if (req.body.address.city)
      userUpdate["address.city"] = req.body.address.city;
    if (req.body.address.street)
      userUpdate["address.street"] = req.body.address.street;
    if (req.body.address.region)
      userUpdate["address.region"] = req.body.address.region;

    if (req.body.address.coordinates) {
      if (req.body.address.coordinates.lat !== undefined)
        userUpdate["address.coordinates.lat"] =
          req.body.address.coordinates.lat;

      if (req.body.address.coordinates.lng !== undefined)
        userUpdate["address.coordinates.lng"] =
          req.body.address.coordinates.lng;
    }
  }

  // Direct user fields
  if (req.body.phone) userUpdate.phone = req.body.phone;
  if (req.body.email) userUpdate.email = req.body.email;
  if (req.body.name) userUpdate.name = req.body.name;
  if (req.body.displayName) userUpdate.displayName = req.body.displayName;
  if (req.body.profilePicURL) userUpdate.profilePicURL = req.body.profilePicURL;

  // 4️⃣ Update User ONLY with allowed fields
  if (Object.keys(userUpdate).length > 0) {
    await User.findByIdAndUpdate(userId, userUpdate, {
      new: true,
      runValidators: true,
    });
  }

  // 5️⃣ Update the Driver fields
  const driverSchemaPaths = Object.keys(Driver.schema.paths);
  const driverUpdate = {};

  for (const key of Object.keys(req.body)) {
    if (driverSchemaPaths.includes(key)) {
      driverUpdate[key] = req.body[key];
    }
  }

  const updatedDriver = await Driver.findOneAndUpdate(
    { driverId: req.driverId },
    driverUpdate,
    {
      new: true,
      runValidators: true,
    }
  ).populate("driverId", "name email phone displayName profilePicURL address");

  res.status(200).json({
    status: "success",
    data: { driver: updatedDriver },
  });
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

  res
    .status(200)
    .json({ status: "success", results: drivers.length, data: { drivers } });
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

  res
    .status(200)
    .json({ status: "success", results: drivers.length, data: { drivers } });
});
