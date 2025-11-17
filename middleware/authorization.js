const jwt = require("jsonwebtoken");
const AppError = require("../ErrorHandlers/appError");
const User = require("../User/models/usermodel");

// -------------------------
// General JWT verification
// -------------------------
const verifyToken = async (req, roleName) => {
  let token;
  if (req.headers.authorization?.startsWith("Bearer")) {
    token = req.headers.authorization.split(" ")[1];
  }

  if (!token) throw new AppError("Not authorized. Please log in.", 401);

  const decoded = jwt.verify(token, process.env.JWT_SECRET);
  const user = await User.findById(decoded.id);
  if (!user)
    throw new AppError("User not found. Not authorized. Please log in.", 404);
  if (!user.isActive) throw new AppError("User is inactive.", 403);

  if (roleName && user.role !== roleName) {
    throw new AppError("Access denied. Insufficient permissions.", 403);
  }

  return user._id;
};

// -------------------------
// Middleware for specific roles
// -------------------------
const protectUser = async (req, res, next) => {
  try {
    req.userId = await verifyToken(req);
    next();
  } catch (err) {
    next(err);
  }
};

const protectRider = async (req, res, next) => {
  try {
    req.riderId = await verifyToken(req, "rider");
    next();
  } catch (err) {
    next(err);
  }
};

const protectDriver = async (req, res, next) => {
  try {
    req.driverId = await verifyToken(req, "driver");
    next();
  } catch (err) {
    next(err);
  }
};

const protectAdmin = async (req, res, next) => {
  try {
    req.adminId = await verifyToken(req, "admin");
    next();
  } catch (err) {
    next(err);
  }
};

module.exports = {
  protectUser,
  protectRider,
  protectDriver,
  protectAdmin,
};
