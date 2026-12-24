import React, { useContext, useEffect, useState } from "react";
import { Outlet, Link, useLocation, useNavigate } from "react-router-dom";
import { UserContext } from "../App";
import { useAuth } from "../../auth-app";

const Navbar = () => {
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const { state } = useContext(UserContext);
  const { logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        setSearchOpen(false);
        setSearch("");
        setResults([]);
      }
    };
    if (searchOpen) {
      window.addEventListener("keydown", onKeyDown);
    }
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [searchOpen]);

  const fetchPosts = (query) => {
    setSearch(query);
    if (!query.trim()) {
      setResults([]);
      return;
    }
    setSearching(true);
    fetch("/search-posts", {
      method: "post",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ query }),
    })
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data.user)) {
          setResults(data.user);
        } else {
          setResults([]);
        }
      })
      .catch(() => setResults([]))
      .finally(() => setSearching(false));
  };

  const handleLogout = async () => {
    await logout();
    navigate("/signin");
  };

  const closeSearch = () => {
    setSearchOpen(false);
    setSearch("");
    setResults([]);
  };

  const isActive = (path) =>
    location.pathname === path
      ? "text-brand-600 bg-brand-50"
      : "text-stone-700 hover:text-stone-900 hover:bg-stone-100";

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-stone-200/80 bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to={state ? "/" : "/signin"} className="flex items-center gap-2.5 group">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-600 text-white shadow-sm transition group-hover:bg-brand-700">
              <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 6c-3.866 0-7 2.91-7 6.5V15h14v-2.5C19 8.91 15.866 6 12 6z" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 18h16M12 4v2" />
              </svg>
            </span>
            <span className="font-display text-2xl font-bold tracking-tight text-stone-900">
              Goodness
            </span>
          </Link>

          <nav className="hidden items-center gap-1 md:flex">
            {state ? (
              <>
                <Link
                  to="/"
                  className={`rounded-lg px-3.5 py-2 text-sm font-medium transition ${isActive("/")}`}
                >
                  Home
                </Link>
                <Link
                  to="/product"
                  className={`rounded-lg px-3.5 py-2 text-sm font-medium transition ${isActive("/product")}`}
                >
                  Menu
                </Link>
                <Link
                  to="/createpost"
                  className={`rounded-lg px-3.5 py-2 text-sm font-medium transition ${isActive("/createpost")}`}
                >
                  Add Dish
                </Link>

                <button
                  type="button"
                  onClick={() => setSearchOpen(true)}
                  aria-label="Search food"
                  className="ml-2 inline-flex items-center gap-2 rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm text-stone-500 transition hover:border-stone-300 hover:bg-stone-100 hover:text-stone-700"
                >
                  <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <circle cx="11" cy="11" r="7" />
                    <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35" />
                  </svg>
                  <span className="hidden lg:inline">Search dishes...</span>
                </button>

                <Link
                  to="/cart"
                  aria-label="Shopping cart"
                  className={`ml-1 rounded-xl p-2 transition ${isActive("/cart")}`}
                >
                  <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M3 3h2l2.4 12.2a2 2 0 002 1.6h8.7a2 2 0 002-1.6L22 7H6" />
                    <circle cx="9.5" cy="20" r="1.5" />
                    <circle cx="17.5" cy="20" r="1.5" />
                  </svg>
                </Link>

                <Link
                  to="/profile"
                  aria-label="Profile"
                  className={`rounded-xl p-2 transition ${isActive("/profile")}`}
                >
                  <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM4 21a8 8 0 0116 0" />
                  </svg>
                </Link>

                <button
                  type="button"
                  onClick={handleLogout}
                  className="ml-2 rounded-xl border border-stone-200 px-3.5 py-2 text-sm font-semibold text-stone-700 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link to="/signin" className="rounded-xl px-4 py-2 text-sm font-semibold text-stone-700 transition hover:bg-stone-100">
                  Sign in
                </Link>
                <Link to="/signup" className="btn-primary ml-1">
                  Create account
                </Link>
              </>
            )}
          </nav>

          <div className="flex items-center gap-1 md:hidden">
            {state && (
              <>
                <button
                  type="button"
                  onClick={() => setSearchOpen(true)}
                  aria-label="Search food"
                  className="rounded-xl p-2 text-stone-700 transition hover:bg-stone-100"
                >
                  <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <circle cx="11" cy="11" r="7" />
                    <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35" />
                  </svg>
                </button>
                <Link to="/cart" aria-label="Cart" className="rounded-xl p-2 text-stone-700 transition hover:bg-stone-100">
                  <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M3 3h2l2.4 12.2a2 2 0 002 1.6h8.7a2 2 0 002-1.6L22 7H6" />
                    <circle cx="9.5" cy="20" r="1.5" />
                    <circle cx="17.5" cy="20" r="1.5" />
                  </svg>
                </Link>
              </>
            )}
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label="Toggle menu"
              className="rounded-xl p-2 text-stone-700 transition hover:bg-stone-100"
            >
              {mobileOpen ? (
                <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              ) : (
                <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              )}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="border-t border-stone-200 bg-white px-4 py-3 md:hidden animate-fade-in">
            {state ? (
              <div className="flex flex-col gap-1">
                <Link to="/" className={`rounded-lg px-3 py-2 text-sm font-medium ${isActive("/")}`}>
                  Home
                </Link>
                <Link to="/product" className={`rounded-lg px-3 py-2 text-sm font-medium ${isActive("/product")}`}>
                  Menu
                </Link>
                <Link to="/createpost" className={`rounded-lg px-3 py-2 text-sm font-medium ${isActive("/createpost")}`}>
                  Add Dish
                </Link>
                <Link to="/profile" className={`rounded-lg px-3 py-2 text-sm font-medium ${isActive("/profile")}`}>
                  Profile
                </Link>
                <Link to="/cart" className={`rounded-lg px-3 py-2 text-sm font-medium ${isActive("/cart")}`}>
                  Cart
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="mt-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-left text-sm font-semibold text-rose-700"
                >
                  Logout
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                <Link to="/signin" className="btn-secondary w-full">
                  Sign in
                </Link>
                <Link to="/signup" className="btn-primary w-full">
                  Create account
                </Link>
              </div>
            )}
          </div>
        )}
      </header>

      {searchOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-stone-950/50 px-4 pt-20 backdrop-blur-sm animate-fade-in"
          onClick={closeSearch}
        >
          <div
            className="w-full max-w-lg overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-2xl animate-slide-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 border-b border-stone-200 px-4 py-3">
              <svg className="h-5 w-5 shrink-0 text-stone-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="11" cy="11" r="7" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35" />
              </svg>
              <input
                type="text"
                autoFocus
                placeholder="Search delicious dishes..."
                value={search}
                onChange={(e) => fetchPosts(e.target.value)}
                className="w-full bg-transparent text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none"
              />
              <button
                type="button"
                onClick={closeSearch}
                className="rounded-lg px-2 py-1 text-xs font-medium text-stone-500 transition hover:bg-stone-100 hover:text-stone-800"
              >
                ESC
              </button>
            </div>

            <div className="max-h-80 overflow-y-auto p-2">
              {searching ? (
                <p className="px-3 py-6 text-center text-sm text-stone-500">Searching menu...</p>
              ) : !search.trim() ? (
                <p className="px-3 py-6 text-center text-sm text-stone-400">
                  Type a dish name to find it instantly.
                </p>
              ) : results.length === 0 ? (
                <p className="px-3 py-6 text-center text-sm text-stone-500">
                  No dishes found for "{search}".
                </p>
              ) : (
                <ul className="space-y-1">
                  {results.map((item) => (
                    <li key={item._id}>
                      <Link
                        to={`/productdescription/${item._id}`}
                        onClick={closeSearch}
                        className="flex items-center gap-3 rounded-xl p-2.5 transition hover:bg-brand-50"
                      >
                        {item.photo ? (
                          <img
                            src={item.photo}
                            alt={item.title}
                            className="h-12 w-12 rounded-lg object-cover ring-1 ring-stone-200"
                          />
                        ) : (
                          <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-stone-100 text-xs text-stone-400">
                            Food
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-stone-900">{item.title}</p>
                          {item.body && (
                            <p className="text-xs font-medium text-brand-600">₹{item.body}</p>
                          )}
                        </div>
                        <svg className="h-4 w-4 text-stone-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                        </svg>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}

      <main className="flex-1">
        <Outlet />
      </main>
    </>
  );
};

export default Navbar;
