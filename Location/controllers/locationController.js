const { validationResult } = require("express-validator");
const AppError = require("../../ErrorHandlers/appError");
const catchAsync = require("../../ErrorHandlers/catchAsync");
const Location = require("../models/locationModel");

// ========================================
// Create or update driver location
// ========================================
exports.Upsert = catchAsync(async (req, res, next) => {
  const { driverId, latitude, longitude, heading, speed, accuracy, isAvailable, isOnline, currentTripId, address } = req.body;

  let location = await Location.findOne({ driverId });
  if (!location) {
    location = await Location.create({ driverId, latitude, longitude, heading, speed, accuracy, isAvailable, isOnline, currentTripId, address });
  } else {
    location.latitude = latitude ?? location.latitude;
    location.longitude = longitude ?? location.longitude;
    location.heading = heading ?? location.heading;
    location.speed = speed ?? location.speed;
    location.accuracy = accuracy ?? location.accuracy;
    location.isAvailable = isAvailable ?? location.isAvailable;
    location.isOnline = isOnline ?? location.isOnline;
    location.currentTripId = currentTripId ?? location.currentTripId;
    location.address = address ?? location.address;
    await location.save();
  }

  res.status(200).json({ status: "success", data: { location } });
});

// ========================================
// Get location by driverId
// ========================================
exports.ReadOne = catchAsync(async (req, res, next) => {
  const { driverId } = req.params;
  const location = await Location.findOne({ driverId });
  if (!location) return next(new AppError("Location not found", 404));

  res.status(200).json({ status: "success", data: { location } });
});

// ========================================
// Read all locations
// ========================================
exports.ReadAll = catchAsync(async (req, res, next) => {
  const locations = await Location.find().populate("driverId", "name email phone");
  res.status(200).json({ status: "success", results: locations.length, data: { locations } });
});

// ========================================
// Delete location
// ========================================
exports.Delete = catchAsync(async (req, res, next) => {
  const { driverId } = req.params;
  const location = await Location.findOneAndDelete({ driverId });
  if (!location) return next(new AppError("Location not found", 404));

  res.status(200).json({ status: "success", message: "Location deleted" });
});
