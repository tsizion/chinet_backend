const express = require("express");
const router = express.Router();
const tripController = require("../controllers/TripController");
const {
  protectRider,
  protectAdmin,
} = require("../../middleware/authorization");

// Methods that require :id in path
const methodsWithId = [
  "ReadOne",
  "Update",
  "Cancel",
  "Complete",
  "UpdateDriverLocation",
];

// Automatically generate routes
Object.keys(tripController).forEach((methodName) => {
  const handler = tripController[methodName];
  const lower = methodName.toLowerCase();
  let httpMethod = "get";

  if (lower.startsWith("create")) httpMethod = "post";
  if (lower.startsWith("read")) httpMethod = "get";
  if (lower.startsWith("update")) httpMethod = "patch";
  if (lower.startsWith("cancel") || lower.startsWith("complete"))
    httpMethod = "patch";

  // Add :id for methods that need it
  let path = `/${methodName}`;
  if (methodsWithId.includes(methodName)) path += "/:id";

  // Assign middleware
  if (["ReadAll", "ReadOne"].includes(methodName)) {
    // Only admins can read trips
    router[httpMethod](path, protectAdmin, handler);
  } else {
    // Rider-protected for other actions (Create, Update, Cancel, etc.)
    router[httpMethod](path, protectRider, handler);
  }
});

// -----------------------------
// Add ReadMe route (rider trips)
// -----------------------------
router.get("/ReadMe", protectRider, tripController.ReadMe);

module.exports = router;
