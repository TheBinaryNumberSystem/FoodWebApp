import React, { useEffect, useState, useContext } from "react";
import { UserContext } from "../../App";
import { Link, useParams } from "react-router-dom";
import { useToast } from "../ToastProvider";

const ProductDescription = () => {
  const [postDesc, setPostDesc] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [comment, setComment] = useState("");
  const { state } = useContext(UserContext);
  const { postid } = useParams();
  const { showToast } = useToast();

  useEffect(() => {
    setLoading(true);
    fetch(`/products/${postid}`, {
      headers: {
        Authorization: "Bearer " + localStorage.getItem("jwt"),
      },
    })
      .then((res) => res.json())
      .then((result) => {
        if (result && result.posting) {
          setPostDesc(result.posting);
        }
      })
      .catch(() => setPostDesc(null))
      .finally(() => setLoading(false));
  }, [postid]);

  const inCart = Boolean(
    postDesc &&
      state &&
      Array.isArray(postDesc.likes) &&
      postDesc.likes.some((id) => (typeof id === "string" ? id : id?._id) === state._id)
  );

  const likePost = (id) => {
    setBusy(true);
    fetch("/like", {
      method: "put",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + localStorage.getItem("jwt"),
      },
      body: JSON.stringify({ postId: id }),
    })
      .then((res) => res.json())
      .then((result) => {
        setPostDesc(result);
        showToast("Added to your cart!", "success");
      })
      .catch(() => showToast("Could not add to cart", "error"))
      .finally(() => setBusy(false));
  };

  const unlikePost = (id) => {
    setBusy(true);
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
        setPostDesc(result);
        showToast("Removed from your cart", "info");
      })
      .catch(() => showToast("Could not remove from cart", "error"))
      .finally(() => setBusy(false));
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
          <div className="h-96 animate-pulse rounded-3xl bg-stone-200" />
          <div className="space-y-4 py-4">
            <div className="h-8 w-2/3 animate-pulse rounded bg-stone-200" />
            <div className="h-7 w-1/4 animate-pulse rounded bg-stone-200" />
            <div className="h-12 w-full animate-pulse rounded-xl bg-stone-100" />
          </div>
        </div>
      </div>
    );
  }

  if (!postDesc) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <div className="card-surface p-10">
          <h2 className="text-xl font-bold text-stone-900">Dish not found</h2>
          <p className="mt-2 text-sm text-stone-500">
            This item may have been removed from the menu.
          </p>
          <Link to="/product" className="btn-primary mt-6">
            Back to Menu
          </Link>
        </div>
      </div>
    );
  }

  return (
    <section className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        to="/product"
        className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-stone-600 transition hover:text-stone-900"
      >
        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 12H5m6 6l-6-6 6-6" />
        </svg>
        Back to menu
      </Link>

      <div className="overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-soft">
        <div className="grid grid-cols-1 md:grid-cols-2">
          <div className="relative bg-stone-100">
            <img
              src={postDesc.photo}
              alt={postDesc.title}
              className="h-80 w-full object-cover md:h-full md:min-h-[420px]"
            />
          </div>

          <div className="flex flex-col justify-between p-6 sm:p-8 lg:p-10">
            <div>
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  Freshly Available
                </span>
                {postDesc.likes && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-600">
                    <svg className="h-3.5 w-3.5 fill-current" viewBox="0 0 24 24">
                      <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
                    </svg>
                    {postDesc.likes.length}
                  </span>
                )}
              </div>

              <h1 className="mt-4 font-display text-3xl font-bold tracking-tight text-stone-900 sm:text-4xl">
                {postDesc.title}
              </h1>

              <p className="mt-3 text-3xl font-extrabold text-brand-600">
                ₹{postDesc.body}
              </p>

              <p className="mt-4 text-sm leading-relaxed text-stone-500">
                Prepared fresh upon order with carefully sourced ingredients and delivered warm to your doorstep.
              </p>

              <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                {inCart ? (
                  <>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => unlikePost(postDesc._id)}
                      className="btn-secondary flex-1 border-rose-200 text-rose-700 hover:bg-rose-50"
                    >
                      <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                      Remove from Cart
                    </button>
                    <Link to="/cart" className="btn-primary flex-1">
                      Go to Cart
                    </Link>
                  </>
                ) : (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => likePost(postDesc._id)}
                    className="btn-primary w-full py-3 text-base"
                  >
                    <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M3 3h2l2.4 12.2a2 2 0 002 1.6h8.7a2 2 0 002-1.6L22 7H6" />
                      <circle cx="9.5" cy="20" r="1.5" />
                      <circle cx="17.5" cy="20" r="1.5" />
                    </svg>
                    {busy ? "Updating..." : "Add to Cart"}
                  </button>
                )}
              </div>
            </div>

            <div className="mt-8 border-t border-stone-200 pt-5">
              <label htmlFor="dish-note" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-stone-500">
                Cooking Note / Comment
              </label>
              <input
                id="dish-note"
                type="text"
                placeholder="e.g., Less spicy, extra chutney..."
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                className="input-field"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default ProductDescription;
