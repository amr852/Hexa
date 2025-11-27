import React, { useState, useEffect, useCallback, useRef } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import {
  DownloadSimple,
  Image,
  IdentificationCard,
  X,
  List,
  Bell,
  Wallet,
  Users,
} from "phosphor-react";
import "./AllVendors.css";
import Sidebar from "../../components/Sidebar"; // Import Sidebar
import WalletModal from "../../components/WalletModal";
import { createPortal } from "react-dom";

const AllVendors = () => {
  const [vendors, setVendors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  // --- State for Header & Sidebar ---
  const [showSidebar, setShowSidebar] = useState(false);

  // --- State for Modals ---
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);
  const [selectedVendor, setSelectedVendor] = useState(null); // For the new attendee modal
  const token = localStorage.getItem("token");
  const user = JSON.parse(localStorage.getItem("user"));
  const userRole = user?.role;

  // --- State from VendorDashboard Header ---
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [isWalletModalOpen, setIsWalletModalOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [balance, setBalance] = useState(null);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const canHaveWallet = user && ["student", "staff", "ta", "professor", "vendor", "events_office", "admin"].includes(user.role);

  // --- Refs for click-away handlers ---
  const profileMenuRef = useRef(null);
  const avatarRef = useRef(null);
  const notificationRef = useRef(null);

  const fetchAllVendors = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      // This new endpoint will fetch all users with the 'vendor' role.
      const res = await axios.get(
        "http://localhost:3000/api/events-office/vendors",
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      setVendors(res.data.vendors || []);
    } catch (err) {
      console.error("Error fetching vendors:", err);
      const errorMessage = err.response?.data?.message || "Failed to fetch vendors. Please try again.";
      setError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchAllVendors();
  }, [fetchAllVendors]);

  // --- Handlers & Effects from Header ---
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
    localStorage.removeItem("userRole");
    navigate("/login");
  };

  useEffect(() => {
    fetchNotifications();
    if (canHaveWallet) fetchBalance();
    const interval = setInterval(fetchNotifications, 60000);
    return () => clearInterval(interval);
  }, [fetchNotifications, canHaveWallet, fetchBalance]);

  useEffect(() => {
    const handleWalletUpdateEvent = () => fetchBalance();
    window.addEventListener("walletUpdate", handleWalletUpdateEvent);
    return () => window.removeEventListener("walletUpdate", handleWalletUpdateEvent);
  }, [fetchBalance]);

  useEffect(() => {
    function handleClickOutside(event) {
      if (profileMenuRef.current && !profileMenuRef.current.contains(event.target) && avatarRef.current && !avatarRef.current.contains(event.target)) setIsProfileMenuOpen(false);
      if (notificationRef.current && !notificationRef.current.contains(event.target)) setIsDropdownOpen(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleViewImage = (imageUrl) => {
    setSelectedImage(imageUrl);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSelectedImage(null);
  };

  const openAttendeeModal = (vendor) => {
    setSelectedVendor(vendor);
  };

  const closeAttendeeModal = () => {
    setSelectedVendor(null);
  };

  const handleDownload = async (imageUrl) => {
    if (!imageUrl) return;
    try {
      const response = await fetch(imageUrl);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      
      const link = document.createElement('a');
      link.href = url;
      
      // Extract filename from URL or use a default
      const filename = imageUrl.substring(imageUrl.lastIndexOf('/') + 1) || 'download';
      link.setAttribute('download', filename);
      
      document.body.appendChild(link);
      link.click();
      
      link.parentNode.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Download failed:", error);
      toast.error("Could not download the image.");
    }
  };

  if (loading) {
    return <div className="all-vendors-container"><h2>Loading Vendors...</h2></div>;
  }

  if (error) {
    return <div className="all-vendors-container error-message"><h2>Error</h2><p>{error}</p></div>;
  }

  return (
    <div className="pd-root all-vendors-container"> {/* Use pd-root for consistency */}
      <Sidebar
        isOpen={showSidebar}
        onClose={() => setShowSidebar(false)}
        role={userRole || "events_office"}
      />
      <header className="pd-topbar">
        <button className="pd-iconbtn" onClick={() => setShowSidebar(true)} aria-label="Open menu">
          <List size={22} weight="bold" />
        </button>
        <div className="pd-topbar-right">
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
          <div style={{ position: 'relative' }}>
            <button className="pd-avatar" aria-label="Open profile menu" ref={avatarRef} onClick={() => setIsProfileMenuOpen((p) => !p)}>
              <Users size={20} weight="duotone" />
            </button>
            {isProfileMenuOpen && (
              <div className="pd-profile-menu" ref={profileMenuRef}>
                <div className="pd-profile-menu-header">
                  <p>Signed in as</p>
                  <strong>{user?.firstName || 'User'}</strong>
                </div>
                <button className="pd-logout-btn" onClick={handleLogout}>Log Out</button>
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="pd-main"> {/* Use pd-main for consistent padding */}
        <button className="back-to-dash-btn" onClick={() => navigate(-1)}>
          &larr; Back
        </button>
        <h1>All Registered Vendors</h1>
        <p>A complete list of all vendors registered in the system.</p>

        {vendors.length === 0 ? (
          <div className="empty-state-card">
            <h3>No vendors found.</h3>
          </div>
        ) : (
          <div className="vendors-grid">
            {vendors.map((vendor) => (
              <div key={vendor._id} className="vendor-card-item">
                <div className="vendor-card-header">
                  <img
                    src={
                      vendor.vendorProfile?.logo ||
                      "https://via.placeholder.com/80"
                    }
                    alt={`${vendor.vendorProfile?.companyName} Logo`}
                    className="vendor-logo"
                  />
                  <div className="vendor-info">
                    <h3 className="company-name">
                      {vendor.vendorProfile?.companyName}
                    </h3>
                    <a
                      href={`mailto:${vendor.email}`}
                      className="vendor-email-link"
                    >
                      {vendor.email}
                    </a>
                  </div>
                </div>
                <div className="vendor-documents">
                  <h4>Documents</h4>
                  {vendor.vendorProfile?.taxCard && (
                    <button
                      onClick={() =>
                        handleViewImage(vendor.vendorProfile.taxCard)
                      }
                      className="document-link"
                    >
                      <Image size={20} />
                      <span>View Tax Card</span>
                    </button>
                  )}
                  {vendor.vendorProfile?.logo && (
                    <button
                      onClick={() => handleViewImage(vendor.vendorProfile.logo)}
                      className="document-link"
                    >
                      <Image size={20} />
                      <span>View Logo</span>
                    </button>
                  )}
                </div>
                {/* Attendee IDs Section */}
                {vendor.applications && vendor.applications.length > 0 && (
                  <div className="vendor-actions-footer">
                    <button
                      className="document-link"
                      onClick={() => openAttendeeModal(vendor)}
                    >
                      <IdentificationCard size={20} />
                      <span>Attendee IDs</span>
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Attendee IDs Modal */}
        {selectedVendor && (
          <div className="id-sidebar-overlay" onClick={closeAttendeeModal}>
            <div className="id-sidebar" onClick={(e) => e.stopPropagation()}>
              <button className="id-sidebar-close" onClick={closeAttendeeModal}>
                <X size={20} />
              </button>
              <h3>
                Attendee IDs for{" "}
                <strong>{selectedVendor.vendorProfile?.companyName}</strong>
              </h3>
              <div className="attendee-modal-body">
                {selectedVendor.applications.map((app) => (
                  <div key={app._id} className="attendee-app-group">
                    <h5 className="app-group-title">
                      {app.applicationType === "bazaar"
                        ? `Bazaar: ${app.bazaar?.title || "N/A"}`
                        : `Booth: ${app.location}`}
                    </h5>
                    <div className="attendee-id-grid">
                      {app.attendees
                        .filter((att) => att.idImage)
                        .map((attendee, idx) => (
                          <div
                            key={`${app._id}-${idx}`}
                            className="attendee-id-item"
                            onClick={() => handleViewImage(attendee.idImage)}
                          >
                            <img
                              src={attendee.idImage}
                              alt={`ID for ${attendee.name}`}
                              className="attendee-id-thumbnail"
                            />
                            <div className="attendee-id-info">
                              <span className="attendee-name">
                                {attendee.name}
                              </span>
                              <span className="attendee-email-link">
                                {attendee.email}
                              </span>
                            </div>
                          </div>
                        ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {isModalOpen && (
          <div className="image-modal-overlay" onClick={handleCloseModal}>
            <div
              className="image-modal-content"
              onClick={(e) => e.stopPropagation()}
            >
              <img
                src={selectedImage}
                alt="Vendor Document Preview"
                className="modal-image"
              />
              <button onClick={handleCloseModal} className="close-modal-btn">
                &times;
              </button>
              <button
                onClick={() => handleDownload(selectedImage)}
                className="download-modal-btn"
              >
                <DownloadSimple size={20} />
                <span>Download</span>
              </button>
            </div>
          </div>
        )}
      </main>

      {/* --- Modals --- */}
      {canHaveWallet && (
        <WalletModal
          isOpen={isWalletModalOpen}
          onClose={() => setIsWalletModalOpen(false)}
          onWalletUpdate={() => fetchBalance()}
        />
      )}
    </div>
  );
};

export default AllVendors;
