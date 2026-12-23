const express = require("express");
const path = require("path");
const cors = require("cors");
const helmet = require("helmet");
const cookieParser = require("cookie-parser");
const routes = require("./routes");
const errorHandler = require("./middleware/errorHandler");

const app = express();

// Path to compiled React production build
const distPath = path.join(__dirname, "../../frontend/dist");

// Security headers
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", "data:", "blob:", "https://images.unsplash.com"],
        fontSrc: ["'self'"],
        connectSrc: ["'self'"],
      },
    },
  }),
);

// CORS configuration
app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:5000",
    credentials: true,
  }),
);

// Request parsing middleware
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// API Routes
app.use("/api", routes);

// Health Check Endpoint
app.get("/health", (req, res) => {
  res.json({ success: true, message: "Server is healthy and running" });
});

// Serve React production build static assets
app.use(express.static(distPath));

// SPA Handler - Forward all non-API requests to React Router (index.html)
app.use((req, res, next) => {
  if (req.path.startsWith("/api")) {
    return res.status(404).json({
      success: false,
      message: "API route not found",
    });
  }
  const indexPath = path.join(distPath, "index.html");
  res.sendFile(indexPath, (err) => {
    if (err) {
      if (process.env.NODE_ENV === "production") {
        next(err);
      } else {
        res
          .status(200)
          .send(
            "API Server is running. In development, open the Vite frontend dev server at http://localhost:5173",
          );
      }
    }
  });
});

// Centralized error handler
app.use(errorHandler);

module.exports = app;
