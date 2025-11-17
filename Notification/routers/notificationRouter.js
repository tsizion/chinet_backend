const express = require("express");
const router = express.Router();
const notificationController = require("../controllers/notificationController");
const { protectUser } = require("../../middleware/authorization");

// Public methods
const publicMethods = ["ReadAll", "ReadOne"];

// Protected methods
const protectedMethods = ["Create", "Update", "Delete"];

// Auto-generate routes
Object.keys(notificationController).forEach((methodName) => {
  const handler = notificationController[methodName];
  const lower = methodName.toLowerCase();
  let httpMethod = "get";

  if (lower.startsWith("create")) httpMethod = "post";
  if (lower.startsWith("read")) httpMethod = "get";
  if (lower.startsWith("update")) httpMethod = "patch";
  if (lower.startsWith("delete")) httpMethod = "delete";

  let path = `/${methodName}`;

  if (protectedMethods.includes(methodName)) {
    router[httpMethod](path, protectUser, handler);
  } else if (publicMethods.includes(methodName)) {
    router[httpMethod](path, handler);
  } else {
    router[httpMethod](path, protectUser, handler);
  }
});

module.exports = router;
