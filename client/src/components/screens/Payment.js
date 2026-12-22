import React, { useState } from "react";
import { useToast } from "../ToastProvider";

const Payment = () => {
  const [cardno, setCardno] = useState("");
  const [time, setTime] = useState("");
  const [cv, setCv] = useState("");
  const { showToast } = useToast();

  const handleSubmit = (e) => {
    e.preventDefault();
    showToast("Payment accepted and order placed!", "success");
  };

  return (
    <section className="mx-auto max-w-md px-4 py-12">
      <form onSubmit={handleSubmit} className="card-surface space-y-5 p-8">
        <div className="text-center">
          <h1 className="font-display text-3xl font-bold text-stone-900">Goodness</h1>
          <p className="mt-1 text-sm text-stone-500">Card Payment Details</p>
        </div>

        <input
          type="text"
          placeholder="Card Number"
          value={cardno}
          onChange={(e) => setCardno(e.target.value)}
          className="input-field"
        />

        <div className="grid grid-cols-2 gap-4">
          <input
            type="text"
            placeholder="MM/YY"
            value={time}
            onChange={(e) => setTime(e.target.value)}
            className="input-field"
          />
          <input
            type="text"
            placeholder="CVV"
            value={cv}
            onChange={(e) => setCv(e.target.value)}
            className="input-field"
          />
        </div>

        <button type="submit" className="btn-primary w-full py-3">
          Pay & Place Order
        </button>
      </form>
    </section>
  );
};

export default Payment;
