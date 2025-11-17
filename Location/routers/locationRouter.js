const express = require("express");
const router = express.Router();
const locationController = require("../controllers/locationController");
const { protectDriver } = require("../../middleware/authorization");

// Public methods
const publicMethods = ["ReadAll", "ReadOne"];

// Protected methods
const protectedMethods = ["Upsert", "Delete"];

// Auto-generate routes
Object.keys(locationController).forEach((methodName) => {
  const handler = locationController[methodName];
  const lower = methodName.toLowerCase();
  let httpMethod = "get";

  if (lower.startsWith("create") || lower.startsWith("upsert")) httpMethod = "post";
  if (lower.startsWith("read")) httpMethod = "get";
  if (lower.startsWith("update")) httpMethod = "patch";
  if (lower.startsWith("delete")) httpMethod = "delete";

  let path = `/${methodName}`;

  if (protectedMethods.includes(methodName)) {
    router[httpMethod](path, protectDriver, handler);
  } else if (publicMethods.includes(methodName)) {
    router[httpMethod](path, handler);
  } else {
    router[httpMethod](path, protectDriver, handler);
  }
});

module.exports = router;
