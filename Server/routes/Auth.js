const express = require("express");
const router = express.Router();
const { authService } = require("../auth-services");
const { validate } = require("../auth-services/middleware/validate");
const {
  registerValidator,
  loginValidator,
} = require("../auth-services/validators/auth.validators");
const authConfig = require("../auth-services/config/env");

// Legacy compatibility routes delegating to the shared modular auth-services module.
// Prefer /api/auth/* for all new clients.

router.post("/signup", registerValidator, validate, async (req, res, next) => {
  try {
    const { name, email, phoneno, password, address, sector, city } = req.body;
    const result = await authService.register({
      name,
      email,
      phoneno,
      password,
      address,
      sector,
      city,
    });
    return res.status(201).json({ success: true, ...result });
  } catch (err) {
    return next(err);
  }
});

router.post("/signin", loginValidator, validate, async (req, res, next) => {
  try {
    const { identifier, email, username, phoneno, password } = req.body;
    const result = await authService.login(
      { identifier, email, username, phoneno, password },
      {
        userAgent: req.headers["user-agent"] || "",
        ip: req.ip || req.socket?.remoteAddress || "",
      }
    );

    res.cookie(authConfig.cookie.refreshCookieName, result.tokens.refreshToken, {
      httpOnly: authConfig.cookie.httpOnly,
      secure: authConfig.cookie.secure,
      sameSite: authConfig.cookie.sameSite,
      path: authConfig.cookie.path,
      expires: result.tokens.refreshExpiresAt,
    });

    return res.status(200).json({
      success: true,
      message: result.message,
      token: result.tokens.accessToken,
      accessToken: result.tokens.accessToken,
      accessTokenExpiresIn: result.tokens.accessTokenExpiresIn,
      refreshToken: result.tokens.refreshToken,
      refreshTokenExpiresIn: result.tokens.refreshTokenExpiresIn,
      user: result.user,
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
