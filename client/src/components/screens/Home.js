import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";

const Home = () => {
  const [data, setData] = useState([]);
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

  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-brand-600">
            Fresh Picks
          </p>
          <h2 className="mt-1 font-display text-3xl font-bold tracking-tight text-stone-900 sm:text-4xl">
            Popular dishes near you
          </h2>
        </div>
        <Link
          to="/product"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-600 transition hover:text-brand-700"
        >
          View full menu
          <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 12h14m-6-6l6 6-6 6" />
          </svg>
        </Link>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="overflow-hidden rounded-2xl border border-stone-200 bg-white">
              <div className="h-52 animate-pulse bg-stone-200" />
              <div className="space-y-3 p-5">
                <div className="h-5 w-2/3 animate-pulse rounded bg-stone-200" />
                <div className="h-4 w-1/3 animate-pulse rounded bg-stone-100" />
                <div className="h-10 w-full animate-pulse rounded-xl bg-stone-100" />
              </div>
            </div>
          ))}
        </div>
      ) : data.length === 0 ? (
        <div className="card-surface mx-auto max-w-lg p-10 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
            <svg className="h-7 w-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 6c-3.866 0-7 2.91-7 6.5V15h14v-2.5C19 8.91 15.866 6 12 6zM4 18h16" />
            </svg>
          </div>
          <h3 className="mt-4 text-lg font-bold text-stone-900">No dishes yet</h3>
          <p className="mt-1.5 text-sm text-stone-500">
            Be the first to add a tasty food item to the Goodness menu.
          </p>
          <Link to="/createpost" className="btn-primary mt-6">
            Add First Dish
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {data.map((item) => (
            <article
              key={item._id}
              className="group overflow-hidden rounded-2xl border border-stone-200/80 bg-white shadow-card transition-all duration-200 hover:-translate-y-1 hover:shadow-soft"
            >
              <Link to={`/productdescription/${item._id}`} className="block overflow-hidden">
                <div className="relative h-56 w-full overflow-hidden bg-stone-100">
                  <img
                    src={item.photo}
                    alt={item.title}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  {item.body && (
                    <span className="absolute right-3 top-3 rounded-full bg-white/95 px-3 py-1 text-xs font-bold text-stone-900 shadow-sm backdrop-blur">
                      ₹{item.body}
                    </span>
                  )}
                </div>
              </Link>

              <div className="flex flex-col gap-4 p-5">
                <div>
                  <h3 className="truncate text-lg font-bold text-stone-900">{item.title}</h3>
                  {item.postedBy?.name && (
                    <p className="mt-0.5 text-xs text-stone-500">By {item.postedBy.name}</p>
                  )}
                </div>

                <Link to={`/productdescription/${item._id}`} className="btn-primary w-full">
                  View Details
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
};

export default Home;
