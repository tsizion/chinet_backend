const express = require("express");
const router = express.Router();
const vehicleController = require("../controllers/vehicleController");
const { protectDriver, protectAdmin } = require("../../middleware/authorization");

// Methods requiring :id
const routesWithId = ["ReadOne", "Update", "Delete"];

// Admin-only methods
const adminMethods = ["ReadAll"];

// Driver-protected methods
const driverMethods = ["Create", ...routesWithId];

// Public methods
const publicMethods = ["DeleteAll"];

// Automatically register routes
Object.keys(vehicleController).forEach((methodName) => {
  const handler = vehicleController[methodName];
  let httpMethod = "get";

  const lowerName = methodName.toLowerCase();
  if (lowerName.startsWith("create")) httpMethod = "post";
  if (lowerName.startsWith("read")) httpMethod = "get";
  if (lowerName.startsWith("update")) httpMethod = "patch";
  if (lowerName.startsWith("delete")) httpMethod = "delete";

  let path = `/${methodName}`;

  if (routesWithId.includes(methodName)) path += "/:id";

  if (adminMethods.includes(methodName)) {
    router[httpMethod](path, protectAdmin, handler);
  } else if (driverMethods.includes(methodName)) {
    router[httpMethod](path, protectDriver, handler);
  } else if (publicMethods.includes(methodName)) {
    router[httpMethod](path, handler);
  } else {
    router[httpMethod](path, handler);
  }
});

module.exports = router;
