require("dotenv").config();

const app = require("./src/app");
const connectDB = require("./src/config/db");
const { startCpuMonitor } = require("./src/services/cpu-monitor.service");
const { startMessageScheduler } = require("./src/schedulers/message.scheduler");

const PORT = Number(process.env.PORT || 5000);

async function startServer() {
  try {
    await connectDB();

    const server = app.listen(PORT, () => {
      console.log(`API server listening on http://localhost:${PORT}`);
      console.log(`Environment: ${process.env.NODE_ENV || "development"}`);
    });

    startCpuMonitor();

    if (process.env.SCHEDULER_ENABLED !== "false") {
      startMessageScheduler();
    }

    const shutdown = (signal) => {
      console.log(`${signal} received. Closing HTTP server...`);
      server.close(async () => {
        const mongoose = require("mongoose");
        await mongoose.disconnect();
        process.exit(0);
      });
      setTimeout(() => process.exit(1), 10000).unref();
    };

    process.on("SIGTERM", () => shutdown("SIGTERM"));
    process.on("SIGINT", () => shutdown("SIGINT"));
  } catch (error) {
    console.error("Application startup failed:", error);
    process.exit(1);
  }
}

startServer();
