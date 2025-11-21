import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import "./LoyaltyProgramPartners.css";

function LoyaltyProgramPartners() {
  const [partners, setPartners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    fetchPartners();
  }, []);

  const fetchPartners = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("token");
      const response = await fetch("/api/users/loyalty-program/partners", {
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

  if (loading) {
    return (
      <div className="loyalty-partners-page">
        <div className="loyalty-partners-container">
          <p>Loading partners...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="loyalty-partners-page">
        <div className="loyalty-partners-container">
          <div className="error-message">
            <p>{error}</p>
            <button onClick={fetchPartners} className="retry-btn">
              Retry
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="loyalty-partners-page">
        <div className="loyalty-partners-container">
          <div className="loyalty-partners-header">
            <h2>GUC Loyalty Program Partners</h2>
            <p>Discover vendors offering exclusive discounts to GUC members</p>
          </div>

          {partners.length === 0 ? (
            <div className="no-partners">
              <p>No loyalty program partners available at the moment.</p>
              <p style={{ color: "#6b7280", fontSize: "0.9rem", marginTop: "8px" }}>
                Check back later for new partners!
              </p>
            </div>
          ) : (
            <div className="partners-grid">
              {partners.map((partner) => (
                <div key={partner.id} className="partner-card">
                  {partner.vendorLogo && (
                    <div className="partner-logo">
                      <img src={partner.vendorLogo} alt={partner.vendorName} />
                    </div>
                  )}
                  <div className="partner-info">
                    <h3>{partner.vendorName}</h3>
                    <div className="discount-badge">
                      <span className="discount-rate">{partner.discountRate}%</span>
                      <span className="discount-label">OFF</span>
                    </div>
                    <div className="promo-code-section">
                      <label>Promo Code:</label>
                      <div className="promo-code">
                        <strong>{partner.promoCode}</strong>
                        <button
                          className="copy-btn"
                          onClick={() => {
                            navigator.clipboard.writeText(partner.promoCode);
                            alert(`Promo code ${partner.promoCode} copied to clipboard!`);
                          }}
                        >
                          Copy
                        </button>
                      </div>
                    </div>
                    <div className="terms-section">
                      <label>Terms & Conditions:</label>
                      <p className="terms-text">{partner.termsAndConditions}</p>
                    </div>
                    {partner.approvedAt && (
                      <p className="partner-since">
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

