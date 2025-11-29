import React, { useEffect, useState, useCallback, useRef } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import axios from "axios";

import {
  List,
  CalendarCheck,
  UsersThree,
  Storefront,
  Buildings,
  Gift,
  Handshake,
  Users,
  Activity,
  Calendar,
  Bell
} from "phosphor-react";

import "./Admin-Dashboard.css";
import Sidebar from "../../components/Sidebar";

export default function AdminDashboard() {
  const navigate = useNavigate();
  const token = localStorage.getItem("token");

  // Sidebar
  const [showSidebar, setShowSidebar] = useState(false);

  // Notifications
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const notificationRef = useRef(null);

  // Profile dropdown
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const avatarRef = useRef(null);
  const profileMenuRef = useRef(null);

  // Events
  const [events, setEvents] = useState([]);
  const [loadingEvents, setLoadingEvents] = useState(true);
  const [errorEvents, setErrorEvents] = useState(null);
  const [selectedEvent, setSelectedEvent] = useState(null);

  // Vendor stats
  const [pendingVendors, setPendingVendors] = useState(0);
  const [boothRequests, setBoothRequests] = useState(0);
  const [bazaarRequests, setBazaarRequests] = useState(0);
  const [latestApplications, setLatestApplications] = useState([]);
  const [totalVendorApps, setTotalVendorApps] = useState(0);

  // MENU
  const adminMenuConfig = [
    {label: "Dashboard", icon: Activity, path: "/admin" },
    {type: "divider"},
    { label: "All Campus Events", icon: CalendarCheck, path: "/events" },
    { label: "Vendor Applications", icon: Storefront, path: "/events-office/vendor-applications" },
    { label: "Admin Tools", icon: Buildings, path: "/admindashboard" },
    { label: "All System Users", icon: UsersThree, path: "/admin/users" },
    {type: "divider"},
    { label: "Event Attendees Report", icon: Activity, path: "/events-attendees-report" },
    { label: "Sales Report", icon: Activity, path: "/sales-report" },
    { label: "Loyalty Program Partners", icon: Handshake, path: "/loyalty-program/partners" },
    { label: "All Vendors", icon: Users, path: "/events-office/all-vendors" },
  ];

  // Logout
  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    localStorage.removeItem("userRole");
    navigate("/login");
  };

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(e) {
      if (
        profileMenuRef.current &&
        !profileMenuRef.current.contains(e.target) &&
        avatarRef.current &&
        !avatarRef.current.contains(e.target)
      ) {
        setIsProfileMenuOpen(false);
      }

      if (
        notificationRef.current &&
        !notificationRef.current.contains(e.target)
      ) {
        setIsDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Fetch notifications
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

  // Fetch events
  const fetchEvents = useCallback(async () => {
    setLoadingEvents(true);
    try {
      const headers = { Authorization: `Bearer ${token}` };
      const [trips, bazaars, conferences, workshops, booths] = await Promise.all([
        axios.get("http://localhost:3000/api/trips", { headers }),
        axios.get("http://localhost:3000/api/bazaar", { headers }),
        axios.get("http://localhost:3000/api/events-office/conference", { headers }),
        axios.get("http://localhost:3000/api/events-office/workshops", { headers }),
        axios.get("http://localhost:3000/api/events-office/booths", { headers }),
      ]);

      const all = [
        ...(trips.data.data || []).map(e => ({ ...e, type: "trip" })),
        ...(bazaars.data || []).map(e => ({ ...e, type: "bazaar" })),
        ...(conferences.data?.Conference || []).map(e => ({ ...e, type: "conference" })),
        ...(workshops.data.data || []).filter(e => e.status === "approved").map(e => ({ ...e, type: "workshop" })),
        ...(booths.data.data || []).map(e => ({ ...e, type: "booth" })),
      ].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

      setEvents(all);
    } catch (err) {
      setErrorEvents("Failed to load events.");
    } finally {
      setLoadingEvents(false);
    }
  }, [token]);

  // Fetch vendor stats
  const fetchVendorStats = useCallback(async () => {
    try {
      const headers = { Authorization: `Bearer ${token}` };

      const res = await axios.get(
        "http://localhost:3000/api/events-office/vendor-applications",
        { headers }
      );

      const allApps = res.data.applications || [];

      setPendingVendors(allApps.filter(a => a.status === "pending").length);
      setBoothRequests(allApps.filter(a => a.applicationType === "booth").length);
      setBazaarRequests(allApps.filter(a => a.applicationType === "bazaar").length);
      setLatestApplications(allApps.filter(app => app.status === 'pending').slice(0, 4)); // Get the 4 most recent PENDING
      setTotalVendorApps(allApps.length);

    } catch (err) {
      console.error("Failed to load vendor stats", err);
    }
  }, [token]);

  useEffect(() => {
    fetchEvents();
    fetchNotifications();
    fetchVendorStats();

    const interval = setInterval(fetchNotifications, 60000);
    return () => clearInterval(interval);

  }, [fetchEvents, fetchNotifications, fetchVendorStats]);

  const formatDate = (dateStr) => {
    if (!dateStr) return "TBA";
    try {
      return new Date(dateStr).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      });
    } catch {
      return dateStr;
    }
  };

  return (
    <div className="pd-layout">

      {/* SIDEBAR */}
      <Sidebar
        isOpen={showSidebar}
        onClose={() => setShowSidebar(false)}
        role="Admin"
        menuConfig={adminMenuConfig}
      />

      {/* TOPBAR */}
      <header className="pd-topbar">
        <button className="pd-menu-btn" onClick={() => setShowSidebar(true)}>
          <List size={22} weight="bold" />
        </button>

        <div className="pd-topbar-right">

          {/* NOTIFICATIONS */}
          <div className="notification-container" ref={notificationRef}>
            <button
              className="notification-bell"
              onClick={() => setIsDropdownOpen(prev => !prev)}
            >
              <Bell size={20} />
              {unreadCount > 0 && (
                <span className="notification-badge">{unreadCount}</span>
              )}
            </button>

            {isDropdownOpen && (
              <div className="notification-dropdown">
                <div className="dropdown-header">
                  <h3>Notifications</h3>
                </div>
                <div className="dropdown-body">
                  {notifications.length > 0 ? (
                    notifications.map((notif) => (
                      <div
                        key={notif._id}
                        className={`notification-item ${notif.read ? "read" : "unread"}`}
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

          {/* PROFILE AVATAR */}
          <div style={{ position: "relative" }}>
            <button
              className="pd-avatar"
              ref={avatarRef}
              onClick={() => setIsProfileMenuOpen(p => !p)}
            >
              <Users size={20} />
            </button>

            {isProfileMenuOpen && (
              <div className="pd-profile-menu" ref={profileMenuRef}>
                <button className="pd-logout-btn" onClick={handleLogout}>
                  Log Out
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* MAIN */}
      <main className="pd-main">

        {/* HERO */}
        <section className="pd-hero-modern">
          <div className="pd-hero-bg" />

          <div className="pd-hero-content-modern">
            <div className="hexa-badge">
              <Activity size={20} />
              <span>Admin Dashboard</span>
            </div>

            <h1 className="pd-hero-title-modern">Welcome Back, Admin</h1>
            <p className="pd-hero-subtitle-modern">
              Manage events, vendors, users and reports.
            </p>

            {/* STATS */}
            <div className="pd-stats-grid">

              {/* Total Events */}
              <div className="pd-stat-card" onClick={() => navigate("/events")}>
                <div className="pd-stat-icon">
                  <CalendarCheck size={32} />
                </div>
                <div className="pd-stat-value">{events.length}</div>
                <div className="pd-stat-label">Total Events</div>
              </div>

              {/* Pending Vendors */}
              <div className="pd-stat-card" onClick={() => navigate("/events-office/vendor-applications")}>
                <div className="pd-stat-icon">
                  <Storefront size={32} />
                </div>
                <div className="pd-stat-value">{pendingVendors}</div>
                <div className="pd-stat-label">Pending Applications</div>
              </div>

              {/* Booth Requests */}
              <div className="pd-stat-card">
                <div className="pd-stat-icon">
                  <Storefront size={32} />
                </div>
                <div className="pd-stat-value">{boothRequests}</div>
                <div className="pd-stat-label">Booth Requests</div>
              </div>

              {/* Bazaar Requests */}
              <div className="pd-stat-card">
                <div className="pd-stat-icon">
                  <Storefront size={32} />
                </div>
                <div className="pd-stat-value">{bazaarRequests}</div>
                <div className="pd-stat-label">Bazaar Applications</div>
              </div>

              

            </div>
          </div>
        </section>

        {/* Latest Events */}
        <section className="pd-events-section">
          <div className="pd-section-header-modern">
            <h2>
              <Activity size={28} />
              Latest Events
            </h2>
            <button className="pd-view-all-btn" onClick={() => navigate("/events")}>
              View All →
            </button>
          </div>

          <div className="pd-cards-grid">
            {loadingEvents && <div className="pd-loading-state">Loading events...</div>}
            {errorEvents && <div className="pd-error-state">{errorEvents}</div>}

            {!loadingEvents && !errorEvents && events.slice(0, 4).map((ev) => (
              <article
                className="pd-event-card-modern"
                key={ev._id}
                onClick={() => setSelectedEvent(ev)}
              >
                <div className="pd-capacity-bar">
                  <div
                    className="pd-capacity-fill"
                    style={{
                      width: `${((ev.capacity - ev.spotsRemaining) / ev.capacity) * 100}%`,
                    }}
                  />
                </div>

                <div className="pd-event-type-badge">{ev.type}</div>

                <h3 className="pd-event-card-title">{ev.title}</h3>

                <div className="pd-event-date">
                  <Calendar size={16} />
                  <span>{formatDate(ev.startDate)}</span>
                </div>

                <div className="pd-event-card-footer">
                  <button className="pd-event-learn-btn">View Details</button>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Latest Vendor Applications */}
        <section className="pd-events-section">
          <div className="pd-section-header-modern">
            <h2>
              <Storefront size={28} />
              Latest Pending Applications
            </h2>
            <button className="pd-view-all-btn" onClick={() => navigate("/events-office/vendor-applications")}>
              View All →
            </button>
          </div>

          <div className="pd-cards-grid">
            {latestApplications.length > 0 ? latestApplications.map((app) => (
              <article
                className="pd-event-card-modern"
                key={app._id}
                onClick={() => navigate("/events-office/vendor-applications")}
              >
                <div className={`pd-event-type-badge status-${app.status}`}>
                  {app.status}
                </div>

                <h3 className="pd-event-card-title">
                  {app.vendor?.vendorProfile?.companyName || 'Unknown Vendor'}
                </h3>
                <p className="pd-event-subtitle">
                  Applied for: {app.applicationType === 'bazaar' ? app.bazaar?.title : app.location}
                </p>

                <div className="pd-event-date">
                  <Calendar size={16} />
                  <span>Applied on: {formatDate(app.appliedAt)}</span>
                </div>

                <div className="pd-event-card-footer">
                  <button className="pd-event-learn-btn">Review</button>
                </div>
              </article>
            )) : <div className="pd-loading-state">No pending applications.</div>}
          </div>
        </section>
      </main>

      {/* EVENT MODAL */}
      {selectedEvent &&
        createPortal(
          <div className="event-modal-overlay" onClick={() => setSelectedEvent(null)}>
            <div className="event-modal" onClick={(e) => e.stopPropagation()}>
              <div className="event-modal-header">
                <h3 className="event-modal-title">{selectedEvent.title}</h3>
                <button
                  className="event-modal-close-btn"
                  onClick={() => setSelectedEvent(null)}
                >
                  &times;
                </button>
              </div>

              <div className="event-modal-body">
                <div className="event-detail">
                  <span className="event-detail-label">Type:</span>
                  <span className="event-detail-value">{selectedEvent.type}</span>
                </div>
              </div>

              <div className="event-modal-footer">
                <button className="event-cancel-btn" onClick={() => setSelectedEvent(null)}>
                  Close
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}