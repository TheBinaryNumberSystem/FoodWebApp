import React, { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import AuthLayout from "../components/AuthLayout";
import AuthAlert from "../components/AuthAlert";
import OtpInput from "../components/OtpInput";
import { authApi, tokenStorage } from "../api/authApi";

const ResetPassword = ({ onNotify }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const storedFlow = tokenStorage.getResetFlow();
  const state = location.state?.requestedAt
    ? location.state
    : storedFlow || (location.state?.email !== undefined ? location.state : null);

  const hasValidFlow = Boolean(state && (state.requestedAt || storedFlow));

  const [email, setEmail] = useState(state?.email || "");
  const [otp, setOtp] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [step, setStep] = useState(1); // 1: verify OTP, 2: set new password
  const [error, setError] = useState("");
  const [info, setInfo] = useState(state?.message || "");
  const [submitting, setSubmitting] = useState(false);

  const notify = (msg, type = "info") => {
    if (typeof onNotify === "function") onNotify(msg, type);
  };

  // Block direct navigation unless the user first requested an OTP on /forgot-password
  if (!hasValidFlow) {
    return (
      <Navigate
        to="/forgot-password"
        replace
        state={{ notice: "Please request a password reset OTP first." }}
      />
    );
  }

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setError("");
    setInfo("");

    if (!email.trim()) {
      setError("Please enter your registered email address.");
      return;
    }
    if (otp.trim().length !== 6) {
      setError("Please enter the 6-digit OTP.");
      return;
    }

    setSubmitting(true);
    try {
      const data = await authApi.verifyResetOtp({
        email: email.trim().toLowerCase(),
        otp: otp.trim(),
      });
      setResetToken(data.resetToken);
      setStep(2);
      setInfo("Code verified! Choose a strong new password.");
    } catch (err) {
      setError(err.message || "Invalid or expired OTP.");
      notify(err.message || "Invalid or expired OTP.", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setError("");

    if (newPassword.length < 8) {
      setError(
        "Password must be at least 8 characters and include uppercase, lowercase, and a number."
      );
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      const data = await authApi.resetPassword({ resetToken, newPassword });
      tokenStorage.clearResetFlow();
      notify(
        data.message || "Password reset successful! Please sign in.",
        "success"
      );
      navigate("/signin", { replace: true });
    } catch (err) {
      setError(err.message || "Could not reset password.");
      notify(err.message || "Could not reset password.", "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      badge="Account Recovery"
      heroTitle="Choose a fresh, strong password."
      heroSubtitle="For your security, resetting your password signs out all other active devices."
      title={step === 1 ? "Enter reset code" : "Set new password"}
      subtitle={
        step === 1
          ? "Check your registered email for the 6-digit OTP."
          : "Use at least 8 characters with uppercase, lowercase, and a number."
      }
    >
      <div className="mt-6 space-y-5">
        <AuthAlert message={error} tone="error" />
        <AuthAlert message={info} tone="success" />

        {step === 1 ? (
          <form onSubmit={handleVerifyOtp} className="space-y-5">
            <div>
              <label
                htmlFor="reset-email"
                className="mb-1.5 block text-sm font-semibold text-stone-800"
              >
                Registered email
              </label>
              <input
                id="reset-email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (error) setError("");
                }}
                className="input-field"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-stone-800">
                6-digit OTP
              </label>
              <OtpInput value={otp} onChange={setOtp} disabled={submitting} />
            </div>

            <button
              type="submit"
              disabled={submitting || otp.length !== 6}
              className="btn-primary w-full py-3 text-base"
            >
              {submitting ? "Verifying..." : "Verify code"}
            </button>
          </form>
        ) : (
          <form onSubmit={handleResetPassword} className="space-y-5">
            <div>
              <label
                htmlFor="reset-new-password"
                className="mb-1.5 block text-sm font-semibold text-stone-800"
              >
                New password
              </label>
              <input
                id="reset-new-password"
                type="password"
                autoComplete="new-password"
                placeholder="Min 8 chars, Aa1"
                value={newPassword}
                onChange={(e) => {
                  setNewPassword(e.target.value);
                  if (error) setError("");
                }}
                className="input-field"
              />
            </div>

            <div>
              <label
                htmlFor="reset-confirm-password"
                className="mb-1.5 block text-sm font-semibold text-stone-800"
              >
                Confirm new password
              </label>
              <input
                id="reset-confirm-password"
                type="password"
                autoComplete="new-password"
                placeholder="Re-enter your new password"
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  if (error) setError("");
                }}
                className="input-field"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="btn-primary w-full py-3 text-base"
            >
              {submitting ? "Updating password..." : "Reset password"}
            </button>
          </form>
        )}

        <p className="text-center text-sm text-stone-600">
          <Link
            to="/forgot-password"
            onClick={() => tokenStorage.clearResetFlow()}
            className="font-semibold text-stone-700 hover:text-stone-900"
          >
            Request new code
          </Link>
          {" · "}
          <Link
            to="/signin"
            onClick={() => tokenStorage.clearResetFlow()}
            className="font-semibold text-brand-600 hover:text-brand-700"
          >
            Back to sign in
          </Link>
        </p>
      </div>
    </AuthLayout>
  );
};

export default ResetPassword;
