import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import { Clock, MapPin, MagnifyingGlass, Storefront, Sparkle } from "phosphor-react";
import "./FoodDelivery.css";

const FoodDeliveryList = () => {
  const [vendors, setVendors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");

  useEffect(() => {
    const fetchVendors = async () => {
      try {
        const token = localStorage.getItem("token");
        const response = await axios.get("http://localhost:3000/api/food-delivery/approved", {
          headers: { Authorization: `Bearer ${token}` },
        });
        setVendors(response.data);
      } catch (err) {
        console.error(err);
        setError("Failed to load food vendors.");
      } finally {
        setLoading(false);
      }
    };

    fetchVendors();
  }, []);

  const filteredVendors = vendors.filter((v) => {
    const name = v.vendor?.vendorProfile?.companyName || v.vendor?.firstName || "";
    return name.toLowerCase().includes(searchTerm.toLowerCase());
  });

  if (loading) {
    return (
      <div className="fd-loading-container">
        <div className="fd-spinner"></div>
      </div>
    );
  }

  const getVendorImage = (v) => {
    return v.vendor?.vendorProfile?.logo || "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400&auto=format&fit=crop";
  };

  const getVendorName = (v) => {
    return v.vendor?.vendorProfile?.companyName || `${v.vendor?.firstName || ''} ${v.vendor?.lastName || ''}`.trim() || 'Vendor';
  };

  return (
    <div className="fd-page-container">
      {/* Hero Section - matches project style */}
      <div className="fd-container">
        <div className="fd-simple-header">
          <h1>Order Food</h1>
          <p>Delicious food from your favorite campus vendors, delivered to you.</p>
        </div>
      </div>

      {/* Search Bar */}
      <div className="fd-search-container">
        <div className="fd-search-wrapper">
          <MagnifyingGlass size={20} className="fd-search-icon" />
          <input
            type="text"
            placeholder="Search for restaurants..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="fd-search-input"
          />
        </div>
      </div>

      {/* Vendors Grid */}
      <div className="fd-container">
        {error ? (
          <div className="fd-empty-state">
            <Storefront size={64} weight="duotone" />
            <h3>Error Loading Vendors</h3>
            <p>{error}</p>
          </div>
        ) : filteredVendors.length > 0 ? (
          <div className="fd-grid">
            {filteredVendors.map((vendor) => (
              <Link
                to={`/food-delivery/vendor/${vendor._id}`}
                key={vendor._id}
                className="fd-card"
              >
                <div
                  className="fd-card-image"
                  style={{
                    backgroundImage: `url('${getVendorImage(vendor)}')`,
                  }}
                >
                  <span className="fd-status-tag">Open</span>
                </div>
                <div className="fd-card-content">
                  <h3 className="fd-card-title">{getVendorName(vendor)}</h3>
                  <div className="fd-card-meta">
                    <div className="fd-meta-item">
                      <MapPin size={16} weight="fill" />
                      <span>{vendor.booth?.location || "Campus"}</span>
                    </div>
                    <div className="fd-meta-item">
                      <Clock size={16} weight="fill" />
                      <span>{vendor.deliveryHours}</span>
                    </div>
                  </div>
                  <div className="fd-card-tags">
                    <span className="fd-tag">Food</span>
                    <span className="fd-tag">Delivery</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="fd-empty-state">
            <Storefront size={64} weight="duotone" />
            <h3>No vendors found</h3>
            <p>Try adjusting your search or check back later.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default FoodDeliveryList;
