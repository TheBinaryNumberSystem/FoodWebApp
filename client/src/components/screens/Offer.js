import React from "react";
import { Link } from "react-router-dom";
import offerImg from "../Image/i6.png";

const Offer = () => {
  return (
    <section className="mx-auto max-w-7xl px-4 pb-20 pt-4 sm:px-6 lg:px-8">
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-50 via-orange-50 to-amber-100 p-8 ring-1 ring-brand-200/70 sm:p-12 lg:p-16">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-2">
          <div className="flex justify-center">
            <div className="relative">
              <div className="absolute -inset-6 rounded-full bg-white/60 blur-2xl" />
              <img
                src={offerImg}
                alt="Amul Ice Cream special offer"
                className="relative max-h-80 w-auto object-contain drop-shadow-xl transition-transform duration-300 hover:scale-105"
              />
            </div>
          </div>

          <div className="text-center lg:text-left">
            <span className="inline-flex items-center rounded-full bg-brand-600 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-white">
              Special Offer
            </span>
            <h2 className="mt-4 font-display text-3xl font-bold tracking-tight text-stone-900 sm:text-5xl">
              Amul Ice Cream
            </h2>
            <p className="mt-3 text-sm font-semibold uppercase tracking-wide text-brand-700">
              Exclusively available on Goodness
            </p>
            <p className="mx-auto mt-4 max-w-lg text-sm leading-relaxed text-stone-600 sm:text-base lg:mx-0">
              Beat the heat with rich, creamy scoops delivered chilled straight to your doorstep. Fresh flavors ready to pair with any meal.
            </p>
            <div className="mt-8">
              <Link to="/product" className="btn-primary px-7 py-3 text-base">
                Order Now
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 12h14m-6-6l6 6-6 6" />
                </svg>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Offer;
