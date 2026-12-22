import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import heroBg from "../Image/food.jpg";

const MainCom = () => {
  const [email, setEmail] = useState("");
  const navigate = useNavigate();

  const handleGetStarted = (e) => {
    e.preventDefault();
    if (email.trim()) {
      navigate("/product");
    } else {
      navigate("/product");
    }
  };

  return (
    <section className="relative overflow-hidden bg-stone-950">
      <img
        src={heroBg}
        alt="Freshly prepared meals"
        className="absolute inset-0 h-full w-full object-cover opacity-40"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-stone-950 via-stone-950/70 to-stone-950/50" />

      <div className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8 lg:py-32">
        <div className="mx-auto max-w-3xl text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-brand-200 backdrop-blur-sm">
            <span className="h-1.5 w-1.5 rounded-full bg-brand-400" />
            Delivering Fresh Across Haryana
          </span>

          <h1 className="mt-6 font-display text-4xl font-bold tracking-tight text-white sm:text-6xl lg:text-7xl">
            Crave-worthy food, delivered with <span className="text-brand-400">Goodness</span>.
          </h1>

          <p className="mx-auto mt-6 max-w-xl text-base leading-relaxed text-stone-300 sm:text-lg">
            Discover freshly cooked local favorites, desserts, and everyday meals — ordered in seconds and brought straight to your door.
          </p>

          <form
            onSubmit={handleGetStarted}
            className="mx-auto mt-9 flex max-w-md flex-col gap-3 sm:flex-row"
          >
            <input
              type="email"
              placeholder="Enter your email for offers"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="flex-1 rounded-xl border border-white/20 bg-white/10 px-4 py-3 text-sm text-white placeholder:text-stone-300 backdrop-blur-sm transition focus:border-brand-400 focus:bg-white/15 focus:outline-none focus:ring-2 focus:ring-brand-400/30"
            />
            <button type="submit" className="btn-primary whitespace-nowrap py-3 px-6">
              Explore Menu
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 12h14m-6-6l6 6-6 6" />
              </svg>
            </button>
          </form>

          <div className="mt-10 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-xs font-medium text-stone-300">
            <span className="flex items-center gap-2">
              <svg className="h-4 w-4 text-brand-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              Fast 30-min Delivery
            </span>
            <span className="flex items-center gap-2">
              <svg className="h-4 w-4 text-brand-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
              Quality Ingredients
            </span>
            <Link to="/createpost" className="flex items-center gap-2 transition hover:text-white">
              <svg className="h-4 w-4 text-brand-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
              </svg>
              Share a Dish
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
};

export default MainCom;
