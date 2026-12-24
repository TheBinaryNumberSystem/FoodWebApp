const { authService } = require("../services/auth.service");
const authConfig = require("../config/env");

function getRequestMeta(req) {
  return {
    userAgent: req.headers["user-agent"] || "",
    ip: req.ip || req.socket?.remoteAddress || "",
  };
}

function setRefreshCookie(res, refreshToken, expiresAt) {
  res.cookie(authConfig.cookie.refreshCookieName, refreshToken, {
    httpOnly: authConfig.cookie.httpOnly,
    secure: authConfig.cookie.secure,
    sameSite: authConfig.cookie.sameSite,
    path: authConfig.cookie.path,
    expires: expiresAt,
  });
}

function clearRefreshCookie(res) {
  res.clearCookie(authConfig.cookie.refreshCookieName, {
    httpOnly: authConfig.cookie.httpOnly,
    secure: authConfig.cookie.secure,
    sameSite: authConfig.cookie.sameSite,
    path: authConfig.cookie.path,
  });
}

function formatTokenResponse(tokens) {
  return {
    accessToken: tokens.accessToken,
    accessTokenExpiresIn: tokens.accessTokenExpiresIn,
    refreshToken: tokens.refreshToken,
    refreshTokenExpiresIn: tokens.refreshTokenExpiresIn,
    tokenType: "Bearer",
  };
}

exports.register = async (req, res, next) => {
  try {
    // Intentionally ignore any username or role supplied in req.body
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
};

exports.updatePendingEmail = async (req, res, next) => {
  try {
    const { registrationToken, newEmail } = req.body;
    const result = await authService.updatePendingRegistrationEmail({
      registrationToken,
      newEmail,
    });
    return res.status(200).json({ success: true, ...result });
  } catch (err) {
    return next(err);
  }
};

exports.verifyEmail = async (req, res, next) => {
  try {
    const { email, otp, registrationToken } = req.body;
    const result = await authService.verifyEmail(
      { email, otp, registrationToken },
      getRequestMeta(req)
    );
    setRefreshCookie(res, result.tokens.refreshToken, result.tokens.refreshExpiresAt);

    return res.status(200).json({
      success: true,
      message: result.message,
      user: result.user,
      token: result.tokens.accessToken,
      ...formatTokenResponse(result.tokens),
    });
  } catch (err) {
    return next(err);
  }
};

exports.resendVerificationOtp = async (req, res, next) => {
  try {
    const { email, registrationToken } = req.body;
    const result = await authService.resendVerificationOtp({ email, registrationToken });
    return res.status(200).json({ success: true, ...result });
  } catch (err) {
    return next(err);
  }
};

exports.login = async (req, res, next) => {
  try {
    const { identifier, email, username, phoneno, password } = req.body;
    const result = await authService.login(
      { identifier, email, username, phoneno, password },
      getRequestMeta(req)
    );
    setRefreshCookie(res, result.tokens.refreshToken, result.tokens.refreshExpiresAt);

    return res.status(200).json({
      success: true,
      message: result.message,
      user: result.user,
      token: result.tokens.accessToken,
      ...formatTokenResponse(result.tokens),
    });
  } catch (err) {
    return next(err);
  }
};

exports.refresh = async (req, res, next) => {
  try {
    const rawRefreshToken =
      req.body?.refreshToken || req.cookies?.[authConfig.cookie.refreshCookieName];

    const result = await authService.refreshTokens(rawRefreshToken, getRequestMeta(req));
    setRefreshCookie(res, result.tokens.refreshToken, result.tokens.refreshExpiresAt);

    return res.status(200).json({
      success: true,
      user: result.user,
      token: result.tokens.accessToken,
      ...formatTokenResponse(result.tokens),
    });
  } catch (err) {
    clearRefreshCookie(res);
    return next(err);
  }
};

exports.logout = async (req, res, next) => {
  try {
    const rawRefreshToken =
      req.body?.refreshToken || req.cookies?.[authConfig.cookie.refreshCookieName];

    const result = await authService.logout({
      accessPayload: req.auth,
      rawRefreshToken,
    });
    clearRefreshCookie(res);
    return res.status(200).json({ success: true, ...result });
  } catch (err) {
    return next(err);
  }
};

exports.logoutAll = async (req, res, next) => {
  try {
    const result = await authService.logoutAll(req.user._id, req.auth);
    clearRefreshCookie(res);
    return res.status(200).json({ success: true, ...result });
  } catch (err) {
    return next(err);
  }
};

exports.me = async (req, res) => {
  return res.status(200).json({
    success: true,
    user: req.user,
  });
};

exports.checkUsername = async (req, res, next) => {
  try {
    const { username } = req.query;
    const result = await authService.checkUsernameAvailability(
      username,
      req.user?._id || null
    );
    return res.status(200).json({ success: true, ...result });
  } catch (err) {
    return next(err);
  }
};

exports.updateUsername = async (req, res, next) => {
  try {
    const { username } = req.body;
    const result = await authService.updateUsername(req.user._id, username);
    return res.status(200).json({
      success: true,
      message: result.message,
      user: result.user,
      token: result.accessToken,
      accessToken: result.accessToken,
      accessTokenExpiresIn: result.accessTokenExpiresIn,
      tokenType: "Bearer",
    });
  } catch (err) {
    return next(err);
  }
};

exports.updateProfile = async (req, res, next) => {
  try {
    const result = await authService.updateProfile(req.user._id, req.body);
    return res.status(200).json({ success: true, ...result });
  } catch (err) {
    return next(err);
  }
};

exports.forgotPassword = async (req, res, next) => {
  try {
    const { identifier, email } = req.body;
    const result = await authService.forgotPassword({ identifier, email });
    return res.status(200).json({ success: true, ...result });
  } catch (err) {
    return next(err);
  }
};

exports.verifyResetOtp = async (req, res, next) => {
  try {
    const { email, otp } = req.body;
    const result = await authService.verifyResetOtp({ email, otp });
    return res.status(200).json({ success: true, ...result });
  } catch (err) {
    return next(err);
  }
};

exports.resetPassword = async (req, res, next) => {
  try {
    const { email, otp, resetToken, newPassword } = req.body;
    const result = await authService.resetPassword({
      email,
      otp,
      resetToken,
      newPassword,
    });
    clearRefreshCookie(res);
    return res.status(200).json({ success: true, ...result });
  } catch (err) {
    return next(err);
  }
};

exports.changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const result = await authService.changePassword(
      req.user._id,
      { currentPassword, newPassword },
      getRequestMeta(req)
    );
    setRefreshCookie(res, result.tokens.refreshToken, result.tokens.refreshExpiresAt);

    return res.status(200).json({
      success: true,
      message: result.message,
      user: result.user,
      token: result.tokens.accessToken,
      ...formatTokenResponse(result.tokens),
    });
  } catch (err) {
    return next(err);
  }
};

exports.cacheStats = async (req, res) => {
  return res.status(200).json({
    success: true,
    cache: authService.getCacheStats(),
  });
};
