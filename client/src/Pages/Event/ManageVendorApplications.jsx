import React, { useState, useEffect, useCallback, useRef } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import {
  IdentificationCard,
  X,
  DownloadSimple,
  Image,
  List,
  Bell,
  Wallet,
  Users,
} from "phosphor-react";
import "./ManageVendorApplications.css";
import Sidebar from "../../components/Sidebar";
import WalletModal from "../../components/WalletModal";

const ManageVendorApplications = () => {
  const [applications, setApplications] = useState([]);
  const [selectedApp, setSelectedApp] = useState(null);
  const [actionType, setActionType] = useState(null); // 'accept' or 'reject'
  const [isIdModalOpen, setIsIdModalOpen] = useState(false); // State for the new ID modal
  const [isImageModalOpen, setIsImageModalOpen] = useState(false); // State for viewing a single image
  const [selectedImage, setSelectedImage] = useState(null); // URL of the image to view
  const [selectedAppForIds, setSelectedAppForIds] = useState(null); // App data for the ID modal
  const [inputValue, setInputValue] = useState(""); // For fee or reason
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false); // New state for modal submission
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  // --- State for Header & Sidebar ---
  const [showSidebar, setShowSidebar] = useState(false);
  const token = localStorage.getItem("token");
  const user = JSON.parse(localStorage.getItem("user"));
  const userRole = user?.role;

  // --- State from Header ---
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

  const isActionModalOpen = !!actionType;

  const fetchPendingApplications = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await axios.get(
        "http://localhost:3000/api/events-office/vendor-applications",
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const pending = (res.data.applications || []).filter(
        (app) => app.status === "pending"
      );
      setApplications(pending);
    } catch (err) {
      console.error("Error fetching vendor applications:", err);
      setError("Failed to fetch vendor applications. Please try again.");
      toast.error("Failed to fetch vendor applications.");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchPendingApplications();
  }, [fetchPendingApplications]);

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
    function handleClickOutside(event) {
      if (profileMenuRef.current && !profileMenuRef.current.contains(event.target) && avatarRef.current && !avatarRef.current.contains(event.target)) setIsProfileMenuOpen(false);
      if (notificationRef.current && !notificationRef.current.contains(event.target)) setIsDropdownOpen(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleBackToDashboard = () => {
    if (userRole === 'admin') {
      navigate('/admin');
    } else if (userRole === 'events_office') {
      navigate('/eventsofficedashboard');
    } else {
      navigate(-1); // Fallback to previous page if role is not recognized
    }
  };

  const openModal = (action, app) => {
    setSelectedApp(app);
    setActionType(action);
    setInputValue(action === 'accept' ? '' : ''); // Reset input
  };

  const closeModal = () => {
    setSelectedApp(null);
    setActionType(null);
    setInputValue("");
  };

  // Handlers for the new Attendee ID modal
  const openIdModal = (app) => {
    setSelectedAppForIds(app);
    setIsIdModalOpen(true);
  };

  const closeIdModal = () => {
  setSelectedAppForIds(null);
  setIsIdModalOpen(false);
};

  // Handlers for the image viewer modal
  const handleViewImage = (imageUrl) => {
    setSelectedImage(imageUrl);
    setIsImageModalOpen(true);
  };

  const handleCloseImageModal = () => {
    setIsImageModalOpen(false);
    setSelectedImage(null);
  };

  const handleDownload = async (imageUrl) => {
    if (!imageUrl) return;
    try {
      const response = await fetch(imageUrl);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      
      const link = document.createElement('a');
      link.href = url;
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

  const handleModalSubmit = async () => {
    if (!selectedApp || !actionType) return;

    setIsSubmitting(true); // Start submission

    const headers = { Authorization: `Bearer ${token}` };
    const url = `http://localhost:3000/api/events-office/vendor-applications/${selectedApp._id}/${actionType}`;
    let data = {};
    let successMessage = "";

    if (actionType === "accept") {
      const fee = Number(inputValue);
      if (isNaN(fee) || fee < 0) {
        toast.warn("Invalid fee. Please enter a valid non-negative number.");
        setIsSubmitting(false);
        return;
      }
      data = { fee };
      successMessage = "Application accepted successfully!";
    } else if (actionType === "reject") {
      if (!inputValue.trim()) {
        toast.warn("A reason is required to reject an application.");
        setIsSubmitting(false);
        return;
      }
      data = { rejectionReason: inputValue.trim() };
      successMessage = "Application rejected successfully!";
    }

    try {
      await axios.put(url, data, { headers });
      toast.success(successMessage);
      fetchPendingApplications(); // Refresh the list
      closeModal(); // Close modal on success
    } catch (err) {
      console.error(`Error performing action ${actionType}:`, err);
      toast.error(err.response?.data?.message || `Failed to ${actionType} application.`);
    } finally {
      setIsSubmitting(false); // End submission
    }
  };

  if (loading) {
    return (
      <div className="mva-container">
        <div className="mva-status-box"><p>Loading applications...</p></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="mva-container">
        <div className="mva-status-box error"><p>{error}</p></div>
      </div>
    );
  }

  return (
    <div className="pd-root mva-container">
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

      {isActionModalOpen && (
        <div className="mva-modal-overlay" onClick={closeModal}>
          <div className="mva-modal" onClick={(e) => e.stopPropagation()}>
            <h3>{actionType === 'accept' ? 'Set Participation Fee' : 'Provide Rejection Reason'}</h3>
            <p>For vendor: <strong>{selectedApp?.vendor?.vendorProfile?.companyName || 'N/A'}</strong></p>
            {actionType === 'accept' ? (
              <>
                <label htmlFor="feeInput">Participation Fee (EGP)</label>
                <input
                  id="feeInput"
                  className="mva-modal-input"
                  type="number"
                  placeholder="e.g., 500"
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  autoFocus
                />
              </>
            ) : (
              <>
                <label htmlFor="reasonInput">Rejection Reason</label>
                <textarea
                  id="reasonInput"
                  className="mva-modal-textarea"
                  placeholder="Enter reason for rejection"
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  rows="4"
                  autoFocus
                />
              </>
            )}
            <div className="mva-modal-actions">
              <button className="mva-modal-btn cancel" onClick={closeModal}>Cancel</button>
              <button 
                className="mva-modal-btn confirm" 
                onClick={handleModalSubmit}
                disabled={isSubmitting}
              >
                {isSubmitting ? 'Processing...' : 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Attendee ID Sidebar */}
      {isIdModalOpen && selectedAppForIds && (
        <>
          <div className="id-sidebar-overlay" onClick={closeIdModal}></div>
          <div className="id-sidebar">
            <div className="id-sidebar-header">
              <h3>
                Attendee IDs for{' '}
                <strong>{selectedAppForIds.vendor?.vendorProfile?.companyName || 'Vendor'}</strong>
              </h3>
              <button className="id-sidebar-close" onClick={closeIdModal}>
                <X size={20} weight="bold" />
              </button>
            </div>
            <div className="id-sidebar-body">
              {(selectedAppForIds.attendees || [])
                .filter(att => att.idImage)
                .map((attendee, idx) => (
                  <div key={idx} className="id-sidebar-item" onClick={() => handleViewImage(attendee.idImage)}>
                    <img src={attendee.idImage} alt={`ID for ${attendee.name}`} className="id-sidebar-thumbnail" />
                    <div className="id-sidebar-info">
                      <span className="id-sidebar-name">{attendee.name}</span>
                      <span className="id-sidebar-email">{attendee.email}</span>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </>
      )}

      {/* Image Viewer Modal */}
      {isImageModalOpen && (
        <div className="image-modal-overlay" onClick={handleCloseImageModal}>
          <div className="image-modal-content" onClick={(e) => e.stopPropagation()}>
            <img src={selectedImage} alt="ID Preview" className="modal-image" />
            <button onClick={handleCloseImageModal} className="close-modal-btn">&times;</button>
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

      <main className="pd-main">
        <div className="mva-content-wrapper"> {/* Keep this for max-width and margin */}
          <button className="mva-back-btn" onClick={handleBackToDashboard}>
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16">
              <path fillRule="evenodd" d="M15 8a.5.5 0 0 0-.5-.5H2.707l3.147-3.146a.5.5 0 1 0-.708-.708l-4 4a.5.5 0 0 0 0 .708l4 4a.5.5 0 0 0 .708-.708L2.707 8.5H14.5A.5.5 0 0 0 15 8z"/>
            </svg>
            Back
          </button>

          <div className="mva-header">
            <h1 className="mva-title">Manage Vendor Applications</h1>
            <p className="mva-subtitle">Review, approve, or reject applications from vendors for bazaars and booths.</p>
          </div>

          {applications.length === 0 ? (
            <div className="mva-status-box">
              <p>No pending vendor applications at the moment.</p>
            </div>
          ) : (
            <div className="mva-table-container">
              <table className="mva-table">
                <thead>
                  <tr>
                    <th>Vendor</th>
                    <th>Type</th>
                    <th>Event / Location</th>
                    <th>Details</th>
                    <th>Applied On</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {applications.map((app) => (
                    <tr key={app._id}>
                      <td className="mva-text-highlight">{app.vendor?.vendorProfile?.companyName || `${app.vendor?.firstName} ${app.vendor?.lastName}`}</td>
                      <td>{app.applicationType}</td>
                      <td>{app.applicationType === 'bazaar' ? app.bazaar?.title : app.location}</td>
                      <td>
                        <details>
                          <summary>Details</summary>
                          <ul>
                            <li><strong>Booth Size:</strong> {app.boothSize}</li>
                            {app.applicationType === 'booth' && <li><strong>Duration:</strong> {app.duration} week(s)</li>}
                          </ul>
                        </details>
                      </td>
                      <td>{new Date(app.appliedAt).toLocaleDateString()}</td>
                      <td>
                        <div className="mva-actions">
                          <button className="mva-action-btn mva-view-ids-btn" onClick={() => openIdModal(app)}><IdentificationCard size={16} /> View IDs</button>
                          <button className="mva-action-btn mva-approve-btn" onClick={() => openModal("accept", app)}>Accept</button>
                          <button className="mva-action-btn mva-reject-btn" onClick={() => openModal("reject", app)}>Reject</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>

      {canHaveWallet && (
        <WalletModal
          isOpen={isWalletModalOpen}
          onClose={() => setIsWalletModalOpen(false)}
          onWalletUpdate={fetchBalance}
        />
      )}
    </div>
  );
};

export default ManageVendorApplications;
