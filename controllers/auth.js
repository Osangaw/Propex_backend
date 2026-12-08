const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/user");
const Token = require("../models/token");
const { sendEmail } = require("../util/emailService");
const { signUpValidator, loginValidator } = require("../validators/auth");
const { formatZodError } = require("../util/errorZod");

const generateToken = (user) => {
  return jwt.sign(
    { id: user._id, email: user.email, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: "7d" },
  );
};

exports.signUp = async (req, res) => {
  const signUpResult = signUpValidator.safeParse(req.body);
  if (!signUpResult.success) {
    return res.status(400).json({
      errors: formatZodError(signUpResult.error.issues),
    });
  }

  const { name, email, phoneNumber, password, accountType } = req.body;

  try {
    const existingUser = await User.findOne({ email: email.toLowerCase().trim() });
    if (existingUser) {
      return res.status(400).json({ message: "Email already registered" });
    }

    const salt = await bcrypt.genSalt(10);
    const encryptedPassword = await bcrypt.hash(password, salt);

    const newUser = new User({
      name,
      email: email.toLowerCase().trim(),
      phoneNumber,
      password: encryptedPassword,
      accountType: accountType || "user",
      isVerified: false,
    });

    await newUser.save();

    try {
      const otp = Math.floor(100000 + Math.random() * 900000);
      const token = new Token({ email: newUser.email, token: otp });
      await token.save();
      // await sendEmail(newUser.email, otp); // Uncomment when email is configured
    } catch (e) {
      console.log("OTP failed but user created", e);
    }

    return res.status(201).json({
      message: "User registered successfully",
    });
  } catch (error) {
    console.error("Signup Error:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

exports.signIn = async (req, res) => {
  const loginResult = loginValidator.safeParse(req.body);
  if (!loginResult.success) {
    return res.status(400).json({
      message: formatZodError(loginResult.error.issues),
    });
  }

  try {
    const { email, password } = req.body;
    const normalizedEmail = email.toLowerCase().trim();

    const user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      return res
        .status(404)
        .json({ message: "No account exists with this email address." });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res
        .status(401)
        .json({ message: "Invalid password. Please try again." });
    }

    const token = generateToken(user);

    const userResponse = user.toObject();
    delete userResponse.password;

    return res.status(200).json({
      message: "User sign in successfully",
      user: userResponse,
      token: token,
    });
  } catch (error) {
    console.error("SignIn Error:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

exports.verifyEmail = async (req, res) => {
  const { email, verifyToken } = req.body;
  try {
    const tokenRecord = await Token.findOne({ email, token: verifyToken });

    if (!tokenRecord) {
      return res.status(400).json({ message: "Invalid or expired token" });
    }

    await User.findOneAndUpdate({ email }, { isVerified: true });
    await Token.deleteOne({ _id: tokenRecord._id });

    return res.status(200).json({ message: "Email verified successfully" });
  } catch (error) {
    console.error("Verification Error:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

// --- FORGOT PASSWORD ---
exports.forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ message: "Please enter your email address." });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      return res
        .status(404)
        .json({ message: "No account exists with this email address." });
    }

    // Clear any existing reset tokens for this email
    await Token.deleteMany({ email: normalizedEmail });

    const resetToken = crypto.randomBytes(32).toString("hex");
    await new Token({
      email: normalizedEmail,
      token: resetToken,
    }).save();

    const resetUrl = `${process.env.CLIENT_URL || "http://localhost:3000"}/reset-password/${resetToken}`;

    try {
      // Uncomment once emailService is active in production:
      // await sendEmail(normalizedEmail, `Reset your Propex password: ${resetUrl}`);
    } catch (mailErr) {
      console.error("Reset email send failed:", mailErr);
    }

    return res.status(200).json({
      message: "Password reset link generated. Check your email to continue.",
      ...(process.env.NODE_ENV !== "production" && { resetUrl }),
    });
  } catch (error) {
    console.error("ForgotPassword Error:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

// --- RESET PASSWORD ---
exports.resetPassword = async (req, res) => {
  try {
    const { token } = req.params;
    const { password } = req.body;

    if (!password || password.length < 6) {
      return res
        .status(400)
        .json({ message: "New password must be at least 6 characters." });
    }

    const tokenRecord = await Token.findOne({ token });
    if (!tokenRecord) {
      return res
        .status(400)
        .json({ message: "Reset link is invalid or has expired." });
    }

    const salt = await bcrypt.genSalt(10);
    const encryptedPassword = await bcrypt.hash(password, salt);

    await User.findOneAndUpdate(
      { email: tokenRecord.email },
      { password: encryptedPassword }
    );

    // Delete the token so the link cannot be reused
    await Token.deleteOne({ _id: tokenRecord._id });

    return res.status(200).json({
      message: "Password updated successfully. You can now sign in.",
    });
  } catch (error) {
    console.error("ResetPassword Error:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

exports.updateHome = async (req, res) => {
  try {
  } catch (e) {
    console.error("Update Home Error:", e);
  }
};