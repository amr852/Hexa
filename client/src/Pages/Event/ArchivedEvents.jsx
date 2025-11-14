import React, { useEffect, useState, useCallback } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import Header from '../../components/Header';
import EventCard from '../../components/EventCard';
import './Events.css'; // Reusing styles

const ArchivedEvents = () => {
  const navigate = useNavigate();
  const [archivedEvents, setArchivedEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const user = JSON.parse(localStorage.getItem("user")) || {};

  const fetchArchivedEvents = useCallback(async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem("token");
      const res = await axios.get('http://localhost:3000/api/events-office/events/archived', {
        headers: { Authorization: `Bearer ${token}` },
      });
      setArchivedEvents(res.data.events || []);
    } catch (err) {
      setError('Failed to fetch archived events.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchArchivedEvents();
  }, [fetchArchivedEvents]);

  if (loading) {
    return (
      <div className="events-container">
        <Header />
        <div className="events-loading"><strong>Loading Archived Events...</strong></div>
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
        <button className="events-back-button" onClick={() => navigate(-1)}>← Back</button>
        <h1 className="events-title">Archived Events</h1>
        <div className="events-grid">
          {archivedEvents.length === 0 ? (
            <div className="events-empty">No archived events found.</div>
          ) : (
            archivedEvents.map((event) => (
              <EventCard 
                key={event._id} 
                event={event} 
                userRole={user.role} 
                isArchivedView={true} 
              />
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default ArchivedEvents;