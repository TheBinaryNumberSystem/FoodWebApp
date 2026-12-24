import React, { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import AuthLayout from "../components/AuthLayout";
import AuthAlert from "../components/AuthAlert";
import { authApi, tokenStorage } from "../api/authApi";
import { fetchCurrentLocationAddress } from "../utils/location";

const EMAIL_RE =
  /^(([^<>()[\]\\.,;:\s@"]+(\.[^<>()[\]\\.,;:\s@"]+)*)|(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/;

const SignUp = ({ onNotify, googleMapsApiKey }) => {
  const navigate = useNavigate();
  const location = useLocation();

  const [name, setName] = useState("");
  const [phoneno, setPhoneno] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [address, setAddress] = useState("");
  const [sector, setSector] = useState("");
  const [city, setCity] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [locating, setLocating] = useState(false);
  const [locationHint, setLocationHint] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState(location.state?.notice || "");
  const [submitting, setSubmitting] = useState(false);

  const notify = (msg, type = "info") => {
    if (typeof onNotify === "function") onNotify(msg, type);
  };

  const clearError = () => {
    if (error) setError("");
    if (notice) setNotice("");
  };

  const handleUseCurrentLocation = async () => {
    setError("");
    setLocationHint("");
    setLocating(true);
    try {
      const loc = await fetchCurrentLocationAddress({ apiKey: googleMapsApiKey });
      if (loc.address) setAddress(loc.address);
      if (loc.sector) setSector(loc.sector);
      if (loc.city) setCity(loc.city);
      setLocationHint(
        loc.formattedAddress
          ? `Detected: ${loc.formattedAddress}`
          : "Location detected — feel free to fine-tune the fields below."
      );
      notify("Location detected and address fields filled!", "success");
    } catch (err) {
      const msg = err.message || "Could not fetch your current location.";
      setError(msg);
      notify(msg, "error");
    } finally {
      setLocating(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!name.trim() || !phoneno.trim() || !email.trim() || !password) {
      const msg = "Please fill in your name, phone number, email, and password.";
      setError(msg);
      notify(msg, "error");
      return;
    }
    if (!EMAIL_RE.test(email.trim())) {
      const msg = "Please enter a valid email address.";
      setError(msg);
      notify(msg, "error");
      return;
    }
    if (password.length < 8) {
      const msg =
        "Password must be at least 8 characters and include uppercase, lowercase, and a number.";
      setError(msg);
      notify(msg, "error");
      return;
    }

    setSubmitting(true);
    try {
      const data = await authApi.register({
        name: name.trim(),
        phoneno: phoneno.trim(),
        email: email.trim(),
        password,
        address: address.trim(),
        sector: sector.trim(),
        city: city.trim(),
      });

      const pending = {
        email: data.pendingUser?.email || email.trim().toLowerCase(),
        registrationToken: data.registrationToken,
        pendingExpiresInSeconds: data.pendingExpiresInSeconds || 1800,
        resendAfterSeconds: data.resendAfterSeconds || 60,
        otpExpiresInSeconds: data.otpExpiresInSeconds || 300,
      };
      tokenStorage.setPendingRegistration(pending);
      notify(data.message || "OTP sent! Please verify your email.", "success");
      navigate("/verify-email", { state: pending });
    } catch (err) {
      const msg = err.message || "Unable to create account. Please try again.";
      setError(msg);
      notify(msg, "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      wide
      badge="Join Goodness"
      heroTitle="Order fresh food from your neighborhood in minutes."
      heroSubtitle="Create your account once for quick delivery details and effortless checkout."
      title="Create your account"
      subtitle="Fill in your details below — we'll send a verification code to your email."
    >
      <form onSubmit={handleSubmit} className="mt-7 space-y-4">
        <AuthAlert message={error} tone="error" />
        <AuthAlert message={!error ? notice : ""} tone="info" />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="signup-name"
              className="mb-1 block text-xs font-semibold uppercase tracking-wide text-stone-600"
            >
              Full Name
            </label>
            <input
              id="signup-name"
              type="text"
              placeholder="Abhishek Goswami"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                clearError();
              }}
              className="input-field"
            />
          </div>
          <div>
            <label
              htmlFor="signup-phone"
              className="mb-1 block text-xs font-semibold uppercase tracking-wide text-stone-600"
            >
              Phone Number
            </label>
            <input
              id="signup-phone"
              type="tel"
              placeholder="+91 9876543210"
              value={phoneno}
              onChange={(e) => {
                setPhoneno(e.target.value);
                clearError();
              }}
              className="input-field"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="signup-email"
              className="mb-1 block text-xs font-semibold uppercase tracking-wide text-stone-600"
            >
              Email
            </label>
            <input
              id="signup-email"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                clearError();
              }}
              className="input-field"
            />
            <p className="mt-1 text-[11px] text-stone-400">
              Username is auto-generated from your email and editable in your profile.
            </p>
          </div>
          <div>
            <label
              htmlFor="signup-password"
              className="mb-1 block text-xs font-semibold uppercase tracking-wide text-stone-600"
            >
              Password
            </label>
            <div className="relative">
              <input
                id="signup-password"
                type={showPassword ? "text" : "password"}
                placeholder="Min 8 chars, Aa1"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  clearError();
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
            <p className="mt-1 text-[11px] text-stone-400">
              Include uppercase, lowercase, and a number.
            </p>
          </div>
        </div>

        <div className="space-y-3 rounded-2xl border border-stone-200/80 bg-stone-50/70 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-stone-700">
                Delivery Address{" "}
                <span className="font-normal normal-case text-stone-400">(optional)</span>
              </p>
              <p className="text-[11px] text-stone-500">
                Auto-fill using GPS or type it in manually.
              </p>
            </div>
            <button
              type="button"
              onClick={handleUseCurrentLocation}
              disabled={locating}
              className="inline-flex items-center gap-1.5 rounded-xl border border-brand-200 bg-white px-3 py-1.5 text-xs font-semibold text-brand-700 shadow-sm transition hover:bg-brand-50 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {locating ? (
                <>
                  <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-brand-200 border-t-brand-600" />
                  <span>Detecting...</span>
                </>
              ) : (
                <>
                  <svg
                    className="h-3.5 w-3.5"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M12 21s-7-5.686-7-11a7 7 0 1114 0c0 5.314-7 11-7 11z"
                    />
                    <circle cx="12" cy="10" r="2.5" />
                  </svg>
                  <span>Use current location</span>
                </>
              )}
            </button>
          </div>

          {locationHint && (
            <p className="rounded-lg bg-emerald-50 px-3 py-1.5 text-[11px] font-medium text-emerald-800 border border-emerald-200/70">
              {locationHint}
            </p>
          )}

          <div>
            <label
              htmlFor="signup-address"
              className="mb-1 block text-xs font-semibold uppercase tracking-wide text-stone-600"
            >
              Street Address
            </label>
            <input
              id="signup-address"
              type="text"
              placeholder="House no., street name"
              value={address}
              onChange={(e) => {
                setAddress(e.target.value);
                clearError();
              }}
              className="input-field"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="signup-sector"
                className="mb-1 block text-xs font-semibold uppercase tracking-wide text-stone-600"
              >
                Sector / Locality
              </label>
              <input
                id="signup-sector"
                type="text"
                placeholder="Sector 14"
                value={sector}
                onChange={(e) => {
                  setSector(e.target.value);
                  clearError();
                }}
                className="input-field"
              />
            </div>
            <div>
              <label
                htmlFor="signup-city"
                className="mb-1 block text-xs font-semibold uppercase tracking-wide text-stone-600"
              >
                City
              </label>
              <input
                id="signup-city"
                type="text"
                placeholder="Gurugram"
                value={city}
                onChange={(e) => {
                  setCity(e.target.value);
                  clearError();
                }}
                className="input-field"
              />
            </div>
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="btn-primary mt-2 w-full py-3 text-base"
        >
          {submitting ? "Sending verification code..." : "Create Account"}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-stone-600">
        Already have an account?{" "}
        <Link to="/signin" className="font-semibold text-brand-600 hover:text-brand-700">
          Sign in
        </Link>
      </p>
    </AuthLayout>
  );
};

export default SignUp;
