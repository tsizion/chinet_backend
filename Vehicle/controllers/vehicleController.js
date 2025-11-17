const Vehicle = require("../models/vehicleModel");
const catchAsync = require("../../ErrorHandlers/catchAsync");
const AppError = require("../../ErrorHandlers/appError");

// Create new vehicle
exports.Create = catchAsync(async (req, res, next) => {
  const vehicle = await Vehicle.create(req.body);
  res.status(201).json({ status: "success", data: { vehicle } });
});

// Get vehicle by ID
exports.ReadOne = catchAsync(async (req, res, next) => {
  const vehicle = await Vehicle.findById(req.params.id).populate("driverId", "name email phone");
  if (!vehicle) return next(new AppError("Vehicle not found", 404));
  res.status(200).json({ status: "success", data: { vehicle } });
});

// Get all vehicles
exports.ReadAll = catchAsync(async (req, res, next) => {
  const vehicles = await Vehicle.find().populate("driverId", "name email phone");
  res.status(200).json({ status: "success", results: vehicles.length, data: { vehicles } });
});

// Update vehicle
exports.Update = catchAsync(async (req, res, next) => {
  const vehicle = await Vehicle.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!vehicle) return next(new AppError("Vehicle not found", 404));
  res.status(200).json({ status: "success", data: { vehicle } });
});

// Delete vehicle (soft delete)
exports.Delete = catchAsync(async (req, res, next) => {
  const vehicle = await Vehicle.findByIdAndUpdate(req.params.id, { isActive: false, status: "suspended" }, { new: true });
  if (!vehicle) return next(new AppError("Vehicle not found", 404));
  res.status(200).json({ status: "success", message: "Vehicle deactivated", data: { vehicle } });
});
