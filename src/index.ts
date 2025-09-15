import express, { Request, Response } from "express";
import cors from "cors";
import dotenv from "dotenv";
import { authRoutes } from "./modules/auth/auth.routes";

// Load environment variables
dotenv.config();
const app = express();
const PORT = process.env.APP_PORT || process.env.PORT || 4000;

// Middleware
app.use(express.json());

// CORS configuration
const corsOptions = {
  origin: process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',') : [
    'http://localhost:3000',
    'https://trytintype.io',
    'https://www.trytintype.io'
  ],
  credentials: true,
  optionsSuccessStatus: 200
};

app.use(cors(corsOptions)); // Enable CORS with specific origins

// Default route
app.get("/", (req: Request, res: Response) => {
  res.send("Tintype API Server 🚀");
});

// API Routes
app.use("/api/auth", authRoutes);

// Health check endpoint
app.get("/api/health", (req: Request, res: Response) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// Global error handler
app.use((err: any, req: Request, res: Response, next: any) => {
  console.error(err.stack);
  res.status(500).json({
    error: "Server Error",
    message: process.env.NODE_ENV === "production" 
      ? "Something went wrong" 
      : err.message
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`Tintype API server running at http://localhost:${PORT}`);
});
