import { admin } from "../../firebase/admin";
import nodemailer from "nodemailer";
import dotenv from "dotenv";
dotenv.config();

// Store OTPs temporarily (in production, use Redis or database)
const otpStore = new Map<string, { otp: string; expires: Date }>();

/**
 * Generate a 6-digit OTP
 */
const generateOTP = (): string => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

/**
 * Send OTP email using Gmail
 * @param email User's email address
 * @returns Promise resolving to success message
 */
export const sendEmailVerification = async (email: string): Promise<string> => {
  // Generate OTP
  const otp = generateOTP();
  const expires = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes from now
  
  // Store OTP (don't create Firebase user yet)
  otpStore.set(email, { otp, expires });

  console.log(`Generated OTP for ${email}: ${otp}`);

  // Create nodemailer transporter using Gmail
  const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });

  // Verify transporter configuration
  try {
    await transporter.verify();
    console.log('SMTP connection verified successfully');
  } catch (error) {
    console.error('SMTP connection failed:', error);
    throw new Error('Failed to connect to email server');
  }

  // Email content
  const mailOptions = {
    from: process.env.EMAIL_USER,
    to: email,
    subject: 'Verify your email - Tintype',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <div style="text-align: center; margin-bottom: 30px;">
          <h1 style="color: #333; margin-bottom: 10px;">Verify your email</h1>
          <p style="color: #666; font-size: 16px;">Welcome to Tintype! Please verify your email address.</p>
        </div>
        
        <div style="background-color: #f9f9f9; border: 2px dashed #ddd; padding: 30px; text-align: center; margin: 30px 0;">
          <p style="color: #333; font-size: 16px; margin-bottom: 15px;">Your verification code is:</p>
          <div style="background-color: #000; color: #00ff00; padding: 20px; font-size: 32px; font-weight: bold; letter-spacing: 8px; border-radius: 8px; font-family: monospace;">
            ${otp}
          </div>
        </div>
        
        <div style="background-color: #fff3cd; border: 1px solid #ffeaa7; padding: 15px; border-radius: 5px; margin: 20px 0;">
          <p style="color: #856404; margin: 0; font-size: 14px;">
            ⏰ This code will expire in 10 minutes
          </p>
        </div>
        
        <p style="color: #666; font-size: 14px; line-height: 1.5;">
          If you didn't request this verification, please ignore this email. Your account will not be created until you verify your email address.
        </p>
        
        <hr style="border: none; border-top: 1px solid #eee; margin: 30px 0;">
        
        <div style="text-align: center; color: #999; font-size: 12px;">
          <p>Tintype Inc. | support@trytintype.io</p>
        </div>
      </div>
    `,
  };

  console.log(`Attempting to send email to: ${email}`);
  console.log(`Using email credentials: ${process.env.EMAIL_USER}`);
  
  const result = await transporter.sendMail(mailOptions);
  console.log('Email sent successfully:', result.messageId);
  
  return `OTP sent to ${email}`;
};

/**
 * Verify OTP for email verification
 * @param email User's email address
 * @param otp OTP to verify
 * @returns Boolean indicating if OTP is valid
 */
export const verifyEmailOTP = async (email: string, otp: string): Promise<boolean> => {
  const stored = otpStore.get(email);
  
  if (!stored) {
    console.log(`No OTP found for email: ${email}`);
    return false;
  }
  
  if (new Date() > stored.expires) {
    console.log(`OTP expired for email: ${email}`);
    otpStore.delete(email);
    return false;
  }
  
  if (stored.otp !== otp.trim()) {
    console.log(`Invalid OTP for email: ${email}. Expected: ${stored.otp}, Got: ${otp}`);
    return false;
  }
  
  // OTP is valid, clean up the stored OTP
  otpStore.delete(email);
  
  console.log(`Email OTP verified successfully for: ${email}`);
  return true;
};

/**
 * Check if a user's email is verified
 * @param email User's email address
 * @returns Boolean indicating if email is verified
 */
export const isEmailVerified = async (email: string): Promise<boolean> => {
  try {
    const userRecord = await admin.auth().getUserByEmail(email);
    return userRecord.emailVerified;
  } catch (error) {
    return false;
  }
};

/**
 * Set a user's email as verified (useful for custom verification flows)
 * @param email User's email address
 * @returns Promise resolving to void
 */
export const setEmailVerified = async (email: string): Promise<void> => {
  try {
    const userRecord = await admin.auth().getUserByEmail(email);
    await admin.auth().updateUser(userRecord.uid, {
      emailVerified: true,
    });
  } catch (error) {
    console.error("Error setting email verified:", error);
    throw error;
  }
};

/**
 * Create or update user's custom authentication token
 * @param email User's email address
 * @returns Firebase auth custom token
 */
export const createCustomToken = async (email: string): Promise<string> => {
  // Check if user exists in Firebase Auth
  try {
    const userRecord = await admin.auth().getUserByEmail(email);
    return await admin.auth().createCustomToken(userRecord.uid);
  } catch (error) {
    // User doesn't exist, create a new one
    const userRecord = await admin.auth().createUser({
      email,
      emailVerified: true, // We're creating a verified user
    });
    
    return await admin.auth().createCustomToken(userRecord.uid);
  }
};

export default {
  sendEmailVerification,
  verifyEmailOTP,
  isEmailVerified,
  setEmailVerified,
  createCustomToken,
};