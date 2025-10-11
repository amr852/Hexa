import React, { useState } from 'react';
import axios from 'axios';
import './EventCard.css';

const EVENT_TYPE_COLORS = {
  workshop: '#e74c3c',      // Red
  trip: '#2980b9',          // Blue
  bazaar: '#27ae60',        // Green
  conference: '#8e44ad',    // Purple
  booth: '#f39c12',         // Orange
  other: '#7f8c8d'          // Gray fallback
};

const capitalize = (str) => str ? str.charAt(0).toUpperCase() + str.slice(1) : '';

const EventCard = ({ event, userRole }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);

  const type = event.type === 'court_reservation' ? 'booth' : event.type;
  const color = EVENT_TYPE_COLORS[type] || EVENT_TYPE_COLORS.other;

  const handleDelete = async () => {
    if (window.confirm('Are you sure you want to delete this event?')) {
      try {
        await axios.delete(`http://localhost:3000/api/${type}s/${event._id}`);
        // You might want to trigger a refresh of the events list here
      } catch (error) {
        console.error('Failed to delete event', error);
      }
    }
  };

  const handleEdit = () => {
    // For now, we'll just log the event data
    console.log('Editing event:', event);
    // In a real application, you would typically open a form to edit the event
  };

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
    { label: 'Organizer', value: event.organizerType },
    { label: 'Status', value: capitalize(event.status) },
  ].filter(d => d.value);

  const summaryDetails = details.filter(d =>
    ['Start', 'Location', 'Price'].includes(d.label)
  );

  return (
    <>
      <div className="event-card">
        <div className="event-header">
          <h3 className="event-title">{event.title}</h3>
          <div className="event-type-tag" style={{ backgroundColor: color }}>
            {capitalize(type)}
          </div>
        </div>
        <div className="event-summary">
          {summaryDetails.map(d => (
            <div key={d.label} className="event-detail">
              <span className="event-detail-label">{d.label}:</span>
              <span className="event-detail-value">{d.value}</span>
            </div>
          ))}
        </div>
        <div className="event-footer">
          <button className="event-expand-btn" onClick={() => setIsModalOpen(true)}>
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
            {(userRole === 'admin' || userRole === 'event-office') && (
              <div className="event-modal-footer">
                <button className="event-edit-btn" onClick={handleEdit}>Edit</button>
                <button className="event-delete-btn" onClick={handleDelete}>Delete</button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
};

export default EventCard;