import React, { useState, useEffect, useCallback, useRef } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import Sidebar from "../components/Sidebar";
import WalletModal from "../components/WalletModal";
import { List, Bell, Wallet, Users } from "phosphor-react";
import "./LoyaltyProgramPartners.css";

function LoyaltyProgramPartners() {
  const navigate = useNavigate();
  const token = localStorage.getItem("token");
  const user = JSON.parse(localStorage.getItem("user")) || {};
  
  const [partners, setPartners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Layout State (Sidebar/Header)
  const [showSidebar, setShowSidebar] = useState(false);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [isWalletModalOpen, setIsWalletModalOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [balance, setBalance] = useState(null);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  // Refs
  const profileMenuRef = useRef(null);
  const avatarRef = useRef(null);
  const notificationRef = useRef(null);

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

  const fetchNotifications = useCallback(async () => {
    if (!token) return;
    try {
        const res = await axios.get("http://localhost:3000/api/notifications", {
            headers: { Authorization: `Bearer ${token}` },
        });
        setNotifications(res.data.notifications || []);
        setUnreadCount(res.data.unreadCount || 0);
    } catch (error) {
       console.error("Failed to fetch notifications:", error);
    }
  }, [token]);

  const handleNotificationClick = async (notification) => {
    if (notification.data?.link) navigate(notification.data.link);
    if (!notification.read) {
      try {
        await axios.put(`http://localhost:3000/api/notifications/${notification._id}/read`, {}, { headers: { Authorization: `Bearer ${token}` } });
        fetchNotifications();
      } catch (error) { console.error("Failed to mark notification read:", error); }
    }
    setIsDropdownOpen(false);
  };

  const handleMarkAllAsRead = async () => {
    try {
      await axios.put("http://localhost:3000/api/notifications/read-all", {}, { headers: { Authorization: `Bearer ${token}` } });
      fetchNotifications();
    } catch (error) { console.error("Failed to mark all read:", error); }
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    localStorage.removeItem("userRole"); 
    navigate("/login");
  };

  // Click Outside Handler
  useEffect(() => {
    function handleClickOutside(event) {
      if (profileMenuRef.current && !profileMenuRef.current.contains(event.target) && avatarRef.current && !avatarRef.current.contains(event.target)) {
        setIsProfileMenuOpen(false);
      }
      if (notificationRef.current && !notificationRef.current.contains(event.target)) {
        setIsDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Listen for wallet updates
  useEffect(() => {
    const handleWalletUpdateEvent = () => fetchBalance();
    window.addEventListener("walletUpdate", handleWalletUpdateEvent);
    return () => window.removeEventListener("walletUpdate", handleWalletUpdateEvent);
  }, [fetchBalance]);

  useEffect(() => {
    if(token) {
        fetchNotifications();
        if(canHaveWallet) fetchBalance();
        const interval = setInterval(fetchNotifications, 60000);
        return () => clearInterval(interval);
    }
  }, [fetchNotifications, fetchBalance, token, canHaveWallet]);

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

  if (loading) {
    return (
      <div className="pd-root">
        <Sidebar 
            isOpen={showSidebar}
            onClose={() => setShowSidebar(false)}
            role={user?.role || "student"}
        />
        <header className="pd-topbar">
            <button className="pd-iconbtn" onClick={() => setShowSidebar(true)} aria-label="Open menu">
                <List size={22} weight="bold" />
            </button>
        </header>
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
        <Sidebar 
            isOpen={showSidebar}
            onClose={() => setShowSidebar(false)}
            role={user?.role || "student"}
        />
        <header className="pd-topbar">
            <button className="pd-iconbtn" onClick={() => setShowSidebar(true)} aria-label="Open menu">
                <List size={22} weight="bold" />
            </button>
        </header>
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
      {/* Sidebar */}
      <Sidebar 
          isOpen={showSidebar}
          onClose={() => setShowSidebar(false)}
          role={user?.role || "student"}
      />

      {/* Topbar / Header */}
      <header className="pd-topbar">
          <button className="pd-iconbtn" onClick={() => setShowSidebar(true)} aria-label="Open menu">
              <List size={22} weight="bold" />
          </button>
          <div className="pd-topbar-right">
              
              {/* Notifications */}
              <div className="notification-container" ref={notificationRef}>
                  <button className="notification-bell" aria-label="Notifications" onClick={() => setIsDropdownOpen((s) => !s)}>
                      <Bell size={20} />
                      {unreadCount > 0 && <span className="notification-badge">{unreadCount}</span>}
                  </button>
                  {isDropdownOpen && (
                      <div className="notification-dropdown">
                          <div className="dropdown-header">
                              <h3>Notifications</h3>
                              {unreadCount > 0 && <button className="mark-all-read" onClick={handleMarkAllAsRead}>Mark all read</button>}
                          </div>
                          <div className="dropdown-body">
                              {notifications.length > 0 ? (
                                  notifications.map((notif) => (
                                      <div key={notif._id} className={`notification-item ${notif.read ? "read" : "unread"}`} onClick={() => handleNotificationClick(notif)}>
                                          <p className="notification-title">{notif.title}</p>
                                          <p className="notification-message">{notif.message}</p>
                                          <span className="notification-time">{new Date(notif.createdAt).toLocaleString()}</span>
                                      </div>
                                  ))
                              ) : (<p className="no-notifications">No notifications yet.</p>)}
                          </div>
                      </div>
                  )}
              </div>

              {/* Wallet */}
              {canHaveWallet && (
                  <button className="wallet-display" onClick={() => setIsWalletModalOpen(true)}>
                      <Wallet size={18} weight="duotone" />
                      <span>{balance !== null ? `EGP ${balance.toFixed(2)}` : "Loading..."}</span>
                  </button>
              )}

              {/* Profile */}
              <div style={{ position: 'relative' }}>
                  <button className="pd-avatar" aria-label="Open profile menu" ref={avatarRef} onClick={() => setIsProfileMenuOpen((p) => !p)}>
                      <Users size={20} weight="duotone" />
                  </button>
                  {isProfileMenuOpen && (
                      <div className="pd-profile-menu" ref={profileMenuRef}>
                           <div style={{padding: '0.5rem 1rem', fontSize:'0.85rem', color: '#666', borderBottom:'1px solid #eee'}}>
                              Logged in as: <strong>{user?.role}</strong>
                           </div>
                          <button className="pd-logout-btn" onClick={handleLogout}>Log Out</button>
                      </div>
                  )}
              </div>
          </div>
      </header>

      {/* Main Content */}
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
      </main>

      {/* Wallet Modal */}
      {canHaveWallet && (
          <WalletModal
              isOpen={isWalletModalOpen}
              onClose={() => setIsWalletModalOpen(false)}
              onWalletUpdate={() => fetchBalance()}
          />
      )}
    </div>
  );
}

export default LoyaltyProgramPartners;
