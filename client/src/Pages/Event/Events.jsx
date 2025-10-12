import React, { useEffect, useState, useCallback } from 'react';
import axios from 'axios';
import Header from '../../components/Header';
import EventCard from '../../components/EventCard';
import './Events.css';

const Events = () => {
  const [events, setEvents] = useState([]);
  const [filteredEvents, setFilteredEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [query, setQuery] = useState('');
  const [type, setType] = useState('');
  const user = JSON.parse(localStorage.getItem("user")) || {};

  const fetchEvents = useCallback(async () => {
    setLoading(true);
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
      // The filtering useEffect will handle setting filteredEvents
    } catch (err) {
      setError('Failed to fetch events. Please try again later.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []); // Empty dependency array means this function is created once

  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);

  // 🔍 Filter whenever user types or selects a type
  useEffect(() => {
    // This effect now correctly handles both initial load and filtering
    const filtered = events.filter(event => {
      const matchesQuery =
        event.title?.toLowerCase().includes(query.toLowerCase()) ||
        event.professor?.toLowerCase().includes(query.toLowerCase());
      const matchesType = type ? event.type === type : true;
      return matchesQuery && matchesType;
    });

    setFilteredEvents(filtered);
  }, [query, type, events]);

  const handleEventDelete = () => {
    // After a successful delete in the child component, refetch all events
    fetchEvents();
  };

  const handleEventUpdate = () => {
    // After a successful update in the child component, refetch all events
    fetchEvents();
  };

  if (loading) {
    return (
      <div className="events-container">
        <Header />
        <div className="events-loading"><strong>Loading...</strong></div>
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

        {/* 🔍 Search Bar */}
        <div className="events-search-bar">
          <input
            type="text"
            placeholder="Search by event name or professor..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="events-search-input"
          />
          <select
            value={type}
            onChange={(e) => setType(e.target.value)}
            className="events-filter-select"
          >
            <option value="">All Types</option>
            <option value="trip">Trip</option>
            <option value="bazaar">Bazaar</option>
            <option value="conference">Conference</option>
          </select>
        </div>

        <div className="events-grid">
          {filteredEvents.length === 0 ? (
            <div className="events-empty">No matching events found.</div>
          ) : (
            filteredEvents.map((event) => (
              <EventCard 
                key={event._id} 
                event={event}
                userRole={user.role}
                onDelete={handleEventDelete}
                onUpdate={handleEventUpdate}
              />
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default Events;
