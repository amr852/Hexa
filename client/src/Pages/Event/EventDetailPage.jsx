import React, { useState, useEffect, useCallback, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
// import Sidebar from "../../components/Sidebar";
import { CaretLeft, Pencil, Trash, ShareNetwork, Ticket, ArchiveBox, DownloadSimple, Calendar, MapPin, CurrencyDollar, Users, Tag, User, Info, Link as LinkIcon } from "phosphor-react";
import "./EventDetailPage.css";
import CommentRatingSection from "./CommentRatingSection.jsx";
import RegistrationModal from "../../components/RegistrationModal";
import EventRegistration from "./EventRegistration";
import { useStripe, useElements, CardElement } from "@stripe/react-stripe-js";
import { toast } from "react-toastify";
import ShareEventModal from "../../components/ShareEventModal";
import EditEventModal from "../../components/EditEventModal.jsx";
import ConfirmModal from "../../components/ConfirmModal";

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
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isRegisterModalOpen, setIsRegisterModalOpen] = useState(false);
  const [isRegistered, setisRegistered] = useState(false);
  const [isFavorite, setIsFavorite] = useState(false);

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
      console.error('Error executing confirmed action:', err);
      toast.error(err.response?.data?.message || 'Action failed.');
    } finally {
      closeConfirmModal();
    }
  };

  // Stripe hooks for payment processing
  const stripe = useStripe();
  const elements = useElements();

  const ALLOWED_ROLES_FOR_WALLET = ["student", "staff", "ta", "professor", "vendor"];
  const canHaveWallet = user && ALLOWED_ROLES_FOR_WALLET.includes(user.role);

  // Auth guard
  useEffect(() => {
    if (!token || !user) {
      navigate("/login");
    }
  }, [token, user, navigate]);

  const getApiUrl = (type, id) => {
    
    switch (type) {
      case "trip":
        return `http://localhost:3000/api/trips/${id}`;
      case "bazaar":
        return `http://localhost:3000/api/bazaar/${id}`;
      case "conference":
        return `http://localhost:3000/api/events-office/conference/${id}`;
      case "workshop":
        return `http://localhost:3000/api/events-office/events/${id}`;
      default:
        return `http://localhost:3000/api/events-office/events/${id}`;
    }  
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

  // Check favorite status
  useEffect(() => {
    const checkFavoriteStatus = async () => {
      if (!token || !user || !id) return;
      try {
        const response = await axios.get("http://localhost:3000/api/users/favorites", {
          headers: { Authorization: `Bearer ${token}` },
        });
        const favorites = response.data.favorites || [];
        // Check if the current event ID exists in the user's favorites
        const isFav = favorites.some((fav) => (fav._id || fav) === id);
        setIsFavorite(isFav);
      } catch (error) {
        console.error("Failed to check favorite status", error);
      }
    };
    checkFavoriteStatus();
  }, [id, token]);

  const handleToggleFavorite = async () => {
    const token = localStorage.getItem("token");
    if (!token) return toast.error("Login required.");

    const previous = isFavorite;
    setIsFavorite(!isFavorite);

    try {
      if (!previous) {
        await axios.post(
          "http://localhost:3000/api/users/favorites",
          { eventId: event._id },
          { headers: { Authorization: `Bearer ${token}` } }
        );
        toast.success("Added to favorites.");
      } else {
        await axios.delete(
          `http://localhost:3000/api/users/favorites/${event._id}`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        toast.info("Removed from favorites.");
      }
    } catch (e) {
      setIsFavorite(previous);
      toast.error("Failed to update favorites.");
    }
  };

  const handleUpdateEvent = async (id, updatedData) => {
    let url = getApiUrl(type, id);
    if (type === "workshop") {
      url = `http://localhost:3000/api/professor/workshops/${id}`;
    }
    if (!url) return console.error("Invalid type for update.");

    try {
      const token = localStorage.getItem("token");

      if (type === "bazaar" || type === "workshop") {
        await axios.put(url, updatedData, {
          headers: { Authorization: `Bearer ${token}` },
        });
      } else {
        await axios.patch(url, updatedData, {
          headers: { Authorization: `Bearer ${token}` },
        });
      }

      // After a successful update, refetch the event data to show the changes
      const updatedEventResponse = await axios.get(url, { headers: { Authorization: `Bearer ${token}` } });
      setEvent(updatedEventResponse.data.data);
      toast.success("Event updated successfully!");
      setIsEditModalOpen(false);
    } catch {
      toast.error("Failed to update event.");
    }
  };
  

  const handleDelete = () => {
    const doDelete = async () => {
      // 2. Use the correct API endpoint
      let deleteUrl = user.role === "events_office" || user.role === "admin"
          ? `http://localhost:3000/api/events-office/events/${event._id}`
          : getApiUrl(type, event._id);

      if (type === "workshop" && user.role === "professor") {
        deleteUrl = `http://localhost:3000/api/professor/workshops/${event._id}`;
      }

      try {
        // 3. Send the delete request
        await axios.delete(deleteUrl, {
          headers: { Authorization: `Bearer ${token}` },
        });

        toast.success("Event deleted successfully.");
        navigate('/events'); // 4. Navigate away after successful deletion
      } catch (error) {
        console.error("Error deleting event:", error);
        toast.error(error.response?.data?.message || "Failed to delete event.");
      }
    };

    openConfirmModal(
      "Delete Event",
      `Are you sure you want to delete "${event.title}"? This action cannot be undone.`,
      doDelete,
      "danger",
      "Delete",
      "Cancel"
    );
  };

  

  const handleArchive = () => {
    const doArchive = async () => {
      try {
        const token = localStorage.getItem("token");
        await axios.put(
          `http://localhost:3000/api/events-office/events/${event._id}/archive`,
          {},
          { headers: { Authorization: `Bearer ${token}` } }
        );
        toast.success("Event archived successfully.");
        navigate('/events'); // Navigate back to list as it is now archived
      } catch (error) {
        toast.error(error.response?.data?.message || "Could not archive event.");
      }
    };

    openConfirmModal(
      "Archive Event",
      `Are you sure you want to archive "${event.title}"?`,
      doArchive,
      "default",
      "Archive",
      "Cancel"
    );
  };

  const handleExportRegistrations = async () => {
    const token = localStorage.getItem("token");
    try {
      const response = await axios.get(`http://localhost:3000/api/events-office/events/${event._id}/registrations/export`, {
        headers: { Authorization: `Bearer ${token}` },
        responseType: 'blob',
      });

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;

      const safeTitle = event.title.replace(/[^a-z0-9]/gi, '_').toLowerCase();
      link.setAttribute('download', `registrations_${safeTitle}.xlsx`);

      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success("Registrations exported successfully!");
    } catch (err) {
      toast.error(err.response?.data?.message || 'No registrations found for this event.');
    }
  };

  const handleRegisterSubmit = async (formData) => {
    const token = localStorage.getItem("token");
    
    try {
      let paymentIntentId = null;

      if (formData.paymentMethod === "card" && event.price > 0) {
        const { data: intent } = await axios.post(
          "http://localhost:3000/api/users/events/create-payment-intent",
          { eventId: event._id },
          { headers: { Authorization: `Bearer ${token}` } }
        );

        if (!stripe || !elements) {
          toast.error("Stripe has not loaded yet. Please try again in a moment.");
          return;
        }

        const cardElement = elements.getElement(CardElement);
        const { error, paymentIntent } = await stripe.confirmCardPayment(
          intent.clientSecret,
          { payment_method: { card: cardElement } }
        );

        if (error) throw new Error(error.message);
        paymentIntentId = paymentIntent.id;
      }

      const finalPayload = {
        ...formData,
        eventId: event._id,
        paymentIntentId,
      };

      const res = await axios.post(
        "http://localhost:3000/api/users/events/register",
        finalPayload,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      toast.success(res.data.message || "Registration successful!");
      setIsRegisterModalOpen(false);
      // Manually trigger a wallet balance update if applicable
      window.dispatchEvent(new CustomEvent("walletUpdate"));
      // Refetch event data to show updated spots remaining
      const url = getApiUrl(type, id);
      const response = await axios.get(url, { headers: { Authorization: `Bearer ${token}` } });
      setEvent(response.data.data);
    } catch (err) {
      toast.error(err.response?.data?.message || "Registration failed.");
    }
  };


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
  const canDelete = user.role === 'admin' || user.role === 'events_office';
  const canEdit = user.role === 'events_office';

  const isEditable =
    eventStatus === "upcoming" &&
    !(event.type === "workshop") &&
    !(event.type === "booth");

  // Logic adapted from EventCard.jsx for consistency
  const isUserRoleAllowedForRegistration =
    !event.allowedRoles ||
    event.allowedRoles.length === 0 ||
    event.allowedRoles.includes(user.role);

  const canRegister =
    ["student", "staff", "ta", "professor"].includes(user.role) &&
    ["trip", "workshop"].includes(type) &&
    eventStatus === "upcoming" &&
    isUserRoleAllowedForRegistration;
  const registrationDisabled = !canRegister;
  const registrationTooltip = !isUserRoleAllowedForRegistration ? "This event is not available for your role." : eventStatus !== 'upcoming' ? "Registration is only open for upcoming events." : !["trip", "workshop"].includes(type) ? "Registration is not available for this event type." : "";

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
                {["student", "staff", "ta", "professor"].includes(user.role) && (
                  <button
                    className={`event-favorite-btn ${isFavorite ? "favorited" : ""}`}
                    onClick={handleToggleFavorite}
                    title={isFavorite ? "Remove from favorites" : "Add to favorites"}
                  >
                    {isFavorite ? "★" : "☆"}
                  </button>
                )}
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
              <div className="event-detail-actions">
                {/* The share button should be visible to all logged-in users */}
                {[
                  "student",
                  "staff",
                  "ta",
                  "professor",
                  "events_office",
                  "admin",
                ].includes(user.role) && (
                  <button
                    className="action-btn share-btn"
                    onClick={() => setIsShareModalOpen(true)}
                  >
                    <ShareNetwork size={18} />
                    Share
                  </button>
                )}
                <button
                  className="action-btn register-btn"
                  onClick={() => setIsRegisterModalOpen(true)}
                  disabled={registrationDisabled}
                  title={registrationTooltip}
                >
                  <Ticket size={18} />Register
                </button>
                
                {user.role === "events_office" && eventStatus === "passed" && !event.isArchived && (
                  <button
                    className="action-btn archive-btn"
                    onClick={handleArchive}
                  >
                    <ArchiveBox size={18} /> Archive
                  </button>
                )}
                {user.role === "events_office" && event.type !== "conference" && (
                  <button
                    className="action-btn export-btn"
                    onClick={handleExportRegistrations}
                  >
                    <DownloadSimple size={18} /> Export
                  </button>
                )}
                {canEdit && (
                  <button
                    className="action-btn edit-btn"
                    onClick={() => setIsEditModalOpen(true)}
                    disabled={!isEditable}
                  >
                    <Pencil size={18} /> Edit
                  </button>
                )}
                {canDelete && (
                  <button
                    className="action-btn delete-btn"
                    onClick={handleDelete}
                  >
                    <Trash size={18} /> Delete
                  </button>
                )}
              </div>
            </div>

            {event.description && (
              <div className="event-detail-section">
                <h2 className="section-title">About This Event</h2>
                <p className="event-description">{event.description}</p>
              </div>
            )}

            <div className="event-detail-section">
              <h2 className="section-title">Event Details</h2>
              <div className="event-info-groups">
                
                {/* Group 1: Schedule & Location */}
                <div className="info-group">
                  <h3 className="group-title"><Calendar size={20} /> Schedule & Location</h3>
                  <div className="group-content">
                    {event.startDate && (
                      <div className="info-item">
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
                        <div className="info-content">
                          <span className="info-label">Location</span>
                          <span className="info-value">
                            {event.location.campus || event.location.city}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Group 2: Registration & Capacity */}
                <div className="info-group">
                  <h3 className="group-title"><CurrencyDollar size={20} /> Registration</h3>
                  <div className="group-content">
                    <div className="info-item">
                      <div className="info-content">
                        <span className="info-label">Price</span>
                        <span className="info-value">
                          {event.price
                            ? `${event.price} ${event.currency || "EGP"}`
                            : "Free"}
                        </span>
                      </div>
                    </div>
                    {event.capacity && (
                      <div className="info-item">
                        <div className="info-content">
                          <span className="info-label">Capacity</span>
                          <span className="info-value">{event.capacity} People</span>
                        </div>
                      </div>
                    )}
                    {event.spotsRemaining !== undefined && (
                      <div className="info-item">
                        <div className="info-content">
                          <span className="info-label">Spots Remaining</span>
                          <span className="info-value">{event.spotsRemaining}</span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Group 3: General Info */}
                <div className="info-group">
                  <h3 className="group-title"><Info size={20} /> General Info</h3>
                  <div className="group-content">
                    {event.category && (
                      <div className="info-item">
                        <div className="info-content">
                          <span className="info-label">Category</span>
                          <span className="info-value">{event.category}</span>
                        </div>
                      </div>
                    )}
                    {((type === "workshop" && event.organizer) || event.organizerType) && (
                      <div className="info-item">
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
                        <div className="info-content">
                          <span className="info-label">Accessible To</span>
                          <span className="info-value">
                            {event.allowedRoles.map(capitalize).join(", ")}
                          </span>
                        </div>
                      </div>
                    )}
                    <div className="info-item">
                      <div className="info-content">
                        <span className="info-label">Status</span>
                        <span className="info-value">{capitalize(event.status || "N/A")}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Group 4: Links (Conditional) */}
                {type === "conference" && event.meta?.link && (
                  <div className="info-group">
                    <h3 className="group-title"><LinkIcon size={20} /> Links</h3>
                    <div className="group-content">
                      <div className="info-item">
                        <div className="info-content">
                          <span className="info-label">Conference Website</span>
                          <a
                            href={event.meta.link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="info-value conference-link"
                            style={{ marginTop: '0.5rem' }}
                          >
                            Join Conference
                          </a>
                        </div>
                      </div>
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

      {isRegisterModalOpen && (
        <RegistrationModal
          event={event}
          isOpen={isRegisterModalOpen}
          onClose={() => setIsRegisterModalOpen(false)}
          onSubmit={handleRegisterSubmit}
        >
          <EventRegistration
            eventId={event._id}
            price={event.price}
            user={user}
          />
        </RegistrationModal>
      )}

      {isShareModalOpen && (
        <ShareEventModal
          isOpen={isShareModalOpen}
          onClose={() => setIsShareModalOpen(false)}
          event={event}
        />
      )}
      {isEditModalOpen && (
        <EditEventModal
          event={event}
          isOpen={isEditModalOpen}
          onClose={() => setIsEditModalOpen(false)}
          onSave={handleUpdateEvent}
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

export default EventDetailPage;
