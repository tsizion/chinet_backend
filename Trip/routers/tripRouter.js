const express = require("express");
const router = express.Router();
const tripController = require("../controllers/TripController");
const {
  protectRider,
  protectDriver,
} = require("../../middleware/authorization");

// Public methods (no authentication required)
const publicMethods = ["Create", "ReadAll", "ReadOne"];

// Protected methods (require authentication)
const protectedMethods = [
  "Update",
  "Cancel",
  "Complete",
  "UpdateDriverLocation",
];

// Automatically generate routes based on controller method names
Object.keys(tripController).forEach((methodName) => {
  const handler = tripController[methodName];
  const lower = methodName.toLowerCase();
  let httpMethod = "get";

  if (lower.startsWith("create")) httpMethod = "post";
  if (lower.startsWith("read")) httpMethod = "get";
  if (lower.startsWith("update")) httpMethod = "patch";
  if (lower.startsWith("cancel") || lower.startsWith("complete"))
    httpMethod = "patch";

  let path = `/${methodName}`;

  if (protectedMethods.includes(methodName)) {
    // You can apply driver or rider protection if needed
    router[httpMethod](path, protectRider, handler);
  } else if (publicMethods.includes(methodName)) {
    router[httpMethod](path, handler);
  } else {
    router[httpMethod](path, protectRider, handler);
  }
});

module.exports = router;
