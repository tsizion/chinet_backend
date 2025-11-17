const express = require("express");
const router = express.Router();
const riderController = require("../controllers/riderController");
const { protectRider } = require("../../middleware/authorization");

// Public methods (no protectRider)
const publicMethods = ["Create", "CreateWithUserId", "ReadAll"];

// Methods that require rider authentication
const protectedMethods = [
  "ReadMe",
  "Update",
  "Delete",
  "UpdatePreferences",
  "UpdatePaymentMethod",
  "AddSavedLocation",
  "RemoveSavedLocation",
  "IncrementRideCount"
];

// Automatically generate routes
Object.keys(riderController).forEach((methodName) => {
  const handler = riderController[methodName];
  const lower = methodName.toLowerCase();
  let httpMethod = "get";

  if (lower.startsWith("create")) httpMethod = "post";
  if (lower.startsWith("read")) httpMethod = "get";
  if (lower.startsWith("update")) httpMethod = "patch";
  if (lower.startsWith("delete")) httpMethod = "delete";

  let path = `/${methodName}`;

  if (protectedMethods.includes(methodName)) {
    router[httpMethod](path, protectRider, handler);
  } else if (publicMethods.includes(methodName)) {
    router[httpMethod](path, handler);
  } else {
    router[httpMethod](path, protectRider, handler);
  }
});

module.exports = router;
