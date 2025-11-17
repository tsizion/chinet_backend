const AppError = require("../../ErrorHandlers/appError");
const authUtils = require("../../Utils/authUtils");
const catchAsync = require("../../ErrorHandlers/catchAsync");
const User = require("../../User/models/usermodel");

exports.Login = catchAsync(async (req, res, next) => {
  const { email, phone, password } = req.body;

  if ((!email && !phone) || !password) {
    return next(
      new AppError(
        "Email or phone and password must be provided to log in.",
        401
      )
    );
  }

  // Find user by email or phone
  const user = await User.findOne({
    $or: [{ email: email || null }, { phone: phone || null }],
  }).select("+password");

  if (!user) return next(new AppError("User not found!", 404));

  // Check password
  const isPasswordCorrect = await user.correctPassword(password);
  if (!isPasswordCorrect) {
    return next(new AppError("Incorrect credentials.", 403));
  }

  // Generate JWT
  const token = await authUtils.signToken(user._id);

  // Return user data with role
  res.status(200).json({
    status: "success",
    token,
    data: {
      id: user._id,
      role: user.role, // "rider" | "driver" | "admin"
      name: user.name,
      displayName: user.displayName,
      email: user.email,
      phone: user.phone,
      isVerified: user.isVerified,
      isApproved: user.isApproved,
      isActive: user.isActive,
    },
  });
});
