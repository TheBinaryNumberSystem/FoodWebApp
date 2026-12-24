import React from "react";

const TONES = {
  error: {
    box: "border-rose-200 bg-rose-50 text-rose-800",
    icon: "text-rose-600",
  },
  success: {
    box: "border-emerald-200 bg-emerald-50 text-emerald-800",
    icon: "text-emerald-600",
  },
  info: {
    box: "border-amber-200 bg-amber-50 text-amber-900",
    icon: "text-amber-600",
  },
};

const AuthAlert = ({ message, tone = "error" }) => {
  if (!message) return null;
  const styles = TONES[tone] || TONES.error;

  return (
    <div
      role="alert"
      className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm font-medium animate-fade-in ${styles.box}`}
    >
      <svg
        className={`mt-0.5 h-4 w-4 shrink-0 ${styles.icon}`}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      >
        {tone === "success" ? (
          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
        ) : (
          <>
            <circle cx="12" cy="12" r="10" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4m0 4h.01" />
          </>
        )}
      </svg>
      <span>{message}</span>
    </div>
  );
};

export default AuthAlert;
