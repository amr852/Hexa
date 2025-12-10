import React, { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import axios from "axios";
import { Clock, Phone, MapPin, ArrowLeft, Plus, Minus, ShoppingCart, Trash, X } from "phosphor-react";
import "./FoodDelivery.css";

const VendorMenu = () => {
  const { id } = useParams();
  const [vendorApp, setVendorApp] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [cart, setCart] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");

  useEffect(() => {
    const fetchVendorDetails = async () => {
      try {
        const token = localStorage.getItem("token");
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

    fetchVendorDetails();
  }, [id]);

  // Cart functions
  const addToCart = (item) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.name === item.name);
      if (existing) {
        return prev.map((i) =>
          i.name === item.name ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
      return [...prev, { ...item, quantity: 1 }];
    });
  };

  const removeFromCart = (itemName) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.name === itemName);
      if (existing && existing.quantity > 1) {
        return prev.map((i) =>
          i.name === itemName ? { ...i, quantity: i.quantity - 1 } : i
        );
      }
      return prev.filter((i) => i.name !== itemName);
    });
  };

  const clearCart = () => setCart([]);

  const getCartTotal = () => {
    return cart.reduce((sum, item) => sum + (item.price || 0) * item.quantity, 0);
  };

  const getItemQuantity = (itemName) => {
    const item = cart.find((i) => i.name === itemName);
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
              ← Back to Restaurants
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const { vendor, menuItems, deliveryHours, contactNumber, booth } = vendorApp;
  const vendorName = vendor?.vendorProfile?.companyName || `${vendor?.firstName || ''} ${vendor?.lastName || ''}`.trim() || 'Vendor';
  const vendorLogo = vendor?.vendorProfile?.logo || "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=200&auto=format&fit=crop";

  // Filter menu items by search
  const filteredItems = menuItems?.filter((item) =>
    item.name.toLowerCase().includes(searchTerm.toLowerCase())
  ) || [];

  return (
    <div className="fd-page-container vm-page">
      {/* Vendor Header */}
      <div className="vm-top-header">
        <div className="vm-top-header-inner">
          <Link to="/food-delivery" className="vm-back-link">
            <ArrowLeft size={20} weight="bold" />
          </Link>
          <img src={vendorLogo} alt={vendorName} className="vm-header-logo" />
          <div className="vm-header-info">
            <h1>{vendorName}</h1>
            <p className="vm-header-location">
              <MapPin size={16} weight="fill" />
              {booth?.location || "Campus Booth"}
            </p>
            <div className="vm-header-meta">
              <span><Clock size={14} /> {deliveryHours}</span>
              <span><Phone size={14} /> {contactNumber}</span>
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
                  <div key={index} className="vm-menu-item">
                    <img
                      src={item.image}
                      alt={item.name}
                      className="vm-menu-item-img"
                      onError={(e) => {
                        e.target.src = "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=100&auto=format&fit=crop";
                      }}
                    />
                    <div className="vm-menu-item-info">
                      <h4>{item.name}</h4>
                      <p>{item.description}</p>
                    </div>
                    <div className="vm-menu-item-actions">
                      <span className="vm-menu-item-price">
                        EGP {item.price?.toFixed(2) || "0.00"}
                      </span>
                      {qty > 0 ? (
                        <div className="vm-qty-controls">
                          <button onClick={() => removeFromCart(item.name)}>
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
            <span>Your Cart</span>
            {cart.length > 0 && (
              <button className="vm-clear-cart" onClick={clearCart} title="Clear cart">
                <Trash size={16} />
              </button>
            )}
          </div>
          
          <div className="vm-cart-body">
            {cart.length === 0 ? (
              <div className="vm-cart-empty">
                <ShoppingCart size={48} weight="thin" />
                <p>There are no items in your cart</p>
              </div>
            ) : (
              <>
                <div className="vm-cart-items">
                  {cart.map((item, idx) => (
                    <div key={idx} className="vm-cart-item">
                      <div className="vm-cart-item-info">
                        <span className="vm-cart-item-qty">{item.quantity}x</span>
                        <span className="vm-cart-item-name">{item.name}</span>
                      </div>
                      <div className="vm-cart-item-actions">
                        <span className="vm-cart-item-price">
                          EGP {(item.price * item.quantity).toFixed(2)}
                        </span>
                        <button onClick={() => removeFromCart(item.name)}>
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
                  <button className="vm-checkout-btn">
                    Checkout
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default VendorMenu;
