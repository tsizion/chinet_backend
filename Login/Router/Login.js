const express = require("express");
const router = express.Router();
const { Login } = require("../Controller/login");

router.post("/", Login); // Read all users

module.exports = router;
