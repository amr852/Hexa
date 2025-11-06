import React, { useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { useNavigate } from "react-router-dom";
import { CardElement, useStripe, useElements } from "@stripe/react-stripe-js";

const EventRegistration = ({ eventId, price, user }) => {
  const [paymentMethod, setPaymentMethod] = useState("wallet");
  const [loading, setLoading] = useState(false);
  const stripe = useStripe();
  const elements = useElements();
  const navigate = useNavigate();

  const handleRegistration = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const token = localStorage.getItem("token");

      if (paymentMethod === "wallet") {
        // ✅ Pay using wallet
        const res = await axios.post(
          "http://localhost:3000/api/wallet/pay",
          { amount: price, eventId },
          { headers: { Authorization: `Bearer ${token}` } }
        );

        toast.success(res.data.message || "Payment successful!");
      } else {
        // ✅ Pay using card
        const { data: clientSecret } = await axios.post(
          "http://localhost:3000/api/wallet/create-payment-intent",
          { amount: price },
          { headers: { Authorization: `Bearer ${token}` } }
        );

        const cardElement = elements.getElement(CardElement);
        const { error, paymentIntent } = await stripe.confirmCardPayment(clientSecret, {
          payment_method: { card: cardElement },
        });

        if (error) throw error;
        if (paymentIntent.status === "succeeded") {
          toast.success("Payment successful!");
          // Optionally register event on backend after payment success
          await axios.post(
            "http://localhost:3000/api/events/register",
            { eventId },
            { headers: { Authorization: `Bearer ${token}` } }
          );
        }
      }

      navigate("/events");
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || "Payment failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="event-registration-container">
      <h2>Register for Event</h2>
      <p>Price: {price} EGP</p>

      {/* Choose Payment Method */}
      <div className="payment-methods">
        <label>
          <input
            type="radio"
            name="paymentMethod"
            value="wallet"
            checked={paymentMethod === "wallet"}
            onChange={() => setPaymentMethod("wallet")}
          />
          Pay with Wallet
        </label>

        <label>
          <input
            type="radio"
            name="paymentMethod"
            value="card"
            checked={paymentMethod === "card"}
            onChange={() => setPaymentMethod("card")}
          />
          Pay with Card
        </label>
      </div>

      {/* Stripe Card Input (visible only if Card selected) */}
      {paymentMethod === "card" && (
        <div className="card-input-container">
          <CardElement />
        </div>
      )}

      <button onClick={handleRegistration} disabled={loading || !stripe}>
        {loading ? "Processing..." : "Confirm Registration"}
      </button>
    </div>
  );
};

export default EventRegistration;
