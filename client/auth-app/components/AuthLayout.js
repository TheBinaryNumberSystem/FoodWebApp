import React from "react";
import heroImg from "../assets/food.jpg";

/**
 * Shared split-card authentication layout matching the existing Goodness UI.
 */
const AuthLayout = ({
  badge = "Goodness Delivery",
  heroTitle = "Good food, good mood — right at your door.",
  heroSubtitle = "Sign in to browse today's freshly cooked dishes, manage your cart, and track favorites.",
  title,
  subtitle,
  wide = false,
  children,
}) => {
  return (
    <section className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-6xl items-center px-4 py-12 sm:px-6 lg:px-8">
      <div
        className={`grid w-full grid-cols-1 overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-soft ${
          wide ? "lg:grid-cols-5" : "lg:grid-cols-2"
        }`}
      >
        <div
          className={`relative hidden min-h-[520px] flex-col justify-end overflow-hidden bg-stone-950 p-10 lg:flex ${
            wide ? "lg:col-span-2" : ""
          }`}
        >
          <img
            src={heroImg}
            alt="Delicious food spread"
            className="absolute inset-0 h-full w-full object-cover opacity-55"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-stone-950 via-stone-950/40 to-transparent" />
          <div className="relative">
            <span className="inline-flex rounded-full bg-brand-600/90 px-3 py-1 text-xs font-semibold text-white">
              {badge}
            </span>
            <h2
              className={`mt-4 font-display font-bold leading-tight text-white ${
                wide ? "text-3xl" : "text-4xl"
              }`}
            >
              {heroTitle}
            </h2>
            <p className="mt-3 text-sm text-stone-300">{heroSubtitle}</p>
          </div>
        </div>

        <div
          className={
            wide
              ? "p-8 sm:p-10 lg:col-span-3"
              : "flex flex-col justify-center p-8 sm:p-12"
          }
        >
          <div className={wide ? "w-full" : "mx-auto w-full max-w-sm"}>
            {title && (
              <h1 className="font-display text-3xl font-bold tracking-tight text-stone-900">
                {title}
              </h1>
            )}
            {subtitle && <p className="mt-2 text-sm text-stone-500">{subtitle}</p>}
            {children}
          </div>
        </div>
      </div>
    </section>
  );
};

export default AuthLayout;
