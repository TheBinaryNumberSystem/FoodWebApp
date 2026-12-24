import React, { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import AuthLayout from "../components/AuthLayout";
import AuthAlert from "../components/AuthAlert";
import { authApi, tokenStorage } from "../api/authApi";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const ForgotPassword = ({ onNotify }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [identifier, setIdentifier] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState(location.state?.notice || "");
  const [submitting, setSubmitting] = useState(false);

  const notify = (msg, type = "info") => {
    if (typeof onNotify === "function") onNotify(msg, type);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const trimmed = identifier.trim();
    if (!trimmed) {
      setError("Please enter your email, username, or phone number.");
      return;
    }

    setSubmitting(true);
    try {
      const data = await authApi.forgotPassword({ identifier: trimmed });
      const resetFlow = {
        identifier: trimmed,
        email: EMAIL_RE.test(trimmed) ? trimmed.toLowerCase() : "",
        resendAfterSeconds: data.resendAfterSeconds || 60,
        message: data.message,
      };
      tokenStorage.setResetFlow(resetFlow);
      notify("If the account exists, we've sent a reset OTP to its email.", "success");
      navigate("/reset-password", { state: resetFlow });
    } catch (err) {
      const msg = err.message || "Unable to send reset code. Please try again.";
      setError(msg);
      notify(msg, "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      badge="Account Recovery"
      heroTitle="Locked out? Let's get you back in."
      heroSubtitle="We'll send a one-time 6-digit verification code to your registered email address."
      title="Forgot password"
      subtitle="Enter your email, username, or phone number to receive a reset OTP."
    >
      <form onSubmit={handleSubmit} className="mt-8 space-y-5">
        <AuthAlert message={error} tone="error" />
        <AuthAlert message={!error ? notice : ""} tone="info" />

        <div>
          <label
            htmlFor="forgot-identifier"
            className="mb-1.5 block text-sm font-semibold text-stone-800"
          >
            Email, username, or phone
          </label>
          <input
            id="forgot-identifier"
            type="text"
            placeholder="you@example.com or abhi2872"
            value={identifier}
            onChange={(e) => {
              setIdentifier(e.target.value);
              if (error) setError("");
              if (notice) setNotice("");
            }}
            className="input-field"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="btn-primary w-full py-3 text-base"
        >
          {submitting ? "Sending OTP..." : "Send reset code"}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-stone-600">
        Remembered your password?{" "}
        <Link to="/signin" className="font-semibold text-brand-600 hover:text-brand-700">
          Back to sign in
        </Link>
      </p>
    </AuthLayout>
  );
};

export default ForgotPassword;
