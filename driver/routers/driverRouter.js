const express = require("express");
const router = express.Router();
const driverController = require("../controllers/driverController");
const { protectDriver } = require("../../middleware/authorization");

// Methods that require :id or logged-in driver protection
const methodsWithId = [
  "ReadOne",
  "Update",
  "Delete",
  "UpdateLocation",
  "UpdateEarnings",
  "Approve",
  "Suspend",
  "GetByStatus",
  "GetOnlineDrivers",
];

// Public methods (no protectDriver)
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
  if (lower.startsWith("approve") || lower.startsWith("suspend")) httpMethod = "post";

  let path = `/${methodName}`;

  // Add :id for ReadOne, Update, Delete if required
  if (["ReadOne"].includes(methodName)) path += "/:id";

  // Middleware assignment
  if (methodsWithId.includes(methodName)) {
    router[httpMethod](path, protectDriver, handler);
  } else if (publicMethods.includes(methodName)) {
    router[httpMethod](path, handler);
  } else {
    router[httpMethod](path, protectDriver, handler);
  }
});

module.exports = router;
