const { validationResult } = require("express-validator");
const AppError = require("../../ErrorHandlers/appError");
const catchAsync = require("../../ErrorHandlers/catchAsync");
const Trip = require("../models/tripModel");
const User = require("../../User/models/usermodel");

exports.Create = catchAsync(async (req, res, next) => {
  // 1️⃣ Validation check
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return next(new AppError("Validation failed", 400, errors.array()));
  }

  // 2️⃣ Set riderId from logged-in user
  req.body.riderId = req.riderId;

  // 3️⃣ If driverId is provided, validate it exists and is a driver
  if (req.body.driverId) {
    const driver = await User.findById(req.body.driverId);
    if (!driver || driver.role !== "driver") {
      return next(new AppError("Invalid driverId provided", 400));
    }
  }

  // 4️⃣ Create the trip
  const trip = await Trip.create(req.body);

  res.status(201).json({ status: "success", data: { trip } });
});

// Read all trips
exports.ReadAll = catchAsync(async (req, res) => {
  const trips = await Trip.find().populate(
    "riderId driverId",
    "name email phone"
  );
  res
    .status(200)
    .json({ status: "success", results: trips.length, data: trips });
});

// Read one trip
exports.ReadOne = catchAsync(async (req, res, next) => {
  const trip = await Trip.findById(req.params.id).populate(
    "riderId driverId",
    "name email phone"
  );
  if (!trip) return next(new AppError("Trip not found", 404));
  res.status(200).json({ status: "success", data: trip });
});
exports.ReadMe = catchAsync(async (req, res) => {
  const trips = await Trip.find({ riderId: req.riderId }).populate(
    "driverId",
    "name email phone"
  );
  res
    .status(200)
    .json({ status: "success", results: trips.length, data: trips });
});
// Update trip
exports.Update = catchAsync(async (req, res, next) => {
  const trip = await Trip.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });
  if (!trip) return next(new AppError("Trip not found", 404));
  res.status(200).json({ status: "success", data: trip });
});

// Cancel trip
exports.Cancel = catchAsync(async (req, res, next) => {
  const trip = await Trip.findById(req.params.id);
  if (!trip) return next(new AppError("Trip not found", 404));

  trip.status = "cancelled";
  trip.cancelledBy = req.body.cancelledBy;
  trip.cancellationReason = req.body.reason || null;
  await trip.save();

  res.status(200).json({ status: "success", data: trip });
});

// Complete trip
exports.Complete = catchAsync(async (req, res, next) => {
  const trip = await Trip.findById(req.params.id);
  if (!trip) return next(new AppError("Trip not found", 404));

  trip.status = "completed";
  trip.finalFare = req.body.finalFare;
  trip.actualDistance = req.body.actualDistance;
  trip.actualDuration = req.body.actualDuration;
  trip.paymentStatus = "completed";
  await trip.save();

  res.status(200).json({ status: "success", data: trip });
});

// Update driver location
exports.UpdateDriverLocation = catchAsync(async (req, res, next) => {
  const trip = await Trip.findById(req.params.id);
  if (!trip) return next(new AppError("Trip not found", 404));

  trip.driverLocation = {
    latitude: req.body.latitude,
    longitude: req.body.longitude,
  };
  await trip.save();

  res.status(200).json({ status: "success", data: trip });
});
