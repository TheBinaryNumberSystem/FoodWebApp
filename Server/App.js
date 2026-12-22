const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const cookieParser = require("cookie-parser");
const mongoose = require("mongoose");
const app = express();
const PORT = process.env.PORT || 4000;
const { MONGOURI } = require("./Key");

if (!MONGOURI) {
  console.error("Missing MONGOURI in Server/.env or environment variables");
}

mongoose.set("strictQuery", false);

mongoose.connection.on("connected", () => {
  console.log("connected to mongo");
});
mongoose.connection.on("error", (err) => {
  console.error("error connecting to mongo:", err.message);
});

require("./models/User");
require("./models/Post");
require("./models/Cart");

const { authRoutes, authErrorHandler } = require("./auth-services");
const authConfig = require("./auth-services/config/env");

app.set("trust proxy", 1);
app.use(helmet());
app.use(
  cors({
    origin: authConfig.cors.origin,
    credentials: true,
  })
);
app.use(cookieParser());
app.use(express.json({ limit: "1mb" }));

// Health check (does not require DB ready)
app.get("/api/health", (req, res) => {
  res.json({
    ok: true,
    dbState: mongoose.connection.readyState,
    timestamp: new Date().toISOString(),
  });
});

// Fail fast with clear JSON if MongoDB is not connected yet
app.use((req, res, next) => {
  if (mongoose.connection.readyState !== 1) {
    return res.status(503).json({
      success: false,
      code: "DB_UNAVAILABLE",
      error: "Database is not connected yet. Please check MongoDB and try again.",
    });
  }
  next();
});

// Modular user-based auth API (shared across customer, restaurant, admin, super-admin)
app.use("/api/auth", authRoutes);

// Legacy / existing routes
app.use(require("./routes/Auth"));
app.use(require("./routes/Post"));
app.use(require("./routes/User"));
app.use(require("./routes/Cart"));

// JSON 404 for unknown API endpoints
app.use("/api", (req, res) => {
  return res.status(404).json({
    success: false,
    code: "NOT_FOUND",
    error: `Route ${req.method} ${req.originalUrl} not found.`,
  });
});

if (process.env.NODE_ENV === "production") {
  const path = require("path");
  app.use(express.static(path.resolve(__dirname, "..", "client", "build")));
  app.get("*", (req, res) => {
    res.sendFile(path.resolve(__dirname, "..", "client", "build", "index.html"));
  });
}

// Centralized error handler
app.use(authErrorHandler);

mongoose
  .connect(MONGOURI, {
    useNewUrlParser: true,
    useUnifiedTopology: true,
    serverSelectionTimeoutMS: 8000,
  })
  .then(() => {
    app.listen(PORT, () => {
      console.log("Server is running on", PORT);
    });
  })
  .catch((err) => {
    console.error("Failed to connect to MongoDB Atlas:", err.message);
    process.exit(1);
  });
