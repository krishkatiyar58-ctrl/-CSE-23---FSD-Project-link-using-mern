const path = require("path");
const fs = require("fs");
require("dotenv").config({ path: path.join(__dirname, ".env") });

const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const connectDB = require("./config/db");
const apiRoutes = require("./routes");
const { createDemoRouter } = require("./utils/demoStore");
const { attachUser } = require("./middleware/auth");
const { requestLogger } = require("./middleware/logger");
const { errorMiddleware, notFoundMiddleware } = require("./utils/errors");

const app = express();
const PORT = process.env.PORT || 5000;
const demoRouter = createDemoRouter();

function isDemoModeActive() {
  return (
    mongoose.connection.readyState !== 1 &&
    !process.env.MONGO_URI &&
    process.env.DISABLE_DEMO_MODE !== "true"
  );
}

app.use(cors());
app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(requestLogger);
app.use(attachUser);

// Ensure MongoDB connection is initialized on serverless invocations when MONGO_URI is set
app.use("/api", async (_req, _res, next) => {
  if (process.env.MONGO_URI && mongoose.connection.readyState === 0) {
    await connectDB();
  }
  next();
});

// Health check endpoint (used by Render, Vercel, and UI status badge)
app.get("/api/health", (_req, res) => {
  const dbState =
    mongoose.connection.readyState === 1
      ? "connected"
      : isDemoModeActive()
        ? "demo"
        : "disconnected";

  res.status(200).json({
    status: "ok",
    service: "MERN Campus & Student Management System",
    version: "2.0.0",
    db: dbState,
    uptimeSeconds: Math.round(process.uptime()),
    nodeVersion: process.version,
    timestamp: new Date().toISOString(),
  });
});

// Serve transparent in-memory Demo Mode when MONGO_URI is not configured
app.use("/api", (req, res, next) => {
  if (isDemoModeActive()) {
    return demoRouter(req, res, next);
  }
  return apiRoutes(req, res, next);
});

// Return JSON 404 for unknown API paths
app.use("/api", notFoundMiddleware);

// Serve built React frontend in production
const frontendDist = path.join(__dirname, "..", "frontend", "dist");
if (fs.existsSync(frontendDist)) {
  app.use(express.static(frontendDist));
  app.get("*", (_req, res) => {
    res.sendFile(path.join(frontendDist, "index.html"));
  });
} else {
  app.get("/", (_req, res) => {
    res.status(200).json({
      message: "MERN Campus & Student Management System API v2.0 is running.",
      health: "/api/health",
    });
  });
}

// Centralized error handler
app.use(errorMiddleware);

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Server listening on http://localhost:${PORT}`);
    if (process.env.MONGO_URI) {
      connectDB();
    } else {
      console.log("MONGO_URI not set — running in transparent Demo Mode (in-memory).");
    }
  });
}

module.exports = app;
