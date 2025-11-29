import React, { useEffect, useState, useCallback, useRef } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import {
  List,
  CalendarCheck,
  Users,
  Storefront,
  Activity,
  Bell,
  Handshake,
  Calendar,
  Sparkle,
  Buildings,
  ChalkboardTeacher,
  ArchiveBox,
  Clock,
  Users as UsersIcon,
} from "phosphor-react";

// Import styles
import "./EventsOfficeDashboard.css";
// Import the new Sidebar Component
import Sidebar from "../../components/Sidebar"; // Adjust path as needed

// Helper function
const capitalize = (str) =>
  str ? str.charAt(0).toUpperCase() + str.slice(1) : "";

function EventsOfficeDashboard() {
  const navigate = useNavigate();
  const [showSidebar, setShowSidebar] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState(null);

  // Profile & Header state
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  // Refs for click-away
  const profileMenuRef = useRef(null);
  const avatarRef = useRef(null);
  const notificationRef = useRef(null);

  // Event data state
  const [allEvents, setAllEvents] = useState([]);
  const [loadingEvents, setLoadingEvents] = useState(true);
  const [errorEvents, setErrorEvents] = useState(null);

  // --- NEW: State for pending items ---
  const [pendingWorkshops, setPendingWorkshops] = useState([]);
  const [loadingWorkshops, setLoadingWorkshops] = useState(true);
  const [pendingVendorApps, setPendingVendorApps] = useState([]);
  const [loadingVendorApps, setLoadingVendorApps] = useState(true);

  const token = localStorage.getItem("token");

  // --- MENU CONFIGURATION FOR EVENTS OFFICE ---
  const eventsOfficeMenuConfig = [
    { label: "Dashboard", icon: CalendarCheck, path: "/eventsofficedashboard" },
    { type: "divider" },
    { label: "All Upcoming Events", icon: CalendarCheck, path: "/events" },
    {
      label: "All Vendors",
      icon: UsersIcon,
      path: "/events-office/all-vendors",
    },
    { label: "Create Events", icon: Buildings, path: "/create-event" },
    { label: "Poll Management", icon: Activity, path: "/events-office/polls" },
    { label: "Gym Sessions", icon: Activity, path: "/gymsessions/manage" },
    {
      label: "Professor Workshops Requests",
      icon: ChalkboardTeacher,
      path: "/events-office/workshops",
    },
    {
      label: "Vendor Applications",
      icon: Storefront,
      path: "/events-office/vendor-applications",
    },
    {
      label: "Loyalty Program",
      icon: Handshake,
      path: "/loyalty-program/partners",
    },
    {
      label: "Archived Events",
      icon: ArchiveBox,
      path: "/events-office/archived-events",
    },
    { type: "divider" },
    {
      label: "Attendees Report",
      icon: Users,
      path: "/events-attendees-report",
    },
    { label: "Sales Report", icon: Storefront, path: "/sales-report" },
    { label: "Vendors List", icon: Users, path: "/vendors-list" },
  ];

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

  // Handle notification click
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

  // Mark all as read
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

  // Logout
  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    localStorage.removeItem("userRole");
    navigate("/login");
  };

  // Fetch all events
  const fetchAllEvents = useCallback(async () => {
    setLoadingEvents(true);
    setErrorEvents(null);
    try {
      const headers = { Authorization: `Bearer ${token}` };
      const [trips, bazaars, conferences, workshops, booths] =
        await Promise.all([
          axios.get("http://localhost:3000/api/trips", { headers }),
          axios.get("http://localhost:3000/api/bazaar", { headers }),
          axios.get("http://localhost:3000/api/events-office/conference", {
            headers,
          }),
          axios.get("http://localhost:3000/api/events-office/workshops", {
            headers,
          }),
          axios.get("http://localhost:3000/api/events-office/booths", {
            headers,
          }),
        ]);
      const all = [
        ...(trips.data.data || []).map((e) => ({ ...e, type: "trip" })),
        ...(bazaars.data || []).map((e) => ({ ...e, type: "bazaar" })),
        ...(conferences.data?.Conference || []).map((e) => ({
          ...e,
          type: "conference",
        })),
        ...(workshops.data.data || [])
          .filter((e) => e.status === "approved")
          .map((e) => ({ ...e, type: "workshop" })),
        ...(booths.data.data || []).map((e) => ({ ...e, type: "booth" })),
      ].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      setAllEvents(all);
    } catch (err) {
      console.error("fetchAllEvents:", err);
      setErrorEvents("Failed to load campus events.");
      setAllEvents([]);
    } finally {
      setLoadingEvents(false);
    }
  }, [token]);

  // --- NEW: Fetch pending workshops ---
  const fetchPendingWorkshops = useCallback(async () => {
    setLoadingWorkshops(true);
    try {
      const res = await axios.get("http://localhost:3000/api/events-office/workshops", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const pending = (res.data.data || [])
        .filter((w) => w.status === "pending")
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      setPendingWorkshops(pending);
    } catch (err) {
      console.error("fetchPendingWorkshops:", err);
      // Not setting a global error, just logging it.
    } finally {
      setLoadingWorkshops(false);
    }
  }, [token]);

  // --- NEW: Fetch pending vendor applications ---
  const fetchPendingVendorApps = useCallback(async () => {
    setLoadingVendorApps(true);
    try {
      const res = await axios.get(
        "http://localhost:3000/api/events-office/vendor-applications",
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      const pending = (res.data.applications || [])
        .filter((app) => app.status === "pending")
        .sort((a, b) => new Date(b.appliedAt) - new Date(a.appliedAt));
      setPendingVendorApps(pending);
    } catch (err) {
      console.error("fetchPendingVendorApps:", err);
      // Not setting a global error, just logging it.
    } finally {
      setLoadingVendorApps(false);
    }
  }, [token]);

  // Initial data fetch
  useEffect(() => {
    if (!token) {
      navigate("/login");
      return;
    }
    fetchAllEvents();
    fetchPendingWorkshops();
    fetchPendingVendorApps();
    fetchNotifications();

    const interval = setInterval(fetchNotifications, 60000);
    return () => clearInterval(interval);
  }, [fetchAllEvents, fetchPendingWorkshops, fetchPendingVendorApps, token, navigate, fetchNotifications]);

  // Modal scroll lock
  useEffect(() => {
    if (selectedEvent || isProfileMenuOpen || isDropdownOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "auto";
    }
    return () => {
      document.body.style.overflow = "auto";
    };
  }, [selectedEvent, isProfileMenuOpen, isDropdownOpen]);

  // Click away handlers
  useEffect(() => {
    function handleClickOutside(event) {
      if (
        profileMenuRef.current &&
        !profileMenuRef.current.contains(event.target) &&
        avatarRef.current &&
        !avatarRef.current.contains(event.target)
      ) {
        setIsProfileMenuOpen(false);
      }
      if (
        notificationRef.current &&
        !notificationRef.current.contains(event.target)
      ) {
        setIsDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [profileMenuRef, avatarRef, notificationRef]);

  function formatDate(dateStr) {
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
  }

  // Modal details logic
  const getModalDetails = () => {
    if (!selectedEvent) return [];

    const event = selectedEvent;
    const type = event.type === "court_reservation" ? "booth" : event.type;

    return [
      { label: "Title", value: event.title },
      { label: "Type", value: capitalize(type) },
      { label: "Category", value: event.category },
      {
        label: "Start",
        value: event.startDate && new Date(event.startDate).toLocaleString(),
      },
      {
        label: "End",
        value: event.endDate && new Date(event.endDate).toLocaleString(),
      },
      {
        label: "Location",
        value: event.location?.campus || event.location?.city,
      },
      { label: "Capacity", value: event.capacity },
      { label: "Spots Remaining", value: event.spotsRemaining },
      {
        label: "Price",
        value: event.price
          ? `${event.price} ${event.currency || "EGP"}`
          : "Free",
      },
      {
        label: "Organizer",
        value:
          type === "workshop" && event.organizer
            ? `${event.organizer.firstName} ${event.organizer.lastName}`
            : event.organizerType,
      },
      { label: "Status", value: capitalize(event.status) },
      {
        label: "Registration Deadline",
        value:
          event.meta?.registrationDeadline &&
          new Date(event.meta.registrationDeadline).toLocaleString(),
      },
    ].filter((d) => d.value);
  };

  const modalDetails = getModalDetails();

  return (
    <div className="eo-root">
      <Sidebar
        isOpen={showSidebar}
        onClose={() => setShowSidebar(false)}
        role="Events Office"
        menuConfig={eventsOfficeMenuConfig}
      />

      {/* Topbar */}
      <header className="eo-topbar">
        <button
          className="eo-iconbtn"
          onClick={() => setShowSidebar(true)}
          aria-label="Open menu"
        >
          <List size={22} weight="bold" />
        </button>
        <div className="eo-topbar-right">
          {/* Notifications */}
          <div className="notification-container" ref={notificationRef}>
            <button
              className="notification-bell"
              aria-label="Notifications"
              onClick={() => setIsDropdownOpen((s) => !s)}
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
                  {unreadCount > 0 && (
                    <button
                      className="mark-all-read"
                      onClick={handleMarkAllAsRead}
                    >
                      Mark all read
                    </button>
                  )}
                </div>
                <div className="dropdown-body">
                  {notifications.length > 0 ? (
                    notifications.map((notif) => (
                      <div
                        key={notif._id}
                        className={`notification-item ${
                          notif.read ? "read" : "unread"
                        }`}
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

          {/* Profile Menu Avatar */}
          <div style={{ position: "relative" }}>
            <button
              className="eo-avatar"
              aria-label="Open profile menu"
              ref={avatarRef}
              onClick={() => setIsProfileMenuOpen((p) => !p)}
            >
              <Users size={20} weight="duotone" />
            </button>
            {isProfileMenuOpen && (
              <div className="eo-profile-menu" ref={profileMenuRef}>
                <button className="eo-logout-btn" onClick={handleLogout}>
                  Log Out
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="eo-main">
        {/* Hero Section with Hexa Branding */}
        <section className="eo-hero-modern">
          <div className="eo-hero-bg"></div>

          <div className="eo-hero-content-modern">
            {/* Hexa Logo/Badge */}
            <div className="hexa-badge">
              <Sparkle size={20} weight="fill" />
              <span>Powered by Hexa</span>
            </div>

            {/* Welcome Message */}
            <h1 className="eo-hero-title-modern">Events Office Dashboard</h1>

            <p className="eo-hero-subtitle-modern">
              Manage all university events, vendors, and related activities from
              one central hub.
            </p>

            {/* Stats Cards */}
            <div className="eo-stats-grid">
              <div className="eo-stat-card" onClick={() => navigate("/events")}>
                <div className="eo-stat-icon">
                  <Activity size={32} weight="duotone" />
                </div>
                <div className="eo-stat-value">{allEvents.length}</div>
                <div className="eo-stat-label">Campus Events</div>
              </div>
              <div
                className="eo-stat-card"
                onClick={() => navigate("/create-event")}
              >
                <div className="eo-stat-icon">
                  <Buildings size={32} weight="duotone" />
                </div>
                <div className="eo-stat-label">Create Event</div>
              </div>
            </div>
          </div>
        </section>

        {/* All Campus Events Section */}
        <section className="eo-events-section">
          <div className="eo-section-header-modern" style={{ marginTop: '3rem' }}>
            <h2>
              <Activity size={28} weight="duotone" />
              Latest Campus Events
            </h2>
            <button
              className="eo-view-all-btn"
              onClick={() => navigate("/events")}
            >
              Explore All →
            </button>
          </div>

          <div className="eo-cards-grid">
            {loadingEvents ? (
              <div className="eo-loading-state">Loading campus events...</div>
            ) : errorEvents ? (
              <div className="eo-error-state">{errorEvents}</div>
            ) : allEvents.length === 0 ? (
              <div className="eo-empty-state">No campus events available.</div>
            ) : (
              allEvents.slice(0, 4).map((ev) => (
                <article
                  className="eo-event-card-modern"
                  key={ev._id || Math.random()}
                  onClick={() => setSelectedEvent(ev)}
                >
                  {/* Capacity indicator */}
                  <div className="eo-capacity-bar">
                    <div
                      className="eo-capacity-fill"
                      style={{
                        width: `${
                          ((ev.capacity - ev.spotsRemaining) / ev.capacity) *
                          100
                        }%`,
                      }}
                    />
                  </div>

                  <div className="eo-event-type-badge">{ev.type}</div>

                  <h3 className="eo-event-card-title">
                    {ev.title || ev.name || "Untitled Event"}
                  </h3>

                  <div className="eo-event-date">
                    <Calendar size={16} weight="duotone" />
                    <span>{formatDate(ev.startDate || ev.createdAt)}</span>
                  </div>

                  <div className="eo-event-spots">
                    <Users size={14} weight="duotone" />
                    <span>
                      {ev.spotsRemaining} / {ev.capacity} spots available
                    </span>
                  </div>

                  <div className="eo-event-card-footer">
                    <button className="eo-event-learn-btn">Learn More</button>
                  </div>
                </article>
              ))
            )}
          </div>
        </section>

        {/* --- NEW: Pending Workshop Requests Section --- */}
        <section className="eo-events-section">
          <div className="eo-section-header-modern">
            <h2>
              <ChalkboardTeacher size={28} weight="duotone" />
              Pending Workshop Requests
            </h2>
            <button
              className="eo-view-all-btn"
              onClick={() => navigate("/events-office/workshops")}
            >
              Manage All →
            </button>
          </div>

          <div className="eo-cards-grid">
            {loadingWorkshops ? (
              <div className="eo-loading-state">Loading workshop requests...</div>
            ) : pendingWorkshops.length === 0 ? (
              <div className="eo-empty-state">No pending workshop requests.</div>
            ) : (
              pendingWorkshops.slice(0, 4).map((ws) => (
                <article
                  className="eo-event-card-modern"
                  key={ws._id}
                  onClick={() => navigate("/events-office/workshops")}
                >
                  <div className="eo-event-type-badge status-pending">
                    <Clock size={12} weight="bold" />
                    <span>Pending</span>
                  </div>

                  <h3 className="eo-event-card-title">{ws.title}</h3>

                  <div className="eo-event-subtitle">
                    <UsersIcon size={16} weight="duotone" />
                    <span>
                      {ws.organizer
                        ? `${ws.organizer.firstName} ${ws.organizer.lastName}`
                        : "Unknown Professor"}
                    </span>
                  </div>

                  <div className="eo-event-date">
                    <Calendar size={16} weight="duotone" />
                    <span>{formatDate(ws.startDate)}</span>
                  </div>

                  <div className="eo-event-card-footer">
                    <button className="eo-event-learn-btn">Review Request</button>
                  </div>
                </article>
              ))
            )}
          </div>
        </section>

        {/* --- NEW: Pending Vendor Applications Section --- */}
        <section className="eo-events-section">
          <div className="eo-section-header-modern">
            <h2>
              <Storefront size={28} weight="duotone" />
              Pending Vendor Applications
            </h2>
            <button
              className="eo-view-all-btn"
              onClick={() => navigate("/events-office/vendor-applications")}
            >
              Manage All →
            </button>
          </div>

          <div className="eo-cards-grid">
            {loadingVendorApps ? (
              <div className="eo-loading-state">Loading vendor applications...</div>
            ) : pendingVendorApps.length === 0 ? (
              <div className="eo-empty-state">No pending vendor applications.</div>
            ) : (
              pendingVendorApps.slice(0, 4).map((app) => (
                <article
                  className="eo-event-card-modern"
                  key={app._id}
                  onClick={() => navigate("/events-office/vendor-applications")}
                >
                  <div className="eo-event-type-badge">{app.applicationType}</div>

                  <h3 className="eo-event-card-title">{app.vendor?.vendorProfile?.companyName || "Unnamed Vendor"}</h3>

                  <div className="eo-event-date">
                    <Calendar size={16} weight="duotone" />
                    <span>Applied on: {formatDate(app.appliedAt)}</span>
                  </div>

                  <div className="eo-event-card-footer">
                    <button className="eo-event-learn-btn">Review Application</button>
                  </div>
                </article>
              ))
            )}
          </div>
        </section>
      </main>

      {/* Event Details Modal */}
      {selectedEvent &&
        createPortal(
          <div
            className="event-modal-overlay"
            onClick={() => setSelectedEvent(null)}
          >
            <div className="event-modal" onClick={(e) => e.stopPropagation()}>
              <div className="event-modal-header">
                <h3 className="event-modal-title">{selectedEvent.title}</h3>
                <button
                  className="event-modal-close-btn"
                  onClick={() => setSelectedEvent(null)}
                  aria-label="Close details"
                >
                  &times;
                </button>
              </div>
              <div className="event-modal-body">
                {modalDetails.map((d) => (
                  <div key={d.label} className="event-detail">
                    <span className="event-detail-label">{d.label}:</span>
                    <span className="event-detail-value">{d.value}</span>
                  </div>
                ))}
                {selectedEvent.description && (
                  <div className="event-description">
                    <span className="event-detail-label">Description:</span>
                    <span className="event-detail-value event-description-text">
                      {selectedEvent.description}
                    </span>
                  </div>
                )}
              </div>
              <div className="event-modal-footer">
                <button
                  className="event-cancel-btn"
                  onClick={() => setSelectedEvent(null)}
                >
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

export default EventsOfficeDashboard;
