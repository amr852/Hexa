import React, { useEffect, useState, useCallback } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import Header from '../../components/Header';
import EventCard from '../../components/EventCard';
import './Events.css'; // This will now point to our new dark theme CSS

const Events = () => {
  const navigate = useNavigate();
  const [events, setEvents] = useState([]);
  const [filteredEvents, setFilteredEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [query, setQuery] = useState('');
  const [favoriteIds, setFavoriteIds] = useState(new Set());
  const [type, setType] = useState('');
  const [location, setLocation] = useState('');
  const [date, setDate] = useState('');
  const [sortOrder, setSortOrder] = useState('newest');
  const user = JSON.parse(localStorage.getItem("user")) || {};
  const allowedToFavorite = ['student', 'staff', 'ta', 'professor'].includes(user?.role);

  const fetchEvents = useCallback(async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem("token");
      const headers = {
        Authorization: `Bearer ${token}`,
      };

      const mainEventPromises = [
        axios.get('http://localhost:3000/api/trips', { headers }),
        axios.get('http://localhost:3000/api/bazaar', { headers }),
        axios.get('http://localhost:3000/api/events-office/conference', { headers }),
        axios.get('http://localhost:3000/api/events-office/workshops', { headers }),
        axios.get('http://localhost:3000/api/events-office/booths', { headers }),
      ];

      let favoritesPromise = Promise.resolve({ data: { favorites: [] } });
      if (allowedToFavorite) {
        favoritesPromise = axios.get('http://localhost:3000/api/users/favorites', { headers })
          .catch(error => {
            console.warn("Failed to fetch user favorites (expected for some roles):", error.response?.data?.message || error.message);
            return { data: { favorites: [] } };
          });
      }

      const [trips, bazaars, conferences, workshops, booths, favoritesRes] = await Promise.all([
        ...mainEventPromises,
        favoritesPromise
      ]);

      const allEvents = [
        ...(trips.data.data || []).map(event => ({ ...event, type: 'trip' })),
        ...(bazaars.data || []).map(event => ({ ...event, type: 'bazaar' })),
        ...(conferences.data.Conference || []).map(event => ({ ...event, type: 'conference' })),
        ...(workshops.data.data || [])
          .filter(event => event.status === 'approved')
          .map(event => ({ ...event, type: 'workshop' })),
        ...(booths.data.data || []).map(event => ({ ...event, type: 'booth' })),
      ].filter(event => !event.isArchived)
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

      setEvents(allEvents);
      setFavoriteIds(new Set(favoritesRes.data.favorites.map(fav => fav._id)));
    } catch (err) {
      setError('Failed to fetch events. Please try again later.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [allowedToFavorite]); // Added dependency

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

  // --- THIS IS THE FIX for the page freezing ---
  const handleEventDelete = useCallback(() => {
    fetchEvents();
  }, [fetchEvents]);

  const handleEventUpdate = useCallback(() => {
    fetchEvents();
  }, [fetchEvents]);
  // --- END OF FIX ---

  const handleExportRegistrations = async (eventId, eventTitle) => {
    if (!['events_office', 'admin'].includes(user.role)) return;

    const token = localStorage.getItem("token");
    try {
      const response = await axios.get(`http://localhost:3000/api/events-office/events/${eventId}/registrations/export`, {
        headers: { Authorization: `Bearer ${token}` },
        responseType: 'blob',
      });

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;

      const safeTitle = eventTitle.replace(/[^a-z0-9]/gi, '_').toLowerCase();
      link.setAttribute('download', `registrations_${safeTitle}.xlsx`);

      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success("Registrations exported successfully!");
    } catch (err) {
      toast.error(err.response?.data?.message || 'No registrations found for this event.');
    }
  };

  const handleBackNavigation = () => {
    switch (user.role) {
      case 'admin':
        navigate('/admin');
        break;
      case 'events_office':
        navigate('/eventsofficedashboard');
        break;
      case 'professor':
        navigate('/professor/dashboard'); // Updated path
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
        navigate(-1);
    }
  };

  if (loading) {
    return (
      <div className="events-dark-container">
        <Header />
        <div className="events-dark-loading"><strong>Loading...</strong></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="events-dark-container">
        <Header />
        <div className="events-dark-error">{error}</div>
      </div>
    );
  }

  return (
    <div className="events-dark-container">
      <Header />
      <div className="events-dark-content">
        <button
          className="events-dark-backbtn"
          onClick={handleBackNavigation}
          aria-label="Go back"
        >
          ← Back
        </button>

        <h1 className="events-dark-title">Campus Events</h1>

        <div className="events-dark-filter-bar">
          <input
            type="text"
            placeholder="Search by name or professor..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="events-dark-input"
          />
          <select
            value={type}
            onChange={(e) => setType(e.target.value)}
            className="events-dark-input"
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
            className="events-dark-input"
          />
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="events-dark-input"
          />
          <button
            onClick={() => setSortOrder(sortOrder === 'newest' ? 'oldest' : 'newest')}
            className="events-dark-button"
          >
            Sort by date {sortOrder === 'newest' ? '↓' : '↑'}
          </button>
        </div>

        <div className="events-dark-grid">
          {filteredEvents.length === 0 ? (
            <div className="events-dark-empty">No matching events found.</div>
          ) : (
            filteredEvents.map((event) => (
              <EventCard
                key={event._id}
                event={event}
                userRole={user.role}
                onDelete={handleEventDelete}
                onUpdate={handleEventUpdate}
                isInitiallyFavorite={favoriteIds.has(event._id)}
                onExport={handleExportRegistrations}
              />
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default Events;