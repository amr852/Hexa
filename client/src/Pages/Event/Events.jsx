import React, { useEffect, useState, useCallback } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import Header from '../../components/Header';
import EventCard from '../../components/EventCard';
import './Events.css';

const Events = () => {
  const navigate = useNavigate();
  const [events, setEvents] = useState([]);
  const [filteredEvents, setFilteredEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [query, setQuery] = useState('');
  const [type, setType] = useState('');
  const [location, setLocation] = useState('');
  const [date, setDate] = useState('');
  const [sortOrder, setSortOrder] = useState('newest');
  const user = JSON.parse(localStorage.getItem("user")) || {};

  const fetchEvents = useCallback(async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem("token");
      const headers = {
        Authorization: `Bearer ${token}`,
      };
      const [trips, bazaars, conferences, workshops, booths] = await Promise.all([
        axios.get('http://localhost:3000/api/trips', { headers }),
        axios.get('http://localhost:3000/api/bazaar', { headers }),
        axios.get('http://localhost:3000/api/events-office/conference', { headers }),
        axios.get('http://localhost:3000/api/events-office/workshops', { headers }),
        axios.get('http://localhost:3000/api/events-office/booths', { headers })
      ]);

      const allEvents = [
        ...(trips.data.data || []).map(event => ({ ...event, type: 'trip' })),
        ...(bazaars.data || []).map(event => ({ ...event, type: 'bazaar' })),
        ...(conferences.data.Conference || []).map(event => ({ ...event, type: 'conference' })),
        ...(workshops.data.data || [])
          .filter(event => event.status === 'approved') // Only show approved workshops
          .map(event => ({ ...event, type: 'workshop' })),
        ...(booths.data.data || []).map(event => ({ ...event, type: 'booth' }))
      ];

      setEvents(allEvents);
    } catch (err) {
      setError('Failed to fetch events. Please try again later.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);

  useEffect(() => {
    const filtered = events.filter(event => {
      const lowerCaseQuery = query.toLowerCase();
      const lowerCaseLocation = location.toLowerCase();

      const matchesTitle = event.title?.toLowerCase().includes(lowerCaseQuery);

      let matchesOrganizer = false;
      if (event.type === 'workshop' && event.organizer) {
        const fullName = `${event.organizer.firstName} ${event.organizer.lastName}`.toLowerCase();
        matchesOrganizer = fullName.includes(lowerCaseQuery);
      }

      const matchesQuery = matchesTitle || matchesOrganizer;
      const matchesType = type ? event.type === type : true;
      const matchesLocation = location ? 
    (event.location?.campus?.toLowerCase().includes(lowerCaseLocation) || 
     event.location?.city?.toLowerCase().includes(lowerCaseLocation)) 
    : true;
      
      const matchesDate = date ? (event.startDate && event.startDate.substring(0, 10) === date) : true;

      return matchesQuery && matchesType && matchesLocation && matchesDate;
    });

    const sorted = filtered.sort((a, b) => {
        const dateA = new Date(a.startDate || a.createdAt);
        const dateB = new Date(b.startDate || b.createdAt);
        return sortOrder === 'newest' ? dateB - dateA : dateA - dateB;
    });

    setFilteredEvents(sorted);
  }, [query, type, location, date, events, sortOrder]);

  const handleEventDelete = () => {
    fetchEvents();
  };

  const handleEventUpdate = () => {
    fetchEvents();
  };

  const handleBackNavigation = () => {
    // Navigate to the appropriate dashboard based on user role for a more reliable UX
    switch (user.role) {
      case 'admin':
        navigate('/admin');
        break;
      case 'events_office':
        navigate('/eventsofficedashboard');
        break;
      case 'professor':
        navigate('/professor-dashboard');
        break;
      case 'student':
        navigate('/student-dashboard');
        break;
      case 'vendor':
        navigate('/vendor-dashboard');
        break;
      case 'ta':
        navigate('/ta-dashboard');
        break;
      case 'staff':
        navigate('/staff-dashboard');
        break;
      default:
        // Fallback for other roles or if history is preferred
        navigate(-1);
    }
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
        {/* Back Button */}
        <button 
          className="events-back-button" 
          onClick={handleBackNavigation}
          aria-label="Go back"
        >
          ← Back
        </button>

        <h1 className="events-title">Campus Events</h1>

        {/* Search Bar */}
        <div className="events-search-bar">
          <input
            type="text"
            placeholder="Search by name or professor..."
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
            <option value="workshop">Workshop</option>
            <option value="booth">Booth</option>
          </select>
          <input
            type="text"
            placeholder="Search by location..."
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            className="events-search-input"
          />
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="events-search-input"
          />
          <button 
            onClick={() => setSortOrder(sortOrder === 'newest' ? 'oldest' : 'newest')}
            className="events-sort-button"
          >
            Sort by date {sortOrder === 'newest' ? '↓' : '↑'}
          </button>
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
