import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom"; // <-- IMPORT createPortal
import { useNavigate } from "react-router-dom";
import axios from "axios";
import "./EventCard.css";
import { toast } from "react-toastify";
import EditEventModal from "./EditEventModal";
import RegistrationModal from "./RegistrationModal";

const EVENT_TYPE_COLORS = {
  workshop: "#e74c3c",
  trip: "#2980b9",
  bazaar: "#27ae60",
  conference: "#8e44ad",
  booth: "#f39c12",
  other: "#7f8c8d",
};

const capitalize = (str) => (str ? str.charAt(0).toUpperCase() + str.slice(1) : "");

const EventCard = ({ event, userRole, onDelete, onUpdate }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isRegisterModalOpen, setIsRegisterModalOpen] = useState(false);
  const [vendorDetails, setVendorDetails] = useState([]);
  const [loadingVendors, setLoadingVendors] = useState(false);
  const navigate = useNavigate();

  const type = event.type === "court_reservation" ? "booth" : event.type;
  const color = EVENT_TYPE_COLORS[type] || EVENT_TYPE_COLORS.other;

  const getEventStatus = (startDate, endDate) => {
    const now = new Date();
    const start = new Date(startDate);
    const end = new Date(endDate);
    if (now > end) return "passed";
    if (now < start) return "upcoming";
    return "ongoing";
  };

  const eventStatus = getEventStatus(event.startDate, event.endDate);
  const isEditable =
    eventStatus === "upcoming" && !(event.type === "workshop") && !(event.type === "booth");

  // This hook is still correct. It stops the *page* from scrolling.
  useEffect(() => {
    // Check for any modal being open
    const anyModalOpen = isModalOpen || isEditModalOpen || isRegisterModalOpen;
    if (anyModalOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "auto";
    }
    // Cleanup
    return () => {
      document.body.style.overflow = "auto";
    };
  }, [isModalOpen, isEditModalOpen, isRegisterModalOpen]); // Check all modals

  // Fetch vendor details when modal opens for bazaar/booth
  useEffect(() => {
    const fetchVendors = async () => {
      if (isModalOpen && (type === "bazaar" || type === "booth") && event.vendors?.length) {
        setLoadingVendors(true);
        try {
          const token = localStorage.getItem("token");
          const responses = await Promise.all(
            event.vendors.map((vendorId) =>
              axios.get(`http://localhost:3000/api/users/${vendorId}`, {
                headers: { Authorization: `Bearer ${token}` },
              })
            )
          );
          setVendorDetails(responses.map((res) => res.data));
        } catch (error) {
          console.error("Failed to fetch vendor details", error);
          toast.error("Failed to load vendor information");
        } finally {
          setLoadingVendors(false);
        }
      }
    };
    fetchVendors();
  }, [isModalOpen, type, event.vendors]);

  // ... (all your handler functions: getApiUrl, handleDelete, handleUpdate, handleRegisterSubmit) ...
  // ... (they are all correct, no changes needed) ...
  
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

  const handleDelete = async () => {
    if (!window.confirm("Are you sure you want to delete this event?")) return;

    let deleteUrl =
      userRole === "events_office" || userRole === "admin"
        ? `http://localhost:3000/api/events-office/events/${event._id}`
        : getApiUrl(type, event._id);

    if (!deleteUrl) {
      console.error(`Deletion for event type "${type}" is not configured for your role.`);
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
      console.error("Failed to delete event", error);
      toast.error(error.response?.data?.message || "Failed to delete event. Please try again.");
    }
  };

  const handleUpdate = async (id, updatedData) => {
    const url = getApiUrl(type, id);
    if (!url) {
      console.error("Invalid event type for update");
      return;
    }

    try {
      const token = localStorage.getItem("token");
      const response =
        type === "bazaar" || type === "workshop"
          ? await axios.put(url, updatedData, { headers: { Authorization: `Bearer ${token}` } })
          : await axios.patch(url, updatedData, { headers: { Authorization: `Bearer ${token}` } });

      onUpdate(response.data.data);
      setIsEditModalOpen(false);
    } catch (error) {
      console.error("Failed to update event", error);
      toast.error("Failed to update event");
    }
  };

  const handleRegisterSubmit = async (formData) => {
    try {
      const token = localStorage.getItem("token");
      const payload = {
        eventId: event._id,
        email: formData.email,
        firstName: formData.firstName,
        lastName: formData.lastName,
        gucId: formData.gucId,
      };

      const res = await axios.post("http://localhost:3000/api/users/events/register", payload, {
        headers: { Authorization: `Bearer ${token}` },
      });

      toast.success(res.data.message || "Registration successful!");
      setIsRegisterModalOpen(false);
    } catch (error) {
      console.error("Registration failed:", error);
      toast.error(error.response?.data?.message || "Registration failed. Please try again.");
    }
  };

  const canRegister =
    ["student", "staff", "ta", "professor"].includes(userRole) &&
    ["trip", "workshop"].includes(type) &&
    eventStatus === "upcoming";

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
      label: "Registration Deadline",
      value:
        event.meta?.registrationDeadline &&
        new Date(event.meta.registrationDeadline).toLocaleString(),
    },
  ].filter((d) => d.value);

  const summaryDetails = details.filter((d) => ["Start", "Location", "Price"].includes(d.label));

  return (
    <>
      {/* This is the card, it stays as-is */}
      <div className="event-card">
        <div className="event-card-border" style={{ backgroundColor: color }}></div>

        <div className="event-header">
          <h3 className="event-title">{event.title}</h3>
        </div>

        <div className="event-type-summary">
          <strong>{capitalize(type)}</strong>
          <span className={`event-status-tag ${eventStatus}`}>{capitalize(eventStatus)}</span>
        </div>

        <p className="event-description-summary">{event.description}</p>

        <div className="event-summary">
          {summaryDetails.map((d) => (
            <div key={d.label} className="event-detail">
              <span className="event-detail-label">{d.label}:</span>
              <span className="event-detail-value">{d.value}</span>
            </div>
          ))}
        </div>

        <div className="event-footer-fixed">
          <div className="event-actions-left">
            {userRole === "events_office" && (
              <button className="event-edit-btn" onClick={() => setIsEditModalOpen(true)} disabled={!isEditable}>
                Edit
              </button>
            )}
            {(userRole === "admin" || userRole === "events_office") && (
              <button className="event-delete-btn" onClick={handleDelete}>
                Delete
              </button>
            )}
            {canRegister && (
              <button className="event-register-btn" onClick={() => setIsRegisterModalOpen(true)}>
                Register
              </button>
            )}
          </div>

          <button
            className="event-expand-btn"
            onClick={() => {
              if (type === "conference") {
                navigate(`/conference/${event._id}`);
              } else {
                setIsModalOpen(true);
              }
            }}
          >
            More Details
          </button>
        </div>
      </div>

      {/* *** THE FIX: ***
        We wrap the modal JSX in createPortal, telling React to render it
        as a direct child of document.body, not inside the event-card.
        This makes `position: fixed` work correctly.
      */}
      {isModalOpen && createPortal(
        <div className="event-modal-overlay" onClick={() => setIsModalOpen(false)}>
          <div className="event-modal" onClick={(e) => e.stopPropagation()}>
            <div className="event-modal-header">
              <h3 className="event-modal-title">{event.title}</h3>
              <button
                className="event-modal-close-btn"
                onClick={() => setIsModalOpen(false)}
                aria-label="Close details"
              >
                &times;
              </button>
            </div>

            <div className="event-modal-body">
              {details.map((d) => (
                <div key={d.label} className="event-detail">
                  <span className="event-detail-label">{d.label}:</span>
                  <span className="event-detail-value">{d.value}</span>
                </div>
              ))}

              {event.description && (
                <div className="event-description">
                  <span className="event-detail-label">Description:</span>
                  <span className="event-detail-value">{event.description}</span>
                </div>
              )}

              {(type === "bazaar" || type === "booth") && (
                <div className="vendor-section">
                  <h4>Participating Vendors</h4>
                  {loadingVendors ? (
                    <p>Loading vendor information...</p>
                  ) : vendorDetails.length > 0 ? (
                    vendorDetails.map((vendor, idx) => (
                      <div className="vendor-card" key={idx}>
                        <div className="event-detail">
                          <span className="event-detail-label">Company:</span>
                          <span className="event-detail-value">
                            {vendor.vendorProfile?.companyName || "N/A"}
                          </span>
                        </div>
                        <div className="event-detail">
                          <span className="event-detail-label">Contact:</span>
                          <span className="event-detail-value">{vendor.email}</span>
                        </div>
                        {vendor.phone && (
                          <div className="event-detail">
                            <span className="event-detail-label">Phone:</span>
                            <span className="event-detail-value">{vendor.phone}</span>
                          </div>
                        )}
                      </div>
                    ))
                  ) : (
                    <p>No vendors registered yet.</p>
                  )}
                </div>
              )}
            </div>

            <div className="event-modal-footer">
              <button className="event-cancel-btn" onClick={() => setIsModalOpen(false)}>
                Close
              </button>
            </div>
          </div>
        </div>,
        document.body // <-- This is the destination for the portal
      )}

      {/* Apply the same fix to the other modals just in case */}
      {isEditModalOpen && createPortal(
        <EditEventModal
          event={event}
          isOpen={isEditModalOpen}
          onClose={() => setIsEditModalOpen(false)}
          onSave={handleUpdate}
        />,
        document.body
      )}

      {isRegisterModalOpen && createPortal(
        <RegistrationModal
          event={event}
          isOpen={isRegisterModalOpen}
          onClose={() => setIsRegisterModalOpen(false)}
          onSubmit={handleRegisterSubmit}
        />,
        document.body
      )}
    </>
  );
};

export default EventCard;