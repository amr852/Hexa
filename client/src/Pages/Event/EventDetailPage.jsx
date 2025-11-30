import React, { useState, useEffect, useCallback, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
// import Sidebar from "../../components/Sidebar";
import WalletModal from "../../components/WalletModal";
import { CaretLeft } from "phosphor-react";
import "./EventDetailPage.css";
import CommentRatingSection from "./CommentRatingSection.jsx";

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

const EventDetailPage = () => {
  const { id, type } = useParams();
  const navigate = useNavigate();
  const token = localStorage.getItem("token");
  const user = JSON.parse(localStorage.getItem("user")) || {};

  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);

  // Layout State (wallet only)
  const [isWalletModalOpen, setIsWalletModalOpen] = useState(false);
  const [balance, setBalance] = useState(null);

  // Refs (none needed)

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

  // Notification logic removed

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    localStorage.removeItem("userRole");
    navigate("/login");
  };

  // Click outside handler removed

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

  const getApiUrl = (type, id) => {
    return `http://localhost:3000/api/events-office/events/${id}`;
  };

  const getEventStatus = (startDate, endDate) => {
    const now = new Date();
    const s = new Date(startDate);
    const e = new Date(endDate);
    if (now > e) return "passed";
    if (now < s) return "upcoming";
    return "ongoing";
  };

  useEffect(() => {
    const fetchEvent = async () => {
      const url = getApiUrl(type, id);
      if (!url) {
        setLoading(false);
        return;
      }

      try {
        const response = await axios.get(url, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setEvent(response.data.data);
      } catch (error) {
        console.error("Error fetching event details:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchEvent();
  }, [id, type, token]);

  if (loading) {
    return (
      <div className="pd-root">
        <main className="pd-main">
          <div className="event-detail-loading">Loading...</div>
        </main>
      </div>
    );
  }

  if (!event) {
    return (
      <div className="pd-root">
        <main className="pd-main">
          <div className="event-detail-error">Event not found.</div>
        </main>
      </div>
    );
  }

  const color = EVENT_TYPE_COLORS[type] || EVENT_TYPE_COLORS.other;
  const eventStatus = getEventStatus(event.startDate, event.endDate);

  return (
    <div className="pd-root">
      <main className="pd-main">
        <div className="event-detail-content">
          <button
            className="event-detail-back-btn"
            onClick={() => navigate(-1)}
            aria-label="Go back"
          >
            <CaretLeft size={18} weight="bold" />
            <span>Back</span>
          </button>

          <div className="event-detail-card" style={{ borderTopColor: color }}>
            <div className="event-detail-header">
              <div className="event-detail-header-content">
                <h1 className="event-detail-title">{event.title}</h1>
                <div className="event-detail-tags">
                  <span
                    className="event-type-badge"
                    style={{ backgroundColor: color }}
                  >
                    {capitalize(type)}
                  </span>
                  <span className={`event-status-badge ${eventStatus}`}>
                    {capitalize(eventStatus)}
                  </span>
                </div>
              </div>
            </div>

            {event.description && (
              <div className="event-detail-section">
                <h2 className="section-title">About This Event</h2>
                <p className="event-description">{event.description}</p>
              </div>
            )}

            <div className="event-detail-section">
              <h2 className="section-title">Event Information</h2>
              <div className="event-info-grid">
                {event.startDate && (
                  <div className="info-item">
                    <span className="info-icon">📅</span>
                    <div className="info-content">
                      <span className="info-label">Start Date</span>
                      <span className="info-value">
                        {new Date(event.startDate).toLocaleString()}
                      </span>
                    </div>
                  </div>
                )}

                {event.endDate && (
                  <div className="info-item">
                    <span className="info-icon">🏁</span>
                    <div className="info-content">
                      <span className="info-label">End Date</span>
                      <span className="info-value">
                        {new Date(event.endDate).toLocaleString()}
                      </span>
                    </div>
                  </div>
                )}

                {(event.location?.campus || event.location?.city) && (
                  <div className="info-item">
                    <span className="info-icon">📍</span>
                    <div className="info-content">
                      <span className="info-label">Location</span>
                      <span className="info-value">
                        {event.location.campus || event.location.city}
                      </span>
                    </div>
                  </div>
                )}

                {event.capacity && (
                  <div className="info-item">
                    <span className="info-icon">👥</span>
                    <div className="info-content">
                      <span className="info-label">Capacity</span>
                      <span className="info-value">{event.capacity}</span>
                    </div>
                  </div>
                )}

                {event.spotsRemaining !== undefined && (
                  <div className="info-item">
                    <span className="info-icon">🎫</span>
                    <div className="info-content">
                      <span className="info-label">Spots Remaining</span>
                      <span className="info-value">{event.spotsRemaining}</span>
                    </div>
                  </div>
                )}

                <div className="info-item">
                  <span className="info-icon">💰</span>
                  <div className="info-content">
                    <span className="info-label">Price</span>
                    <span className="info-value">
                      {event.price
                        ? `${event.price} ${event.currency || "EGP"}`
                        : "Free"}
                    </span>
                  </div>
                </div>

                {type === "conference" && event.meta?.link && (
                  <div className="info-item">
                    <span className="info-icon">🔗</span>
                    <div className="info-content">
                      <span className="info-label">Conference Website Link</span>
                      <a
                        href={event.meta.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="info-value conference-link"
                      >
                        Join Conference
                      </a>
                    </div>
                  </div>
                )}
                {event.category && (
                  <div className="info-item">
                    <span className="info-icon">🏷️</span>
                    <div className="info-content">
                      <span className="info-label">Category</span>
                      <span className="info-value">{event.category}</span>
                    </div>
                  </div>
                )}

                {((type === "workshop" && event.organizer) ||
                  event.organizerType) && (
                  <div className="info-item">
                    <span className="info-icon">👤</span>
                    <div className="info-content">
                      <span className="info-label">Organizer</span>
                      <span className="info-value">
                        {type === "workshop" && event.organizer
                          ? `${event.organizer.firstName} ${event.organizer.lastName}`
                          : event.organizerType}
                      </span>
                    </div>
                  </div>
                )}

                {event.allowedRoles && event.allowedRoles.length > 0 && (
                  <div className="info-item">
                    <span className="info-icon">🔑</span>
                    <div className="info-content">
                      <span className="info-label">Accessible To</span>
                      <span className="info-value">
                        {event.allowedRoles.map(capitalize).join(", ")}
                      </span>
                    </div>
                  </div>
                )}

                {event.status && (
                  <div className="info-item">
                    <span className="info-icon">ℹ️</span>
                    <div className="info-content">
                      <span className="info-label">Status</span>
                      <span className="info-value">
                        {capitalize(event.status)}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {(type === "bazaar" || type === "booth") &&
            event.vendors &&
            event.vendors.length > 0 && (
              <div
                className="event-detail-card"
                style={{ borderTopColor: color }}
              >
                <div className="event-detail-section">
                  <h2 className="section-title">Participating Vendors</h2>
                  <div className="vendor-list">
                    {event.vendors.map((vendor) => (
                      <div key={vendor._id} className="vendor-item">
                        <div className="vendor-info">
                          <span className="vendor-name">
                            {vendor.vendorProfile?.companyName ||
                              `${vendor.firstName} ${vendor.lastName}`}
                          </span>
                          <span className="vendor-email">{vendor.email}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

          <CommentRatingSection eventId={id} />
        </div>
      </main>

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

export default EventDetailPage;
