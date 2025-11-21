import React, { useState } from "react";
import {
  PaymentElement,
  useStripe,
  useElements,
} from "@stripe/react-stripe-js";
import { toast } from "react-toastify";

const StripePaymentForm = ({ onSuccessfulPayment }) => {
  const stripe = useStripe();
  const elements = useElements();

  const [isProcessing, setIsProcessing] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!stripe || !elements) {
      // Stripe.js has not yet loaded.
      return;
    }

    setIsProcessing(true);

    const { error, paymentIntent } = await stripe.confirmPayment({
      elements,
      confirmParams: {
        // We will handle the redirect manually
      },
      redirect: "if_required", // Prevent automatic redirection
    });

    if (error) {
      toast.error(error.message);
      setIsProcessing(false);
    } else if (paymentIntent && paymentIntent.status === "succeeded") {
      // The payment was successful.
      // The backend webhook will handle the application status update.
      toast.success("Card payment successful! Your participation is confirmed.");
      onSuccessfulPayment(); // Callback to refresh the dashboard
      setIsProcessing(false);
    } else {
      toast.warn("Payment is processing. We will update you shortly.");
      setIsProcessing(false);
    }
  };

  return (
    <form id="payment-form" onSubmit={handleSubmit}>
      <PaymentElement id="payment-element" />
      <button disabled={isProcessing || !stripe || !elements} id="submit" className="primary-btn" style={{ width: '100%', marginTop: '24px' }}>
        <span id="button-text">
          {isProcessing ? "Processing..." : "Pay now"}
        </span>
      </button>
    </form>
  );
};

export default StripePaymentForm;

