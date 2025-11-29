import React, { useEffect, useState, useCallback, useRef } from "react";
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify'; // Added for export notifications
import { 
  ArchiveBox, 
  ArrowLeft, 
  List,
  Users,
  Bell,
} from 'phosphor-react';

// Component Imports
import EventCard from '../../components/EventCard';
import Sidebar from '../../components/Sidebar';

// Style Imports
import '../Professor/ProfessorDashboard.css'; 

const ArchivedEvents = () => {
  const navigate = useNavigate();
  const [archivedEvents, setArchivedEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showSidebar, setShowSidebar] = useState(false);
  const user = JSON.parse(localStorage.getItem("user")) || {};
  const token = localStorage.getItem("token");

  // --- Header State (Profile) ---
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const profileMenuRef = useRef(null);
  const avatarRef = useRef(null);

  // --- Header State (Notifications) ---
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const notificationRef = useRef(null);

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    localStorage.removeItem("userRole");
    navigate("/login");
  };

  // --- Notification Handlers ---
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
        await axios.put(
          `http://localhost:3000/api/notifications/${notification._id}/read`,
          {},
          { headers: { Authorization: `Bearer ${token}` } }
        );
        fetchNotifications();
      } catch (error) {
        console.error("Failed to mark notification read:", error);
      }
    }
    setIsDropdownOpen(false);
  };

  const handleMarkAllAsRead = async () => {
    try {
      await axios.put(
        "http://localhost:3000/api/notifications/read-all",
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      fetchNotifications();
    } catch (error) {
      console.error("Failed to mark all read:", error);
    }
  };

  // --- Export Functionality (Adapted from Events.jsx) ---
  const handleExportRegistrations = async (eventId, eventTitle) => {
    // Role check to ensure only authorized users can export
    if (!['events_office', 'admin'].includes(user.role)) return;

    try {
      const response = await axios.get(`http://localhost:3000/api/events-office/events/${eventId}/registrations/export`, {
        headers: { Authorization: `Bearer ${token}` },
        responseType: 'blob', // Important for file download
      });

      // Create a download link for the Excel file
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;

      // Sanitize title for filename
      const safeTitle = eventTitle ? eventTitle.replace(/[^a-z0-9]/gi, '_').toLowerCase() : 'event';
      link.setAttribute('download', `registrations_${safeTitle}.xlsx`);

      document.body.appendChild(link);
      link.click();
      link.remove();
      
      // Notify user
      if(toast) toast.success("Registrations exported successfully!");
    } catch (err) {
      console.error("Export error:", err);
      if(toast) toast.error(err.response?.data?.message || 'No registrations found for this event.');
    }
  };

  // --- Event Fetching ---
  const fetchArchivedEvents = useCallback(async () => {
    setLoading(true);
    try {
      const res = await axios.get(
        'http://localhost:3000/api/events-office/events/archived',
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      setArchivedEvents(res.data.events || []);
    } catch (err) {
      console.error('Fetch archived events error:', err);
      const serverMsg = err?.response?.data?.message || err?.message || 'Failed to fetch archived events.';
      setError(serverMsg);
    } finally {
      setLoading(false);
    }
  }, [token]);

  // --- Effects ---
  useEffect(() => {
    if (!token) {
      navigate("/login");
      return;
    }
    fetchArchivedEvents();
    fetchNotifications();
    
    const interval = setInterval(fetchNotifications, 60000);
    return () => clearInterval(interval);
  }, [fetchArchivedEvents, fetchNotifications, navigate, token]);

  // Click away handler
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

  return (
    <div className="pd-root">
      <Sidebar
        isOpen={showSidebar}
        onClose={() => setShowSidebar(false)}
        role={user.role}
      />
      
      {/* Header */}
      <header className="pd-topbar">
        <button className="pd-iconbtn" onClick={() => setShowSidebar(true)} aria-label="Open menu">
          <List size={22} weight="bold" />
        </button>
        
        <div className="pd-topbar-right">
          {/* Notifications */}
          <div className="notification-container" ref={notificationRef}>
            <button
              className="notification-bell"
              aria-label="Notifications"
              onClick={() => setIsDropdownOpen((s) => !s)}
            >
              <Bell size={20} />
              {unreadCount > 0 && <span className="notification-badge">{unreadCount}</span>}
            </button>
            {isDropdownOpen && (
              <div className="notification-dropdown">
                <div className="dropdown-header">
                  <h3>Notifications</h3>
                  {unreadCount > 0 && (
                    <button className="mark-all-read" onClick={handleMarkAllAsRead}>
                      Mark all read
                    </button>
                  )}
                </div>
                <div className="dropdown-body">
                  {notifications.length > 0 ? (
                    notifications.map((notif) => (
                      <div
                        key={notif._id}
                        className={`notification-item ${notif.read ? "read" : "unread"}`}
                        onClick={() => handleNotificationClick(notif)}
                      >
                        <p className="notification-title">{notif.title}</p>
                        <p className="notification-message">{notif.message}</p>
                        <span className="notification-time">
                          {new Date(notif.createdAt).toLocaleString()}
                        </span>
                      </div>
                    ))
                  ) : (
                    <p className="no-notifications">No notifications yet.</p>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Profile */}
          <div style={{ position: 'relative' }}>
            <button
              className="pd-avatar"
              aria-label="Open profile menu"
              ref={avatarRef}
              onClick={() => setIsProfileMenuOpen((p) => !p)}
            >
              <Users size={20} weight="duotone" />
            </button>
            {isProfileMenuOpen && (
              <div className="pd-profile-menu" ref={profileMenuRef}>
                <div style={{padding: '0.5rem 1rem', fontSize:'0.85rem', color: '#666', borderBottom:'1px solid #eee'}}>
                    Events Office
                </div>
                <button className="pd-logout-btn" onClick={handleLogout}>
                  Log Out
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="pd-main">
        <section className="pd-events-section" style={{ position: 'relative' }}>
          {/* Back button */}
          <div style={{ position: 'absolute', top: '1.5rem', left: '0', zIndex: 2 }}>
            <button className="pd-view-all-btn" onClick={() => navigate("/eventsofficedashboard")} style={{ background: 'rgba(100, 255, 218, 0.05)' }}>
              <ArrowLeft size={18} /> 
            </button>
          </div>

          {/* Page Title */}
          <div style={{ textAlign: 'center', marginBottom: '2rem', paddingTop: '2rem' }}> 
            <h2 className="pd-section-header-modern" style={{ justifyContent: 'center', marginBottom: '0.5rem' }}>
              <ArchiveBox size={32} weight="duotone" />
              Archived Events
            </h2>
            <p className="pd-hero-subtitle-modern" style={{ margin: '0 auto', maxWidth: '600px', textAlign: 'center' }}>Review past events and their attendance records.</p>
          </div>

          {loading ? (
            <div className="pd-loading-state">Loading archived events...</div>
          ) : error ? (
            <div className="pd-error-state">{error}</div>
          ) : (
            <div className="pd-cards-grid">
              {archivedEvents.length === 0 ? (
                <div className="pd-empty-state">No archived events found.</div>
              ) : (
                archivedEvents.map((event) => (
                  <EventCard
                    key={event._id}
                    event={event}
                    userRole={user.role}
                    isArchivedView={true} // Maintains visual style for archives
                    useModernStyle={true}
                    // Added: Pass the export function to make the card actions interactive
                    onExport={handleExportRegistrations} 
                  />
                ))
              )}
            </div>
          )}
        </section>
      </main>
    </div>
  );
};

export default ArchivedEvents;