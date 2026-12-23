require("./config/env")();

// Validate critical environment variables on startup (Fail-Fast)
const requiredEnvs = ["DATABASE_URL", "JWT_SECRET"];
const missingEnvs = requiredEnvs.filter((envKey) => !process.env[envKey]);

if (missingEnvs.length > 0) {
  console.error(
    `[FATAL] Missing required environment variable(s): ${missingEnvs.join(", ")}`,
  );
  console.error(
    "[FATAL] Please set them in your .env configuration file before starting.",
  );
  process.exit(1);
}

const app = require("./app");
const pool = require("./config/db");
const { connectWithRetry } = require("./config/db");

const PORT = process.env.PORT || 5000;

let server;

async function start() {
  try {
    // Give PostgreSQL a moment to boot up if it started at the exact same time
    console.log(
      "[INFO] Server starting, waiting 5 seconds for PostgreSQL initialization...",
    );
    await new Promise((resolve) => setTimeout(resolve, 5000));

    // Ensure database connection is ready before starting the HTTP server
    await connectWithRetry();

    server = app.listen(PORT, () => {
      console.log(`[INFO] Server running on port ${PORT}`);
      console.log(`[INFO] Local URL: http://localhost:${PORT}`);
      console.log(`[INFO] API URL:   http://localhost:${PORT}/api`);
    });
  } catch (err) {
    console.error("[ERROR] Failed to start server:", err);
    process.exit(1);
  }
}

// Graceful shutdown handling
const gracefulShutdown = async (signal) => {
  console.log(`\n[INFO] Received ${signal}. Gracefully shutting down...`);
  if (server) {
    server.close(async () => {
      console.log("[INFO] HTTP server closed.");
      try {
        await pool.end();
        console.log("[INFO] Database pool closed.");
      } catch (err) {
        console.error("[ERROR] Error closing database pool:", err);
      }
      process.exit(0);
    });
  } else {
    process.exit(0);
  }
};

process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));
process.on("SIGINT", () => gracefulShutdown("SIGINT"));

start();
