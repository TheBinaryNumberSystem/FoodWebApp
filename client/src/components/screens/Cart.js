import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import emptyCartImg from "../Image/emptyCart.svg";
import { useToast } from "../ToastProvider";

const Cart = () => {
  const [data, setData] = useState([]);
  const [qtyMap, setQtyMap] = useState({});
  const [loading, setLoading] = useState(true);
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
          setData(result.mypost);
        }
      })
      .catch(() => setData([]))
      .finally(() => setLoading(false));
  }, []);

  const getQty = (id) => qtyMap[id] || 1;

  const updateQty = (id, next) => {
    const safeQty = Math.max(1, Math.min(20, next));
    setQtyMap((prev) => ({ ...prev, [id]: safeQty }));
  };

  const unlikePost = (id) => {
    fetch("/unlike", {
      method: "put",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + localStorage.getItem("jwt"),
      },
      body: JSON.stringify({ postId: id }),
    })
      .then((res) => res.json())
      .then((result) => {
        setData((prev) => prev.filter((item) => item._id !== result._id));
        showToast("Removed from cart", "info");
      })
      .catch(() => showToast("Could not remove item", "error"));
  };

  const subtotal = data.reduce(
    (acc, item) => acc + (parseInt(item.body, 10) || 0) * getQty(item._id),
    0
  );
  const tax = data.length > 0 ? 30 : 0;
  const total = subtotal + tax;

  if (loading) {
    return (
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="h-8 w-40 animate-pulse rounded bg-stone-200" />
        <div className="mt-6 h-56 animate-pulse rounded-2xl bg-stone-200" />
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-8 flex items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-brand-600">
            Checkout
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-stone-900 sm:text-4xl">
            Your Cart
          </h1>
        </div>
        <Link to="/product" className="text-sm font-semibold text-brand-600 transition hover:text-brand-700">
          Continue browsing →
        </Link>
      </div>

      {data.length === 0 ? (
        <div className="card-surface mx-auto max-w-lg p-10 text-center">
          <img
            src={emptyCartImg}
            alt="Empty cart"
            className="mx-auto h-44 w-auto object-contain"
          />
          <h2 className="mt-6 text-xl font-bold text-stone-900">Your cart is empty</h2>
          <p className="mt-2 text-sm text-stone-500">
            Looks like you haven't added any dishes yet. Explore the menu to find something tasty.
          </p>
          <Link to="/product" className="btn-primary mt-6">
            Browse Menu
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-2">
            {data.map((item) => {
              const price = parseInt(item.body, 10) || 0;
              const qty = getQty(item._id);
              return (
                <div
                  key={item._id}
                  className="flex flex-col gap-4 rounded-2xl border border-stone-200 bg-white p-4 shadow-card sm:flex-row sm:items-center"
                >
                  <Link to={`/productdescription/${item._id}`} className="shrink-0">
                    <img
                      src={item.photo}
                      alt={item.title}
                      className="h-24 w-full rounded-xl object-cover sm:w-24"
                    />
                  </Link>

                  <div className="min-w-0 flex-1">
                    <Link
                      to={`/productdescription/${item._id}`}
                      className="truncate text-base font-bold text-stone-900 hover:text-brand-600"
                    >
                      {item.title}
                    </Link>
                    <p className="mt-0.5 text-sm text-stone-500">₹{price} each</p>
                    <button
                      type="button"
                      onClick={() => unlikePost(item._id)}
                      className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-rose-600 transition hover:text-rose-700"
                    >
                      <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6M4 7h16" />
                      </svg>
                      Remove
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-5 sm:justify-end">
                    <div className="inline-flex items-center rounded-xl border border-stone-200 bg-stone-50 p-1">
                      <button
                        type="button"
                        onClick={() => updateQty(item._id, qty - 1)}
                        aria-label="Decrease quantity"
                        className="flex h-7 w-7 items-center justify-center rounded-lg text-stone-700 transition hover:bg-white hover:shadow-sm"
                      >
                        −
                      </button>
                      <span className="w-8 text-center text-sm font-semibold text-stone-900">
                        {qty}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQty(item._id, qty + 1)}
                        aria-label="Increase quantity"
                        className="flex h-7 w-7 items-center justify-center rounded-lg text-stone-700 transition hover:bg-white hover:shadow-sm"
                      >
                        +
                      </button>
                    </div>
                    <p className="w-20 text-right text-base font-bold text-stone-900">
                      ₹{price * qty}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          <aside className="lg:col-span-1">
            <div className="card-surface sticky top-24 p-6">
              <h2 className="text-lg font-bold text-stone-900">Order Summary</h2>

              <dl className="mt-5 space-y-3 border-b border-stone-200 pb-5 text-sm">
                <div className="flex justify-between text-stone-600">
                  <dt>Subtotal ({data.length} {data.length === 1 ? "item" : "items"})</dt>
                  <dd className="font-semibold text-stone-900">₹{subtotal}</dd>
                </div>
                <div className="flex justify-between text-stone-600">
                  <dt>Delivery & Tax</dt>
                  <dd className="font-semibold text-stone-900">₹{tax.toFixed(2)}</dd>
                </div>
              </dl>

              <div className="mt-5 flex items-baseline justify-between">
                <span className="text-base font-bold text-stone-900">Total</span>
                <span className="text-2xl font-extrabold text-brand-600">₹{total}</span>
              </div>

              <button
                type="button"
                onClick={() =>
                  showToast("Order placed! Cash on Delivery confirmed.", "success")
                }
                className="btn-primary mt-6 w-full py-3 text-base"
              >
                Place Order (COD)
              </button>

              <p className="mt-3 text-center text-xs text-stone-400">
                Pay safely with Cash on Delivery when your food arrives.
              </p>
            </div>
          </aside>
        </div>
      )}
    </section>
  );
};

export default Cart;
