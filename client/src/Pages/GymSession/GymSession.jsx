import React, { useEffect, useState, useCallback, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { createPortal } from "react-dom";
import axios from "axios";
import { 
  List, 
  CalendarCheck, 
  Activity,
  Bell,
  CalendarBlank,
  CaretLeft,
  CaretRight,
  Plus,
  Funnel,
  Tag,
  Clock,
  Timer,
  PencilSimple,
  Trash,
  XCircle,
  X,
  Users as UsersIcon,
  Buildings,
  ChalkboardTeacher,
  Storefront,
  Handshake,
  ArchiveBox,
  Users,
} from "phosphor-react";

// Import styles
import "./GymSession.css"; 
import "../Professor/ProfessorDashboard.css"; // Using the dashboard layout styles

// Import Sidebar
import Sidebar from "../../components/Sidebar";

const API_BASE_URL = "http://localhost:3000/api/gym-sessions";
const SESSION_TYPES = ["yoga", "pilates", "aerobics", "zumba", "cross circuit", "kick-boxing"];

// --- 1. Events Office Menu Configuration ---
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

// --- 2. Modal Component (Unchanged) ---
const SessionModal = ({ show, onClose, formData, setFormData, onSubmit, isEditing }) => {
  if (!show) return null;
  const handleChange = (e) => {
    const { name, value, type } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'number' ? parseInt(value) : value,
    }));
  };
  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit();
  };
  const today = new Date();
  today.setDate(today.getDate() + 1);
  const minDate = today.toISOString().split('T')[0];

  return createPortal(
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">{isEditing ? "Edit Gym Session" : "Create New Session"}</h2>
          <button onClick={onClose} className="modal-close-btn"><X size={24} weight="bold" /></button>
        </div>
        <form onSubmit={handleSubmit} className="modal-form">
          <div className="form-group">
            <div className="form-icon-wrapper"><Tag size={20} weight="duotone" /></div>
            <div className="form-input-wrapper">
              <label htmlFor="type" className="form-label">Session Type</label>
              <select id="type" name="type" value={formData.type} onChange={handleChange} disabled={isEditing} className={`form-input ${isEditing ? 'disabled' : ''}`}>
                {SESSION_TYPES.map(type => (<option key={type} value={type}>{type.charAt(0).toUpperCase() + type.slice(1)}</option>))}
              </select>
            </div>
          </div>
          <div className="form-group">
            <div className="form-icon-wrapper"><CalendarCheck size={20} weight="duotone" /></div>
            <div className="form-input-wrapper">
              <label htmlFor="date" className="form-label">Date</label>
              <input id="date" name="date" type="date" value={formData.date} onChange={handleChange} min={minDate} required className="form-input" />
            </div>
          </div>
          <div className="form-group">
            <div className="form-icon-wrapper"><Clock size={20} weight="duotone" /></div>
            <div className="form-input-wrapper">
              <label htmlFor="time" className="form-label">Time</label>
              <input id="time" name="time" type="time" value={formData.time} onChange={handleChange} required className="form-input" />
            </div>
          </div>
          <div className="form-group">
            <div className="form-icon-wrapper"><Timer size={20} weight="duotone" /></div>
            <div className="form-input-wrapper">
              <label htmlFor="duration" className="form-label">Duration (min)</label>
              <input id="duration" name="duration" type="number" value={formData.duration} onChange={handleChange} min="30" max="120" step="5" required className="form-input" />
            </div>
          </div>
          <div className="form-group">
            <div className="form-icon-wrapper"><Users size={20} weight="duotone" /></div>
            <div className="form-input-wrapper">
              <label htmlFor="maxParticipants" className="form-label">Max Participants</label>
              <input id="maxParticipants" name="maxParticipants" type="number" value={formData.maxParticipants} onChange={handleChange} min="10" max="50" disabled={isEditing} required className={`form-input ${isEditing ? 'disabled' : ''}`} />
            </div>
          </div>
          <button type="submit" className="btn-modal-submit"><span>{isEditing ? "Save Changes" : "Create Session"}</span></button>
        </form>
      </div>
    </div>,
    document.body
  );
};

// --- 3. Main GymSession Component ---
function GymSession() {
  const navigate = useNavigate();
  const token = localStorage.getItem("token");
  const user = JSON.parse(localStorage.getItem("user"));

  // Layout State
  const [showSidebar, setShowSidebar] = useState(false);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  // Refs
  const profileMenuRef = useRef(null);
  const avatarRef = useRef(null);
  const notificationRef = useRef(null);

  // Gym Logic State
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [successMessage, setSuccessMessage] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [editingSession, setEditingSession] = useState(null);
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterMonth, setFilterMonth] = useState("all");
  const [viewMode, setViewMode] = useState("list");
  const [currentMonth, setCurrentMonth] = useState(new Date());

  const initialFormData = {
    date: "",
    time: "",
    duration: 30,
    type: "yoga",
    maxParticipants: 20,
  };
  const [formData, setFormData] = useState(initialFormData);

  useEffect(() => {
    if (!token || !user || user.role !== "events_office") {
      // Redirect or show access denied
      navigate("/login"); 
    }
  }, [token, user, navigate]);

  // If unauthorized, return null early (or a subtle error UI)
  if (!user || user.role !== "events_office") return null;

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

  const fetchSessions = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const url = filterStatus === "all" ? API_BASE_URL : `${API_BASE_URL}?status=${filterStatus}`;
      const res = await axios.get(url, { headers: { Authorization: `Bearer ${token}` } });
      setSessions(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error("Fetch Error:", err);
      setError("Error fetching sessions.");
    } finally {
      setLoading(false);
    }
  }, [filterStatus, token]);

  useEffect(() => {
    fetchSessions();
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 60000);
    return () => clearInterval(interval);
  }, [fetchSessions, fetchNotifications]);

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

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    localStorage.removeItem("userRole"); 
    navigate("/login");
  };

  // --- CRUD Operations ---
  const closeModal = () => {
    setShowModal(false);
    setEditingSession(null);
    setFormData(initialFormData);
  };

  const handleCreate = async () => {
    try {
      await axios.post(API_BASE_URL, formData, { headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` } });
      setSuccessMessage("Session created successfully");
      closeModal();
      fetchSessions();
    } catch (err) { setError("Error creating session."); }
  };

  const handleUpdate = async () => {
    try {
      await axios.put(`${API_BASE_URL}/${editingSession._id}`, { date: formData.date, time: formData.time, duration: formData.duration }, { headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` } });
      setSuccessMessage("Session updated successfully");
      closeModal();
      fetchSessions();
    } catch (err) { setError("Error updating session."); }
  };

  const cancelSession = async (id) => {
    if (window.confirm("Are you sure you want to cancel this session?")) {
      try {
        await axios.put(`${API_BASE_URL}/${id}`, { status: "cancelled" }, { headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` } });
        setSuccessMessage("Session cancelled successfully");
        fetchSessions();
      } catch (err) { setError("Error cancelling session."); }
    }
  };

  const deleteSession = async (id) => {
    if (window.confirm("Are you sure you want to delete this session permanently?")) {
      try {
        await axios.delete(`${API_BASE_URL}/${id}`, { headers: { Authorization: `Bearer ${token}` } });
        setSuccessMessage("Session deleted successfully");
        fetchSessions();
      } catch (err) { setError("Error deleting session."); }
    }
  };

  const handleEditClick = (session) => {
    setEditingSession(session);
    setFormData({
      date: session.date.split("T")[0],
      time: session.time,
      duration: session.duration,
      type: session.type,
      maxParticipants: session.maxParticipants,
    });
    setShowModal(true);
  };

  // --- Filtering Helpers ---
  const getAvailableMonths = () => {
    const months = new Set();
    sessions.forEach(session => {
      const date = new Date(session.date);
      const monthYear = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      months.add(monthYear);
    });
    return Array.from(months).sort();
  };

  const getFilteredSessions = () => {
    if (filterMonth === "all") return sessions;
    return sessions.filter(session => {
      const date = new Date(session.date);
      return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}` === filterMonth;
    });
  };

  const filteredSessions = getFilteredSessions();
  const availableMonths = getAvailableMonths();

  // --- Calendar Logic ---
  const getDaysInMonth = (date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    return { daysInMonth: lastDay.getDate(), startingDayOfWeek: firstDay.getDay(), year, month };
  };

  const getSessionsForDate = (date) => {
    return sessions.filter(session => {
      const sessionDate = new Date(session.date);
      return sessionDate.toDateString() === date.toDateString();
    });
  };

  const changeMonth = (delta) => {
    setCurrentMonth(prev => {
      const newDate = new Date(prev);
      newDate.setMonth(newDate.getMonth() + delta);
      return newDate;
    });
  };

  const renderCalendar = () => {
    const { daysInMonth, startingDayOfWeek, year, month } = getDaysInMonth(currentMonth);
    const days = [];
    const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

    for (let i = 0; i < startingDayOfWeek; i++) {
      days.push(<div key={`empty-${i}`} className="calendar-day empty"></div>);
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(year, month, day);
      const daySessions = getSessionsForDate(date);
      const isToday = date.toDateString() === new Date().toDateString();
      days.push(
        <div key={day} className={`calendar-day ${isToday ? 'today' : ''}`}>
          <div className="day-number">{day}</div>
          <div className="day-sessions">
            {daySessions.map(session => (
              <div
                key={session._id}
                className={`calendar-session ${session.status === 'cancelled' ? 'cancelled' : ''}`}
                onClick={() => handleEditClick(session)}
                title={`${session.type} - ${session.time}`}
              >
                <span className="session-type">{session.type}</span>
                <span className="session-time">{session.time}</span>
              </div>
            ))}
          </div>
        </div>
      );
    }

    return (
      <div className="calendar-container">
        <div className="calendar-header">
          <button onClick={() => changeMonth(-1)} className="month-nav-btn"><CaretLeft size={20} weight="bold" /></button>
          <h3 className="calendar-month-title">{monthNames[month]} {year}</h3>
          <button onClick={() => changeMonth(1)} className="month-nav-btn"><CaretRight size={20} weight="bold" /></button>
        </div>
        <div className="calendar-weekdays">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (<div key={day} className="weekday">{day}</div>))}
        </div>
        <div className="calendar-grid">{days}</div>
      </div>
    );
  };

  return (
    <div className="pd-root">
      {/* Sidebar - Strictly Events Office */}
      <Sidebar 
        isOpen={showSidebar}
        onClose={() => setShowSidebar(false)}
        role="Events Office"
        menuConfig={eventsOfficeMenuConfig}
      />

      {/* Topbar */}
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

          {/* Profile Menu (No Wallet for Events Office) */}
          <div style={{ position: 'relative' }}>
            <button className="pd-avatar" aria-label="Open profile menu" ref={avatarRef} onClick={() => setIsProfileMenuOpen((p) => !p)}>
              <Users size={20} weight="duotone" />
            </button>
            {isProfileMenuOpen && (
              <div className="pd-profile-menu" ref={profileMenuRef}>
                 <div className="pd-menu-user-info">
                    <strong>Events Office</strong>
                 </div>
                <button className="pd-logout-btn" onClick={handleLogout}>Log Out</button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="pd-main">
        <div className="content-max-width" style={{ margin: '0 auto' }}>
            {/* Back Button */}
            <button className="gym-backbtn" onClick={() => navigate('/eventsofficedashboard')} style={{ marginTop: '1rem' }}>
                <CaretLeft size={18} weight="bold" />
                <span>Back to Dashboard</span>
            </button>

            <div className="page-header">
                <div className="header-content">
                    <h2 className="gym-title">Gym Sessions</h2>
                </div>
                <button className="gym-createbtn" onClick={() => { setFormData(initialFormData); setEditingSession(null); setShowModal(true); }}>
                    <Plus size={20} weight="bold" />
                    <span>New Session</span>
                </button>
            </div>

            {successMessage && <div className="msg-success"><span className="msg-icon">✓</span>{successMessage}</div>}
            {error && <div className="msg-error"><span className="msg-icon">⚠</span>{error}</div>}

            {/* Controls */}
            <div className="view-controls">
                <div className="filter-section">
                    <Funnel size={18} weight="duotone" className="filter-icon" />
                    <div className="filter-group">
                        {["all", "active", "cancelled"].map((status) => (
                            <button key={status} onClick={() => setFilterStatus(status)} className={`btn-filter ${filterStatus === status ? "active" : ""}`}>
                                {status.charAt(0).toUpperCase() + status.slice(1)}
                            </button>
                        ))}
                    </div>
                    {availableMonths.length > 0 && (
                        <div className="month-filter-wrapper">
                            <CalendarCheck size={18} weight="duotone" className="filter-icon" />
                            <select value={filterMonth} onChange={(e) => setFilterMonth(e.target.value)} className="month-filter-select">
                                <option value="all">All Months</option>
                                {availableMonths.map(month => {
                                    const [year, monthNum] = month.split('-');
                                    const monthName = new Date(year, parseInt(monthNum) - 1).toLocaleString('default', { month: 'long' });
                                    return (<option key={month} value={month}>{monthName} {year}</option>);
                                })}
                            </select>
                        </div>
                    )}
                </div>

                <div className="view-toggle">
                    <button onClick={() => setViewMode("list")} className={`view-btn ${viewMode === "list" ? "active" : ""}`}>
                        <List size={20} weight="duotone" /><span>List</span>
                    </button>
                    <button onClick={() => setViewMode("calendar")} className={`view-btn ${viewMode === "calendar" ? "active" : ""}`}>
                        <CalendarBlank size={20} weight="duotone" /><span>Calendar</span>
                    </button>
                </div>
            </div>

            {/* Data Display */}
            {loading ? (
                <div className="loading-container">
                    <div className="loading-spinner"></div>
                    <p className="gym-loading">Loading sessions...</p>
                </div>
            ) : viewMode === "calendar" ? (
                renderCalendar()
            ) : filteredSessions.length === 0 ? (
                <div className="gym-empty">
                    <div className="empty-icon"><CalendarBlank size={64} weight="thin" /></div>
                    <h3>No sessions found</h3>
                    <p>Create your first session to get started</p>
                </div>
            ) : (
                <div className="sessions-modern-grid">
                    {filteredSessions.map((s) => {
                        const status = s.status || "active";
                        const isCancelled = status === "cancelled";
                        const attendancePercentage = ((s.attendees?.length || 0) / s.maxParticipants) * 100;

                        return (
                            <div key={s._id} className={`session-modern-card ${isCancelled ? 'is-cancelled' : ''}`}>
                                <div className="card-header">
                                    <div className="session-type-badge"><Tag size={16} weight="duotone" /><span>{s.type}</span></div>
                                    <span className={`gym-status gym-status-${status}`}>{isCancelled ? "Cancelled" : "Active"}</span>
                                </div>
                                <div className="card-body">
                                    <div className="session-info-grid">
                                        <div className="info-item">
                                            <CalendarCheck size={18} weight="duotone" className="info-icon" />
                                            <div className="info-content"><span className="info-label">Date</span><span className="info-value">{new Date(s.date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}</span></div>
                                        </div>
                                        <div className="info-item">
                                            <Clock size={18} weight="duotone" className="info-icon" />
                                            <div className="info-content"><span className="info-label">Time</span><span className="info-value">{s.time}</span></div>
                                        </div>
                                        <div className="info-item">
                                            <Timer size={18} weight="duotone" className="info-icon" />
                                            <div className="info-content"><span className="info-label">Duration</span><span className="info-value">{s.duration} mins</span></div>
                                        </div>
                                        <div className="info-item">
                                            <Users size={18} weight="duotone" className="info-icon" />
                                            <div className="info-content"><span className="info-label">Capacity</span><span className="info-value">{s.attendees?.length || 0} / {s.maxParticipants}</span></div>
                                        </div>
                                    </div>
                                    <div className="capacity-bar-container">
                                        <div className="capacity-bar"><div className="capacity-bar-fill" style={{ width: `${attendancePercentage}%` }}></div></div>
                                        <span className="capacity-percentage">{Math.round(attendancePercentage)}% Full</span>
                                    </div>
                                </div>
                                <div className="card-actions">
                                    {!isCancelled && (
                                        <>
                                            <button className="action-btn btn-edit" onClick={() => handleEditClick(s)} title="Edit Session">
                                                <PencilSimple size={18} weight="duotone" /><span>Edit</span>
                                            </button>
                                            <button className="action-btn btn-cancel" onClick={() => cancelSession(s._id)} title="Cancel Session">
                                                <XCircle size={18} weight="duotone" /><span>Cancel</span>
                                            </button>
                                        </>
                                    )}
                                    <button className="action-btn btn-delete" onClick={() => deleteSession(s._id)} title="Delete Session">
                                        <Trash size={18} weight="duotone" /><span>Delete</span>
                                    </button>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
      </main>

      <SessionModal
        show={showModal}
        onClose={closeModal}
        formData={formData}
        setFormData={setFormData}
        onSubmit={editingSession ? handleUpdate : handleCreate}
        isEditing={!!editingSession}
      />
    </div>
  );
}

export default GymSession;