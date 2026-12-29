const path = require("path");
const fs = require("fs");
require("dotenv").config({ path: path.join(__dirname, ".env") });

const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const connectDB = require("./config/db");
const apiRoutes = require("./routes");
const { attachUser } = require("./middleware/auth");
const { requestLogger } = require("./middleware/logger");
const { errorMiddleware, notFoundMiddleware } = require("./utils/errors");

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(requestLogger);
app.use(attachUser);

// Ensure MongoDB connection is initialized on serverless invocations
app.use("/api", async (_req, _res, next) => {
  if (process.env.MONGO_URI && mongoose.connection.readyState === 0) {
    await connectDB();
  }
  next();
});

// Health check endpoint (used by Render, Vercel, and UI status badge)
app.get("/api/health", (req, res) => {
  res.status(200).json({
    status: "ok",
    service: "MERN Campus & Student Management System",
    version: "2.0.0",
    db: mongoose.connection.readyState === 1 ? "connected" : "disconnected",
    uptimeSeconds: Math.round(process.uptime()),
    nodeVersion: process.version,
    timestamp: new Date().toISOString(),
  });
});

// Mount all API modules
app.use("/api", apiRoutes);

// Return JSON 404 for unknown API paths
app.use("/api", notFoundMiddleware);

// Serve built React frontend in production
const frontendDist = path.join(__dirname, "..", "frontend", "dist");
if (fs.existsSync(frontendDist)) {
  app.use(express.static(frontendDist));
  app.get("*", (req, res) => {
    res.sendFile(path.join(frontendDist, "index.html"));
  });
} else {
  app.get("/", (req, res) => {
    res.status(200).json({
      message: "MERN Campus & Student Management System API v2.0 is running.",
      health: "/api/health",
      endpoints: [
        "/api/analytics/dashboard",
        "/api/students",
        "/api/courses",
        "/api/faculty",
        "/api/attendance",
        "/api/grades",
        "/api/fees",
        "/api/announcements",
        "/api/audit-logs",
        "/api/auth/login",
      ],
    });
  });
}

// Centralized error handler
app.use(errorMiddleware);

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Server listening on http://localhost:${PORT}`);
    connectDB();
  });
}

module.exports = app;
