import React, { useState, useContext } from "react";
import { Link, useNavigate } from "react-router-dom";
import { UserContext } from "../../App";
import { useToast } from "../ToastProvider";
import heroImg from "../Image/food.jpg";

const EMAIL_RE =
  /^(([^<>()[\]\\.,;:\s@"]+(\.[^<>()[\]\\.,;:\s@"]+)*)|(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/;

const SignIn = () => {
  const { dispatch } = useContext(UserContext);
  const { showToast } = useToast();
  const [password, setPassword] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();

  const PostData = async (e) => {
    e.preventDefault();
    setError("");
    if (!EMAIL_RE.test(email)) {
      const msg = "Please enter a valid email address.";
      setError(msg);
      showToast(msg, "error");
      return;
    }
    if (!password) {
      const msg = "Please enter your password.";
      setError(msg);
      showToast(msg, "error");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/signin", {
        method: "post",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password, email }),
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

      if (!data?.token || !data?.user) {
        const msg = "Unexpected response from server. Please try again.";
        setError(msg);
        showToast(msg, "error");
        return;
      }

      localStorage.setItem("jwt", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));
      dispatch({ type: "USER", payload: data.user });
      showToast("Welcome back!", "success");
      navigate("/");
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
      <div className="grid w-full grid-cols-1 overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-soft lg:grid-cols-2">
        <div className="relative hidden min-h-[520px] flex-col justify-end overflow-hidden bg-stone-950 p-10 lg:flex">
          <img
            src={heroImg}
            alt="Delicious food spread"
            className="absolute inset-0 h-full w-full object-cover opacity-55"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-stone-950 via-stone-950/40 to-transparent" />
          <div className="relative">
            <span className="inline-flex rounded-full bg-brand-600/90 px-3 py-1 text-xs font-semibold text-white">
              Goodness Delivery
            </span>
            <h2 className="mt-4 font-display text-4xl font-bold leading-tight text-white">
              Good food, good mood — right at your door.
            </h2>
            <p className="mt-3 text-sm text-stone-300">
              Sign in to browse today's freshly cooked dishes, manage your cart, and track favorites.
            </p>
          </div>
        </div>

        <div className="flex flex-col justify-center p-8 sm:p-12">
          <div className="mx-auto w-full max-w-sm">
            <h1 className="font-display text-3xl font-bold tracking-tight text-stone-900">
              Welcome back
            </h1>
            <p className="mt-2 text-sm text-stone-500">
              Sign in to your Goodness account to continue ordering.
            </p>

            <form onSubmit={PostData} className="mt-8 space-y-5">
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

              <div>
                <label htmlFor="signin-email" className="mb-1.5 block text-sm font-semibold text-stone-800">
                  Email address
                </label>
                <input
                  id="signin-email"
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
                <label htmlFor="signin-password" className="mb-1.5 block text-sm font-semibold text-stone-800">
                  Password
                </label>
                <input
                  id="signin-password"
                  type="password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (error) setError("");
                  }}
                  className="input-field"
                />
              </div>

              <button type="submit" disabled={submitting} className="btn-primary w-full py-3 text-base">
                {submitting ? "Signing in..." : "Sign in"}
              </button>
            </form>

            <p className="mt-6 text-center text-sm text-stone-600">
              Don't have an account?{" "}
              <Link to="/signup" className="font-semibold text-brand-600 hover:text-brand-700">
                Create one
              </Link>
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};

export default SignIn;
