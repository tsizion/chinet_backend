const { validationResult } = require("express-validator");
const AppError = require("../../ErrorHandlers/appError");
const catchAsync = require("../../ErrorHandlers/catchAsync");
const Rider = require("../models/riderModel");
const User = require("../../User/models/usermodel");

// ========================================
// Create Rider (User + Rider metadata)
// ========================================
exports.Create = catchAsync(async (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty())
    return next(new AppError("Validation failed", 400, errors.array()));

  const { firstName, lastName, email, phone, password } = req.body;

  const existingUser = await User.findOne({ $or: [{ email }, { phone }] });
  if (existingUser) return next(new AppError("User already exists", 400));

  const newUser = await User.create({
    name: `${firstName} ${lastName}`,
    email,
    phone,
    password,
    role: "rider",
    isActive: true,
    isApproved: true,
    isVerified: true,
  });

  const newRider = await Rider.create({ riderId: newUser._id });

  res
    .status(201)
    .json({ status: "success", data: { user: newUser, rider: newRider } });
});

// ========================================
// Create Rider Using Existing User
// ========================================
exports.CreateWithUserId = catchAsync(async (req, res, next) => {
  const { userId } = req.body;

  const user = await User.findById(userId);
  if (!user) return next(new AppError("User not found", 404));
  if (user.role !== "rider")
    return next(new AppError("User is not a rider", 400));

  const existingRider = await Rider.findOne({ riderId: userId });
  if (existingRider) return next(new AppError("Rider already exists", 400));

  const newRider = await Rider.create({ riderId: userId });
  res.status(201).json({ status: "success", data: { user, rider: newRider } });
});

// ========================================
// Read All Riders
// ========================================
exports.ReadAll = catchAsync(async (req, res) => {
  const riders = await Rider.find().populate("riderId", "name email phone");
  res
    .status(200)
    .json({ status: "success", results: riders.length, data: { riders } });
});

// ========================================
// Read One Rider by ID
// ========================================
exports.ReadOne = catchAsync(async (req, res, next) => {
  const { id } = req.params;
  const rider = await Rider.findOne({ riderId: id }).populate(
    "riderId",
    "name email phone"
  );
  if (!rider) return next(new AppError("Rider not found", 404));
  res.status(200).json({ status: "success", data: { rider } });
});

// ========================================
// Read Logged-in Rider
// ========================================
exports.ReadMe = catchAsync(async (req, res, next) => {
  const rider = await Rider.findOne({ riderId: req.riderId }).populate(
    "riderId",
    "name email phone"
  );
  if (!rider) return next(new AppError("Rider not found", 404));
  res.status(200).json({ status: "success", data: { rider } });
});

// ========================================
// Update Rider
// ========================================
exports.Update = catchAsync(async (req, res, next) => {
  // 1️⃣ Block password update completely
  if (req.body.password || req.body.passwordConfirm) {
    return next(
      new AppError("Password updates must use a dedicated endpoint", 400)
    );
  }

  // 2️⃣ Find Rider to get userId
  const rider = await Rider.findOne({ riderId: req.riderId });
  if (!rider) return next(new AppError("Rider not found", 404));

  const userId = rider.riderId;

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

  // 5️⃣ Update Rider fields
  const riderSchemaPaths = Object.keys(Rider.schema.paths);
  const riderUpdate = {};

  for (const key of Object.keys(req.body)) {
    if (riderSchemaPaths.includes(key)) {
      riderUpdate[key] = req.body[key];
    }
  }

  const updatedRider = await Rider.findOneAndUpdate(
    { riderId: req.riderId },
    riderUpdate,
    {
      new: true,
      runValidators: true,
    }
  ).populate("riderId", "name email phone displayName profilePicURL address");

  res.status(200).json({
    status: "success",
    data: { rider: updatedRider },
  });
});

// ========================================
// Soft Delete Rider
// ========================================
exports.Delete = catchAsync(async (req, res, next) => {
  const rider = await Rider.findOne({ riderId: req.riderId });
  if (!rider) return next(new AppError("Rider not found", 404));

  rider.isActive = false;
  await rider.save();

  res.status(200).json({ status: "success", message: "Rider deactivated" });
});

// ========================================
// Update Rider Preferences
// ========================================
exports.UpdatePreferences = catchAsync(async (req, res, next) => {
  const { preferences } = req.body;
  const rider = await Rider.findOneAndUpdate(
    { riderId: req.riderId },
    { preferences, updatedAt: new Date() },
    { new: true }
  );

  if (!rider) return next(new AppError("Rider not found", 404));
  res.status(200).json({ status: "success", data: { rider } });
});

// ========================================
// Update Payment Method
// ========================================
exports.UpdatePaymentMethod = catchAsync(async (req, res, next) => {
  const { paymentMethod } = req.body;
  const validMethods = ["cash", "card", "wallet"];
  if (!validMethods.includes(paymentMethod))
    return next(new AppError("Invalid payment method", 400));

  const rider = await Rider.findOneAndUpdate(
    { riderId: req.riderId },
    { preferredPaymentMethod: paymentMethod, updatedAt: new Date() },
    { new: true }
  );

  if (!rider) return next(new AppError("Rider not found", 404));
  res.status(200).json({ status: "success", data: { rider } });
});

// ========================================
// Add Saved Location
// ========================================
exports.AddSavedLocation = catchAsync(async (req, res, next) => {
  const { locationType, location } = req.body;
  const rider = await Rider.findOne({ riderId: req.riderId });
  if (!rider) return next(new AppError("Rider not found", 404));

  const locationData = { ...location, createdAt: new Date() };
  if (locationType === "home" || locationType === "work") {
    rider.savedLocations[locationType] = locationData;
  } else if (locationType === "favorite") {
    rider.savedLocations.favorites.push(locationData);
  }

  await rider.save();
  res.status(200).json({ status: "success", data: { rider } });
});

// ========================================
// Remove Saved Location
// ========================================
exports.RemoveSavedLocation = catchAsync(async (req, res, next) => {
  const { locationType, locationId } = req.body;
  const rider = await Rider.findOne({ riderId: req.riderId });
  if (!rider) return next(new AppError("Rider not found", 404));

  if (locationType === "home" || locationType === "work") {
    rider.savedLocations[locationType] = null;
  } else if (locationType === "favorite" && locationId) {
    rider.savedLocations.favorites = rider.savedLocations.favorites.filter(
      (f) => f.id !== locationId
    );
  }

  await rider.save();
  res.status(200).json({ status: "success", data: { rider } });
});

// ========================================
// Increment Ride Count
// ========================================
exports.IncrementRideCount = catchAsync(async (req, res, next) => {
  const rider = await Rider.findOne({ riderId: req.riderId });
  if (!rider) return next(new AppError("Rider not found", 404));

  rider.totalRides += 1;
  rider.lastActive = new Date();
  await rider.save();

  res.status(200).json({ status: "success", data: { rider } });
});
