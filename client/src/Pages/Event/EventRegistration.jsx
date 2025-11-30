import React from "react";
import { CardElement, useStripe, useElements } from "@stripe/react-stripe-js";

const EventRegistration = ({ eventId, price, user, onPaymentMethodChange, paymentMethod }) => {
  const stripe = useStripe();
  const elements = useElements();

  const handlePaymentChange = (method) => {
    if (onPaymentMethodChange) onPaymentMethodChange(method);
  };

  // Style options for the Stripe CardElement to match the dark theme
  const cardElementOptions = {
    style: {
      base: {
        iconColor: '#64ffda', // Matches the site's accent color
        color: '#FFFFFF', // Set text color to white
        fontSize: '16px',
        '::placeholder': {
          color: '#a8b2d1', // Light placeholder text
        },
      },
      invalid: { 
        color: '#eb1c26' // Red for errors, matching WalletModal
      },
    },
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
          <CardElement options={cardElementOptions} />
        </div>
      )}
    </>
  );
};

export default EventRegistration;
