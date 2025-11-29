import React, { useEffect, useState, useCallback, useRef } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { useNavigate, Link } from "react-router-dom";
import Sidebar from '../../components/Sidebar';
import ConfirmModal from '../../components/ConfirmModal';
import WalletModal from '../../components/WalletModal';
import { List, Bell, Wallet, Users } from 'phosphor-react';
import "./MyRegistrations.css";

const EVENT_TYPE_COLORS = {
  workshop: "#e74c3c",
  trip: "#2980b9",
  bazaar: "#27ae60",
  conference: "#8e44ad",
  booth: "#f39c12",
  other: "#7f8c8d",
};

const capitalize = (str) =>
  str ? str.charAt(0).toUpperCase() + str.slice(1) : "";

const MyRegistrations = () => {
  const [registrations, setRegistrations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Layout State
  const [showSidebar, setShowSidebar] = useState(false);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [isWalletModalOpen, setIsWalletModalOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [balance, setBalance] = useState(null);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  const navigate = useNavigate();
  const token = localStorage.getItem("token");
  const user = JSON.parse(localStorage.getItem("user")) || {};

  // Refs
  const profileMenuRef = useRef(null);
  const avatarRef = useRef(null);
  const notificationRef = useRef(null);

  // Wallet eligibility
  const ALLOWED_ROLES_FOR_WALLET = ["student", "staff", "ta", "professor", "vendor"];
  const canHaveWallet = user && ALLOWED_ROLES_FOR_WALLET.includes(user.role);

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

  const fetchRegistrations = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await axios.get(
        "http://localhost:3000/api/users/events/my-registrations",
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const registrationsData = res.data.registrations || res.data.data || [];
      setRegistrations(registrationsData);
    } catch (err) {
      console.error("Error fetching registrations:", err);
      setError(
        "Failed to fetch your registered events. Please try again later."
      );
      setRegistrations([]);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (!token) {
      navigate("/login");
      return;
    }
    fetchRegistrations();
  }, [fetchRegistrations, token, navigate]);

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

  // Confirm modal state
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [confirmTitle, setConfirmTitle] = useState('');
  const [confirmMessage, setConfirmMessage] = useState('');
  const [confirmCallback, setConfirmCallback] = useState(null);
  const [confirmType, setConfirmType] = useState('danger');
  const [confirmText, setConfirmText] = useState('Confirm');
  const [cancelText, setCancelText] = useState('Cancel');

  const openConfirmModal = (title, message, callback, type = 'danger', confirmText = 'Confirm', cancelText = 'Cancel') => {
    setConfirmTitle(title);
    setConfirmMessage(message);
    setConfirmCallback(() => callback);
    setConfirmType(type);
    setConfirmText(confirmText);
    setCancelText(cancelText);
    setShowConfirmModal(true);
  };

  const closeConfirmModal = () => {
    setShowConfirmModal(false);
    setConfirmCallback(null);
  };

  const handleConfirmModal = async () => {
    try {
      if (confirmCallback) await confirmCallback();
    } catch (err) {
      console.error('Confirm action error', err);
      toast.error(err.response?.data?.message || 'Action failed.');
    } finally {
      closeConfirmModal();
      fetchRegistrations();
      window.dispatchEvent(new CustomEvent('walletUpdate'));
    }
  };

  useEffect(() => {
    if (token) {
      fetchNotifications();
      if (canHaveWallet) fetchBalance();
      const interval = setInterval(fetchNotifications, 60000);
      return () => clearInterval(interval);
    }
  }, [fetchNotifications, fetchBalance, token, canHaveWallet]);

  const getEventStatus = (startDate, endDate) => {
    const now = new Date();
    const start = new Date(startDate);
    const end = new Date(endDate);
    if (now > end) return "passed";
    if (now < start) return "upcoming";
    return "ongoing";
  };

  const handleUnregister = async (registrationId, e) => {
    e.preventDefault();
    e.stopPropagation();
    const doUnregister = async () => {
      try {
        const res = await axios.delete(
          `http://localhost:3000/api/users/events/unregister/${registrationId}`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        toast.success(res.data.message || "Unregistered successfully.");
        fetchRegistrations();
        window.dispatchEvent(new CustomEvent('walletUpdate'));
      } catch (error) {
        console.error("Unregistration failed:", error);
        toast.error(
          error.response?.data?.message || "Failed to unregister. Please try again."
        );
      }
    };

    openConfirmModal('Unregister', 'Are you sure you want to unregister from this event?', doUnregister, 'danger', 'Unregister', 'Back');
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

  const getEventPath = (event) => {
    const type = event.type === "court_reservation" ? "booth" : event.type;
    return `/events/${type}/${event._id}`;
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
          <div className="events-dark-container">
            <div className="events-dark-loading"><strong>Loading...</strong></div>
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
          <div className="events-dark-container">
            <div className="events-dark-error">{error}</div>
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
        <div className="events-dark-container">
          <div className="events-dark-content">
            <button
              className="events-dark-backbtn"
              onClick={handleBackNavigation}
              aria-label="Go back"
            >
              ← Back
            </button>

            <h1 className="events-dark-title">My Registered Events</h1>

            <div className="events-dark-grid">
              {registrations.length === 0 ? (
                <div className="events-dark-empty">You have not registered for any events yet.</div>
              ) : (
                registrations.map((reg) => {
                  const event = reg.event;
                  if (!event) return null;
                  
                  const type = event.type === "court_reservation" ? "booth" : event.type;
                  const color = EVENT_TYPE_COLORS[type] || EVENT_TYPE_COLORS.other;
                  const eventStatus = getEventStatus(event.startDate, event.endDate);
                  const summaryDetails = [
                    { label: "Start", value: event.startDate && new Date(event.startDate).toLocaleString() },
                    { label: "Location", value: event.location?.campus || event.location?.city },
                    { label: "Price", value: event.price ? `${event.price} ${event.currency || "EGP"}` : "Free" },
                  ].filter((d) => d.value);

                  return (
                    <Link 
                      key={reg._id} 
                      to={getEventPath(event)}
                      className="event-card-link"
                    >
                      <div className="event-card" style={{ borderTopColor: color }}>
                        <div className="event-card-header">
                          <h3 className="event-card-title">{event.title}</h3>
                        </div>

                        <div className="event-card-body">
                          <div className="event-card-tag-container">
                            <span className="event-card-tag" style={{ backgroundColor: color }}>
                              {capitalize(type)}
                            </span>
                            <span className={`event-status-tag ${eventStatus}`}>
                              {capitalize(eventStatus)}
                            </span>
                          </div>
                          
                          <p className="event-card-description">{event.description}</p>

                          <div className="event-card-details">
                            {summaryDetails.map((d) => (
                              <div key={d.label} className="event-card-detail-item">
                                <span className="event-detail-label">{d.label}:</span>
                                <span className="event-detail-value">{d.value}</span>
                              </div>
                            ))}
                          </div>
                        </div>

                        <div className="event-card-footer">
                          <div className="event-actions">
                            {eventStatus === "upcoming" && reg.status !== "cancelled" && (
                              <button
                                className="btn-unregister"
                                onClick={(e) => handleUnregister(reg._id, e)}
                              >
                                Unregister
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </Link>
                  );
                })
              )}
            </div>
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
      <ConfirmModal
        isOpen={showConfirmModal}
        onClose={closeConfirmModal}
        onConfirm={handleConfirmModal}
        title={confirmTitle}
        message={confirmMessage}
        confirmText={confirmText}
        cancelText={cancelText}
        type={confirmType}
      />
    </div>
  );
};

export default MyRegistrations;