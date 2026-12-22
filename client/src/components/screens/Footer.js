import React from "react";
import { Link } from "react-router-dom";
import gp from "../Image/gp.png";
import ap from "../Image/apimg.png";

const Footer = () => {
  return (
    <footer className="mt-auto bg-stone-950 text-stone-300">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-4">
          <div className="md:col-span-2">
            <Link to="/" className="inline-flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-600 text-white">
                <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 6c-3.866 0-7 2.91-7 6.5V15h14v-2.5C19 8.91 15.866 6 12 6zM4 18h16M12 4v2" />
                </svg>
              </span>
              <span className="font-display text-2xl font-bold text-white">Goodness</span>
            </Link>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-stone-400">
              Fresh food, local favorites, and chilled desserts delivered across Haryana. Order easily from the web or mobile app.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <img src={gp} alt="Get it on Google Play" className="h-10 w-auto rounded-lg object-contain opacity-90 transition hover:opacity-100" />
              <img src={ap} alt="Download on the App Store" className="h-10 w-auto rounded-lg object-contain opacity-90 transition hover:opacity-100" />
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-white">Explore</h3>
            <ul className="mt-4 space-y-2.5 text-sm text-stone-400">
              <li><Link to="/" className="transition hover:text-white">Home</Link></li>
              <li><Link to="/product" className="transition hover:text-white">Full Menu</Link></li>
              <li><Link to="/cart" className="transition hover:text-white">Cart</Link></li>
              <li><Link to="/createpost" className="transition hover:text-white">Add a Dish</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-white">Connect</h3>
            <ul className="mt-4 space-y-2.5 text-sm text-stone-400">
              <li><span className="cursor-pointer transition hover:text-white">Instagram</span></li>
              <li><span className="cursor-pointer transition hover:text-white">Twitter</span></li>
              <li><span className="cursor-pointer transition hover:text-white">Facebook</span></li>
              <li><span className="cursor-pointer transition hover:text-white">YouTube</span></li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-stone-800 pt-6 text-xs text-stone-500 sm:flex-row">
          <p>© {new Date().getFullYear()} Goodness. All rights reserved.</p>
          <p>Built with React, Tailwind CSS, Express & MongoDB</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
