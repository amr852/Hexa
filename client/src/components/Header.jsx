import React, { useState, useEffect, useCallback, useRef } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { Bell, Wallet } from "phosphor-react"; // keep List out here, we dispatch event instead
import "./Header.css";
import WalletModal from "./WalletModal"; // keep your existing modal component

const Header = () => {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem("user"));
  const token = localStorage.getItem("token");

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false); // State for the new modal

  const ALLOWED_ROLES_FOR_WALLET = ["student", "staff", "ta", "professor", "vendor"];
  const canHaveWallet = user && ALLOWED_ROLES_FOR_WALLET.includes(user.role);

  const [isWalletModalOpen, setIsWalletModalOpen] = useState(false);
  const [balance, setBalance] = useState(null);

  // State for viewing images in a modal
  const [isImageModalOpen, setIsImageModalOpen] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);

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

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 60000);
    return () => clearInterval(interval);
  }, [fetchNotifications]);

  const fetchBalance = useCallback(async () => {
    if (!token) return;
    try {
      const { data } = await axios.get("http://localhost:3000/api/wallet", {
        headers: { Authorization: `Bearer ${token}` },
      });
      setBalance(data.balance);
    } catch (error) {
      console.error("Failed to fetch wallet balance:", error);
    }
  }, [token]);

  useEffect(() => {
    if (canHaveWallet) fetchBalance();
  }, [fetchBalance, canHaveWallet]);

  useEffect(() => {
    const handleWalletUpdateEvent = () => fetchBalance();
    window.addEventListener("walletUpdate", handleWalletUpdateEvent);
    return () => window.removeEventListener("walletUpdate", handleWalletUpdateEvent);
  }, [fetchBalance]);

  const handleNotificationClick = async (notification) => {
    if (notification.data?.link) navigate(notification.data.link);
    if (!notification.read) {
      try {
        await axios.put(
          `http://localhost:3000/api/notifications/${notification._id}/read`,
          {},
          { headers: { Authorization: `Bearer ${token}` } }
        );
        fetchNotifications();
      } catch (error) {
        console.error("Failed to mark notification read:", error);
      }
    }
    setIsDropdownOpen(false);
  };

  const handleMarkAllAsRead = async () => {
    try {
      await axios.put(
        "http://localhost:3000/api/notifications/read-all",
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      fetchNotifications();
    } catch (error) {
      console.error("Failed to mark all read:", error);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  };

  // Handlers for the image viewer modal
  const handleViewImage = (imageUrl) => {
    setSelectedImage(imageUrl);
    setIsImageModalOpen(true);
  };

  if (!user) return null;

  const userName =
    user?.role === "vendor"
      ? user?.vendorProfile?.companyName || "Vendor"
      : user?.firstName
      ? `${user.firstName} ${user.lastName || ""}`.trim()
      : user?.email || "User";

  // Sidebar toggle: dispatch a global event which pages can listen to.
  const toggleSidebar = () => {
    window.dispatchEvent(new CustomEvent("toggleSidebar"));
  };

  return (
    <>
      <header className="app-header">
        <div className="header-left">
          <button
            className="sidebar-toggle-btn"
            aria-label="Toggle navigation"
            onClick={toggleSidebar}
          >
            {/* three-line icon visually */}
            <svg width="20" height="14" viewBox="0 0 20 14" fill="none" xmlns="http://www.w3.org/2000/svg">
              <rect y="0" width="20" height="2" rx="1" fill="currentColor" />
              <rect y="6" width="20" height="2" rx="1" fill="currentColor" />
              <rect y="12" width="20" height="2" rx="1" fill="currentColor" />
            </svg>
          </button>

          <div className="user-info">
            <p>
              Welcome, <strong>{userName}</strong> <span className="user-role">({user?.role})</span>
            </p>
          </div>
        </div>

        <div className="header-right">
          <div className="notification-container">
            <button
              className="notification-bell"
              aria-label="Notifications"
              onClick={() => setIsDropdownOpen((s) => !s)}
            >
              <Bell size={20} />
              {unreadCount > 0 && <span className="notification-badge">{unreadCount}</span>}
            </button>

            {isDropdownOpen && (
              <div className="notification-dropdown">
                <div className="dropdown-header">
                  <h3>Notifications</h3>
                  {unreadCount > 0 && (
                    <button className="mark-all-read" onClick={handleMarkAllAsRead}>
                      Mark all read
                    </button>
                  )}
                </div>
                <div className="dropdown-body">
                  {notifications.length > 0 ? (
                    notifications.map((notif) => (
                      <div
                        key={notif._id}
                        className={`notification-item ${notif.read ? "read" : "unread"}`}
                        onClick={() => handleNotificationClick(notif)}
                      >
                        <p className="notification-title">{notif.title}</p>
                        <p className="notification-message">{notif.message}</p>
                        <span className="notification-time">
                          {new Date(notif.createdAt).toLocaleString()}
                        </span>
                      </div>
                    ))
                  ) : (
                    <p className="no-notifications">No notifications yet.</p>
                  )}
                </div>
              </div>
            )}
          </div>

          {canHaveWallet && (
            <button className="wallet-display" onClick={() => setIsWalletModalOpen(true)}>
              <Wallet size={18} weight="duotone" />
              <span>{balance !== null ? `EGP ${balance.toFixed(2)}` : "Loading..."}</span>
            </button>
          )}

          <button className="logout-button" onClick={handleLogout}>
            Logout
          </button>
        </div>
      </header>

      {canHaveWallet && (
        <WalletModal
          isOpen={isWalletModalOpen}
          onClose={() => setIsWalletModalOpen(false)}
          onWalletUpdate={() => window.dispatchEvent(new Event("walletUpdate"))}
        />
      )}

      {/* --- NEW: Profile Modal (Not connected) --- */}
      {isProfileModalOpen && (
        <div className="profile-modal-overlay" onClick={() => setIsProfileModalOpen(false)}>
          <div className="profile-modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="profile-modal-header">
              <h3>User Profile</h3>
              <button className="profile-modal-close" onClick={() => setIsProfileModalOpen(false)}>&times;</button>
            </div>
            <div className="profile-modal-body">
              <div className="profile-details-section">
                <div className="profile-detail-item">
                  <span>Name</span>
                  <strong>{userName}</strong>
                </div>
                <div className="profile-detail-item">
                  <span>Email</span>
                  <strong>{user.email}</strong>
                </div>
                <div className="profile-detail-item">
                  <span>Role</span>
                  <strong className="profile-role-badge">{user.role}</strong>
                </div>
              </div>

              {user.role === 'vendor' && user.vendorProfile && (
                <div className="vendor-docs-section">
                  <h4>Vendor Documents</h4>
                  <div className="vendor-docs-grid">
                    <div className="vendor-doc-item" onClick={() => handleViewImage(user.vendorProfile.logo)}>
                      <img src={user.vendorProfile.logo} alt="Company Logo" />
                      <p>Company Logo</p>
                    </div>
                    <div className="vendor-doc-item" onClick={() => handleViewImage(user.vendorProfile.taxCard)}>
                      <img src={user.vendorProfile.taxCard} alt="Tax Card" />
                      <p>Tax Card</p>
                    </div>
                  </div>
                </div>
              )}
            </div>
            <div className="profile-modal-footer">
              <button className="logout-button" onClick={handleLogout}>Logout</button>
            </div>
          </div>
        </div>
      )}

      {/* Re-using the image viewer modal logic */}
      {isImageModalOpen && (
        <div className="image-modal-overlay" onClick={() => setIsImageModalOpen(false)}>
          <img src={selectedImage} alt="Full view" className="modal-image-full" />
        </div>
      )}
    </>
  );
};

export default Header;
