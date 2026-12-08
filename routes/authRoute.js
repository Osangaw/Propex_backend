const express = require("express");
const { signUp, signIn, verifyEmail, forgotPassword, resetPassword } = require("../controllers/auth");
const validate = require("../validators/validate");
const { signUpValidator, loginValidator } = require("../validators/auth");

const router = express.Router();

router.post("/signup", validate(signUpValidator), signUp);
router.post("/signin", validate(loginValidator), signIn);
router.post("/verifyEmail", verifyEmail);
router.post("/forgot-password", forgotPassword);
router.post("/reset-password/:token", resetPassword);
module.exports = router;
