import React, { useEffect, useState, useCallback, useMemo } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import EventCard from '../../components/EventCard';
import './Events.css';
import ConfirmModal from '../../components/ConfirmModal';

const Events = () => {
  const navigate = useNavigate();
  const [events, setEvents] = useState([]);
  const [filteredEvents, setFilteredEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [query, setQuery] = useState('');
  const [favoriteIds, setFavoriteIds] = useState(new Set());
  const [type, setType] = useState('');
  const [selectedOrganizer, setSelectedOrganizer] = useState('');
  const [selectedLocation, setSelectedLocation] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [sortOrder, setSortOrder] = useState('newest');
  const [showAdvancedSearch, setShowAdvancedSearch] = useState(false);
  const user = JSON.parse(localStorage.getItem("user")) || {};

  const allowedToFavorite = ['student', 'staff', 'ta', 'professor'].includes(user?.role);

  const activeFilterCount = [type, selectedOrganizer, selectedLocation, startDate, endDate].filter(Boolean).length;

  const clearFilters = () => {
    setType('');
    setSelectedOrganizer('');
    setSelectedLocation('');
    setStartDate('');
    setEndDate('');
    setQuery('');
  };

  const uniqueOrganizers = useMemo(() => {
    const organizers = new Set();
    events.forEach(event => {
      if ((event.type === 'workshop' || event.type === 'conference') && event.organizer) {
        organizers.add(`${event.organizer.firstName} ${event.organizer.lastName}`);
      }
    });
    return ['All Organizers', ...Array.from(organizers).sort()];
  }, [events]);

  const uniqueLocations = useMemo(() => {
    const locations = new Set();
    events.forEach(event => {
      if (event.location?.campus) {
        locations.add(event.location.campus);
      }
      if (event.location?.city) {
        locations.add(event.location.city);
      }
    });
    return ['All Locations', ...Array.from(locations).sort()];
  }, [events]);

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
  }, [allowedToFavorite]);

  // Confirm modal state for event-level actions
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [confirmTitle, setConfirmTitle] = useState('');
  const [confirmMessage, setConfirmMessage] = useState('');
  const [confirmCallback, setConfirmCallback] = useState(null);
  const [confirmType, setConfirmType] = useState('danger');
  const [confirmText, setConfirmText] = useState('Confirm');
  const [cancelText, setCancelText] = useState('Cancel');

  const openConfirmModal = (title, message, callback, type = 'danger', confirmText = 'Confirm', cancelText = 'Cancel') => {
    setConfirmTitle(title);
    setConfirmMessage(message);
    setConfirmCallback(() => callback);
    setConfirmType(type);
    setConfirmText(confirmText);
    setCancelText(cancelText);
    setShowConfirmModal(true);
  };

  const closeConfirmModal = () => {
    setShowConfirmModal(false);
    setConfirmCallback(null);
  };

  const handleConfirmModal = async () => {
    try {
      if (confirmCallback) await confirmCallback();
    } catch (err) {
      console.error('Error executing confirmed action:', err);
      toast.error(err.response?.data?.message || 'Action failed.');
    } finally {
      closeConfirmModal();
      // refresh events after an action
      fetchEvents();
    }
  };

  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);

  useEffect(() => {
    const filtered = events.filter(event => {
      const lowerCaseQuery = query.toLowerCase();
      const matchesTitle = event.title?.toLowerCase().includes(lowerCaseQuery);

      let matchesOrganizer = true;
      if (selectedOrganizer) {
        if ((event.type === 'workshop' || event.type === 'conference') && event.organizer) {
          const fullName = `${event.organizer.firstName} ${event.organizer.lastName}`;
          matchesOrganizer = fullName === selectedOrganizer;
        } else {
          matchesOrganizer = false;
        }
      }

      const matchesType = type ? event.type === type : true;

      let matchesLocation = true;
      if (selectedLocation) {
        matchesLocation = event.location?.campus === selectedLocation || event.location?.city === selectedLocation;
      }

      const eventStart = event.startDate ? event.startDate.substring(0, 10) : null;
      const eventEnd = event.endDate ? event.endDate.substring(0, 10) : eventStart;

      const matchesDate =
        (!startDate || (eventEnd && eventEnd >= startDate)) &&
        (!endDate || (eventStart && eventStart <= endDate));

      return matchesTitle && matchesOrganizer && matchesType && matchesLocation && matchesDate;
    });

    const sorted = filtered.sort((a, b) => {
      const dateA = new Date(a.startDate || a.createdAt);
      const dateB = new Date(b.startDate || b.createdAt);
      return sortOrder === 'newest' ? dateB - dateA : dateA - dateB;
    });

    setFilteredEvents(sorted);
  }, [query, type, selectedOrganizer, selectedLocation, startDate, endDate, events, sortOrder]);

  const handleEventDelete = useCallback(() => {
    fetchEvents();
  }, [fetchEvents]);

  const handleEventUpdate = useCallback(() => {
    fetchEvents();
  }, [fetchEvents]);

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
        navigate('/professor/dashboard');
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
        <div className="events-dark-loading"><strong>Loading...</strong></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="events-dark-container">
        <div className="events-dark-error">{error}</div>
      </div>
    );
  }

  return (
    <div className="events-dark-container">
      <div className="events-dark-content">
        <button
          className="events-dark-backbtn"
          onClick={handleBackNavigation}
          aria-label="Go back"
        >
          ← Back
        </button>

        <h1 className="events-dark-title">Campus Events</h1>

        <div className="events-dark-search-bar">
          <input
            type="text"
            placeholder="Search by event name..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="events-dark-input events-dark-search-input"
          />
          <button
            onClick={() => setShowAdvancedSearch(!showAdvancedSearch)}
            className="events-dark-button"
          >
            Advanced {activeFilterCount > 0 ? `(${activeFilterCount})` : ''} {showAdvancedSearch ? '▲' : '▼'}
          </button>
          {activeFilterCount > 0 && (
            <button
              onClick={clearFilters}
              className="events-dark-button clear-filters-btn"
            >
              <span className="clear-icon">×</span> Clear Filters
            </button>
          )}
        </div>

        <div className={`advanced-filters ${!showAdvancedSearch ? 'hidden' : ''}`}>
          <div className="events-dark-filter-controls">
            <select
              value={selectedOrganizer}
              onChange={(e) => setSelectedOrganizer(e.target.value)}
              className="events-dark-input"
            >
              {uniqueOrganizers.map(organizer => (
                <option key={organizer} value={organizer === 'All Organizers' ? '' : organizer}>{organizer}</option>
              ))}
            </select>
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
            <select
              value={selectedLocation}
              onChange={(e) => setSelectedLocation(e.target.value)}
              className="events-dark-input"
            >
              {uniqueLocations.map(loc => (
                <option key={loc} value={loc === 'All Locations' ? '' : loc}>{loc}</option>
              ))}
            </select>
          </div>
          <div className="events-dark-filter-controls">
            <div className="events-dark-date-filter">
              <label htmlFor="end-date">Before</label>
              <input
                id="end-date"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="events-dark-input"
              />
            </div>
            <div className="events-dark-date-filter">
              <label htmlFor="start-date">After</label>
              <input
                id="start-date"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="events-dark-input"
              />
            </div>
            <button
              onClick={() => setSortOrder(sortOrder === 'newest' ? 'oldest' : 'newest')}
              className="events-dark-button"
            >
              Sort by date {sortOrder === 'newest' ? '↓' : '↑'}
            </button>
          </div>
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
                onRequestDelete={(evt, cb) => openConfirmModal(
                  'Delete Confirmation',
                  `Are you sure you want to delete this event: "${evt.title}"? This action cannot be undone.`,
                  cb,
                  'danger',
                  'Delete',
                  'Cancel'
                )}
                onRequestArchive={(evt, cb) => openConfirmModal(
                  'Archive Event',
                  `Archive event: "${evt.title}"?`,
                  cb,
                  'default',
                  'Archive',
                  'Cancel'
                )}
              />
            ))
          )}
        </div>
      </div>

      {/* Global Confirm Modal for this page */}
      <ConfirmModal
        isOpen={showConfirmModal}
        onClose={closeConfirmModal}
        onConfirm={handleConfirmModal}
        title={confirmTitle}
        message={confirmMessage}
        confirmText={confirmText}
        cancelText={cancelText}
        type={confirmType}
      />
    </div>
  );
};

export default Events;