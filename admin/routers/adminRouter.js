const express = require("express");
const router = express.Router();
const adminController = require("../controllers/adminController");
const { protectAdmin } = require("../../middleware/authorization");

// Methods that require :id (admin-only)
const methodsWithId = [
  "ReadOne",
  "Update",
  "Delete",
  "UpdatePermissions",
  "LogAction",
  "UpdateLastActive",
  "HasPermission",
];

// Public methods (no protectAdmin)
const publicMethods = ["Create", "CreateWithUserId", "ReadAll"];

// Automatically generate routes
Object.keys(adminController).forEach((methodName) => {
  const handler = adminController[methodName];
  let httpMethod = "get";

  if (methodName.startsWith("Create")) httpMethod = "post";
  if (methodName.startsWith("Read")) httpMethod = "get";
  if (methodName.startsWith("Update")) httpMethod = "patch";
  if (methodName.startsWith("Delete")) httpMethod = "delete";
  if (methodName.startsWith("Log") || methodName.startsWith("Has"))
    httpMethod = "post";

  // Route path = exact controller name
  let path = `/${methodName}`;

  // Add :id if required
  if (methodsWithId.includes(methodName)) path += "/:id";

  // Attach middleware
  if (publicMethods.includes(methodName)) {
    router[httpMethod](path, handler);
  } else {
    router[httpMethod](path, protectAdmin, handler);
  }
});

module.exports = router;
