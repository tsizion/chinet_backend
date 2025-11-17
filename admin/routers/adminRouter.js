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
const publicMethods = ["Create", "CreateWithUserId", "ReadAll", "DeleteAll"];

// Automatically generate routes
Object.keys(adminController).forEach((methodName) => {
  const handler = adminController[methodName];

  // convert methodName to lowercase for case-insensitive matching
  const lower = methodName.toLowerCase();

  let httpMethod = "get";

  if (lower.startsWith("create")) httpMethod = "post";
  if (lower.startsWith("read")) httpMethod = "get";
  if (lower.startsWith("update")) httpMethod = "patch";
  if (lower.startsWith("delete")) httpMethod = "delete";
  if (lower.startsWith("log") || lower.startsWith("has")) httpMethod = "post";

  // Route path = exact controller name
  let path = `/${methodName}`;

  // Add :id if required
  if (methodsWithId.includes(methodName)) path += "/:id";

  // Attach middleware: always protect methods with :id
  if (methodsWithId.includes(methodName)) {
    router[httpMethod](path, protectAdmin, handler);
  } else if (publicMethods.includes(methodName)) {
    router[httpMethod](path, handler);
  } else {
    router[httpMethod](path, protectAdmin, handler);
  }
});

module.exports = router;
