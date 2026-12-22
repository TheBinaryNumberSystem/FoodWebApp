const { validationResult } = require("express-validator");

function validate(req, res, next) {
  const result = validationResult(req);
  if (result.isEmpty()) return next();

  const errors = result.array({ onlyFirstError: true }).map((err) => ({
    field: err.param || err.path,
    message: err.msg,
  }));

  return res.status(422).json({
    success: false,
    code: "VALIDATION_ERROR",
    error: errors[0]?.message || "Invalid request payload.",
    errors,
  });
}

module.exports = { validate };
