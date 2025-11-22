import React, { useEffect, useState, useCallback, useRef } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import axios from "axios";
// --- MERGED ICONS ---
import { 
  List, 
  X, 
  CalendarCheck, 
  Users, 
  Storefront, 
  Activity,
  Bell,
  Wallet,
  Handshake,
  AirplaneTilt
} from "phosphor-react";
import "./ProfessorDashboard.css";
import WalletModal from "../../components/WalletModal";

// Helper function
const capitalize = (str) => (str ? str.charAt(0).toUpperCase() + str.slice(1) : "");

function ProfessorDashboard() {
  const navigate = useNavigate();
  const [showSidebar, setShowSidebar] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState(null); 
  
  // Profile & Header state
  // --- STATE FOR PROFILE & HEADER (MERGED) ---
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
  
  const ALLOWED_ROLES_FOR_WALLET = ["student", "staff", "ta", "professor", "vendor"];
  const canHaveWallet = user && ALLOWED_ROLES_FOR_WALLET.includes(user.role);

  // Fetch balance
  // --- FEATURE HANDLERS ---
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
        fetchNotifications(); // Refresh list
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
  
  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    localStorage.removeItem("userRole"); 
    navigate("/login");
  };

  // --- DATA FETCHING (MERGED) ---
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

  // --- HEADER LOGIC (Listen for wallet updates) ---
  useEffect(() => {
    const handleWalletUpdateEvent = () => fetchBalance();
    window.addEventListener("walletUpdate", handleWalletUpdateEvent);
    return () => window.removeEventListener("walletUpdate", handleWalletUpdateEvent);
  }, [fetchBalance]);

  // --- MODAL SCROLL LOCK & CLICK AWAY (UPDATED) ---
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
      // Added check for notification dropdown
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

  // --- Derived Stats (No Changes) ---
  const upcomingRegistered = registrations.filter((r) => {
    const start = r.event?.startDate ? new Date(r.event.startDate) : null;
    return start ? start > new Date() : false;
  }).length;

  const newestEvents = allEvents.slice(0, 6);
  const myRegisteredPreview = registrations.slice(0, 4);

  function formatDate(dateStr) {
    if (!dateStr) return "TBA";
    try {
      return new Date(dateStr).toLocaleString();
    } catch {
      return dateStr;
    }
  }

  // --- MODAL DETAILS LOGIC (No Changes) ---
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
      {/* Sidebar Overlay */}
      <div
        className={`pd-sidebar-overlay ${showSidebar ? "open" : ""}`}
        onClick={() => setShowSidebar(false)}
      />
      {/* Sidebar */}
      <aside className={`pd-sidebar ${showSidebar ? "open" : ""}`} aria-hidden={!showSidebar}>
        <div className="pd-sidebar-header">
          <div className="pd-sidebar-title">
            <Users size={20} weight="duotone" />
            <span>Professor</span>
          </div>
          <button className="pd-close-sidebar" onClick={() => setShowSidebar(false)} aria-label="Close menu">
            <X size={22} weight="bold" />
          </button>
        </div>
        
        <nav className="pd-sidebar-nav">
          <button
            className="pd-sideitem"
            onClick={() => { navigate("/professor/workshops"); setShowSidebar(false); }}
          >
            <CalendarCheck size={18} /> Manage Workshops
          </button>
          
          <button
            className="pd-sideitem"
            onClick={() => { navigate("/events"); setShowSidebar(false); }}
          >
            <CalendarCheck size={18} /> View Events
          </button>

          <button
            className="pd-sideitem"
            onClick={() => { navigate("/my-registrations"); setShowSidebar(false); }}
          >
            <CalendarCheck size={18} /> Registered Events
          </button>
          
          <button
            className="pd-sideitem"
            onClick={() => { navigate("/gymsessions"); setShowSidebar(false); }}
          >
            <Activity size={18} /> Gym Schedule
          </button>
          
          <hr className="pd-sidebar-separator" />  
          
          <button
            className="pd-sideitem muted"
            onClick={() => { navigate("/polls"); setShowSidebar(false); }}
          >
            <Storefront size={18} /> Vendor Polls
          </button>
          
          <button
            className="pd-sideitem muted"
            onClick={() => { navigate("/my-favorites"); setShowSidebar(false); }}
          >
            <Activity size={18} /> My Favorites
          </button>

          <button
            className="pd-sideitem muted"
            onClick={() => { navigate("/loyalty-program/partners"); setShowSidebar(false); }}
          >
            <Handshake size={18} /> Loyalty Partners
          </button>
        </nav>
      </aside>

      {/* Topbar */}
      <header className="pd-topbar">
        <button className="pd-iconbtn" onClick={() => setShowSidebar(true)} aria-label="Open menu">
          <List size={22} weight="bold" />
        </button>
        <div className="pd-topbar-right">
          
          {/* --- Notifications Button (from Header.jsx) --- */}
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
          
          {/* --- Wallet Display (from Header.jsx) --- */}
          {canHaveWallet && (
            <button className="wallet-display" onClick={() => setIsWalletModalOpen(true)}>
              <Wallet size={18} weight="duotone" />
              <span>{balance !== null ? `EGP ${balance.toFixed(2)}` : "Loading..."}</span>
            </button>
          )}

          {/* Profile Menu Avatar */}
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
      </header>

      {/* Main Content */}
      <main className="pd-main">
        <section className="pd-hero">
          <div className="pd-hero-bg"></div>
          <div className="pd-hero-content">
            <div className="pd-hero-left" style={{ textAlign: 'left' }}>
              <h1 className="pd-hero-title" style={{ fontSize: '3.8rem', lineHeight: 1.1 }}>
                Professor
                <br />
                <span style={{ fontSize: '3.8rem', fontWeight: 650 }}>
                  Dashboard
                </span>
              </h1>
              <p className="pd-hero-sub">
                Manage your events, view campus activity
                <br />
                and stay on top of registrations.
              </p>
            </div>
            {/* FIX: Removed inline style "alignItems: 'center'" 
              This will let the stat boxes stretch to the same height.
            */}
            <div 
              className="pd-hero-stats" 
              style={{ 
                gap: '1.5rem',         
                justifySelf: 'end' 
              }}
            >
              <div className="pd-stat">
                <div className="pd-stat-value">{registrations.length}</div>
                <div className="pd-stat-label">Total Registrations</div>
              </div>
              <div className="pd-stat">
                <div className="pd-stat-value">{upcomingRegistered}</div>
                <div className="pd-stat-label">Upcoming Events</div>
              </div>
              <div className="pd-stat">
                <div className="pd-stat-value">{allEvents.length}</div>
                <div className="pd-stat-label">Total Campus Events</div>
              </div>
            </div>
          </div>
        </section>

        <section className="pd-columns">
          {/* Registered Events */}
          <div className="pd-column">
            <div className="pd-section-header">
              <h3>My Registered Events</h3>
              <div className="pd-section-actions">
                <button className="pd-linkbtn" onClick={() => navigate("/my-registrations")}>View All</button>
              </div>
            </div>
            <div className="pd-list">
              {loadingRegs ? (
                <div className="pd-placeholder">Loading your registrations…</div>
              ) : errorRegs ? (
                <div className="pd-error">{errorRegs}</div>
              ) : myRegisteredPreview.length === 0 ? (
                <div className="pd-placeholder">You have no registrations yet.</div>
              ) : (
                myRegisteredPreview.map((reg) => (
                  <article className="pd-event-card" key={reg._id || (reg.event && reg.event._id) || Math.random()}>
                    <div className="pd-event-left">
                      <div className="pd-event-title">{reg.event?.title || "Untitled Event"}</div>
                      <div className="pd-event-meta">
                        <span className="pd-type">{reg.event?.type || "Event"}</span>
                        <span>•</span>
                        <span className="pd-date">{formatDate(reg.event?.startDate)}</span>
                      </div>
                    </div>
                    <div className="pd-event-actions">
                      <button onClick={() => setSelectedEvent(reg.event)}>Open</button>
                    </div>
                  </article>
                ))
              )}
            </div>
          </div>

          {/* All Campus Events */}
          <div className="pd-column">
            <div className="pd-section-header">
              <h3>New Campus Events</h3>
              <div className="pd-section-actions">
                <button className="pd-linkbtn" onClick={() => navigate("/events")}>View All</button>
              </div>
            </div>
            <div className="pd-list">
              {loadingEvents ? (
                <div className="pd-placeholder">Loading campus events…</div>
              ) : errorEvents ? (
                <div className="pd-error">{errorEvents}</div>
              ) : newestEvents.length === 0 ? (
                <div className="pd-placeholder">No campus events available.</div>
              ) : (
                newestEvents.map((ev) => (
                  <article className="pd-event-card" key={ev._id || Math.random()}>
                    <div className="pd-event-left">
                      <div className="pd-event-title">{ev.title || ev.name || "Untitled Event"}</div>
                      <div className="pd-event-meta">
                        <span className="pd-type">{ev.type}</span>
                        <span>•</span>
                        <span className="pd-date">{formatDate(ev.startDate || ev.createdAt)}</span>
                      </div>
                    </div>
                    <div className="pd-event-actions"> 
                      <button onClick={() => setSelectedEvent(ev)}>Open</button>
                    </div>
                  </article>
                ))
              )}
            </div>
          </div>
        </section>
      </main>

      {/* Modal */}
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
                <div className="event-description" style={{ marginTop: '1rem' }}>
                  <span className="event-detail-label">Description:</span>
                  <span className="event-detail-value" style={{ display: 'block', whiteSpace: 'pre-wrap' }}>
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
      
      {/* --- Wallet Modal (from Header.jsx) --- */}
      {canHaveWallet && (
        <WalletModal
          isOpen={isWalletModalOpen}
          onClose={() => setIsWalletModalOpen(false)}
          onWalletUpdate={() => fetchBalance()} // Use direct fetch on update
        />
      )}
    </div>
  );
}

// Simple placeholder for WalletModal if it's not imported
// In a real app, you would import this from `../../components/WalletModal`
// const PlaceholderWalletModal = ({ isOpen, onClose }) => {
//   if (!isOpen) return null;
//   return createPortal(
//     <div className="event-modal-overlay" onClick={onClose} style={{ zIndex: 1000 }}>
//       <div className="event-modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 400 }}>
//         <div className="event-modal-header">
//           <h3 className="event-modal-title">Wallet</h3>
//           <button className="event-modal-close-btn" onClick={onClose}>&times;</button>
//         </div>
//         <div className="event-modal-body">
//           <p>Wallet modal functionality would go here.</p>
//         </div>
//         <div className="event-modal-footer">
//           <button className="event-cancel-btn" onClick={onClose}>Close</button>
//         </div>
//       </div>
//     </div>,
//     document.body
//   );
// };
// Use PlaceholderWalletModal if the real one isn't available
// const WalletModalComponent = WalletModal || PlaceholderWalletModal;


export default ProfessorDashboard;