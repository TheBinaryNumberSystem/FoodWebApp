import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";

const Product = () => {
  const [data, setData] = useState([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("jwt");
    if (!token) {
      setLoading(false);
      return;
    }
    fetch("/allpost", {
      headers: {
        Authorization: "Bearer " + token,
      },
    })
      .then((res) => res.json())
      .then((result) => {
        if (Array.isArray(result.posts)) {
          setData(result.posts);
        }
      })
      .catch(() => setData([]))
      .finally(() => setLoading(false));
  }, []);

  const filtered = data.filter((item) =>
    (item.title || "").toLowerCase().includes(query.trim().toLowerCase())
  );

  return (
    <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-brand-600">
            Our Menu
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-stone-900 sm:text-4xl">
            All Dishes
          </h1>
          <p className="mt-1 text-sm text-stone-500">
            {data.length} {data.length === 1 ? "item" : "items"} freshly available to order
          </p>
        </div>

        <div className="flex w-full flex-col gap-3 sm:flex-row md:w-auto">
          <div className="relative flex-1 sm:w-72">
            <svg
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <circle cx="11" cy="11" r="7" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35" />
            </svg>
            <input
              type="text"
              placeholder="Filter dishes..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="input-field pl-10"
            />
          </div>
          <Link to="/createpost" className="btn-secondary whitespace-nowrap">
            + Add Dish
          </Link>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="overflow-hidden rounded-2xl border border-stone-200 bg-white">
              <div className="h-48 animate-pulse bg-stone-200" />
              <div className="space-y-3 p-4">
                <div className="h-5 w-3/4 animate-pulse rounded bg-stone-200" />
                <div className="h-4 w-1/3 animate-pulse rounded bg-stone-100" />
                <div className="h-9 w-full animate-pulse rounded-xl bg-stone-100" />
              </div>
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="card-surface mx-auto max-w-md p-10 text-center">
          <h3 className="text-lg font-bold text-stone-900">
            {query ? `No dishes match "${query}"` : "No dishes on the menu yet"}
          </h3>
          <p className="mt-1.5 text-sm text-stone-500">
            {query
              ? "Try a different keyword or clear your filter."
              : "Upload the first food item to get started."}
          </p>
          {query ? (
            <button type="button" onClick={() => setQuery("")} className="btn-secondary mt-5">
              Clear filter
            </button>
          ) : (
            <Link to="/createpost" className="btn-primary mt-5">
              Add a Dish
            </Link>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((item) => (
            <article
              key={item._id}
              className="group flex flex-col overflow-hidden rounded-2xl border border-stone-200/80 bg-white shadow-card transition-all duration-200 hover:-translate-y-1 hover:shadow-soft"
            >
              <Link to={`/productdescription/${item._id}`} className="relative block h-48 overflow-hidden bg-stone-100">
                <img
                  src={item.photo}
                  alt={item.title}
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
              </Link>
              <div className="flex flex-1 flex-col p-4">
                <div className="mb-4 flex items-start justify-between gap-2">
                  <h2 className="line-clamp-2 text-base font-bold text-stone-900">
                    {item.title}
                  </h2>
                  <span className="shrink-0 rounded-lg bg-brand-50 px-2.5 py-1 text-sm font-bold text-brand-700">
                    ₹{item.body}
                  </span>
                </div>
                <Link to={`/productdescription/${item._id}`} className="btn-primary mt-auto w-full">
                  More Details
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
};

export default Product;
