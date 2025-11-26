import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import "./LoyaltyProgramPartners.css";

function LoyaltyProgramPartners() {
  const [partners, setPartners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem("user")) || {};

  useEffect(() => {
    fetchPartners();
  }, []);

  const fetchPartners = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("token");
      const response = await fetch("http://localhost:3000/api/users/loyalty-program/partners", {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Failed to fetch partners");

      setPartners(data.partners || []);
      setError(null);
    } catch (err) {
      console.error("Error fetching loyalty program partners:", err);
      setError(err.message || "Failed to load loyalty program partners");
      setPartners([]);
    } finally {
      setLoading(false);
    }
  };

  const handleBackNavigation = () => {
    switch (user.role) {
      case 'admin':
        navigate('/admin');
        break;
      case 'events_office':
        navigate('/eventsofficedashboard');
        break;
      case 'professor':
        navigate('/professor/dashboard'); // Updated path
        break;
      case 'student':
        navigate('/student-dashboard');
        break;
      case 'vendor':
        navigate('/vendor-dashboard');
        break;
      case 'ta':
        navigate('/ta-dashboard');
        break;
      case 'staff':
        navigate('/staff-dashboard');
        break;
      default:
        navigate(-1);
    }
  };

  if (loading) {
    return (
      <div className="lp-page-dark">
        <div className="lp-container-dark">
          <div className="lp-status-message">
            <p>Loading partners...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="lp-page-dark">
        <div className="lp-container-dark">
          <div className="lp-status-message lp-error-message">
            <p>{error}</p>
            <button onClick={fetchPartners} className="lp-retry-btn">
              Retry
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="lp-page-dark">
      <div className="lp-container-dark">
        <button
          className="events-dark-backbtn"
          onClick={handleBackNavigation}
          aria-label="Go back"
        >
          ← Back
        </button>
        <div className="lp-header-dark">
          <h2>GUC Loyalty Program Partners</h2>
          <p>Discover vendors offering exclusive discounts to GUC members</p>
        </div>

        {partners.length === 0 ? (
          <div className="lp-status-message">
            <p>No loyalty program partners available at the moment.</p>
            <p style={{ color: "#a8b2d1", fontSize: "0.9rem", marginTop: "8px" }}>
              Check back later for new partners!
            </p>
          </div>
        ) : (
          <div className="lp-partners-grid">
            {partners.map((partner) => (
              <div key={partner.id} className="lp-partner-card">
                {partner.vendorLogo && (
                  <div className="lp-partner-logo">
                    <img src={partner.vendorLogo} alt={partner.vendorName} />
                  </div>
                )}
                <div className="lp-partner-info">
                  <h3>{partner.vendorName}</h3>
                  <div className="lp-discount-badge">
                    <span className="lp-discount-rate">{partner.discountRate}%</span>
                    <span className="lp-discount-label">OFF</span>
                  </div>
                  <div className="lp-promo-code-section">
                    <label>Promo Code:</label>
                    <div className="lp-promo-code">
                      <strong>{partner.promoCode}</strong>
                      <button
                        className="lp-copy-btn"
                        onClick={() => {
                          navigator.clipboard.writeText(partner.promoCode);
                          alert(`Promo code ${partner.promoCode} copied to clipboard!`);
                        }}
                      >
                        Copy
                      </button>
                    </div>
                  </div>
                  <div className="lp-terms-section">
                    <label>Terms & Conditions:</label>
                    <p className="lp-terms-text">{partner.termsAndConditions}</p>
                  </div>
                  {partner.approvedAt && (
                    <p className="lp-partner-since">
                      Partner since {new Date(partner.approvedAt).toLocaleDateString()}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default LoyaltyProgramPartners;
