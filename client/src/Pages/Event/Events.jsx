import React, { useEffect, useState } from 'react';
import axios from 'axios';
import Header from '../../components/Header';
import EventCard from '../../components/EventCard';
import './Events.css';

const Events = () => {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const user = JSON.parse(localStorage.getItem("user")) || {};

  useEffect(() => {
    const fetchEvents = async () => {
      try {
        const token = localStorage.getItem("token");
        const headers = {
          Authorization: `Bearer ${token}`,
        };
        const [trips, bazaars, conferences] = await Promise.all([
          axios.get('http://localhost:3000/api/trips', { headers }),
          axios.get('http://localhost:3000/api/bazaar', { headers }),
          axios.get('http://localhost:3000/api/events-office/conference', { headers })
        ]);

        const allEvents = [
          ...(trips.data.data || []).map(event => ({ ...event, type: 'trip' })),
          ...(bazaars.data || []).map(event => ({ ...event, type: 'bazaar' })),
          ...(conferences.data.Conference || []).map(event => ({ ...event, type: 'conference' }))
        ].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

        setEvents(allEvents);
        setLoading(false);
      } catch (err) {
        setError('Failed to fetch events. Please try again later.');
        console.error(err);
        setLoading(false);
      }
    };

    fetchEvents();
  }, []);

  const handleEventDelete = (deletedEventId) => {
    setEvents(events.filter(event => event._id !== deletedEventId));
  };

  if (loading) {
    return (
      <div className="events-container">
        <Header />
        <div className="events-loading">Loading events...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="events-container">
        <Header />
        <div className="events-error">{error}</div>
      </div>
    );
  }

  return (
    <div className="events-container">
      <Header />
      <div className="events-content">
        <h1 className="events-title">Campus Events</h1>
        <div className="events-grid">
          {events.length === 0 ? (
            <div className="events-empty">No events available at the moment.</div>
          ) : (
            events.map((event) => (
              <EventCard 
                key={event._id} 
                event={event}
                userRole={user.role}
                onDelete={handleEventDelete}
              />
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default Events;