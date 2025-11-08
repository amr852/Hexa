import express from "express";
import { signup, login, verifyEmail, resendVerificationEmail, forgotPassword, resetPassword } from "../controllers/authController.js";
import upload from "../middleware/upload.js";

const router = express.Router();

// For vendor signup: handle taxCard and logo
router.post("/signup", upload.fields([
  { name: "taxCard", maxCount: 1 },
  { name: "logo", maxCount: 1 }
]), signup);

router.post("/login", login);
router.get("/verify-email/:token", verifyEmail);
router.post("/resend-verification", resendVerificationEmail);
router.post("/forgot-password", forgotPassword);
router.post("/reset-password/:token", resetPassword);

export default router;
