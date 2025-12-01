import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import WalletModal from "../components/WalletModal";
import "./LoyaltyProgramPartners.css";

function LoyaltyProgramPartners() {
  const navigate = useNavigate();
  const token = localStorage.getItem("token");
  const user = JSON.parse(localStorage.getItem("user")) || {};
  
  const [partners, setPartners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // State for the new terms and conditions modal
  const [isTermsModalOpen, setIsTermsModalOpen] = useState(false);
  const [selectedPartnerForTerms, setSelectedPartnerForTerms] = useState(null);

  // Toast state
  const [toast, setToast] = useState({ show: false, message: "" });

  // Layout State (wallet only)
  const [isWalletModalOpen, setIsWalletModalOpen] = useState(false);
  const [balance, setBalance] = useState(null);

  // Wallet eligibility
  const ALLOWED_ROLES_FOR_WALLET = ["student", "staff", "ta", "professor", "vendor"];
  const canHaveWallet = user && ALLOWED_ROLES_FOR_WALLET.includes(user.role);

  // Auth guard
  useEffect(() => {
    if (!token || !user) {
      navigate("/login");
    }
  }, [token, user, navigate]);

  const fetchBalance = useCallback(async () => {
    if (!canHaveWallet || !token) return;
    try {
        const { data } = await axios.get("http://localhost:3000/api/wallet", {
            headers: { Authorization: `Bearer ${token}` },
        });
        setBalance(data.balance);
    } catch (error) {
        console.error("Failed to fetch wallet balance:", error);
        setBalance(0);
    }
  }, [token, canHaveWallet]);

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    localStorage.removeItem("userRole"); 
    navigate("/login");
  };

  // Toast function
  const showToast = (message) => {
    setToast({ show: true, message });
    setTimeout(() => {
      setToast({ show: false, message: "" });
    }, 3000);
  };

  // Listen for wallet updates
  useEffect(() => {
    const handleWalletUpdateEvent = () => fetchBalance();
    window.addEventListener("walletUpdate", handleWalletUpdateEvent);
    return () => window.removeEventListener("walletUpdate", handleWalletUpdateEvent);
  }, [fetchBalance]);

  useEffect(() => {
    if (token) {
      if (canHaveWallet) fetchBalance();
    }
  }, [fetchBalance, token, canHaveWallet]);

  useEffect(() => {
    fetchPartners();
  }, []);

  const fetchPartners = async () => {
    try {
      setLoading(true);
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
        navigate('/professor/dashboard');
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

  // Handlers for the new terms modal
  const handleOpenTermsModal = (partner) => {
    setSelectedPartnerForTerms(partner);
    setIsTermsModalOpen(true);
  };

  const handleCloseTermsModal = () => {
    setIsTermsModalOpen(false);
    setSelectedPartnerForTerms(null);
  };

  // Copy promo code handler
  const handleCopyPromoCode = (promoCode) => {
    navigator.clipboard.writeText(promoCode);
    showToast(`Promo code ${promoCode} copied!`);
  };

  if (loading) {
    return (
      <div className="pd-root">
        <main className="pd-main">
          <div className="lp-page-dark">
            <div className="lp-container-dark">
              <div className="lp-status-message">
                <p>Loading partners...</p>
              </div>
            </div>
          </div>
        </main>
      </div>
    );
  }

  if (error) {
    return (
      <div className="pd-root">
        <main className="pd-main">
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
        </main>
      </div>
    );
  }

  return (
    <div className="pd-root">
      <main className="pd-main">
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
                            onClick={() => handleCopyPromoCode(partner.promoCode)}
                          >
                            Copy
                          </button>
                        </div>
                      </div>
                      <div className="lp-terms-section">
                        <button
                          className="lp-view-terms-btn"
                          onClick={() => handleOpenTermsModal(partner)}
                        >
                          View Terms & Conditions
                        </button>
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
      </main>

      {/* Wallet Modal */}
      {canHaveWallet && (
        <WalletModal
          isOpen={isWalletModalOpen}
          onClose={() => setIsWalletModalOpen(false)}
          onWalletUpdate={() => fetchBalance()}
        />
      )}

      {/* Terms & Conditions Modal */}
      {isTermsModalOpen && selectedPartnerForTerms && (
        <div className="lp-terms-modal-overlay" onClick={handleCloseTermsModal}>
          <div className="lp-terms-modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="lp-terms-modal-header">
              <h3>Terms for {selectedPartnerForTerms.vendorName}</h3>
              <button className="lp-terms-modal-close" onClick={handleCloseTermsModal}>
                &times;
              </button>
            </div>
            <div className="lp-terms-modal-body">
              <p>{selectedPartnerForTerms.termsAndConditions}</p>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toast.show && (
        <div className="lp-toast">
          <span>✓</span> {toast.message}
        </div>
      )}

      <style jsx>{`
        .lp-toast {
          position: fixed;
          top: 30px;
          left: 50%;
          transform: translateX(-50%);
          background: rgba(100, 255, 218, 0.95);
          color: #0a192f;
          padding: 16px 24px;
          border-radius: 8px;
          font-weight: 500;
          font-size: 14px;
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
          z-index: 10000;
          display: flex;
          align-items: center;
          gap: 8px;
          animation: slideDown 0.3s ease-out;
        }

        .lp-toast span {
          font-size: 18px;
          font-weight: bold;
        }

        @keyframes slideDown {
          from {
            transform: translate(-50%, -100%);
            opacity: 0;
          }
          to {
            transform: translate(-50%, 0);
            opacity: 1;
          }
        }
      `}</style>
    </div>
  );
}

export default LoyaltyProgramPartners;
