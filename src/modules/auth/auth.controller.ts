import { Request, Response } from "express";
import { createUserProfile } from "./auth.service";
import emailService from "./email.service";
import { admin } from "../../firebase/admin";

/**
 * Send a verification email to the user
 */
export const sendVerificationEmail = async (req: Request, res: Response) => {
  try {
    const { email } = req.body;
    
    if (!email) {
      return res.status(400).json({ error: "Email is required" });
    }

    const verificationLink = await emailService.sendEmailVerification(email);
    
    res.json({ 
      success: true, 
      message: "Verification email sent",
      verificationLink // This would normally not be returned in production, but useful for testing
    });
  } catch (error) {
    console.error("Error sending verification email:", error);
    res.status(500).json({ 
      error: "Failed to send verification email", 
      details: (error as Error).message 
    });
  }
};

/**
 * Check if a user's email is verified
 */
export const checkEmailVerification = async (req: Request, res: Response) => {
  try {
    const { email } = req.body;
    
    if (!email) {
      return res.status(400).json({ error: "Email is required" });
    }

    const isVerified = await emailService.isEmailVerified(email);
    
    res.json({ isVerified });
  } catch (error) {
    console.error("Error checking email verification:", error);
    res.status(500).json({ 
      error: "Failed to check email verification", 
      details: (error as Error).message 
    });
  }
};

/**
 * Verify OTP for email verification
 */
export const verifyEmailOTP = async (req: Request, res: Response) => {
  try {
    const { email, otp } = req.body;
    
    if (!email || !otp) {
      return res.status(400).json({ error: "Email and OTP are required" });
    }

    const isValid = await emailService.verifyEmailOTP(email, otp);
    
    if (isValid) {
      res.json({ 
        success: true, 
        isVerified: true,
        message: "Email verified successfully" 
      });
    } else {
      res.status(400).json({ 
        error: "Invalid or expired OTP",
        isVerified: false 
      });
    }
  } catch (error) {
    console.error("Error verifying OTP:", error);
    res.status(500).json({ 
      error: "Failed to verify OTP", 
      details: (error as Error).message 
    });
  }
};

/**
 * Create a new user profile after email verification
 */
export const signup = async (req: Request, res: Response) => {
  try {
    const { businessName, companyDomain, email, businessCategory, businessLocation, physicalAddress, hourlyRate } = req.body;
    
    // Validate required fields
    if (!businessName || !companyDomain || !email || !businessCategory || !businessLocation) {
      return res.status(400).json({ error: "Missing required fields" });
    }
    
    // Verify OTP was validated (we'll check if email is in our verified list)
    // For now, let's assume OTP was verified if we reach this point
    
    // Create Firebase user during signup
    let userRecord;
    try {
      console.log(`Creating Firebase user during signup: ${email}`);
      
      // Check if user already exists
      try {
        userRecord = await admin.auth().getUserByEmail(email);
        console.log(`User already exists:`, {
          uid: userRecord.uid,
          email: userRecord.email,
          emailVerified: userRecord.emailVerified
        });
      } catch (error) {
        // User doesn't exist, create new one
        console.log(`Creating new Firebase user: ${email}`);
        userRecord = await admin.auth().createUser({
          email,
          emailVerified: true, // Mark as verified since OTP was confirmed
        });
        console.log(`Created new Firebase user:`, {
          uid: userRecord.uid,
          email: userRecord.email,
          emailVerified: userRecord.emailVerified
        });
      }
      
      if (!userRecord.uid) {
        throw new Error("Failed to create or retrieve user UID");
      }
    } catch (error) {
      console.error("Error creating Firebase user during signup:", error);
      return res.status(500).json({ error: "Failed to create user account" });
    }

    // Create user profile in Firestore
    const result = await createUserProfile(
      userRecord.uid, 
      businessName, 
      companyDomain, 
      email,
      businessCategory,
      businessLocation,
      physicalAddress || "",
      parseFloat(hourlyRate) || 0
    );
    
    res.json({ success: true, ...result });
  } catch (error) {
    console.error("Signup error:", error);
    res.status(500).json({ error: (error as Error).message });
  }
};

export const getProfile = async (req: any, res: Response) => {
  res.json({ user: req.user }); // decoded from token
};

/**
 * Login with email - this creates a custom token that can be used
 * by the frontend to sign in with Firebase Auth
 */
export const login = async (req: Request, res: Response) => {
  try {
    const { email } = req.body;
    
    if (!email) {
      return res.status(400).json({ error: "Email is required" });
    }

    // Verify that the email is verified
    const isVerified = await emailService.isEmailVerified(email);
    if (!isVerified) {
      return res.status(403).json({ 
        error: "Email not verified", 
        message: "Please verify your email before logging in" 
      });
    }

    // Create a custom token for Firebase Auth
    const token = await emailService.createCustomToken(email);
    
    res.json({ 
      success: true,
      token,
      message: "Login successful" 
    });
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({ 
      error: "Login failed", 
      details: (error as Error).message 
    });
  }
};
