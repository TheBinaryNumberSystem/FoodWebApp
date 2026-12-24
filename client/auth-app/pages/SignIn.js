import React, { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import AuthLayout from "../components/AuthLayout";
import AuthAlert from "../components/AuthAlert";
import { authApi, tokenStorage } from "../api/authApi";
import { useAuth } from "../context/AuthContext";

const SignIn = ({
  redirectTo = "/",
  badge = "Goodness Delivery",
  heroTitle = "Good food, good mood — right at your door.",
  heroSubtitle = "Sign in to browse today's freshly cooked dishes, manage your cart, and track favorites.",
  onNotify,
}) => {
  const { setSession } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const notify = (msg, type = "info") => {
    if (typeof onNotify === "function") onNotify(msg, type);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const trimmedId = identifier.trim();
    if (!trimmedId) {
      const msg = "Please enter your email, username, or phone number.";
      setError(msg);
      notify(msg, "error");
      return;
    }
    if (!password) {
      const msg = "Please enter your password.";
      setError(msg);
      notify(msg, "error");
      return;
    }

    setSubmitting(true);
    try {
      const data = await authApi.login({ identifier: trimmedId, password });
      setSession({
        accessToken: data.accessToken || data.token,
        refreshToken: data.refreshToken,
        user: data.user,
      });
      notify(`Welcome back, ${data.user?.name?.split(" ")[0] || ""}!`.trim(), "success");
      const target = location.state?.from || redirectTo;
      navigate(target, { replace: true });
    } catch (err) {
      if (err.code === "EMAIL_NOT_VERIFIED" && err.data?.registrationToken) {
        const pending = {
          email: err.data.email || trimmedId,
          registrationToken: err.data.registrationToken,
        };
        tokenStorage.setPendingRegistration(pending);
        notify("Please verify your email to finish setting up your account.", "info");
        navigate("/verify-email", { state: pending });
        return;
      }

      const msg = err.message || "Unable to sign in. Please try again.";
      setError(msg);
      notify(msg, "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      badge={badge}
      heroTitle={heroTitle}
      heroSubtitle={heroSubtitle}
      title="Welcome back"
      subtitle="Sign in to your Goodness account to continue."
    >
      <form onSubmit={handleSubmit} className="mt-8 space-y-5">
        <AuthAlert message={error} tone="error" />

        <div>
          <label
            htmlFor="signin-identifier"
            className="mb-1.5 block text-sm font-semibold text-stone-800"
          >
            Email, username, or phone
          </label>
          <input
            id="signin-identifier"
            type="text"
            autoComplete="username"
            placeholder="you@example.com or abhi2872"
            value={identifier}
            onChange={(e) => {
              setIdentifier(e.target.value);
              if (error) setError("");
            }}
            className="input-field"
          />
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label
              htmlFor="signin-password"
              className="block text-sm font-semibold text-stone-800"
            >
              Password
            </label>
            <Link
              to="/forgot-password"
              className="text-xs font-semibold text-brand-600 hover:text-brand-700"
            >
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <input
              id="signin-password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (error) setError("");
              }}
              className="input-field pr-11"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-stone-400 transition hover:text-stone-700"
            >
              {showPassword ? (
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M3 3l18 18" />
                </svg>
              ) : (
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                </svg>
              )}
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="btn-primary w-full py-3 text-base"
        >
          {submitting ? "Signing in..." : "Sign in"}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-stone-600">
        Don't have an account?{" "}
        <Link to="/signup" className="font-semibold text-brand-600 hover:text-brand-700">
          Create one
        </Link>
      </p>
    </AuthLayout>
  );
};

export default SignIn;
