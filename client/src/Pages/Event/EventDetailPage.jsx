import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import './EventDetailPage.css'; // Using dedicated styles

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
    const [event, setEvent] = useState(null);
    const [loading, setLoading] = useState(true);

    const getApiUrl = (type, id) => {
        // Use the new, standardized generic endpoint for all event types.
        return `http://localhost:3000/api/events-office/events/${id}`;
    };

    useEffect(() => {
        const fetchEvent = async () => {
            const url = getApiUrl(type, id);
            if (!url) {
                setLoading(false);
                return;
            }

            try {
                const token = localStorage.getItem("token");
                const response = await axios.get(url, {
                    headers: { Authorization: `Bearer ${token}` },
                });

                // The API now consistently returns the event in the `data` property.
                setEvent(response.data.data);
            } catch (error) {
                console.error('Error fetching event details:', error);
            } finally {
                setLoading(false);
            }
        };

        fetchEvent();
    }, [id, type]);

    if (loading) {
        return <div className="event-detail-loading">Loading...</div>;
    }

    if (!event) {
        return <div className="event-detail-error">Event not found.</div>;
    }

    const color = EVENT_TYPE_COLORS[type] || EVENT_TYPE_COLORS.other;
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
      ].filter(d => d.value);

    return (
        <div className="event-detail-container">
            <div className="event-detail-content">
                <button
                    className="event-detail-back-btn"
                    onClick={() => navigate(-1)}
                    aria-label="Go back"
                >
                    ← Back
                </button>
                <div className="event-detail-page" style={{ borderTopColor: color, margin: '2rem auto', float: 'none' }}>
                    <div className="event-detail-page__header">
                        <h1 className="event-detail-page__title">{event.title}</h1>
                    </div>
                    <div className="event-detail-page__body">
                        <p className="event-detail-page__description">{event.description}</p>
                        <div className="event-detail-page__details">
                            {details.map((d) => (
                              <div key={d.label} className="event-detail-page__detail-item">
                                <span className="event-detail-page__detail-label">{d.label}:</span>
                                <span className="event-detail-value">{d.value}</span>
                              </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default EventDetailPage;
