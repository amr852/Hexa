import React, { useState, useEffect } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import axios from "axios";
import { Clock, Phone, MapPin, ArrowLeft, Plus, Minus, ShoppingCart, Trash, X, House } from "phosphor-react";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import "./FoodDelivery.css";

const VendorMenu = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [vendorApp, setVendorApp] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [cart, setCart] = useState(null); // Changed to null initially to distinguish "not loaded" vs "empty"
  const [searchTerm, setSearchTerm] = useState("");
  
  // Get User Role for Dashboard Link
  const user = JSON.parse(localStorage.getItem("user"));
  const role = user?.role;
  let dashboardLink = "/";
  if (role === "student") dashboardLink = "/student-dashboard";
  else if (role === "professor") dashboardLink = "/professor/dashboard";
  else if (role === "ta") dashboardLink = "/ta-dashboard";
  else if (role === "staff") dashboardLink = "/staff-dashboard";
  else if (role === "vendor") dashboardLink = "/vendor-dashboard";
  else if (role === "admin") dashboardLink = "/admindashboard";
  else if (role === "events_office") dashboardLink = "/eventsofficedashboard";

  // Modal State
  const [modal, setModal] = useState({
    isOpen: false,
    title: "",
    message: "",
    onConfirm: null,
    confirmText: "Confirm",
    cancelText: "Cancel",
    showCancel: true
  });

  const openModal = (title, message, onConfirm, confirmText = "Confirm", cancelText = "Cancel", showCancel = true) => {
    setModal({ isOpen: true, title, message, onConfirm, confirmText, cancelText, showCancel });
  };

  const closeModal = () => {
    setModal({ ...modal, isOpen: false });
  };

  const handleConfirm = () => {
    if (modal.onConfirm) modal.onConfirm();
    closeModal();
  };

  const token = localStorage.getItem("token");

  // Fetch Vendor Details
  useEffect(() => {
    const fetchVendorDetails = async () => {
      try {
        const response = await axios.get(`http://localhost:3000/api/food-delivery/approved/${id}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setVendorApp(response.data);
      } catch (err) {
        console.error(err);
        setError("Failed to load vendor details.");
      } finally {
        setLoading(false);
      }
    };

    if (token) fetchVendorDetails();
  }, [id, token]);

  // Fetch Persistent Cart
  useEffect(() => {
    const fetchCart = async () => {
      try {
        const response = await axios.get("http://localhost:3000/api/cart", {
          headers: { Authorization: `Bearer ${token}` },
        });
        setCart(response.data); // Can be null or an object with items
      } catch (err) {
        console.error("Error fetching cart:", err);
      }
    };

    if (token) fetchCart();
  }, [token]);

  // --- Cart Actions ---

  const addToCart = async (item) => {
    try {
      // Frontend Vendor Mismatch Check
      // Handle both populated object and string ID string cases
      const cartVendorId = cart?.vendorId?._id || cart?.vendorId;
      const currentVendorId = cartVendorId?.toString();
      const targetVendorId = vendorApp?._id?.toString();

      if (currentVendorId && targetVendorId && currentVendorId !== targetVendorId) {
          console.log("Vendor Mismatch Detected:", currentVendorId, "vs", targetVendorId);
          openModal(
          "Different Booth",
          "Your cart contains items from another booth. Clear it to add this item?",
          async () => {
             // Clear then Add
             await clearCart(true); 
             try {
               const resp = await axios.post(
                  "http://localhost:3000/api/cart/add",
                  { vendorId: vendorApp._id, item },
                  { headers: { Authorization: `Bearer ${token}` } }
                );
                setCart(resp.data);
                // toast.success("Item added!");
             } catch (e) {
               toast.error("Failed to add item after clearing.");
             }
          }
        );
        return; // Stop here, wait for modal
      }

      const response = await axios.post(
        "http://localhost:3000/api/cart/add",
        { vendorId: vendorApp._id, item },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setCart(response.data);
      // toast.success("Added to cart!");
    } catch (err) {
      if (err.response && err.response.status === 409) {
        // Conflict detected (different vendor)
        // Conflict detected (different vendor)
        openModal(
          "Different Restaurant",
          "Your cart contains items from another restaurant. Clear it to add this item?",
          async () => {
             // Clear then Add
             await clearCart(true); 
             // Simple duplicate logic for now:
             try {
               const resp = await axios.post(
                  "http://localhost:3000/api/cart/add",
                  { vendorId: vendorApp._id, item },
                  { headers: { Authorization: `Bearer ${token}` } }
                );
                setCart(resp.data);
                // toast.success("Cart cleared and item added!");
             } catch (e) {
               toast.error("Failed to add item after clearing.");
             }
          }
        );
      } else {
        console.error(err);
        toast.error("Failed to add item.");
      }
    }
  };

  const updateQuantity = async (itemName, quantity) => {
    try {
      if (quantity <= 0) {
        await removeCartItem(itemName);
        return;
      }
      const response = await axios.put(
        "http://localhost:3000/api/cart/update",
        { itemName, quantity },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setCart(response.data);
    } catch (err) {
      console.error(err);
      toast.error("Failed to update cart.");
    }
  };

  const removeCartItem = async (itemName) => {
    try {
      const response = await axios.delete(
        `http://localhost:3000/api/cart/item/${encodeURIComponent(itemName)}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setCart(response.data); // API returns null if empty
    } catch (err) {
      console.error(err);
      toast.error("Failed to remove item.");
    }
  };

  const clearCart = async (skipConfirm = false) => {
    if (!skipConfirm) {
      openModal(
        "Clear Cart", 
        "Are you sure you want to clear your cart?", 
        () => clearCart(true) // recursive call with skipConfirm
      );
      return;
    }
    
    try {
      await axios.delete("http://localhost:3000/api/cart", {
        headers: { Authorization: `Bearer ${token}` },
      });
      setCart(null);
      toast.info("Cart cleared.");
    } catch (err) {
      console.error(err);
      toast.error("Failed to clear cart.");
    }
  };

  // Helper to safely get items
  const cartItems = cart?.items || [];

  const getCartTotal = () => {
    return cart?.totalPrice || cartItems.reduce((sum, item) => sum + (item.price || 0) * item.quantity, 0);
  };

  const getItemQuantity = (itemName) => {
    const item = cartItems.find((i) => i.name === itemName);
    return item ? item.quantity : 0;
  };

  if (loading) {
    return (
      <div className="fd-loading-container">
        <div className="fd-spinner"></div>
      </div>
    );
  }

  if (error || !vendorApp) {
    return (
      <div className="fd-page-container">
        <div className="fd-container">
          <div className="fd-error-state">
            <h3>Vendor not found</h3>
            <p>The vendor you're looking for doesn't exist or there was an error loading the data.</p>
            <Link to="/food-delivery" className="fd-error-btn">
              ← Back to Booths
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const { vendor, menuItems, deliveryHours, contactNumber, booth } = vendorApp;
  
  // Service Identity
  const serviceName = vendorApp.serviceName || vendor?.vendorProfile?.companyName || `${vendor?.firstName || ''} ${vendor?.lastName || ''}`.trim() || 'Food Service';
  const serviceImage = vendorApp.serviceImage || vendor?.vendorProfile?.logo || "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=200&auto=format&fit=crop";
  
  // Vendor Identity (displayed below service name)
  const vendorRealName = vendor?.vendorProfile?.companyName || `${vendor?.firstName || ''} ${vendor?.lastName || ''}`.trim() || 'Vendor';

  // Filter menu items by search
  const filteredItems = menuItems?.filter((item) =>
    item.name.toLowerCase().includes(searchTerm.toLowerCase())
  ) || [];

  const formatTime = (timeStr) => {
    if (!timeStr) return "";
    const [hours, minutes] = timeStr.trim().split(':');
    const h = parseInt(hours, 10);
    if (isNaN(h)) return timeStr;
    const m = minutes || "00";
    const ampm = h >= 12 ? 'PM' : 'AM';
    const h12 = h % 12 || 12;
    return `${h12}:${m} ${ampm}`;
  };

  const formatDeliveryHours = (hoursString) => {
    if (!hoursString) return "";
    if (hoursString.includes('-')) {
        const parts = hoursString.split('-');
        if (parts.length === 2) {
            return `${formatTime(parts[0])} - ${formatTime(parts[1])}`;
        }
    }
    return hoursString; 
  };

  const handleCheckout = () => {
    // Client-Availability Check
    if (!cartItems || !vendorApp?.menuItems) {
        navigate("/food-delivery/checkout");
        return;
    }

    const unavailableItems = [];
    cartItems.forEach(cartItem => {
        // Find corresponding menu item by ID if possible, or name
        // The cart item stores menuItemId since my recent backend update, but let's check if it's populated or if we rely on name matching as fallback
        // The cart response from "getCart" might not have populated items inside items array fully unless we updated the controller?
        // Let's rely on name matching since we don't have IDs easily guaranteed in cartItems loop without checking schema
        // Actually the cart schema has menuItemId. But let's see if we can match by name for simplicity as names are unique per vendor usually.
        // Better: match by _id if available in cartItem.menuItemId
        
        // Let's assume name matching for now as it's safe within a vendor context
        const menuItem = vendorApp.menuItems.find(m => m.name === cartItem.name);
        
        if (menuItem && menuItem.available === false) {
            unavailableItems.push(cartItem.name);
        }
    });

    if (unavailableItems.length > 0) {
        const message = (
            <div>
                <p style={{ margin: 0 }}>The following items are no longer available. Please remove them from your cart to proceed:</p>
                <ul style={{ textAlign: 'left', marginTop: '10px', paddingLeft: '20px', listStyleType: 'disc' }}>
                    {unavailableItems.map(item => (
                        <li key={item} style={{ marginBottom: '4px' }}>{item}</li>
                    ))}
                </ul>
            </div>
        );

        openModal(
            "Unavailable Items",
            message,
            () => closeModal(), // Just close on confirm
            "OK", // Confirm text
            null, // Cancel text (unused)
            false // Hide cancel button
        );
        return;
    }

    navigate("/food-delivery/checkout");
  };

  return (
    <div className="fd-page-container vm-page">
      <ToastContainer position="top-right" autoClose={2000} theme="dark" />
      
      {/* Vendor Header */}
      {/* Hero Header */}
      <div className="vm-hero-section" style={{ backgroundImage: `url(${serviceImage})` }}>
        <div className="vm-hero-overlay"></div>
        <div className="vm-hero-content">
            <Link to="/food-delivery" className="vm-back-link-hero" title="Back to Food Delivery">
                <ArrowLeft size={24} weight="bold" />
            </Link>

            <Link to={dashboardLink} className="vm-dashboard-link-hero" title="Go to Dashboard">
                <House size={24} weight="bold" />
            </Link>
            
            <div className="vm-hero-details">
                <h1>{serviceName}</h1>
                <p className="vm-hero-vendor">by {vendorRealName}</p>
                
                <div className="vm-hero-meta-row">
                    <span className="vm-hero-location">
                        <MapPin size={18} weight="fill" />
                        {booth?.location || "Campus Booth"}
                    </span>
                    <span><Clock size={16} /> {formatDeliveryHours(deliveryHours)}</span>
                    <span><Phone size={16} /> {contactNumber}</span>
                </div>
            </div>
        </div>
      </div>

      {/* Main Content: Menu + Cart */}
      <div className="vm-content-wrapper">
        {/* Menu Section */}
        <div className="vm-menu-section">
          {/* Search */}
          <div className="vm-search-bar">
            <input
              type="text"
              placeholder="Search menu item"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          {/* Menu Title */}
          <h2 className="vm-section-title">Menu</h2>

          {/* Menu Items List */}
          <div className="vm-items-list">
            {filteredItems.length > 0 ? (
              filteredItems.map((item, index) => {
                const qty = getItemQuantity(item.name);
                return (
                  <div key={index} className="vm-menu-item" style={{ opacity: item.available === false ? 0.6 : 1 }}>
                    <div className="vm-img-wrapper" style={{ position: 'relative', width: '90px', height: '90px', flexShrink: 0 }}>
                        {item.available === false && (
                            <div className="vm-item-unavailable-overlay">
                                Unavailable
                            </div>
                        )}
                        <img
                        src={item.image}
                        alt={item.name}
                        className="vm-menu-item-img"
                        style={{ filter: item.available === false ? 'grayscale(100%)' : 'none', width: '100%', height: '100%' }}
                        onError={(e) => {
                            e.target.src = "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=100&auto=format&fit=crop";
                        }}
                        />
                    </div>
                    <div className="vm-menu-item-info">
                      <h4>{item.name}</h4>
                      <p>{item.description}</p>
                    </div>
                    <div className="vm-menu-item-actions">
                      <span className="vm-menu-item-price">
                        EGP {item.price?.toFixed(2) || "0.00"}
                      </span>
                      {item.available === false ? (
                          <button className="vm-add-to-cart-btn disabled" disabled style={{ cursor: 'not-allowed', background: 'rgba(150, 150, 150, 0.1)', borderColor: '#888', color: '#888' }}>
                              <Plus size={16} weight="bold" />
                          </button>
                      ) : (
                          qty > 0 ? (
                            <div className="vm-qty-controls">
                              <button onClick={() => updateQuantity(item.name, qty - 1)}>
                                <Minus size={14} weight="bold" />
                              </button>
                              <span>{qty}</span>
                              <button onClick={() => addToCart(item)}>
                                <Plus size={14} weight="bold" />
                              </button>
                            </div>
                          ) : (
                            <button className="vm-add-to-cart-btn" onClick={() => addToCart(item)}>
                              <Plus size={16} weight="bold" />
                            </button>
                          )
                      )}
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="vm-no-items">
                <p>No menu items found.</p>
              </div>
            )}
          </div>
        </div>

        {/* Cart Sidebar */}
        <div className="vm-cart-sidebar">
          <div className="vm-cart-header">
            <ShoppingCart size={20} weight="fill" />
            <span>Your Cart {cart?.vendorId?.vendor ? `(${cart.vendorId.vendor.vendorProfile?.companyName || cart.vendorId.vendor.firstName || 'Vendor'})` : ''}</span>
            {cartItems.length > 0 && (
              <button className="vm-clear-cart" onClick={() => clearCart()} title="Clear cart">
                <Trash size={16} />
              </button>
            )}
          </div>
          
          <div className="vm-cart-body">
            {cartItems.length === 0 ? (
              <div className="vm-cart-empty">
                <ShoppingCart size={48} weight="thin" />
                <p>There are no items in your cart</p>
              </div>
            ) : (
              <>
                <div className="vm-cart-items">
                  {cartItems.map((item, idx) => (
                    <div key={idx} className="vm-cart-item">
                      <div className="vm-cart-item-info">
                        <span className="vm-cart-item-qty">{item.quantity}x</span>
                        <span className="vm-cart-item-name">{item.name}</span>
                      </div>
                      <div className="vm-cart-item-actions">
                        <span className="vm-cart-item-price">
                          EGP {(item.price * item.quantity).toFixed(2)}
                        </span>
                        <button onClick={() => removeCartItem(item.name)}>
                          <X size={14} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="vm-cart-footer">
                  <div className="vm-cart-total">
                    <span>Total</span>
                    <strong>EGP {getCartTotal().toFixed(2)}</strong>
                  </div>
                  <button className="vm-checkout-btn" onClick={handleCheckout}>
                    Checkout
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      
      {/* Custom Confirmation Modal */}
      {modal.isOpen && (
        <div className="fd-modal-overlay">
          <div className="fd-modal-content">
            <h3>{modal.title}</h3>
            <div style={{ margin: '1rem 0', color: '#8892b0', fontSize: '0.95rem', lineHeight: '1.6' }}>
                {modal.message}
            </div>
            <div className="fd-modal-actions">
              {modal.showCancel && (
                  <button className="fd-modal-cancel" onClick={closeModal}>{modal.cancelText || "Cancel"}</button>
              )}
              <button className="fd-modal-confirm" onClick={handleConfirm}>{modal.confirmText || "Confirm"}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default VendorMenu;
