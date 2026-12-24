const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const path = require("path");
const sequelize = require("./config/database");

const authRoutes = require("./routes/auth.routes");
const { authLimiter } = require("./middleware/rateLimit.middleware");
const errorHandler = require("./middleware/error.middleware");
const companyRoutes = require("./routes/company.routes");
const jobRoutes = require("./routes/job.routes");
const applicationRoutes = require("./routes/application.routes");
const profileRoutes = require("./routes/profile.routes");
const jobSkillRoutes = require("./routes/jobSkill.routes");
const matchingRoutes = require("./routes/matching.routes");
const savedJobRoutes = require("./routes/savedJob.routes");
const interviewRoutes = require("./routes/interview.routes");
const adminRoutes = require("./routes/admin.routes");
const messageRoutes = require("./routes/message.routes");
const roleRoutes = require("./routes/role.routes");
const notificationRoutes = require("./routes/notification.routes");
const analyticsRoutes = require("./routes/analytics.routes");
const publicRoutes = require("./routes/public.routes");
const auditRoutes = require("./routes/audit.routes");

const app = express();

// Number of reverse proxies in front of the API. Without it, every visitor behind a proxy
// shares one address and one rate limit.
app.set("trust proxy", Number(process.env.TRUST_PROXY) || 0);

// Security Headers via Helmet
app.use(helmet({ contentSecurityPolicy: false }));

// CORS configuration (configured origin with credentials support)
const isProduction = process.env.NODE_ENV === "production";
const configuredOrigins = (process.env.CLIENT_URL || "")
  .split(",").map((origin) => origin.trim()).filter(Boolean);
const developmentOrigins = ["http://localhost:5173", "http://127.0.0.1:5173"];
const allowedOrigins = new Set(isProduction ? configuredOrigins : [...configuredOrigins, ...developmentOrigins]);
app.use(
  cors({
    origin: (origin, callback) => {
      // No-Origin clients (curl, Postman, server-to-server tests) are intentionally allowed.
      if (!origin || allowedOrigins.has(origin)) {
        return callback(null, true);
      }
      return callback(new Error("CORS origin is not allowed"));
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

app.use(express.json());

// Lightweight Health Check Endpoint with DB probe
app.get("/api/health", async (req, res) => {
  try {
    await sequelize.authenticate();
    res.json({
      success: true,
      status: "ok",
      database: "connected",
      uptime: process.uptime(),
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    res.status(503).json({
      success: false,
      status: "error",
      database: "disconnected",
      message: "Database service unavailable",
    });
  }
});

// Apply rate limiter to auth endpoints
app.use("/api/auth/login", authLimiter);
app.use("/api/auth/register", authLimiter);
app.use("/api/auth/reset-password", authLimiter);

// Authentication routes
app.use("/api/auth", authRoutes);

// Public settings, categories and contact form
app.use("/api", publicRoutes);

// Companies
app.use("/api/companies", companyRoutes);

// Jobs, Skills, Matches, Saves
app.use("/api/jobs", matchingRoutes);
app.use("/api/jobs", savedJobRoutes);
app.use("/api/jobs", jobSkillRoutes);
app.use("/api/jobs", jobRoutes);

// Applications & Profiles
app.use("/api/applications", applicationRoutes);
app.use("/api/profile", profileRoutes);
app.use("/api/messages", messageRoutes);
app.use("/api", messageRoutes);

// Interviews
app.use("/api/interviews", interviewRoutes);

// Administration & Notifications
app.use("/api/admin", roleRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/notifications", notificationRoutes);

// Analytics & Reporting
app.use("/api/analytics", analyticsRoutes);

// Security & Audit Logs
app.use("/api/audit", auditRoutes);

// Serve the built website from the same address when CLIENT_DIST points to it
if (process.env.CLIENT_DIST) {
  const clientDist = path.resolve(process.env.CLIENT_DIST);
  // Built files have a content hash in their name, so browsers may keep them
  app.use("/assets", express.static(path.join(clientDist, "assets"), { immutable: true, maxAge: "1y" }));
  app.use(express.static(clientDist));
  app.use((req, res, next) => {
    if (req.method !== "GET" || /^\/(api|assets)(\/|$)/.test(req.path)) return next();
    res.set("Cache-Control", "no-cache").sendFile(path.join(clientDist, "index.html"));
  });
}

// 404 Fallback for unhandled API routes (JSON response, sanitized path without query parameters)
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `API route ${req.method} ${req.path} not found`,
  });
});

// Centralized Error Handler
app.use(errorHandler);

module.exports = app;



