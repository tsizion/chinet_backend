const express = require("express");
const router = express.Router();
const driverController = require("../controllers/driverController");
const {
  protectDriver,
  protectAdmin,
} = require("../../middleware/authorization");

// Methods that require driver protection
const methodsWithId = [
  "ReadOne",
  "Update",
  "Delete",
  "UpdateLocation",
  "UpdateEarnings",
  "GetByStatus",
  "GetOnlineDrivers",
];

// Admin-only methods
const adminOnlyMethods = ["Approve", "Suspend"];

// Public methods (no protection)
const publicMethods = ["Create", "CreateWithUserId", "ReadAll", "DeleteAll"];

// Automatically generate routes
Object.keys(driverController).forEach((methodName) => {
  const handler = driverController[methodName];
  const lower = methodName.toLowerCase();
  let httpMethod = "get";

  if (lower.startsWith("create")) httpMethod = "post";
  if (lower.startsWith("read")) httpMethod = "get";
  if (lower.startsWith("update")) httpMethod = "patch";
  if (lower.startsWith("delete")) httpMethod = "delete";
  if (lower.startsWith("approve") || lower.startsWith("suspend"))
    httpMethod = "post";

  let path = `/${methodName}`;

  // Add :id for ReadOne
  if (["ReadOne"].includes(methodName)) path += "/:id";

  // Admin-only methods
  if (adminOnlyMethods.includes(methodName)) {
    router[httpMethod](path, protectAdmin, handler);
    return;
  }

  // Driver-protected methods
  if (methodsWithId.includes(methodName)) {
    router[httpMethod](path, protectDriver, handler);
    return;
  }

  // Public methods
  if (publicMethods.includes(methodName)) {
    router[httpMethod](path, handler);
    return;
  }

  // Default protection
  router[httpMethod](path, protectDriver, handler);
});

module.exports = router;
