const catchAsync = require("../../ErrorHandlers/catchAsync");
const AppError = require("../../ErrorHandlers/appError");
const Notification = require("../models/notificationModel");

// Create notification
exports.Create = catchAsync(async (req, res, next) => {
  const notification = await Notification.create(req.body);
  res.status(201).json({ status: "success", data: { notification } });
});

// Read all notifications
exports.ReadAll = catchAsync(async (req, res, next) => {
  const notifications = await Notification.find().populate("userId", "name email phone");
  res.status(200).json({ status: "success", results: notifications.length, data: { notifications } });
});

// Read notification by ID
exports.ReadOne = catchAsync(async (req, res, next) => {
  const notification = await Notification.findById(req.params.id).populate("userId", "name email phone");
  if (!notification) return next(new AppError("Notification not found", 404));
  res.status(200).json({ status: "success", data: { notification } });
});

// Update notification
exports.Update = catchAsync(async (req, res, next) => {
  const notification = await Notification.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!notification) return next(new AppError("Notification not found", 404));
  res.status(200).json({ status: "success", data: { notification } });
});

// Delete notification
exports.Delete = catchAsync(async (req, res, next) => {
  const notification = await Notification.findByIdAndDelete(req.params.id);
  if (!notification) return next(new AppError("Notification not found", 404));
  res.status(200).json({ status: "success", message: "Notification deleted" });
});
