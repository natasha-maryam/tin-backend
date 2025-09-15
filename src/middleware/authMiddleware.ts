import { Request, Response, NextFunction } from "express";
import { admin } from "../firebase/admin";

// Extend Express Request to include "user"
export interface AuthenticatedRequest extends Request {
  user?: admin.auth.DecodedIdToken;
}

export const verifyAuth = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    // 1. Extract Bearer token
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith("Bearer ")) {
      return res.status(401).json({ error: "No token provided" });
    }

    const token = authHeader.split(" ")[1];

    // 2. Verify token with Firebase Admin
    const decodedToken = await admin.auth().verifyIdToken(token);

    // 3. Ensure email is verified (important for OTP login)
    if (!decodedToken.email_verified) {
      return res
        .status(403)
        .json({ error: "Email not verified. Please verify via OTP link." });
    }

    // 4. Attach user info to request
    req.user = decodedToken;

    return next();
  } catch (err) {
    console.error("Auth error:", err);
    return res.status(401).json({ error: "Unauthorized" });
  }
};
