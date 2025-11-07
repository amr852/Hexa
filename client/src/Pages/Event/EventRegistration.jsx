import React from "react";
import { CardElement, useStripe, useElements } from "@stripe/react-stripe-js";

const EventRegistration = ({ eventId, price, user, onPaymentMethodChange, paymentMethod }) => {
  const stripe = useStripe();
  const elements = useElements();

  const handlePaymentChange = (method) => {
    if (onPaymentMethodChange) onPaymentMethodChange(method);
  };

  return (
    // The container is now just a fragment as it's embedded in the modal form
    <>
      <div className="form-group">
        <label>Payment Method</label>
        <p>Price: {price} EGP</p>
      </div>
      <div className="payment-methods">
        <label>
          <input
            type="radio"
            name="paymentMethod"
            value="wallet"
            checked={paymentMethod === "wallet"}
            onChange={() => handlePaymentChange("wallet")}
          />
          Pay with Wallet
        </label>

        <label>
          <input
            type="radio"
            name="paymentMethod"
            value="card"
            checked={paymentMethod === "card"}
            onChange={() => handlePaymentChange("card")}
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
    </>
  );
};

export default EventRegistration;
