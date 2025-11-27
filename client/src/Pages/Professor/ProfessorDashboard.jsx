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
  Wallet,
  Handshake,
  Calendar,
  Sparkle
} from "phosphor-react";

// Import styles
import "./ProfessorDashboard.css"; 
// Import the new Sidebar Component
import Sidebar from "../../components/Sidebar"; // Adjust path as needed

import WalletModal from "../../components/WalletModal";

// Helper function
const capitalize = (str) => (str ? str.charAt(0).toUpperCase() + str.slice(1) : "");

function ProfessorDashboard() {
  const navigate = useNavigate();
  const [showSidebar, setShowSidebar] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState(null); 
  
  // Profile & Header state
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [isWalletModalOpen, setIsWalletModalOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [balance, setBalance] = useState(null);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false); 

  // Refs for click-away
  const profileMenuRef = useRef(null);
  const avatarRef = useRef(null);
  const notificationRef = useRef(null);

  // Event data state
  const [allEvents, setAllEvents] = useState([]);
  const [registrations, setRegistrations] = useState([]);
  const [loadingEvents, setLoadingEvents] = useState(true);
  const [loadingRegs, setLoadingRegs] = useState(true);
  const [errorEvents, setErrorEvents] = useState(null);
  const [errorRegs, setErrorRegs] = useState(null);

  const token = localStorage.getItem("token");
  const user = JSON.parse(localStorage.getItem("user"));
  useEffect(() => {
    document.body.classList.add("hexa-professor-scope");
    return () => {
      document.body.classList.remove("hexa-professor-scope");
    };
  }, []);
  const ALLOWED_ROLES_FOR_WALLET = ["student", "staff", "ta", "professor", "vendor"];
  const canHaveWallet = user && ALLOWED_ROLES_FOR_WALLET.includes(user.role);

  // --- MENU CONFIGURATION FOR PROFESSOR ---
  const professorMenuConfig = [
    { label: "Dashboard", icon: CalendarCheck, path: "/professor/dashboard" },
    { type: "divider" },
    { label: "Manage Workshops", icon: CalendarCheck, path: "/professor/workshops" },
    { label: "View Events", icon: CalendarCheck, path: "/events" },
    { label: "Registered Events", icon: CalendarCheck, path: "/my-registrations" },
    { label: "Gym Schedule", icon: Activity, path: "/gymsessions" },
    { type: "divider" },
    { label: "Vendor Polls", icon: Storefront, path: "/polls", muted: true },
    { label: "My Favorites", icon: Activity, path: "/my-favorites", muted: true },
    { label: "Loyalty Partners", icon: Handshake, path: "/loyalty-program/partners", muted: true },
  ];

  // Fetch balance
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
      const [trips, bazaars, conferences, workshops, booths] = await Promise.all([
        axios.get("http://localhost:3000/api/trips", { headers }),
        axios.get("http://localhost:3000/api/bazaar", { headers }),
        axios.get("http://localhost:3000/api/events-office/conference", { headers }),
        axios.get("http://localhost:3000/api/events-office/workshops", { headers }),
        axios.get("http://localhost:3000/api/events-office/booths", { headers }),
      ]);
      const all = [
        ...(trips.data.data || []).map((e) => ({ ...e, type: "trip" })),
        ...(bazaars.data || []).map((e) => ({ ...e, type: "bazaar" })),
        ...(conferences.data?.Conference || []).map((e) => ({ ...e, type: "conference" })),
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

  // Fetch registrations
  const fetchRegistrations = useCallback(async () => {
    setLoadingRegs(true);
    setErrorRegs(null);
    try {
      const res = await axios.get("http://localhost:3000/api/users/events/my-registrations", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const regs = res.data.registrations || res.data.data || [];
      setRegistrations(regs);
    } catch (err) {
      console.error("fetchRegistrations:", err);
      setErrorRegs("Failed to load your registrations.");
      setRegistrations([]);
    } finally {
      setLoadingRegs(false);
    }
  }, [token]);

  // Initial data fetch
  useEffect(() => {
    if (!token) {
      navigate("/login");
      return;
    }
    fetchAllEvents();
    fetchRegistrations();
    fetchNotifications();
    if(canHaveWallet) fetchBalance();
    
    const interval = setInterval(fetchNotifications, 60000);
    return () => clearInterval(interval);
  }, [fetchAllEvents, fetchRegistrations, token, navigate, fetchNotifications, fetchBalance, canHaveWallet]);

  // Listen for wallet updates
  useEffect(() => {
    const handleWalletUpdateEvent = () => fetchBalance();
    window.addEventListener("walletUpdate", handleWalletUpdateEvent);
    return () => window.removeEventListener("walletUpdate", handleWalletUpdateEvent);
  }, [fetchBalance]);

  // Modal scroll lock
  useEffect(() => {
    if (selectedEvent || isProfileMenuOpen || isDropdownOpen || isWalletModalOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "auto";
    }
    return () => {
      document.body.style.overflow = "auto";
    };
  }, [selectedEvent, isProfileMenuOpen, isDropdownOpen, isWalletModalOpen]); 
  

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
      return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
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
      { label: "Start", value: event.startDate && new Date(event.startDate).toLocaleString() },
      { label: "End", value: event.endDate && new Date(event.endDate).toLocaleString() },
      { label: "Location", value: event.location?.campus || event.location?.city },
      { label: "Capacity", value: event.capacity },
      { label: "Spots Remaining", value: event.spotsRemaining },
      { label: "Price", value: event.price ? `${event.price} ${event.currency || "EGP"}` : "Free" },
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
    <div className="pd-root">
      
      {/* REPLACED: The old hardcoded sidebar logic 
         WITH: The new Sidebar Component
      */}
      <Sidebar 
        isOpen={showSidebar}
        onClose={() => setShowSidebar(false)}
        role="Professor"
        menuConfig={professorMenuConfig}
      />

      {/* Topbar */}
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
          
          {/* Wallet Display */}
          {canHaveWallet && (
            <button className="wallet-display" onClick={() => setIsWalletModalOpen(true)}>
              <Wallet size={18} weight="duotone" />
              <span>{balance !== null ? `EGP ${balance.toFixed(2)}` : "Loading..."}</span>
            </button>
          )}

          {/* Profile Menu Avatar */}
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
                <button className="pd-logout-btn" onClick={handleLogout}>
                  Log Out
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="pd-main">
        {/* Hero Section with Hexa Branding */}
        <section className="pd-hero-modern">
          <div className="pd-hero-bg"></div>
          
          <div className="pd-hero-content-modern">
            {/* Hexa Logo/Badge */}
            <div className="hexa-badge">
              <Sparkle size={20} weight="fill" />
              <span>Powered by Hexa</span>
            </div>

            {/* Welcome Message */}
            <h1 className="pd-hero-title-modern">
              Welcome Back, Professor
            </h1>
            
            <p className="pd-hero-subtitle-modern">
              Manage your workshops, track campus events, and stay connected with your academic community
            </p>

            {/* Stats Cards */}
            <div className="pd-stats-grid">
              <div className="pd-stat-card" onClick={() => navigate("/my-registrations")}>
                <div className="pd-stat-icon">
                  <Calendar size={32} weight="duotone" />
                </div>
                <div className="pd-stat-value">{registrations.length}</div>
                <div className="pd-stat-label">Total Registrations</div>
              </div>

              <div className="pd-stat-card" onClick={() => navigate("/events")}>
                <div className="pd-stat-icon">
                  <Activity size={32} weight="duotone" />
                </div>
                <div className="pd-stat-value">{allEvents.length}</div>
                <div className="pd-stat-label">Campus Events</div>
              </div>
            </div>
          </div>
        </section>

        {/* Event Cards Grid */}
        <section className="pd-events-section">
          <div className="pd-section-header-modern">
            <h2>
              <CalendarCheck size={28} weight="duotone" />
              Your Registered Events
            </h2>
            <button className="pd-view-all-btn" onClick={() => navigate("/my-registrations")}>
              View All →
            </button>
          </div>

          <div className="pd-cards-grid">
            {loadingRegs ? (
              <div className="pd-loading-state">Loading your registrations...</div>
            ) : errorRegs ? (
              <div className="pd-error-state">{errorRegs}</div>
            ) : registrations.length === 0 ? (
              <div className="pd-empty-state">You have no registrations yet.</div>
            ) : (
              registrations.slice(0, 3).map((reg) => (
                <article 
                  className="pd-event-card-modern" 
                  key={reg._id || (reg.event && reg.event._id) || Math.random()}
                  onClick={() => {
                    if (reg.event) {
                      setSelectedEvent(reg.event);
                    } else {
                      alert("Event details not available");
                    }
                  }}
                >
                  <div className="pd-event-type-badge">
                    {reg.event?.type || 'Event'}
                  </div>
                  
                  <h3 className="pd-event-card-title">
                    {reg.event?.title || "Untitled Event"}
                  </h3>
                  
                  <div className="pd-event-date">
                    <Calendar size={16} weight="duotone" />
                    <span>{formatDate(reg.event?.startDate)}</span>
                  </div>
                  
                  <div className="pd-event-card-footer">
                    <button className="pd-event-view-btn">
                      View Details
                    </button>
                  </div>
                </article>
              ))
            )}
          </div>

          {/* All Campus Events Section */}
          <div className="pd-section-header-modern" style={{ marginTop: '3rem' }}>
            <h2>
              <Activity size={28} weight="duotone" />
              Latest Campus Events
            </h2>
            <button className="pd-view-all-btn" onClick={() => navigate("/events")}>
              Explore All →
            </button>
          </div>

          <div className="pd-cards-grid">
            {loadingEvents ? (
              <div className="pd-loading-state">Loading campus events...</div>
            ) : errorEvents ? (
              <div className="pd-error-state">{errorEvents}</div>
            ) : allEvents.length === 0 ? (
              <div className="pd-empty-state">No campus events available.</div>
            ) : (
              allEvents.slice(0, 4).map((ev) => (
                <article 
                  className="pd-event-card-modern" 
                  key={ev._id || Math.random()}
                  onClick={() => setSelectedEvent(ev)}
                >
                  {/* Capacity indicator */}
                  <div className="pd-capacity-bar">
                    <div 
                      className="pd-capacity-fill"
                      style={{ width: `${((ev.capacity - ev.spotsRemaining) / ev.capacity) * 100}%` }}
                    />
                  </div>

                  <div className="pd-event-type-badge">
                    {ev.type}
                  </div>
                  
                  <h3 className="pd-event-card-title">
                    {ev.title || ev.name || "Untitled Event"}
                  </h3>
                  
                  <div className="pd-event-date">
                    <Calendar size={16} weight="duotone" />
                    <span>{formatDate(ev.startDate || ev.createdAt)}</span>
                  </div>

                  <div className="pd-event-spots">
                    <Users size={14} weight="duotone" />
                    <span>{ev.spotsRemaining} / {ev.capacity} spots available</span>
                  </div>
                  
                  <div className="pd-event-card-footer">
                    <button className="pd-event-learn-btn">
                      Learn More
                    </button>
                  </div>
                </article>
              ))
            )}
          </div>
        </section>
      </main>

      {/* Event Details Modal */}
      {selectedEvent && createPortal(
        <div className="event-modal-overlay" onClick={() => setSelectedEvent(null)}>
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
              <button className="event-cancel-btn" onClick={() => setSelectedEvent(null)}>Close</button>
            </div>
          </div>
        </div>,
        document.body
      )}
      
      {/* Wallet Modal */}
      {canHaveWallet && (
        <WalletModal
          isOpen={isWalletModalOpen}
          onClose={() => setIsWalletModalOpen(false)}
          onWalletUpdate={() => fetchBalance()}
        />
      )}
    </div>
  );
}

export default ProfessorDashboard;