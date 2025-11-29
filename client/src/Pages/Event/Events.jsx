import React, { useEffect, useState, useCallback, useMemo } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import EventCard from '../../components/EventCard';
import './Events.css';
import { useRef } from 'react'; // Add to existing React import
import Sidebar from '../../components/Sidebar';
import WalletModal from '../../components/WalletModal';
import { List, Bell, Wallet, Users } from 'phosphor-react';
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

  // Layout State (Sidebar/Header)
const [showSidebar, setShowSidebar] = useState(false);
const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
const [isWalletModalOpen, setIsWalletModalOpen] = useState(false);
const [notifications, setNotifications] = useState([]);
const [unreadCount, setUnreadCount] = useState(0);
const [balance, setBalance] = useState(null);
const [isDropdownOpen, setIsDropdownOpen] = useState(false);

// Refs
const profileMenuRef = useRef(null);
const avatarRef = useRef(null);
const notificationRef = useRef(null);

// Get token
const token = localStorage.getItem("token");

// Wallet eligibility
const ALLOWED_ROLES_FOR_WALLET = ["student", "staff", "ta", "professor", "vendor"];
const canHaveWallet = user && ALLOWED_ROLES_FOR_WALLET.includes(user.role);

  const allowedToFavorite = ['student', 'staff', 'ta', 'professor'].includes(user?.role);

  const activeFilterCount = [type, selectedOrganizer, selectedLocation, startDate, endDate].filter(Boolean).length;

  const fetchBalance = useCallback(async () => {
  if (!canHaveWallet || !token) return;
  try {
      const { data } = await axios.get("http://localhost:3000/api/wallet", {
          headers: { Authorization: `Bearer ${token}` },
      });
      setBalance(data.balance);
  } catch (error) {
      console.error("Failed to fetch wallet balance:", error);
      setBalance(0);
  }
}, [token, canHaveWallet]);

const fetchNotifications = useCallback(async () => {
  if (!token) return;
  try {
      const res = await axios.get("http://localhost:3000/api/notifications", {
          headers: { Authorization: `Bearer ${token}` },
      });
      setNotifications(res.data.notifications || []);
      setUnreadCount(res.data.unreadCount || 0);
  } catch (error) {
     console.error("Failed to fetch notifications:", error);
  }
}, [token]);

const handleNotificationClick = async (notification) => {
  if (notification.data?.link) navigate(notification.data.link);
  if (!notification.read) {
    try {
      await axios.put(`http://localhost:3000/api/notifications/${notification._id}/read`, {}, { headers: { Authorization: `Bearer ${token}` } });
      fetchNotifications();
    } catch (error) { console.error("Failed to mark notification read:", error); }
  }
  setIsDropdownOpen(false);
};

const handleMarkAllAsRead = async () => {
  try {
    await axios.put("http://localhost:3000/api/notifications/read-all", {}, { headers: { Authorization: `Bearer ${token}` } });
    fetchNotifications();
  } catch (error) { console.error("Failed to mark all read:", error); }
};

const handleLogout = () => {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
  localStorage.removeItem("userRole"); 
  navigate("/login");
};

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
  }, [allowedToFavorite]); // Added dependency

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

  // Click Outside Handler
useEffect(() => {
  function handleClickOutside(event) {
    if (profileMenuRef.current && !profileMenuRef.current.contains(event.target) && avatarRef.current && !avatarRef.current.contains(event.target)) {
      setIsProfileMenuOpen(false);
    }
    if (notificationRef.current && !notificationRef.current.contains(event.target)) {
      setIsDropdownOpen(false);
    }
  }
  document.addEventListener("mousedown", handleClickOutside);
  return () => document.removeEventListener("mousedown", handleClickOutside);
}, []);

// Listen for wallet updates
useEffect(() => {
  const handleWalletUpdateEvent = () => fetchBalance();
  window.addEventListener("walletUpdate", handleWalletUpdateEvent);
  return () => window.removeEventListener("walletUpdate", handleWalletUpdateEvent);
}, [fetchBalance]);

useEffect(() => {
  if(token) {
      fetchNotifications();
      if(canHaveWallet) fetchBalance();
      const interval = setInterval(fetchNotifications, 60000);
      return () => clearInterval(interval);
  }
}, [fetchNotifications, fetchBalance, token, canHaveWallet]);

// Auth guard
useEffect(() => {
  if (!token || !user) {
    navigate("/login");
  }
}, [token, user, navigate]);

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
    <div className="pd-root">
      <Sidebar 
          isOpen={showSidebar}
          onClose={() => setShowSidebar(false)}
          role={user?.role || "student"}
      />
      <header className="pd-topbar">
          <button className="pd-iconbtn" onClick={() => setShowSidebar(true)} aria-label="Open menu">
              <List size={22} weight="bold" />
          </button>
      </header>
      <main className="pd-main">
        <div className="events-dark-container">
          <div className="events-dark-loading"><strong>Loading...</strong></div>
        </div>
      </main>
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
  <div className="pd-root">
    {/* Sidebar */}
    <Sidebar 
        isOpen={showSidebar}
        onClose={() => setShowSidebar(false)}
        role={user?.role || "student"}
    />

    {/* Topbar / Header */}
    <header className="pd-topbar">
        <button className="pd-iconbtn" onClick={() => setShowSidebar(true)} aria-label="Open menu">
            <List size={22} weight="bold" />
        </button>
        <div className="pd-topbar-right">
            
            {/* Notifications */}
            <div className="notification-container" ref={notificationRef}>
                <button className="notification-bell" aria-label="Notifications" onClick={() => setIsDropdownOpen((s) => !s)}>
                    <Bell size={20} />
                    {unreadCount > 0 && <span className="notification-badge">{unreadCount}</span>}
                </button>
                {isDropdownOpen && (
                    <div className="notification-dropdown">
                        <div className="dropdown-header">
                            <h3>Notifications</h3>
                            {unreadCount > 0 && <button className="mark-all-read" onClick={handleMarkAllAsRead}>Mark all read</button>}
                        </div>
                        <div className="dropdown-body">
                            {notifications.length > 0 ? (
                                notifications.map((notif) => (
                                    <div key={notif._id} className={`notification-item ${notif.read ? "read" : "unread"}`} onClick={() => handleNotificationClick(notif)}>
                                        <p className="notification-title">{notif.title}</p>
                                        <p className="notification-message">{notif.message}</p>
                                        <span className="notification-time">{new Date(notif.createdAt).toLocaleString()}</span>
                                    </div>
                                ))
                            ) : (<p className="no-notifications">No notifications yet.</p>)}
                        </div>
                    </div>
                )}
            </div>

            {/* Wallet */}
            {canHaveWallet && (
                <button className="wallet-display" onClick={() => setIsWalletModalOpen(true)}>
                    <Wallet size={18} weight="duotone" />
                    <span>{balance !== null ? `EGP ${balance.toFixed(2)}` : "Loading..."}</span>
                </button>
            )}

            {/* Profile */}
            <div style={{ position: 'relative' }}>
                <button className="pd-avatar" aria-label="Open profile menu" ref={avatarRef} onClick={() => setIsProfileMenuOpen((p) => !p)}>
                    <Users size={20} weight="duotone" />
                </button>
                {isProfileMenuOpen && (
                    <div className="pd-profile-menu" ref={profileMenuRef}>
                         <div style={{padding: '0.5rem 1rem', fontSize:'0.85rem', color: '#666', borderBottom:'1px solid #eee'}}>
                            Logged in as: <strong>{user?.role}</strong>
                         </div>
                        <button className="pd-logout-btn" onClick={handleLogout}>Log Out</button>
                    </div>
                )}
            </div>
        </div>
    </header>

    {/* Main Content */}
    <main className="pd-main">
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
      </div>
    </main>

    {/* Wallet Modal */}
    {canHaveWallet && (
        <WalletModal
            isOpen={isWalletModalOpen}
            onClose={() => setIsWalletModalOpen(false)}
            onWalletUpdate={() => fetchBalance()}
        />
    )}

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