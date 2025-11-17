const express = require("express");
const router = express.Router();
const userController = require("../controllers/userControllers");
const { protectUser, protectAdmin } = require("../../middleware/authorization");

// Routes that truly require :id
const routesWithId = ["ReadOne", "DeleteByAdmin"];

// Routes that require admin protection
const adminMethods = [
  "ReadAll",
  "ReadOne",
  "DeleteByAdmin",
  "getByRole",
  "getByPhone",
];

// Routes that require user protection
const userMethods = [
  "ReadMe",
  "Update",
  "Delete",
  "updateFCMToken",
  "updatePassword",
];

// Public routes
const publicMethods = ["Create", "DeleteAllUsers"];

// Automatically register routes
Object.keys(userController).forEach((methodName) => {
  const handler = userController[methodName];
  let httpMethod = "get";

  const lowerName = methodName.toLowerCase();

  if (lowerName.startsWith("create")) httpMethod = "post";
  if (lowerName.startsWith("read")) httpMethod = "get";
  if (lowerName.startsWith("update")) httpMethod = "patch";
  if (lowerName.startsWith("delete")) httpMethod = "delete";

  // Default path
  let path = `/${methodName}`;

  // Only append :id for routes that need it
  if (routesWithId.includes(methodName)) {
    path += "/:id";
  } else if (methodName === "getByRole") {
    path += "/:role"; // Use :role instead of :id
  } else if (methodName === "getByPhone") {
    path += "/:phone"; // Use :phone instead of :id
  }

  // Attach middleware
  if (publicMethods.includes(methodName)) {
    router[httpMethod](path, handler);
  } else if (adminMethods.includes(methodName)) {
    router[httpMethod](path, protectAdmin, handler);
  } else if (userMethods.includes(methodName)) {
    router[httpMethod](path, protectUser, handler);
  } else {
    router[httpMethod](path, protectUser, handler);
  }
});

module.exports = router;
