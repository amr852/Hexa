import React, { useEffect, useState, useCallback, useRef } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { useNavigate, Link } from "react-router-dom";
// import Sidebar from '../../components/Sidebar';
import ConfirmModal from '../../components/ConfirmModal';
import WalletModal from '../../components/WalletModal';
// Only keep icons used in main content if any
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

  // Layout State (wallet only)
  const [isWalletModalOpen, setIsWalletModalOpen] = useState(false);
  const [balance, setBalance] = useState(null);

  const navigate = useNavigate();
  const token = localStorage.getItem("token");
  const user = JSON.parse(localStorage.getItem("user")) || {};

  // Refs (none needed)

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

  // Notification logic removed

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

  // Click outside handler removed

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
      if (canHaveWallet) fetchBalance();
    }
  }, [fetchBalance, token, canHaveWallet]);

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
        <main className="pd-main">
          <div className="events-dark-container.registrations-page">
            <div className="events-dark-loading"><strong>Loading...</strong></div>
          </div>
        </main>
      </div>
    );
  }

  if (error) {
    return (
      <div className="pd-root">
        <main className="pd-main">
          <div className="events-dark-container.registrations-page">
            <div className="events-dark-error">{error}</div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="pd-root">
      {/* Main Content */}
      <main className="pd-main">
        <div className="events-dark-container.registrations-page">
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