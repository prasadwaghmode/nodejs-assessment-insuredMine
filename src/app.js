const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const path = require("path");

const uploadRoutes = require("./routes/upload.routes");
const policyRoutes = require("./routes/policy.routes");
const messageRoutes = require("./routes/message.routes");
const { notFound, errorHandler } = require("./middlewares/error.middleware");

const app = express();

app.use(helmet());
app.use(cors());
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));

app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "Node.js Technical Assessment API is running",
    endpoints: {
      health: "GET /api/health",
      upload: "POST /api/upload",
      policySearch: "GET /api/policies/search?username=...",
      userPolicyAggregation: "GET /api/policies/aggregate",
      userPolicies: "GET /api/policies/user/:userId",
      scheduleMessage: "POST /api/messages/schedule",
      messages: "GET /api/messages"
    }
  });
});

app.get("/api/health", (req, res) => {
  const mongoose = require("mongoose");
  res.status(200).json({
    success: true,
    status: "ok",
    database: mongoose.connection.readyState === 1 ? "connected" : "disconnected",
    uptimeSeconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString()
  });
});

app.use("/api/upload", uploadRoutes);
app.use("/api/policies", policyRoutes);
app.use("/api/messages", messageRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
