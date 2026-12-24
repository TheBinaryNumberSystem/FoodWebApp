import React, { useEffect, useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import AuthLayout from "../components/AuthLayout";
import AuthAlert from "../components/AuthAlert";
import OtpInput from "../components/OtpInput";
import { authApi, tokenStorage } from "../api/authApi";
import { useAuth } from "../context/AuthContext";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const VerifyEmail = ({ redirectTo = "/", onNotify }) => {
  const { setSession } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const storedPending = tokenStorage.getPendingRegistration();
  const initialPending = location.state?.registrationToken
    ? location.state
    : storedPending || {};
  const hasValidFlow = Boolean(initialPending.registrationToken);

  const [email, setEmail] = useState(initialPending.email || "");
  const [registrationToken, setRegistrationToken] = useState(
    initialPending.registrationToken || ""
  );
  const [otp, setOtp] = useState("");
  const [cooldown, setCooldown] = useState(initialPending.resendAfterSeconds || 0);
  const [editingEmail, setEditingEmail] = useState(false);
  const [newEmail, setNewEmail] = useState(initialPending.email || "");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [updatingEmail, setUpdatingEmail] = useState(false);

  const notify = (msg, type = "info") => {
    if (typeof onNotify === "function") onNotify(msg, type);
  };

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const timer = setInterval(() => {
      setCooldown((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  // Block direct navigation unless the user came from /signup or unverified /signin
  if (!hasValidFlow) {
    return (
      <Navigate
        to="/signup"
        replace
        state={{ notice: "Please create an account first to verify your email." }}
      />
    );
  }

  const handleVerify = async (e) => {
    e.preventDefault();
    setError("");
    setInfo("");

    if (!email && !registrationToken) {
      setError("Please enter the email address you registered with.");
      return;
    }
    if (otp.trim().length !== 6) {
      setError("Please enter the complete 6-digit OTP.");
      return;
    }

    setSubmitting(true);
    try {
      const data = await authApi.verifyEmail({
        email: email.trim().toLowerCase(),
        otp: otp.trim(),
        registrationToken: registrationToken || undefined,
      });

      tokenStorage.clearPendingRegistration();
      setSession({
        accessToken: data.accessToken || data.token,
        refreshToken: data.refreshToken,
        user: data.user,
      });
      notify(
        `Email verified! Welcome to Goodness, @${data.user?.username || "user"}.`,
        "success"
      );
      navigate(redirectTo, { replace: true });
    } catch (err) {
      const msg = err.message || "Invalid or expired OTP.";
      setError(msg);
      notify(msg, "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    if (cooldown > 0 || resending) return;
    setError("");
    setInfo("");

    if (!email && !registrationToken) {
      setError("Please enter your email address first.");
      return;
    }

    setResending(true);
    try {
      const data = await authApi.resendVerificationOtp({
        email: email.trim().toLowerCase(),
        registrationToken: registrationToken || undefined,
      });
      setOtp("");
      setCooldown(data.resendAfterSeconds || 60);
      setInfo(data.message || "A new verification OTP has been sent.");
      notify("Fresh OTP sent to your email!", "success");
    } catch (err) {
      if (err.data?.retryAfterSeconds) {
        setCooldown(err.data.retryAfterSeconds);
      }
      setError(err.message || "Could not resend OTP.");
      notify(err.message || "Could not resend OTP.", "error");
    } finally {
      setResending(false);
    }
  };

  const handleUpdateEmail = async (e) => {
    e.preventDefault();
    setError("");
    setInfo("");

    const cleaned = newEmail.trim().toLowerCase();
    if (!EMAIL_RE.test(cleaned)) {
      setError("Please enter a valid email address.");
      return;
    }
    if (!registrationToken) {
      setError("Registration session expired. Please sign up again.");
      return;
    }

    setUpdatingEmail(true);
    try {
      const data = await authApi.updatePendingEmail({
        registrationToken,
        newEmail: cleaned,
      });
      const nextEmail = data.pendingUser?.email || cleaned;
      const nextToken = data.registrationToken;
      setEmail(nextEmail);
      setNewEmail(nextEmail);
      setRegistrationToken(nextToken);
      setOtp("");
      setEditingEmail(false);
      setCooldown(data.resendAfterSeconds || 60);
      setInfo(data.message || "Email updated! Check your inbox for the new OTP.");
      tokenStorage.setPendingRegistration({
        email: nextEmail,
        registrationToken: nextToken,
        resendAfterSeconds: data.resendAfterSeconds || 60,
      });
      notify("Email updated and new OTP sent!", "success");
    } catch (err) {
      setError(err.message || "Could not update email.");
      notify(err.message || "Could not update email.", "error");
    } finally {
      setUpdatingEmail(false);
    }
  };

  return (
    <AuthLayout
      badge="Almost there"
      heroTitle="One quick check to keep your account safe."
      heroSubtitle="Enter the 6-digit code sent to your inbox. Codes expire in 5 minutes for your security."
      title="Verify your email"
      subtitle={
        email
          ? `We sent a 6-digit verification code to ${email}.`
          : "Enter your registered email and the 6-digit code from your inbox."
      }
    >
      <div className="mt-6 space-y-5">
        <AuthAlert message={error} tone="error" />
        <AuthAlert message={info} tone="success" />

        {!editingEmail ? (
          <>
            <form onSubmit={handleVerify} className="space-y-5">
              {!registrationToken && (
                <div>
                  <label
                    htmlFor="verify-email-input"
                    className="mb-1.5 block text-sm font-semibold text-stone-800"
                  >
                    Email address
                  </label>
                  <input
                    id="verify-email-input"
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
              )}

              <div>
                <label className="mb-2 block text-sm font-semibold text-stone-800">
                  Verification code
                </label>
                <OtpInput value={otp} onChange={setOtp} disabled={submitting} />
              </div>

              <button
                type="submit"
                disabled={submitting || otp.length !== 6}
                className="btn-primary w-full py-3 text-base"
              >
                {submitting ? "Verifying..." : "Verify & Continue"}
              </button>
            </form>

            <div className="flex flex-col items-center gap-2 pt-1 text-center text-sm text-stone-600">
              <button
                type="button"
                onClick={handleResend}
                disabled={cooldown > 0 || resending}
                className="font-semibold text-brand-600 transition hover:text-brand-700 disabled:cursor-not-allowed disabled:text-stone-400"
              >
                {resending
                  ? "Sending code..."
                  : cooldown > 0
                  ? `Resend OTP in ${cooldown}s`
                  : "Resend verification code"}
              </button>

              {registrationToken && (
                <button
                  type="button"
                  onClick={() => {
                    setNewEmail(email);
                    setError("");
                    setInfo("");
                    setEditingEmail(true);
                  }}
                  className="text-xs font-medium text-stone-500 underline-offset-2 transition hover:text-stone-800 hover:underline"
                >
                  Wrong email? Edit email address
                </button>
              )}
            </div>
          </>
        ) : (
          <form onSubmit={handleUpdateEmail} className="space-y-4">
            <div>
              <label
                htmlFor="edit-pending-email"
                className="mb-1.5 block text-sm font-semibold text-stone-800"
              >
                New email address
              </label>
              <input
                id="edit-pending-email"
                type="email"
                autoFocus
                placeholder="correct@example.com"
                value={newEmail}
                onChange={(e) => {
                  setNewEmail(e.target.value);
                  if (error) setError("");
                }}
                className="input-field"
              />
              <p className="mt-1.5 text-xs text-stone-500">
                We'll invalidate the old code and send a fresh OTP to this address.
              </p>
            </div>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => {
                  setEditingEmail(false);
                  setError("");
                }}
                className="btn-secondary flex-1"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={updatingEmail}
                className="btn-primary flex-1"
              >
                {updatingEmail ? "Updating..." : "Update & Send OTP"}
              </button>
            </div>
          </form>
        )}

        <p className="pt-2 text-center text-sm text-stone-600">
          <Link
            to="/signup"
            onClick={() => tokenStorage.clearPendingRegistration()}
            className="font-semibold text-stone-700 hover:text-stone-900"
          >
            Start over
          </Link>
          {" · "}
          <Link to="/signin" className="font-semibold text-brand-600 hover:text-brand-700">
            Back to sign in
          </Link>
        </p>
      </div>
    </AuthLayout>
  );
};

export default VerifyEmail;
