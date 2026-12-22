const nodemailer = require("nodemailer");
const authConfig = require("../config/env");
const { AppError } = require("../utils/AppError");

class EmailService {
  constructor() {
    this.transporter = null;
  }

  _isSmtpConfigured() {
    const { host, user, pass } = authConfig.smtp;
    return Boolean(host && user && pass);
  }

  _getTransporter() {
    if (this.transporter) return this.transporter;

    if (!this._isSmtpConfigured()) {
      return null;
    }

    this.transporter = nodemailer.createTransport({
      host: authConfig.smtp.host,
      port: authConfig.smtp.port,
      secure: authConfig.smtp.secure,
      auth: {
        user: authConfig.smtp.user,
        pass: authConfig.smtp.pass,
      },
      pool: true,
      maxConnections: 5,
      maxMessages: 100,
    });

    return this.transporter;
  }

  _buildOtpHtml({ title, greeting, intro, otp, expiresMinutes, footer }) {
    return `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; max-width: 520px; margin: 0 auto; padding: 28px 24px; background: #ffffff; border: 1px solid #e7e5e4; border-radius: 16px;">
        <div style="margin-bottom: 18px;">
          <span style="display: inline-block; background: #ea580c; color: #ffffff; font-weight: 700; font-size: 13px; padding: 5px 12px; border-radius: 999px; letter-spacing: 0.02em;">Goodness</span>
        </div>
        <h2 style="margin: 0 0 12px; color: #1c1917; font-size: 22px;">${title}</h2>
        <p style="margin: 0 0 10px; color: #44403c; font-size: 15px; line-height: 1.5;">${greeting}</p>
        <p style="margin: 0 0 22px; color: #57534e; font-size: 14px; line-height: 1.5;">${intro}</p>
        <div style="background: #fafaf9; border: 1px dashed #d6d3d1; border-radius: 12px; padding: 18px; text-align: center; margin-bottom: 22px;">
          <div style="font-size: 32px; font-weight: 800; letter-spacing: 8px; color: #1c1917; font-family: 'Courier New', monospace;">${otp}</div>
          <div style="margin-top: 8px; font-size: 12px; color: #78716c;">Valid for ${expiresMinutes} minutes</div>
        </div>
        <p style="margin: 0; color: #78716c; font-size: 12px; line-height: 1.5;">${footer}</p>
      </div>
    `.trim();
  }

  async sendMail({ to, subject, text, html, devMeta }) {
    const transporter = this._getTransporter();

    if (!transporter) {
      if (authConfig.isProduction) {
        throw new AppError(
          "Email service is not configured on the server.",
          500,
          "EMAIL_CONFIG_MISSING"
        );
      }

      // Development-only fallback so OTP flows can be tested before SMTP credentials are added
      console.warn(
        `[DEV EMAIL] SMTP not configured. To: ${to} | Subject: "${subject}"${
          devMeta?.otp ? ` | OTP: ${devMeta.otp}` : ""
        }`
      );
      return { delivered: false, mode: "console" };
    }

    try {
      const info = await transporter.sendMail({
        from: authConfig.smtp.from,
        to,
        subject,
        text,
        html,
      });
      return { delivered: true, mode: "smtp", messageId: info.messageId };
    } catch (err) {
      console.error("Failed to send email via nodemailer:", err.message);
      throw new AppError(
        "Unable to send email at the moment. Please try again shortly.",
        502,
        "EMAIL_SEND_FAILED"
      );
    }
  }

  async sendVerificationOtp({ to, name, otp, expiresMinutes }) {
    const safeName = name ? String(name).replace(/[<>]/g, "") : "there";
    const subject = `${otp} is your Goodness email verification code`;
    const text = `Hi ${safeName},\n\nYour email verification OTP for Goodness is: ${otp}\nThis code expires in ${expiresMinutes} minutes.\n\nIf you did not create an account, you can safely ignore this email.`;
    const html = this._buildOtpHtml({
      title: "Verify your email",
      greeting: `Hi ${safeName},`,
      intro: "Thanks for joining Goodness! Enter the verification code below to activate your account.",
      otp,
      expiresMinutes,
      footer: "If you did not sign up for Goodness, you can safely ignore this email.",
    });

    return this.sendMail({ to, subject, text, html, devMeta: { otp } });
  }

  async sendPasswordResetOtp({ to, name, otp, expiresMinutes }) {
    const safeName = name ? String(name).replace(/[<>]/g, "") : "there";
    const subject = `${otp} is your Goodness password reset code`;
    const text = `Hi ${safeName},\n\nWe received a request to reset your Goodness password.\nYour OTP is: ${otp}\nThis code expires in ${expiresMinutes} minutes.\n\nIf you did not request a password reset, please ignore this email.`;
    const html = this._buildOtpHtml({
      title: "Reset your password",
      greeting: `Hi ${safeName},`,
      intro: "Use the one-time code below to verify your identity and set a new password.",
      otp,
      expiresMinutes,
      footer: "If you did not request a password reset, no action is needed and your password stays unchanged.",
    });

    return this.sendMail({ to, subject, text, html, devMeta: { otp } });
  }
}

module.exports = {
  EmailService,
  emailService: new EmailService(),
};
