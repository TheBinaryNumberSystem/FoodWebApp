import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useToast } from "../ToastProvider";

const ShippingInfo = () => {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [address, setAddress] = useState("");
  const [sector, setSector] = useState("");
  const [phonenumber, setPhonenumber] = useState("");
  const [city, setCity] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    showToast("Shipping details saved!", "success");
    navigate("/payment");
  };

  return (
    <section className="mx-auto max-w-md px-4 py-12">
      <form onSubmit={handleSubmit} className="card-surface space-y-4 p-8">
        <div className="text-center">
          <h1 className="font-display text-3xl font-bold text-stone-900">Goodness</h1>
          <p className="mt-1 text-sm text-stone-500">Shipping Information</p>
        </div>

        <input
          type="text"
          placeholder="Address"
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          className="input-field"
        />
        <input
          type="text"
          placeholder="Sector / Locality"
          value={sector}
          onChange={(e) => setSector(e.target.value)}
          className="input-field"
        />
        <input
          type="text"
          placeholder="City"
          value={city}
          onChange={(e) => setCity(e.target.value)}
          className="input-field"
        />
        <input
          type="tel"
          placeholder="Phone Number"
          value={phonenumber}
          onChange={(e) => setPhonenumber(e.target.value)}
          className="input-field"
        />

        <button type="submit" className="btn-primary w-full py-3">
          Continue to Payment
        </button>
      </form>
    </section>
  );
};

export default ShippingInfo;
