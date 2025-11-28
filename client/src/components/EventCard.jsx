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
import RegistrationModal from "./RegistrationModal";
import EventRegistration from "../Pages/Event/EventRegistration";
import ViewCommentsModal from "./ViewCommentsModal";
import ViewRatingsModal from "./ViewRatingsModal";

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

const CardWrapper = ({ isArchivedView, event, children, type }) => {
  if (isArchivedView) {
    return <div className="event-card-link">{children}</div>;
  }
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
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isRegisterModalOpen, setIsRegisterModalOpen] = useState(false);
  const [vendorDetails, setVendorDetails] = useState([]);
  const [loadingVendors, setLoadingVendors] = useState(false);

  // Favorites + Reviews
  const [showCommentsModal, setShowCommentsModal] = useState(false);
  const [showRatingsModal, setShowRatingsModal] = useState(false);
  const [comments, setComments] = useState([]);
  const [ratings, setRatings] = useState([]);
  const [isFavorite, setIsFavorite] = useState(isInitiallyFavorite);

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
    const anyOpen = isModalOpen || isEditModalOpen || isRegisterModalOpen;
    document.body.style.overflow = anyOpen ? "hidden" : "auto";
    return () => (document.body.style.overflow = "auto");
  }, [isModalOpen, isEditModalOpen, isRegisterModalOpen]);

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
    if (!window.confirm("Are you sure you want to delete this event?")) return;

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

  // -------------------------------------------------------------------
  // ARCHIVE
  // -------------------------------------------------------------------
  const handleArchive = async () => {
    if (!window.confirm("Archive this event?")) return;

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
    if (!window.confirm("Delete comment?")) return;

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
            </div>
          </div>
        </div>
      </CardWrapper>

      {/* Modals */}
      {isEditModalOpen && (
        <EditEventModal
          event={event}
          onClose={() => setIsEditModalOpen(false)}
          onUpdate={handleUpdateEvent}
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
    </>
  );
};

export default EventCard;