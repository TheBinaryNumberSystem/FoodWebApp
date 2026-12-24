import React, { useEffect, useState, useContext } from "react";
import { UserContext } from "../../App";
import { Link } from "react-router-dom";
import { RoleBadge, ROLES } from "../../../auth-app";
import { useToast } from "../ToastProvider";

const Profile = () => {
  const [mypics, setPics] = useState([]);
  const [loading, setLoading] = useState(true);
  const { state } = useContext(UserContext);
  const { showToast } = useToast();

  useEffect(() => {
    fetch("/mypost", {
      headers: {
        Authorization: "Bearer " + localStorage.getItem("jwt"),
      },
    })
      .then((res) => res.json())
      .then((result) => {
        if (Array.isArray(result.mypost)) {
          setPics(result.mypost);
        }
      })
      .catch(() => setPics([]))
      .finally(() => setLoading(false));
  }, []);

  const initials = state?.name
    ? state.name
        .split(" ")
        .map((n) => n[0])
        .join("")
        .slice(0, 2)
        .toUpperCase()
    : "U";

  return (
    <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="card-surface mb-10 flex flex-col items-center gap-6 p-6 sm:flex-row sm:items-center sm:p-8">
        {state?.pic ? (
          <img
            src={state.pic}
            alt={state.name || "User avatar"}
            className="h-24 w-24 rounded-full object-cover ring-4 ring-brand-50"
          />
        ) : (
          <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brand-500 to-amber-500 text-2xl font-bold text-white ring-4 ring-brand-50">
            {initials}
          </div>
        )}

        <div className="flex-1 text-center sm:text-left">
          <div className="flex flex-wrap items-center justify-center gap-2.5 sm:justify-start">
            <h1 className="font-display text-2xl font-bold text-stone-900 sm:text-3xl">
              {state ? state.name : "Loading..."}
            </h1>
            {state?.role && <RoleBadge role={state.role} />}
          </div>
          {state?.username && (
            <p className="mt-0.5 text-sm font-semibold text-brand-600">@{state.username}</p>
          )}
          <p className="mt-1 text-sm text-stone-500">{state ? state.email : ""}</p>
          <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-brand-50 px-3.5 py-1 text-xs font-semibold text-brand-700">
            <span>{mypics.length}</span>
            <span>{mypics.length === 1 ? "item" : "items"} in cart</span>
          </div>
        </div>

        <div className="flex flex-wrap justify-center gap-3">
          <Link to="/account" className="btn-secondary">
            Account Settings
          </Link>
          {state?.role === ROLES.CUSTOMER && (
            <button
              type="button"
              onClick={() =>
                showToast("Seller onboarding & approval flow is coming soon!", "info")
              }
              className="btn-secondary border-brand-200 text-brand-700 hover:bg-brand-50"
            >
              Sell at Goodness
            </button>
          )}
          <Link to="/createpost" className="btn-secondary">
            + Add Dish
          </Link>
          <Link to="/cart" className="btn-primary">
            View Cart
          </Link>
        </div>
      </div>

      <div className="mb-6 flex items-end justify-between">
        <h2 className="font-display text-2xl font-bold text-stone-900">
          Items Added to Cart
        </h2>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-64 animate-pulse rounded-2xl bg-stone-200" />
          ))}
        </div>
      ) : mypics.length === 0 ? (
        <div className="card-surface p-10 text-center">
          <p className="text-base font-semibold text-stone-900">No items saved yet</p>
          <p className="mt-1 text-sm text-stone-500">
            Add dishes from the menu to see them here.
          </p>
          <Link to="/product" className="btn-primary mt-5">
            Explore Menu
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {mypics.map((item) => (
            <article
              key={item._id}
              className="group overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-card transition hover:-translate-y-1 hover:shadow-soft"
            >
              <div className="h-48 overflow-hidden bg-stone-100">
                <img
                  src={item.photo}
                  alt={item.title}
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
              </div>
              <div className="p-5">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="truncate text-lg font-bold text-stone-900">{item.title}</h3>
                  <span className="shrink-0 font-bold text-brand-600">₹{item.body}</span>
                </div>
                <Link to={`/productdescription/${item._id}`} className="btn-primary mt-4 w-full">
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

export default Profile;
