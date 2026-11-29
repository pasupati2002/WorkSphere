import { parse as parseYaml } from "yaml";
import path from "node:path";
import { readFileSync } from "node:fs";
import swaggerUi from "swagger-ui-express";
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import pool from "./config/db";

import organizationRoutes from "./routes/organizationRoutes";
import authRoutes from "./routes/authRoutes";
import projectRoutes from "./routes/projectRoutes";
import taskRoutes from "./routes/taskRoutes";
import commentRoutes from "./routes/commentRoutes";
import notificationRoutes from "./routes/notificationRoutes";
import attachmentRoutes from "./routes/attachmentRoutes";
import webhookRoutes from "./routes/webhookRoutes";

dotenv.config();

const app = express();

const openApiDocument = parseYaml(
  readFileSync(path.resolve(process.cwd(), "docs/openapi.yaml"), "utf8")
);

app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(openApiDocument));

app.disable("x-powered-by");

// Trust a proxy only when explicitly configured.
if (process.env.TRUST_PROXY === "true") {
  app.set("trust proxy", 1);
}

// Security headers.
app.use(helmet());

// CORS configuration.
const allowedOrigins = (
  process.env.FRONTEND_URL || "http://localhost:3000"
)
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: allowedOrigins,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

// Limit incoming JSON request size.
app.use(express.json({ limit: "1mb" }));

// General API rate limiter.
const generalApiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many requests. Please try again later.",
  },
});

// Authentication rate limiter.
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many authentication attempts. Please try again later.",
  },
});

// Organization registration rate limiter.
const registrationLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 5,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many registration attempts. Please try again later.",
  },
});

// Basic health check.
app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "WorkSphere backend is running!",
    timestamp: new Date().toISOString(),
  });
});

// Database health check.
app.get("/api/db-health", async (req, res) => {
  try {
    await pool.query("SELECT 1");

    res.status(200).json({
      success: true,
      message: "Database connection is healthy.",
    });
  } catch (error) {
    console.error("Database health check failed:", error);

    res.status(503).json({
      success: false,
      message: "Database is currently unavailable.",
    });
  }
});

// General API rate limiting.
app.use("/api", generalApiLimiter);

// Stricter authentication limits.
// Use exact POST paths to avoid prefix matching.
app.post("/api/auth/register-organization", registrationLimiter);
app.post("/api/auth/register", authLimiter);
app.post("/api/auth/login", authLimiter);

// Register API routes.
app.use("/api/auth", authRoutes);
app.use("/api/organizations", organizationRoutes);
app.use("/api/projects", projectRoutes);
app.use("/api/tasks", taskRoutes);
app.use("/api/comments", commentRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/attachments", attachmentRoutes);
app.use("/api/webhooks", webhookRoutes);

// Default route.
app.get("/", (req, res) => {
  res.send("Welcome to the WorkSphere API");
});

// Centralized error handler.
app.use(
  (
    error: unknown,
    req: express.Request,
    res: express.Response,
    next: express.NextFunction
  ) => {
    console.error("Unhandled application error:", error);

    if (res.headersSent) {
      return next(error);
    }

    res.status(500).json({
      success: false,
      message: "An unexpected server error occurred.",
    });
  }
);

export default app;