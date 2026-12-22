import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useToast } from "../ToastProvider";

const CreatePost = () => {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState("");
  const [url, setUrl] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!url) return;
    fetch("/createpost", {
      method: "post",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + localStorage.getItem("jwt"),
      },
      body: JSON.stringify({ title, body, pic: url }),
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.error) {
          showToast(data.error, "error");
        } else {
          showToast("Dish published successfully!", "success");
          navigate("/");
        }
      })
      .catch(() => showToast("Failed to save dish", "error"))
      .finally(() => setSubmitting(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url]);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImage(file);
    setPreview(URL.createObjectURL(file));
  };

  const postDetails = (e) => {
    e.preventDefault();
    if (!title.trim() || !body.trim() || !image) {
      showToast("Please add a title, price, and dish image.", "error");
      return;
    }
    const cloudName = process.env.REACT_APP_CLOUDINARY_CLOUD_NAME;
    const uploadPreset = process.env.REACT_APP_CLOUDINARY_UPLOAD_PRESET;
    if (!cloudName || !uploadPreset) {
      showToast("Cloudinary is not configured in client/.env", "error");
      return;
    }

    setSubmitting(true);
    const data = new FormData();
    data.append("file", image);
    data.append("upload_preset", uploadPreset);
    data.append("cloud_name", cloudName);

    fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
      method: "post",
      body: data,
    })
      .then((res) => res.json())
      .then((resData) => {
        if (resData.error) {
          showToast(resData.error.message || "Image upload failed", "error");
          setSubmitting(false);
          return;
        }
        setUrl(resData.url);
      })
      .catch(() => {
        showToast("Image upload failed", "error");
        setSubmitting(false);
      });
  };

  return (
    <section className="mx-auto max-w-2xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-8 text-center">
        <p className="text-xs font-semibold uppercase tracking-widest text-brand-600">
          Kitchen Studio
        </p>
        <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-stone-900 sm:text-4xl">
          Add a New Dish
        </h1>
        <p className="mt-2 text-sm text-stone-500">
          Upload a mouth-watering photo, set a price, and publish to the menu.
        </p>
      </div>

      <form onSubmit={postDetails} className="card-surface space-y-6 p-6 sm:p-8">
        <div>
          <label htmlFor="dish-title" className="mb-1.5 block text-sm font-semibold text-stone-800">
            Dish Name
          </label>
          <input
            id="dish-title"
            type="text"
            placeholder="e.g., Paneer Tikka Masala"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="input-field"
          />
        </div>

        <div>
          <label htmlFor="dish-price" className="mb-1.5 block text-sm font-semibold text-stone-800">
            Price (₹)
          </label>
          <input
            id="dish-price"
            type="number"
            min="1"
            placeholder="e.g., 249"
            value={body}
            onChange={(e) => setBody(e.target.value)}
            className="input-field"
          />
        </div>

        <div>
          <span className="mb-1.5 block text-sm font-semibold text-stone-800">
            Dish Photo
          </span>
          <label className="flex cursor-pointer flex-col items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-stone-300 bg-stone-50 p-6 text-center transition hover:border-brand-400 hover:bg-brand-50/40">
            {preview ? (
              <div className="w-full space-y-3">
                <img
                  src={preview}
                  alt="Preview"
                  className="mx-auto max-h-60 rounded-xl object-cover shadow-sm"
                />
                <p className="text-xs font-medium text-brand-700">
                  Click to replace photo
                </p>
              </div>
            ) : (
              <>
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-100 text-brand-600">
                  <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                </div>
                <p className="mt-3 text-sm font-semibold text-stone-800">
                  Click to upload a food photo
                </p>
                <p className="mt-1 text-xs text-stone-500">
                  PNG, JPG, or WEBP uploaded via Cloudinary
                </p>
              </>
            )}
            <input
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="sr-only"
            />
          </label>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="btn-primary w-full py-3 text-base"
        >
          {submitting ? "Uploading & Publishing..." : "Publish Dish"}
        </button>
      </form>
    </section>
  );
};

export default CreatePost;
