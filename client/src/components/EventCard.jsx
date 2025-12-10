import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { useStripe, useElements, CardElement } from "@stripe/react-stripe-js";
import { Link } from "react-router-dom";
import "./EventCard.css";
import "./EventCardLink.css";
import { toast } from "react-toastify";
import EditEventModal from "./EditEventModal";
import ConfirmModal from "./ConfirmModal";
import RegistrationModal from "./RegistrationModal";
import EventRegistration from "../Pages/Event/EventRegistration";
import ViewCommentsModal from "./ViewCommentsModal";
import ViewRatingsModal from "./ViewRatingsModal";
import ShareEventModal from "./ShareEventModal"; // Import the new modal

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

// UPDATED: CardWrapper now always returns a Link, ensuring clickability
const CardWrapper = ({ isArchivedView, event, children, type }) => {
  return (
    <Link to={`/events/${type}/${event._id}`} className="event-card-link">
      {children}
    </Link>
  );
};

const EventCard = ({
  event,
  userRole,
  onDelete,
  onUpdate,
  onUnfavorite,
  onExport,
  isInitiallyFavorite = false,
  isArchivedView = false,
  onRequestDelete,
  onRequestArchive,
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isRegisterModalOpen, setIsRegisterModalOpen] = useState(false);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false); // State for the share modal
  const [vendorDetails, setVendorDetails] = useState([]);
  const [loadingVendors, setLoadingVendors] = useState(false);

  // Favorites + Reviews
  const [showCommentsModal, setShowCommentsModal] = useState(false);
  const [showRatingsModal, setShowRatingsModal] = useState(false);
  const [comments, setComments] = useState([]);
  const [ratings, setRatings] = useState([]);
  const [isFavorite, setIsFavorite] = useState(isInitiallyFavorite);

  // Confirm modal state for local actions (e.g., delete comment)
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

  const user = JSON.parse(localStorage.getItem("user")) || {};

  const stripe = useStripe();
  const elements = useElements();
  const navigate = useNavigate();

  const type = event.type === "court_reservation" ? "booth" : event.type;
  const color = EVENT_TYPE_COLORS[type] || EVENT_TYPE_COLORS.other;

  const getEventStatus = (startDate, endDate) => {
    const now = new Date();
    const s = new Date(startDate);
    const e = new Date(endDate);
    if (now > e) return "passed";
    if (now < s) return "upcoming";
    return "ongoing";
  };

  const eventStatus = getEventStatus(event.startDate, event.endDate);

  const isEditable =
    eventStatus === "upcoming" &&
    !(event.type === "workshop") &&
    !(event.type === "booth");

  useEffect(() => {
    const anyOpen = isModalOpen || isEditModalOpen || isRegisterModalOpen || isShareModalOpen;
    document.body.style.overflow = anyOpen ? "hidden" : "auto";
    return () => (document.body.style.overflow = "auto");
  }, [isModalOpen, isEditModalOpen, isRegisterModalOpen, isShareModalOpen]);

  useEffect(() => {
    const fetchVendors = async () => {
      if (isModalOpen && (type === "bazaar" || type === "booth") && event.vendors?.length) {
        setLoadingVendors(true);
        try {
          const token = localStorage.getItem("token");
          const responses = await Promise.all(
            event.vendors.map((id) =>
              axios.get(`http://localhost:3000/api/users/${id}`, {
                headers: { Authorization: `Bearer ${token}` },
              })
            )
          );
          setVendorDetails(responses.map((res) => res.data));
        } catch {
          toast.error("Failed to load vendor information");
        } finally {
          setLoadingVendors(false);
        }
      }
    };

    fetchVendors();
  }, [isModalOpen, type, event.vendors]);

  // -------------------------------------------------------------------
  // API HELPERS
  // -------------------------------------------------------------------
  const getApiUrl = (type, id) => {
    switch (type) {
      case "trip":
        return `http://localhost:3000/api/trips/${id}`;
      case "bazaar":
        return `http://localhost:3000/api/bazaar/${id}`;
      case "conference":
        return `http://localhost:3000/api/events-office/conference/${id}`;
      case "workshop":
        return `http://localhost:3000/api/professor/workshops/${id}`;
      default:
        return null;
    }
  };

  // -------------------------------------------------------------------
  // DELETE
  // -------------------------------------------------------------------
  const handleDelete = async () => {
    // Local deletion function
    const doDelete = async () => {

    let deleteUrl =
      userRole === "events_office" || userRole === "admin"
        ? `http://localhost:3000/api/events-office/events/${event._id}`
        : getApiUrl(type, event._id);

    if (!deleteUrl) {
      console.error(`Deletion for event type "${type}" is not configured.`);
      return;
    }

    try {
      const token = localStorage.getItem("token");
      const response = await axios.delete(deleteUrl, {
        headers: { Authorization: `Bearer ${token}` },
      });

      toast.success(response.data?.message || "Event deleted successfully.");
      onDelete(event._id);
      setIsModalOpen(false);
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to delete event.");
    }
    };

    // If a parent wants to take responsibility for confirmation show, call them
    if (onRequestDelete) {
      onRequestDelete(event, doDelete);
      return;
    }

    if (!window.confirm("Are you sure you want to delete this event?")) return;
    await doDelete();
  };

  // -------------------------------------------------------------------
  // ARCHIVE
  // -------------------------------------------------------------------
  const handleArchive = async () => {
    const doArchive = async () => {

    try {
      const token = localStorage.getItem("token");
      await axios.put(
        `http://localhost:3000/api/events-office/events/${event._id}/archive`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );

      toast.success("Event archived.");
      onDelete?.(event._id);
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not archive event.");
    }
    };

    if (onRequestArchive) {
      onRequestArchive(event, doArchive);
      return;
    }

    if (!window.confirm("Archive this event?")) return;
    await doArchive();
  };

  // -------------------------------------------------------------------
  // FAVORITES
  // -------------------------------------------------------------------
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
        onUnfavorite?.(event._id);
      }
    } catch (e) {
      setIsFavorite(previous);
      toast.error("Failed to update favorites.");
    }
  };

  // -------------------------------------------------------------------
  // EDIT
  // -------------------------------------------------------------------
  const handleUpdateEvent = async (id, updatedData) => {
    const url = getApiUrl(type, id);
    if (!url) return console.error("Invalid type for update.");

    try {
      const token = localStorage.getItem("token");
      const response =
        type === "bazaar" || type === "workshop"
          ? await axios.put(url, updatedData, {
              headers: { Authorization: `Bearer ${token}` },
            })
          : await axios.patch(url, updatedData, {
              headers: { Authorization: `Bearer ${token}` },
            });

      onUpdate(response.data.data);
      setIsEditModalOpen(false);
    } catch {
      toast.error("Failed to update event.");
    }
  };

  // -------------------------------------------------------------------
  // REGISTER + STRIPE PAYMENT
  // -------------------------------------------------------------------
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
      window.dispatchEvent(new CustomEvent("walletUpdate"));
      onUpdate(); // Refresh the event list
    } catch (err) {
      toast.error(err.response?.data?.message || "Registration failed.");
    }
  };

  // -------------------------------------------------------------------
  // COMMENTS / RATINGS
  // -------------------------------------------------------------------
  const fetchComments = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await axios.get(
        `http://localhost:3000/api/comments/event/${event._id}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setComments(res.data);
      setShowCommentsModal(true);
    } catch {
      toast.error("Failed to load comments.");
    }
  };

  const fetchRatings = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await axios.get(
        `http://localhost:3000/api/users/events/${event._id}/ratings`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setRatings(res.data);
      setShowRatingsModal(true);
    } catch {
      toast.error("Failed to load ratings.");
    }
  };

  const handleDeleteComment = async (commentId) => {
    const doDelete = async () => {
      try {
        const token = localStorage.getItem("token");
        await axios.delete(`http://localhost:3000/api/comments/${commentId}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setComments((prev) => prev.filter((c) => c._id !== commentId));
        toast.success("Comment deleted.");
      } catch {
        toast.error("Failed to delete comment.");
      }
    };

    // If the parent supplied a confirm handler use it, otherwise use local confirm modal
    openConfirmModal('Delete Comment', 'Are you sure you want to delete this comment? This action cannot be undone.', doDelete, 'danger', 'Delete', 'Cancel');
  };

  const isUserRoleAllowed =
    !event.allowedRoles ||
    event.allowedRoles.length === 0 ||
    event.allowedRoles.includes(userRole);

  const canRegister =
    ["student", "staff", "ta", "professor"].includes(userRole) &&
    ["trip", "workshop"].includes(type) &&
    eventStatus === "upcoming" &&
    isUserRoleAllowed;

  const details = [
    { label: "Title", value: event.title },
    { label: "Type", value: capitalize(type) },
    { label: "Category", value: event.category },
    { label: "Start", value: event.startDate && new Date(event.startDate).toLocaleString() },
    { label: "End", value: event.endDate && new Date(event.endDate).toLocaleString() },
    { label: "Location", value: event.location?.campus || event.location?.city },
    { label: "Capacity", value: event.capacity },
    { label: "Spots Remaining", value: event.spotsRemaining },
    { label: "Price", value: event.price ? `${event.price} ${event.currency || "EGP"}` : "Free" },
    {
      label: "Organizer",
      value:
        type === "workshop" && event.organizer
          ? `${event.organizer.firstName} ${event.organizer.lastName}`
          : event.organizerType,
    },
    { label: "Status", value: capitalize(event.status) },
    {
      label: "Available For",
      value:
        event.allowedRoles?.length > 0
          ? event.allowedRoles.map(capitalize).join(", ")
          : "All GUC Members",
    },
    {
      label: "Registration Deadline",
      value:
        event.meta?.registrationDeadline &&
        new Date(event.meta.registrationDeadline).toLocaleString(),
    },
  ].filter((d) => d.value);

  const summaryDetails = details.filter((d) =>
    ["Start", "Location", "Price"].includes(d.label)
  );

  const handleButtonClick = (e, action) => {
    e.preventDefault();
    e.stopPropagation();
    action();
  };

  return (
    <>
      <CardWrapper isArchivedView={isArchivedView} event={event} type={type}>
        <div className="event-card" style={{ borderTopColor: color }}>
          <div className="event-card-header">
            <h3 className="event-title">{event.title}</h3>
            {["student", "staff", "ta", "professor"].includes(userRole) && (
              <button
                className={`event-favorite-btn ${isFavorite ? "favorited" : ""}`}
                onClick={(e) => handleButtonClick(e, handleToggleFavorite)}
              >
                {isFavorite ? "★" : "☆"}
              </button>
            )}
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
            
            <p className="event-description">{event.description}</p>

            <div className="event-details">
              {summaryDetails.map((d) => (
                <div key={d.label} className="event-detail-item">
                  <span className="event-detail-label">{d.label}:</span>
                  <span className="event-detail-value">{d.value}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="event-card-footer">
            <div className="event-actions">
              {userRole === "events_office" && (
                <button
                  className="btn-edit"
                  onClick={(e) => handleButtonClick(e, () => setIsEditModalOpen(true))}
                  disabled={!isEditable}
                >
                  Edit
                </button>
              )}

              {(userRole === "admin" || userRole === "events_office") && (
                <button
                  className="btn-delete"
                  onClick={(e) => handleButtonClick(e, handleDelete)}
                >
                  Delete
                </button>
              )}

              {userRole === "events_office" &&
                eventStatus === "passed" &&
                !isArchivedView && (
                  <button
                    className="btn-archive"
                    onClick={(e) => handleButtonClick(e, handleArchive)}
                  >
                    Archive
                  </button>
                )}

              {userRole === "events_office" &&
                event.type !== "conference" &&
                onExport && (
                  <button
                    className="btn-export"
                    onClick={(e) => handleButtonClick(e, () => onExport(event._id, event.title))}
                  >
                    Export
                  </button>
                )}

              {canRegister && (
                <button
                  className="btn-register"
                  onClick={(e) => handleButtonClick(e, () => setIsRegisterModalOpen(true))}
                >
                  Register
                </button>
              )}

              

              {["student", "staff", "ta", "professor","events_office","admin"].includes(userRole) && (
                <button
                  className="btn-share"
                  onClick={(e) =>
                    handleButtonClick(e, () => setIsShareModalOpen(true))
                  }
                >
                  Share
                </button>
              )}
            </div>
          </div>
        </div>
      </CardWrapper>

      {/* Modals */}
      {isEditModalOpen && (
        <EditEventModal
          event={event}
          isOpen={isEditModalOpen}
          onClose={() => setIsEditModalOpen(false)}
          onSave={handleUpdateEvent}
        />
      )}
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

      {showCommentsModal && (
        <ViewCommentsModal
          comments={comments}
          onClose={() => setShowCommentsModal(false)}
          onDelete={handleDeleteComment}
          canDelete={userRole === "admin" || userRole === "events_office"}
        />
      )}

      {showRatingsModal && (
        <ViewRatingsModal
          ratings={ratings}
          onClose={() => setShowRatingsModal(false)}
        />
      )}

          {/* Confirm Modal for actions within the card (comments) */}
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
    </>
  );
};

export default EventCard;