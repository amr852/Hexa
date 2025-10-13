import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import './EventCard.css';
import { toast } from 'react-toastify';
import EditEventModal from './EditEventModal'; // Import the modal

const EVENT_TYPE_COLORS = {
  workshop: '#e74c3c',      // Red
  trip: '#2980b9',          // Blue
  bazaar: '#27ae60',        // Green
  conference: '#8e44ad',    // Purple
  booth: '#f39c12',         // Orange
  other: '#7f8c8d'          // Gray fallback
};

const capitalize = (str) => str ? str.charAt(0).toUpperCase() + str.slice(1) : '';

const EventCard = ({ event, userRole, onDelete, onUpdate }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false); // State for edit modal
  const user = JSON.parse(localStorage.getItem("user")) || {};
  const navigate = useNavigate();

  const type = event.type === 'court_reservation' ? 'booth' : event.type;
  const color = EVENT_TYPE_COLORS[type] || EVENT_TYPE_COLORS.other;

  const getEventStatus = (startDate, endDate) => {
    const now = new Date();
    const start = new Date(startDate);
    const end = new Date(endDate);

    if (now > end) {
      return 'passed';
    } else if (now < start) {
      return 'upcoming';
    } else {
      return 'ongoing';
    }
  };

  const eventStatus = getEventStatus(event.startDate, event.endDate);
  const isEditable = eventStatus === 'upcoming';

  const getApiUrl = (type, id) => {
    switch (type) {
      case 'trip':
        return `http://localhost:3000/api/trips/${id}`;
      case 'bazaar':
        return `http://localhost:3000/api/bazaar/${id}`;
      case 'conference':
        return `http://localhost:3000/api/events-office/conference/${id}`;
      case 'workshop':
        return `http://localhost:3000/api/professor/workshops/${id}`;
      default:
        return null;
    }
  };

  const handleDelete = async () => {
    if (window.confirm('Are you sure you want to delete this event?')) {
      let deleteUrl = '';

      // The Events Office and Admins should use the generic, powerful delete endpoint.
      if (userRole === 'events_office' || userRole === 'admin') {
        deleteUrl = `http://localhost:3000/api/events-office/events/${event._id}`;
      } else {
        // Fallback to the old method for other roles if necessary.
        deleteUrl = getApiUrl(type, event._id);
      }

      if (!deleteUrl) {
        console.error(`Deletion for event type "${type}" is not configured for your role.`);
        return;
      }

      try {
        const token = localStorage.getItem("token");
        await axios.delete(deleteUrl, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
        onDelete(event._id);
        setIsModalOpen(false);
      } catch (error) {
        console.error('Failed to delete event', error);
      }
    }
  };

  const handleEdit = () => {
    setIsEditModalOpen(true);
  };

  const handleUpdate = async (id, updatedData) => {
    const url = getApiUrl(type, id);
    if (!url) {
      console.error('Invalid event type for update');
      return;
    }

    try {
      const token = localStorage.getItem("token");
      let response;
      if (type === 'bazaar' || type === 'workshop') {
        response = await axios.put(url, updatedData, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
      } else {
        response = await axios.patch(url, updatedData, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
      }
      onUpdate(response.data.data);
      setIsEditModalOpen(false);
    } catch (error) {
      console.error('Failed to update event', error);
    }
  };

  const handleRegister = async () => {
    if (!window.confirm(`Are you sure you want to register for "${event.title}"?`)) {
      return;
    }

    try {
      const token = localStorage.getItem("token");
      const payload = {
        eventId: event._id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        gucId: user.gucId,
      };

      const res = await axios.post(
        "http://localhost:3000/api/users/events/register",
        payload,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      toast.success(res.data.message || "Registration successful!");
    } catch (error) {
      console.error("Registration failed:", error);
      toast.error(error.response?.data?.message || "Registration failed. Please try again.");
    }
  };

  const canRegister =
    ['student', 'staff', 'ta', 'professor'].includes(userRole) &&
    ['trip', 'workshop'].includes(type) &&
    eventStatus === 'upcoming';

  const details = [
    { label: 'Title', value: event.title },
    { label: 'Type', value: capitalize(type) },
    { label: 'Category', value: event.category },
    { label: 'Start', value: event.startDate && new Date(event.startDate).toLocaleString() },
    { label: 'End', value: event.endDate && new Date(event.endDate).toLocaleString() },
    { label: 'Location', value: event.location?.campus || event.location?.city },
    { label: 'Capacity', value: event.capacity },
    { label: 'Spots Remaining', value: event.spotsRemaining },
    { label: 'Price', value: event.price ? `${event.price} ${event.currency || 'EGP'}` : 'Free' },
    { label: 'Organizer', value: type === 'workshop' && event.organizer ? `${event.organizer.firstName} ${event.organizer.lastName}` : event.organizerType },
    { label: 'Status', value: capitalize(event.status) },
  ].filter(d => d.value);

  const summaryDetails = details.filter(d =>
    ['Start', 'Location', 'Price'].includes(d.label)
  );

  return (
    <>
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
          {summaryDetails.map(d => (
            <div key={d.label} className="event-detail">
              <span className="event-detail-label">{d.label}:</span>
              <span className="event-detail-value">{d.value}</span>
            </div>
          ))}
        </div>
        <div className="event-footer">
          <div className="event-actions-left">
            {(userRole === 'admin' || userRole === 'events_office') && (
              <>
                <button className="event-edit-btn" onClick={handleEdit} disabled={!isEditable}>Edit</button>
                <button className="event-delete-btn" onClick={handleDelete}>Delete</button>
              </>
            )}
            {canRegister && (
              <button className="event-register-btn" onClick={handleRegister}>Register</button>
            )}
          </div>
  <button
    className="event-expand-btn"
    onClick={() => {
      if (type === 'conference') {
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

      {isModalOpen && (
        <div className="event-modal-overlay active" onClick={() => setIsModalOpen(false)}>
          <div className="event-modal" onClick={(e) => e.stopPropagation()}>
            <div className="event-modal-header">
              <h3 className="event-modal-title">{event.title}</h3>
              <button className="event-modal-close-btn" onClick={() => setIsModalOpen(false)}>
                &times;
              </button>
            </div>
            <div className="event-modal-body">
              {details.map(d => (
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
            </div>
          </div>
        </div>
      )}

      <EditEventModal
        event={event}
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        onSave={handleUpdate}
      />
    </>
  );
};

export default EventCard;