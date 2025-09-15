import express, { Request, Response } from "express";
import dotenv from "dotenv";
dotenv.config();
const app = express();
const PORT = process.env.PORT || 5000;

// Middleware to parse JSON
app.use(express.json());

// Default route
app.get("/", (req: Request, res: Response) => {
  res.send("Hello from TypeScript + Node.js server 🚀");
});

// Example API route
app.get("/api/hello", (req: Request, res: Response) => {
  res.json({ message: "Hello API with TypeScript" });
});

// Start server
app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
