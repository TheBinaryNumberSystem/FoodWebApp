import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useToast } from "../ToastProvider";
import heroImg from "../Image/food.jpg";

const EMAIL_RE =
  /^(([^<>()[\]\\.,;:\s@"]+(\.[^<>()[\]\\.,;:\s@"]+)*)|(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/;

const SignUp = () => {
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");
  const [sector, setSector] = useState("");
  const [phoneno, setPhoneno] = useState("");
  const [city, setCity] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();
  const { showToast } = useToast();

  const clearError = () => {
    if (error) setError("");
  };

  const PostData = async (e) => {
    e.preventDefault();
    setError("");
    if (!EMAIL_RE.test(email)) {
      const msg = "Please enter a valid email address.";
      setError(msg);
      showToast(msg, "error");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/signup", {
        method: "post",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, password, email, address, sector, city, phoneno }),
      });

      const contentType = res.headers.get("content-type") || "";
      const data = contentType.includes("application/json")
        ? await res.json()
        : null;

      if (!res.ok || data?.error) {
        const msg =
          data?.error ||
          "Unable to reach the server. Please make sure the backend and database are running.";
        setError(msg);
        showToast(msg, "error");
        return;
      }

      showToast(data?.message || "Account created! Please sign in.", "success");
      navigate("/signin");
    } catch {
      const msg =
        "Network error. Could not connect to the server — please check if it is running.";
      setError(msg);
      showToast(msg, "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-6xl items-center px-4 py-12 sm:px-6 lg:px-8">
      <div className="grid w-full grid-cols-1 overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-soft lg:grid-cols-5">
        <div className="relative hidden flex-col justify-end overflow-hidden bg-stone-950 p-10 lg:col-span-2 lg:flex">
          <img
            src={heroImg}
            alt="Fresh meals"
            className="absolute inset-0 h-full w-full object-cover opacity-55"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-stone-950 via-stone-950/40 to-transparent" />
          <div className="relative">
            <span className="inline-flex rounded-full bg-brand-600/90 px-3 py-1 text-xs font-semibold text-white">
              Join Goodness
            </span>
            <h2 className="mt-4 font-display text-3xl font-bold leading-tight text-white">
              Order fresh food from your neighborhood in minutes.
            </h2>
            <p className="mt-3 text-sm text-stone-300">
              Create your account once for quick delivery details and effortless checkout.
            </p>
          </div>
        </div>

        <div className="p-8 sm:p-10 lg:col-span-3">
          <h1 className="font-display text-3xl font-bold tracking-tight text-stone-900">
            Create your account
          </h1>
          <p className="mt-2 text-sm text-stone-500">
            Fill in your details below to start ordering.
          </p>

          <form onSubmit={PostData} className="mt-7 space-y-4">
            {error && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800 animate-fade-in"
              >
                <svg
                  className="mt-0.5 h-4 w-4 shrink-0 text-rose-600"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <circle cx="12" cy="12" r="10" />
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4m0 4h.01" />
                </svg>
                <span>{error}</span>
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="signup-name" className="mb-1 block text-xs font-semibold uppercase tracking-wide text-stone-600">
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
                <label htmlFor="signup-phone" className="mb-1 block text-xs font-semibold uppercase tracking-wide text-stone-600">
                  Phone Number
                </label>
                <input
                  id="signup-phone"
                  type="tel"
                  placeholder="9876543210"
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
                <label htmlFor="signup-email" className="mb-1 block text-xs font-semibold uppercase tracking-wide text-stone-600">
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
              </div>
              <div>
                <label htmlFor="signup-password" className="mb-1 block text-xs font-semibold uppercase tracking-wide text-stone-600">
                  Password
                </label>
                <input
                  id="signup-password"
                  type="password"
                  placeholder="Create a strong password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    clearError();
                  }}
                  className="input-field"
                />
              </div>
            </div>

            <div>
              <label htmlFor="signup-address" className="mb-1 block text-xs font-semibold uppercase tracking-wide text-stone-600">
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
                <label htmlFor="signup-sector" className="mb-1 block text-xs font-semibold uppercase tracking-wide text-stone-600">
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
                <label htmlFor="signup-city" className="mb-1 block text-xs font-semibold uppercase tracking-wide text-stone-600">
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

            <button type="submit" disabled={submitting} className="btn-primary mt-2 w-full py-3 text-base">
              {submitting ? "Creating account..." : "Create Account"}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-stone-600">
            Already have an account?{" "}
            <Link to="/signin" className="font-semibold text-brand-600 hover:text-brand-700">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </section>
  );
};

export default SignUp;
