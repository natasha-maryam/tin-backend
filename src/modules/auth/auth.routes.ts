import { Router } from "express";
import { 
  signup,
  login,
  getProfile, 
  sendVerificationEmail, 
  checkEmailVerification,
  verifyEmailOTP
} from "./auth.controller";
import { verifyAuth } from "../../middleware/authMiddleware";

const router = Router();

// Email verification endpoints
router.post("/verify-email/send", sendVerificationEmail);     // Send verification email
router.post("/verify-email/verify", verifyEmailOTP);          // Verify OTP
router.post("/verify-email/check", checkEmailVerification);   // Check if email is verified

// Authentication endpoints
router.post("/login", login);                    // Login with email

// User registration and profile endpoints
router.post("/signup", signup);                  // Create user profile after email verification
router.get("/profile", verifyAuth, getProfile);  // Get user profile (protected)

export { router as authRoutes };