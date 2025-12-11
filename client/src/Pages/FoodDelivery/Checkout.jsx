import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import { ArrowLeft, CreditCard, Wallet, MapPin, Phone, User, ShoppingCart, Package, CheckCircle, PencilSimple, Storefront, Warning } from "phosphor-react";
import { CardElement, useStripe, useElements } from "@stripe/react-stripe-js";
import { toast } from "react-toastify";
import "./Checkout.css";

const Checkout = () => {
  const navigate = useNavigate();
  const [cart, setCart] = useState(null);
  const [loading, setLoading] = useState(true);
  const [walletBalance, setWalletBalance] = useState(0);

  const stripe = useStripe();
  const elements = useElements();
  
  // Load saved form data from localStorage
  const [formData, setFormData] = useState(() => {
    const saved = localStorage.getItem("checkoutFormData");
    return saved ? JSON.parse(saved) : { name: "", phoneNumber: "", roomNumber: "" };
  });
  const [paymentMethod, setPaymentMethod] = useState(() => {
    return localStorage.getItem("checkoutPaymentMethod") || "wallet";
  });
  const [placingOrder, setPlacingOrder] = useState(false);
  const [hasTutorialPermission, setHasTutorialPermission] = useState(false);
  const [isCardComplete, setIsCardComplete] = useState(false);

  const token = localStorage.getItem("token");

  // Fetch Cart
  useEffect(() => {
    const fetchCart = async () => {
      try {
        const response = await axios.get("http://localhost:3000/api/cart", {
          headers: { Authorization: `Bearer ${token}` },
        });
        setCart(response.data);
      } catch (err) {
        console.error("Error fetching cart:", err);
        toast.error("Failed to load cart.");
      } finally {
        setLoading(false);
      }
    };

    if (token) fetchCart();
    else {
      setLoading(false);
      toast.error("You must be logged in.");
      navigate("/login");
    }
  }, [token, navigate]);

  // Fetch Wallet Balance
  useEffect(() => {
    const fetchWalletBalance = async () => {
      try {
        const { data } = await axios.get("http://localhost:3000/api/wallet", {
          headers: { Authorization: `Bearer ${token}` },
        });
        setWalletBalance(data.balance || 0);
      } catch (error) {
        console.error("Failed to fetch wallet balance:", error);
      }
    };

    if (token) fetchWalletBalance();
  }, [token]);

  const getCartTotal = () => {
    if (!cart || !cart.items) return 0;
    return cart.items.reduce((sum, item) => sum + (item.price || 0) * item.quantity, 0);
  };

  const getVendorInfo = () => {
    if (!cart || !cart.vendorId) return null;
    const vendor = cart.vendorId.vendor;
    const app = cart.vendorId;
    
    return {
      serviceName: app.serviceName || "Service Name",
      serviceImage: app.serviceImage || "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=200&auto=format&fit=crop",
      vendorName: vendor?.vendorProfile?.companyName || `${vendor?.firstName || ''} ${vendor?.lastName || ''}`.trim() || 'Vendor',
      location: cart.vendorId.booth?.location || "Campus Booth",
      vendorPageId: cart.vendorId._id,
    };
  };

  const vendorInfo = getVendorInfo();

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => {
      const updated = { ...prev, [name]: value };
      localStorage.setItem("checkoutFormData", JSON.stringify(updated));
      return updated;
    });
  };

  const handlePaymentMethodChange = (method) => {
    setPaymentMethod(method);
    localStorage.setItem("checkoutPaymentMethod", method);
  };

  const handleCardChange = (event) => {
    setIsCardComplete(event.complete);
  };


  const [isConfirmationModalOpen, setIsConfirmationModalOpen] = useState(false);

  const cardElementOptions = {
    style: {
      base: {
        iconColor: '#64ffda',
        color: '#f8fafc',
        fontSize: '16px',
        fontFamily: "'Poppins', sans-serif",
        '::placeholder': {
          color: '#a8b2d1',
        },
      },
      invalid: {
        color: '#ef4444',
      },
    },
  };

  const handlePlaceOrderClick = () => {
    // Basic validation
    if (!formData.name || !formData.phoneNumber || !formData.roomNumber) {
      toast.error("Please fill in all delivery details.");
      return;
    }
    setIsConfirmationModalOpen(true);
  };

  const handleConfirmOrder = async () => {
    // Keep modal open to show processing state
    // Actually let's assume standard behavior: Keep modal open or show global loading? 
    // The existing 'placingOrder' state handles loading on the button. 
    // Let's close modal and let the global loading take over or keep modal open with loading state.
    // The original code had loading state on the button.
    // Let's refactor to keep modal open while loading, then close on success.
    
    setPlacingOrder(true);
    let paymentIntentId = null;

    try {
      if (paymentMethod === 'card') {
        if (!stripe || !elements) {
            toast.error("Stripe has not loaded yet. Please try again.");
            setPlacingOrder(false);
            return;
        }

        const cartTotal = getCartTotal();
        
        // 1. Create Payment Intent
        const { data } = await axios.post(
            "http://localhost:3000/api/wallet/create-payment-intent",
            { amount: cartTotal },
            { headers: { Authorization: `Bearer ${token}` } }
        );

        const clientSecret = data.clientSecret;
        const cardElement = elements.getElement(CardElement);

        // 2. Confirm Card Payment
        const { paymentIntent, error } = await stripe.confirmCardPayment(clientSecret, {
            payment_method: { card: cardElement },
        });

        if (error) {
            toast.error(error.message);
            setPlacingOrder(false);
            return;
        }

        if (paymentIntent.status !== 'succeeded') {
            toast.error("Payment not completed.");
            setPlacingOrder(false);
            return;
        }
        
        paymentIntentId = paymentIntent.id;
      }

      // 3. Create Order
      await axios.post(
        "http://localhost:3000/api/orders",
        {
          deliveryDetails: formData,
          paymentMethod,
          paymentIntentId
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      toast.success("Order Placed");
      // Clear local storage
      localStorage.removeItem("checkoutFormData");
      localStorage.removeItem("checkoutPaymentMethod");
      
      // Small delay to ensure toast is visible before navigation
      setTimeout(() => {
        window.location.href = "/my-orders";
      }, 1500);
      
    } catch (err) {
      console.error("Place Order Error:", err);
      if (err.response && err.response.data && err.response.data.error) {
        toast.error(err.response.data.error);
      } else {
        toast.error("Failed to place order. Please try again.");
      }
      setIsConfirmationModalOpen(false);
      setPlacingOrder(false);
    }
  };



  if (loading) {
    return <div className="checkout-loading">Loading...</div>;
  }

  if (!cart || !cart.items || cart.items.length === 0) {
    return (
      <div className="checkout-empty">
        <ShoppingCart size={64} weight="thin" />
        <h2>Your cart is empty</h2>
        <Link to="/food-delivery">Browse Services</Link>
      </div>
    );
  }

  const cartTotal = getCartTotal();
  const hasInsufficientBalance = paymentMethod === 'wallet' && walletBalance < cartTotal;
  const isFormValid = formData.name && formData.phoneNumber && formData.roomNumber;
  
  const isPaymentValid = paymentMethod === 'wallet' ? !hasInsufficientBalance : isCardComplete;

  const canPlaceOrder = !loading && cart && cart.items.length > 0 && isFormValid && isPaymentValid && hasTutorialPermission;

  return (
    <div className="checkout-page">
      <div className="checkout-container">
        {/* Header with Back Button */}
        <header className="checkout-header">
          <button onClick={() => navigate(-1)} className="checkout-back-btn">
            <ArrowLeft size={24} />
          </button>
          <h1>Checkout</h1>
        </header>

        {/* Progress Stepper */}
        <div className="checkout-stepper">
          <div className="stepper-step completed">
            <div className="step-icon">
              <ShoppingCart size={20} weight="fill" />
            </div>
            <span>Cart</span>
          </div>
          <div className="stepper-line completed"></div>
          <div className="stepper-step active">
            <div className="step-icon">
              <Package size={20} weight="fill" />
            </div>
            <span>Details</span>
          </div>
          <div className="stepper-line"></div>
          <div className="stepper-step">
            <div className="step-icon">
              <CheckCircle size={20} />
            </div>
            <span>Confirm</span>
          </div>
        </div>

        {/* Vendor Info Header */}
        {vendorInfo && (
          <div className="checkout-vendor-header">
            <img src={vendorInfo.serviceImage} alt={vendorInfo.serviceName} className="vendor-logo" />
            <div className="vendor-info">
              <h3>{vendorInfo.serviceName}</h3>
              <p style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: '#94a3b8', fontSize: '0.9rem' }}>
                <Storefront size={14} weight="fill" /> {vendorInfo.vendorName}
              </p>
              <p style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: '#94a3b8', fontSize: '0.9rem' }}>
                 <MapPin size={14} weight="fill" /> {vendorInfo.location}
              </p>
            </div>
          </div>
        )}

        <div className="checkout-content">
          <div className="checkout-left">
            {/* User Details Form */}
            <section className="checkout-section">
              <h2>Delivery Details</h2>
              <div className="checkout-form">
                <div className="form-group">
                  <label><User size={18} /> Name</label>
                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleInputChange}
                    placeholder="Enter your name"
                  />
                </div>
                <div className="form-group">
                  <label><Phone size={18} /> Phone Number</label>
                  <input
                    type="tel"
                    name="phoneNumber"
                    value={formData.phoneNumber}
                    onChange={handleInputChange}
                    placeholder="Enter phone number"
                  />
                </div>
                <div className="form-group">
                  <label><MapPin size={18} /> Room Number</label>
                  <input
                    type="text"
                    name="roomNumber"
                    value={formData.roomNumber}
                    onChange={handleInputChange}
                    placeholder="Enter room number"
                  />
                  <p style={{ fontSize: '0.8rem', color: '#f87171', marginTop: '0.4rem', fontStyle: 'italic' }}>
                    * Please follow the university room naming convention or your order will be cancelled.
                  </p>
                </div>
              </div>
            </section>

            {/* Payment Options */}
            <section className="checkout-section">
              <h2>Payment Method</h2>
              <div className="payment-options">
                <div
                  className={`payment-option ${paymentMethod === 'card' ? 'selected' : ''}`}
                  onClick={() => handlePaymentMethodChange('card')}
                >
                  <CreditCard size={32} />
                  <span>Pay by Card</span>
                  {paymentMethod === 'card' && <div className="check-mark">✓</div>}
                </div>
                <div
                  className={`payment-option ${paymentMethod === 'wallet' ? 'selected' : ''}`}
                  onClick={() => handlePaymentMethodChange('wallet')}
                >
                  <Wallet size={32} />
                  <span>Pay by Wallet</span>
                  {paymentMethod === 'wallet' && <div className="check-mark">✓</div>}
                </div>
              </div>

              {/* Card Element Input */}
              {paymentMethod === 'card' && (
                <div className="card-input-container" style={{ marginTop: '1.5rem', padding: '1rem', background: 'rgba(100, 255, 218, 0.05)', borderRadius: '10px', border: '1px solid rgba(100, 255, 218, 0.2)' }}>
                    <div style={{ marginBottom: '10px', color: 'var(--fd-text-secondary)', fontSize: '0.9rem' }}>Enter card details securely:</div>
                    <CardElement options={cardElementOptions} onChange={handleCardChange} />
                </div>
              )}

              {/* Wallet Balance Display */}
              {paymentMethod === 'wallet' && (
                <div className={`wallet-balance-display ${hasInsufficientBalance ? 'insufficient' : ''}`}>
                  <div className="balance-info">
                    <Wallet size={20} />
                    <span>Your Balance:</span>
                    <strong>EGP {walletBalance.toFixed(2)}</strong>
                  </div>
                  {hasInsufficientBalance && (
                    <p className="balance-warning">Insufficient balance for this order</p>
                  )}
                </div>
              )}
            </section>
          </div>

          <div className="checkout-right">
            {/* Disclaimer Box */}
            <div className="checkout-disclaimer-box">
              <div className="disclaimer-header">
                <Warning size={28} weight="fill" />
                <p>If you are ordering during an active tutorial, make sure you have the TA's permission before proceeding to checkout.</p>
              </div>
              <label className="disclaimer-agreement">
                <input 
                   type="checkbox" 
                   checked={hasTutorialPermission} 
                   onChange={(e) => setHasTutorialPermission(e.target.checked)} 
                />
                <span>I have obtained permission from the TA</span>
              </label>
            </div>

            {/* Order Summary */}
            <section className="order-summary">
              <div className="summary-header">
                <h2>Order Summary</h2>
                {vendorInfo && (
                  <Link to={`/food-delivery/vendor/${vendorInfo.vendorPageId}`} className="edit-cart-link">
                    <PencilSimple size={16} />
                    Edit Cart
                  </Link>
                )}
              </div>
              
              <div className="summary-items">
                {cart.items.map((item, idx) => (
                  <div key={idx} className="summary-item">
                    {item.image && (
                      <img src={item.image} alt={item.name} className="summary-item-img" />
                    )}
                    <div className="summary-item-details">
                      <span className="item-name">{item.name}</span>
                      <span className="item-qty-label">{item.quantity}x @ EGP {item.price?.toFixed(2)}</span>
                    </div>
                    <span className="item-price">EGP {(item.price * item.quantity).toFixed(2)}</span>
                  </div>
                ))}
              </div>

              <div className="summary-divider"></div>
              <div className="summary-row total">
                <span>Total</span>
                <span>EGP {cartTotal.toFixed(2)}</span>
              </div>

              <button 
                className="place-order-btn" 
                disabled={!canPlaceOrder || placingOrder}
                onClick={handlePlaceOrderClick}
              >
                Place Order
              </button>
            </section>
          </div>
        </div>
      </div>

       {/* Confirmation Modal */}
       {isConfirmationModalOpen && (
        <div className="fd-modal-overlay">
          <div className="fd-modal-content">
            <h3>Confirm Payment</h3>
            <p style={{ margin: '1rem 0' }}>
              Are you sure you want to place this order using <strong>{paymentMethod === 'card' ? 'Credit Card' : 'Wallet'}</strong>?
            </p>
            <div className="payment-summary-mini" style={{ background: 'rgba(255,255,255,0.05)', padding: '10px', borderRadius: '8px', marginBottom: '1rem' }}>
               <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '5px' }}>
                 <span>Total Amount:</span>
                 <strong style={{ color: 'var(--fd-primary)' }}>EGP {cartTotal.toFixed(2)}</strong>
               </div>
               <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9em', color: 'var(--fd-text-secondary)' }}>
                 <span>Items:</span>
                 <span>{cart.items.reduce((acc, i) => acc + i.quantity, 0)}</span>
               </div>
            </div>

            <div className="fd-modal-actions">
              <button 
                className="fd-modal-cancel" 
                onClick={() => !placingOrder && setIsConfirmationModalOpen(false)}
                disabled={placingOrder}
              >
                Cancel
              </button>
              <button 
                className="fd-modal-confirm" 
                onClick={handleConfirmOrder}
                disabled={placingOrder}
                style={{ minWidth: '120px', display: 'flex', justifyContent: 'center', alignItems: 'center' }}
              >
                {placingOrder ? "Processing..." : "Yes, Pay Now"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Checkout;
