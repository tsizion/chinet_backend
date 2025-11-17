const express = require("express");
const router = express.Router();
const userController = require("../controllers/userControllers");
const { protectUser, protectAdmin } = require("../../middleware/authorization");

// Methods that require :id parameter (for admin only)
const methodsWithId = ["ReadOne", "DeleteByAdmin", "getByRole", "getByPhone"];

// Methods that require protectAdmin
const adminMethods = [
  "ReadAll",
  "ReadOne",
  "DeleteByAdmin",
  "getByRole",
  "getByPhone",
  // new admin route
];

// Methods that require protectUser
const userMethods = [
  "ReadMe",
  "Update",
  "Delete",
  "updateFCMToken",
  "updatePassword",
];

// Methods that are public (no protection)
const publicMethods = ["Create", "DeleteAllUsers"];

// Automatically register routes
Object.keys(userController).forEach((methodName) => {
  const handler = userController[methodName];
  let httpMethod = "get";

  if (methodName.startsWith("Create")) httpMethod = "post";
  if (methodName.startsWith("Read")) httpMethod = "get";
  if (methodName.startsWith("Update")) httpMethod = "patch";
  if (methodName.startsWith("Delete")) httpMethod = "delete";

  // Route path = exact function name
  let path = "/" + methodName;

  // Add :id if necessary
  if (methodsWithId.includes(methodName)) {
    path += "/:id";
  }

  // Attach appropriate middleware
  if (publicMethods.includes(methodName)) {
    router[httpMethod](path, handler);
  } else if (adminMethods.includes(methodName)) {
    router[httpMethod](path, protectAdmin, handler);
  } else if (userMethods.includes(methodName)) {
    router[httpMethod](path, protectUser, handler);
  } else {
    // default to protectUser for safety
    router[httpMethod](path, protectUser, handler);
  }
});

module.exports = router;
