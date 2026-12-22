const { AppError } = require("../utils/AppError");
const authConfig = require("../config/env");

function authErrorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  if (err instanceof AppError) {
    const body = {
      success: false,
      code: err.code,
      error: err.message,
    };
    if (err.details !== undefined) {
      Object.assign(body, err.details);
    }
    return res.status(err.statusCode).json(body);
  }

  // Mongoose duplicate key error fallback
  if (err && err.code === 11000) {
    const field = Object.keys(err.keyPattern || {})[0] || "field";
    return res.status(409).json({
      success: false,
      code: "DUPLICATE_VALUE",
      error: `That ${field} is already in use.`,
    });
  }

  // Mongoose validation error fallback
  if (err && err.name === "ValidationError") {
    const firstMsg = Object.values(err.errors || {})[0]?.message || "Validation failed.";
    return res.status(422).json({
      success: false,
      code: "VALIDATION_ERROR",
      error: firstMsg,
    });
  }

  // Invalid JSON body
  if (err && err.type === "entity.parse.failed") {
    return res.status(400).json({
      success: false,
      code: "INVALID_JSON",
      error: "Malformed JSON request body.",
    });
  }

  console.error("Unhandled server error:", err);
  return res.status(500).json({
    success: false,
    code: "INTERNAL_ERROR",
    error: authConfig.isProduction
      ? "Something went wrong. Please try again later."
      : err.message || "Internal server error.",
  });
}

module.exports = { authErrorHandler };
