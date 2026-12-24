import React, { useRef } from "react";

/**
 * Accessible 6-digit OTP input with auto-advance, backspace navigation, and full paste support.
 */
const OtpInput = ({ value = "", onChange, length = 6, disabled = false }) => {
  const inputRefs = useRef([]);
  const digits = Array.from({ length }, (_, idx) => value[idx] || "");

  const focusIndex = (idx) => {
    const el = inputRefs.current[idx];
    if (el) el.focus();
  };

  const handleChange = (idx, e) => {
    const raw = e.target.value.replace(/\D/g, "");
    if (!raw) {
      const next = [...digits];
      next[idx] = "";
      onChange(next.join(""));
      return;
    }

    const next = [...digits];
    if (raw.length > 1) {
      // Handle multi-digit paste or mobile autofill
      raw
        .slice(0, length)
        .split("")
        .forEach((ch, offset) => {
          if (idx + offset < length) {
            next[idx + offset] = ch;
          }
        });
      onChange(next.join(""));
      focusIndex(Math.min(length - 1, idx + raw.length));
      return;
    }

    next[idx] = raw;
    onChange(next.join(""));
    if (idx < length - 1) focusIndex(idx + 1);
  };

  const handleKeyDown = (idx, e) => {
    if (e.key === "Backspace" && !digits[idx] && idx > 0) {
      focusIndex(idx - 1);
    } else if (e.key === "ArrowLeft" && idx > 0) {
      focusIndex(idx - 1);
    } else if (e.key === "ArrowRight" && idx < length - 1) {
      focusIndex(idx + 1);
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pasted = (e.clipboardData.getData("text") || "").replace(/\D/g, "").slice(0, length);
    if (!pasted) return;
    onChange(pasted);
    focusIndex(Math.min(length - 1, pasted.length - 1));
  };

  return (
    <div className="flex items-center justify-between gap-2 sm:gap-3" onPaste={handlePaste}>
      {digits.map((digit, idx) => (
        <input
          key={idx}
          ref={(el) => {
            inputRefs.current[idx] = el;
          }}
          type="text"
          inputMode="numeric"
          autoComplete={idx === 0 ? "one-time-code" : "off"}
          maxLength={length}
          disabled={disabled}
          value={digit}
          aria-label={`OTP digit ${idx + 1}`}
          onChange={(e) => handleChange(idx, e)}
          onKeyDown={(e) => handleKeyDown(idx, e)}
          className="h-12 w-full rounded-xl border border-stone-200 bg-white text-center font-mono text-lg font-bold text-stone-900 shadow-sm transition focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 disabled:opacity-60 sm:h-14 sm:text-xl"
        />
      ))}
    </div>
  );
};

export default OtpInput;
