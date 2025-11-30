import React, { useEffect, useState, useCallback, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { createPortal } from "react-dom";
import axios from "axios";
// Import Sidebar and Wallet
import Sidebar from "../../components/Sidebar";
import WalletModal from "../../components/WalletModal";

import "./GymSession.css"; 
import "./GymSessionView.css";
import "../Professor/ProfessorDashboard.css";

import {
  X,
  Calendar,
  Clock,
  Users,
  Timer,
  Tag,
  CalendarBlank,
  CaretLeft,
  CaretRight,
  List,
  PencilSimple,
  Trash,
  XCircle,
  Plus,
  Funnel,
  Bell,
  Wallet,
} from "phosphor-react";

const API_BASE_URL = "http://localhost:3000/api/gym-sessions";
const SESSION_TYPES = ["yoga", "pilates", "aerobics", "zumba", "cross circuit", "kick-boxing"];

// --- SessionModal Component (Unchanged) ---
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
          <h2 className="modal-title">
            {isEditing ? "Edit Gym Session" : "Create New Session"}
          </h2>
          <button onClick={onClose} className="modal-close-btn">
            <X size={24} weight="bold" />
          </button>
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
            <div className="form-icon-wrapper"><Calendar size={20} weight="duotone" /></div>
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
          <button type="submit" className="btn-modal-submit">
            <span>{isEditing ? "Save Changes" : "Create Session"}</span>
          </button>
        </form>
      </div>
    </div>,
    document.body
  );
};

// --- Main GymSession Component ---
function GymSession() {
  const navigate = useNavigate();
  const token = localStorage.getItem("token");
  const user = JSON.parse(localStorage.getItem("user"));
  
  // -- Auth Guard --
  useEffect(() => {
    if (!token || !user) {
      navigate("/login");
    }
  }, [token, user, navigate]);

  // -- Role & Access Logic --
  const isEventsOffice = user?.role === "events_office";

  // -- Layout State (Sidebar/Header) --
  const [showSidebar, setShowSidebar] = useState(false);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [isWalletModalOpen, setIsWalletModalOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [balance, setBalance] = useState(null);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  // -- Refs --
  const profileMenuRef = useRef(null);
  const avatarRef = useRef(null);
  const notificationRef = useRef(null);

  // -- Gym Logic State --
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [successMessage, setSuccessMessage] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [editingSession, setEditingSession] = useState(null);
  const [filterMonth, setFilterMonth] = useState("all");
  const [viewMode, setViewMode] = useState("list");
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [showRegisterModal, setShowRegisterModal]= useState(false);
  const [selectedSession, setSelectedSession] = useState(null);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  
  const initialFormData = {
    date: "",
    time: "",
    duration: 30,
    type: "yoga",
    maxParticipants: 20,
  };
  const [formData, setFormData] = useState(initialFormData);

  // --- HELPER FUNCTION: Check if session is in the past ---
  const isPastSession = (session) => {
    const now = new Date();
    const sessionDate = new Date(session.date);
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const sessionDay = new Date(sessionDate.getFullYear(), sessionDate.getMonth(), sessionDate.getDate());
    
    if (sessionDay < today) return true;
    
    if (sessionDay.getTime() === today.getTime()) {
      const [sessionHours, sessionMinutes] = session.time.split(':').map(Number);
      const sessionTimeInMinutes = sessionHours * 60 + sessionMinutes;
      const currentTimeInMinutes = now.getHours() * 60 + now.getMinutes();
      return sessionTimeInMinutes <= currentTimeInMinutes;
    }
    
    return false;
  };

  // --- HEADER ACTIONS ---
  const ALLOWED_ROLES_FOR_WALLET = ["student", "staff", "ta", "professor", "vendor"];
  const canHaveWallet = user && ALLOWED_ROLES_FOR_WALLET.includes(user.role);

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

  // --- GYM DATA ACTIONS ---
  const closeModal = () => {
    setShowModal(false);
    setEditingSession(null);
    setFormData(initialFormData);
  };

  const fetchSessions = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await axios.get(`${API_BASE_URL}`, { headers: { Authorization: `Bearer ${token}` } });
      setSessions(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error("Fetch Error:", err);
      setError("Error fetching sessions.");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if(token) {
        fetchSessions();
        fetchNotifications();
        if(canHaveWallet) fetchBalance();
        const interval = setInterval(fetchNotifications, 60000);
        return () => clearInterval(interval);
    }
  }, [fetchSessions, fetchNotifications, fetchBalance, token, canHaveWallet]);

  // Listen for wallet updates
  useEffect(() => {
    const handleWalletUpdateEvent = () => fetchBalance();
    window.addEventListener("walletUpdate", handleWalletUpdateEvent);
    return () => window.removeEventListener("walletUpdate", handleWalletUpdateEvent);
  }, [fetchBalance]);

  // -- CRUD Operations --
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

  const handleRegister = async (sessionId) => {
    try {
      await axios.post(`${API_BASE_URL}/${sessionId}/register`, {}, { headers: { Authorization: `Bearer ${token}` } });
      setSuccessMessage("Successfully registered for session!");
      setShowRegisterModal(false);
      setSelectedSession(null);
      fetchSessions();
    } catch (err) {
      setError(err.response?.data?.message || "Error registering for session.");
      setShowRegisterModal(false);
      setSelectedSession(null);
    }
  };

  const handleCancelClick = (session) => {
    setSelectedSession(session);
    setShowCancelModal(true);
  };

  const handleCancelRegistration = async () => {
    try {
      await axios.delete(`${API_BASE_URL}/${selectedSession._id}/register`, { headers: { Authorization: `Bearer ${token}` } });
      setSuccessMessage("Registration cancelled successfully!");
      setShowCancelModal(false);
      setShowRegisterModal(false);
      setSelectedSession(null);
      fetchSessions();
    } catch (err) {
      setError(err.response?.data?.message || "Error cancelling registration.");
      setShowCancelModal(false);
      setShowRegisterModal(false);
      setSelectedSession(null);
    }
  };

  const isUserRegistered = (session) => {
    return session.attendees?.some(attendee => attendee._id === user._id || attendee === user._id);
  };

  // UPDATED: Handle session click with past/cancelled check
  const handleSessionClick = (session) => {
    const isPast = isPastSession(session);
    const isCancelled = session.status === 'cancelled';
    
    // If past or cancelled, show details only
    if (isPast || isCancelled) {
      setSelectedSession(session);
      setShowDetailsModal(true);
      return;
    }

    if (!isEventsOffice) {
      if (isUserRegistered(session)) {
        setSelectedSession(session);
        setShowCancelModal(true);
      } else {
        setSelectedSession(session);
        setShowRegisterModal(true);
      }
    } else {
      handleEditClick(session);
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

  // -- Data Filtering Helpers --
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

  // -- Calendar Logic --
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

  // UPDATED: Calendar rendering with past session styling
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
            {daySessions.map(session => {
              const isPast = isPastSession(session);
              const isCancelled = session.status === 'cancelled';
              return (
                <div
                  key={session._id}
                  className={`calendar-session ${isUserRegistered(session) ? 'registered' : ''} ${isPast ? 'past' : ''} ${isCancelled ? 'cancelled' : ''}`}
                  onClick={() => handleSessionClick(session)}
                  style={{ cursor: (isPast || isCancelled) ? 'pointer' : 'pointer' }}
                  title={`${session.type} - ${session.time}${isUserRegistered(session) ? ' (Registered)' : ''}${isPast ? ' (Past)' : ''}${isCancelled ? ' (Cancelled)' : ''}`}
                >
                  <span className="session-type">{session.type}</span>
                  <span className="session-time">{session.time}</span>
                  {isUserRegistered(session) && !isPast && !isCancelled && <span style={{ fontSize: '0.7rem', color: '#6ee7b7' }}>✓</span>}
                  {isPast && <span style={{ fontSize: '0.7rem', color: '#64748b' }}>⏱</span>}
                  {isCancelled && <span style={{ fontSize: '0.7rem', color: '#f87171' }}>✕</span>}
                </div>
              );
            })}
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

  // --- RENDER ---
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
            <div className="pd-topbar-right">
                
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

                {canHaveWallet && (
                    <button className="wallet-display" onClick={() => setIsWalletModalOpen(true)}>
                        <Wallet size={18} weight="duotone" />
                        <span>{balance !== null ? `EGP ${balance.toFixed(2)}` : "Loading..."}</span>
                    </button>
                )}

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

        <main className="pd-main">
            <div className="content-max-width" style={{margin: '0 auto'}}>
                
                <button className="gym-backbtn" onClick={() => navigate(-1)} style={{marginTop: '1rem'}}>
                    <CaretLeft size={18} weight="bold" />
                    <span>Back</span>
                </button>

                <div className="page-header">
                    <div className="header-content">
                        <h2 className="gym-title">Gym Sessions</h2>
                    </div>
                    {isEventsOffice && (
                        <button className="gym-createbtn" onClick={() => { setFormData(initialFormData); setEditingSession(null); setShowModal(true); }}>
                            <Plus size={20} weight="bold" />
                            <span>New Session</span>
                        </button>
                    )}
                </div>

                {successMessage && <div className="msg-success"><span className="msg-icon">✓</span>{successMessage}</div>}
                {error && <div className="msg-error"><span className="msg-icon">⚠</span>{error}</div>}

                <div className="view-controls">
                    <div className="filter-section">
                        {availableMonths.length > 0 && (
                            <div className="month-filter-wrapper">
                                <Calendar size={18} weight="duotone" className="filter-icon" />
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
                    </div>
                ) : (
                    <div className="sessions-modern-grid">
                        {filteredSessions.map((s) => {
                            const status = s.status || "active";
                            const isCancelled = status === "cancelled";
                            const isPast = isPastSession(s);
                            const attendancePercentage = ((s.attendees?.length || 0) / s.maxParticipants) * 100;

                            return (
    <div key={s._id} className={`session-modern-card ${isCancelled ? 'is-cancelled' : ''} ${isPast ? 'is-past' : ''}`}>
        <div className="card-header">
            <div className="session-type-badge"><Tag size={16} weight="duotone" /><span>{s.type}</span></div>
            <span className={`gym-status gym-status-${isPast ? 'past' : status}`}>
              {isPast ? "Past" : isCancelled ? "Cancelled" : "Active"}
            </span>
        </div>
        <div className="card-body">
            <div className="session-info-grid">
                <div className="info-item">
                    <Calendar size={18} weight="duotone" className="info-icon" />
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
                <div className="capacity-bar">
                    <div className="capacity-bar-fill" style={{ width: `${attendancePercentage}%` }}></div>
                </div>
                <span className="capacity-percentage">{Math.round(attendancePercentage)}% Full</span>
            </div>
        </div>
        <div className="card-actions">
            {!isEventsOffice ? (
                // Show details button for past/cancelled sessions
                (isPast || isCancelled) ? (
                    <button
                        className="action-btn btn-view-details"
                        onClick={() => handleSessionClick(s)}
                    >
                        <CalendarBlank size={18} weight="duotone" />
                        <span>View Details</span>
                    </button>
                ) : (
                    // Show register/cancel for active future sessions
                    isUserRegistered(s) ? (
                        <button
                            className="action-btn btn-cancel-registration"
                            onClick={() => handleCancelClick(s)}
                        >
                            <XCircle size={18} weight="duotone" />
                            <span>Cancel Registration</span>
                        </button>
                    ) : (
                        <button
                            className="action-btn btn-register"
                            onClick={() => handleSessionClick(s)}
                            disabled={s.attendees?.length >= s.maxParticipants}
                        >
                            <Plus size={18} weight="duotone" />
                            <span>{s.attendees?.length >= s.maxParticipants ? 'Full' : 'Register'}</span>
                        </button>
                    )
                )
            ) : (
                <>
                    {!isCancelled && !isPast && (
                        <>
                            <button className="action-btn btn-edit" onClick={() => handleEditClick(s)} title="Edit Session">
                                <PencilSimple size={18} weight="duotone" />
                                <span>Edit</span>
                            </button>
                            <button className="action-btn btn-cancel" onClick={() => cancelSession(s._id)} title="Cancel Session">
                                <XCircle size={18} weight="duotone" />
                                <span>Cancel</span>
                            </button>
                        </>
                    )}
                    <button className="action-btn btn-delete" onClick={() => deleteSession(s._id)} title="Delete Session">
                        <Trash size={18} weight="duotone" />
                        <span>Delete</span>
                    </button>
                </>
            )}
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

        {canHaveWallet && (
            <WalletModal
                isOpen={isWalletModalOpen}
                onClose={() => setIsWalletModalOpen(false)}
                onWalletUpdate={() => fetchBalance()}
            />
        )}

        {/* Details Modal for Past/Cancelled Sessions */}
        {showDetailsModal && selectedSession && (
          <div className="modal-overlay" onClick={() => { setShowDetailsModal(false); setSelectedSession(null); }}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '450px' }}>
              <div className="modal-header">
                <h2 className="modal-title">Session Details</h2>
                <button onClick={() => { setShowDetailsModal(false); setSelectedSession(null); }} className="modal-close-btn">
                  <X size={24} weight="bold" />
                </button>
              </div>
              <div style={{ padding: '1rem 0' }}>
                <div className="session-info-grid" style={{ gridTemplateColumns: '1fr', gap: '0.75rem', marginBottom: '1.5rem' }}>
                  <div className="info-item">
                    <Tag size={18} weight="duotone" className="info-icon" />
                    <div className="info-content">
                      <span className="info-label">Session Type</span>
                      <span className="info-value" style={{ textTransform: 'capitalize' }}>{selectedSession.type}</span>
                    </div>
                  </div>
                  <div className="info-item">
                    <Calendar size={18} weight="duotone" className="info-icon" />
                    <div className="info-content">
                      <span className="info-label">Date</span>
                      <span className="info-value">{new Date(selectedSession.date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}</span>
                    </div>
                  </div>
                  <div className="info-item">
                    <Clock size={18} weight="duotone" className="info-icon" />
                    <div className="info-content">
                      <span className="info-label">Time</span>
                      <span className="info-value">{selectedSession.time}</span>
                    </div>
                  </div>
                  <div className="info-item">
                    <Timer size={18} weight="duotone" className="info-icon" />
                    <div className="info-content">
                      <span className="info-label">Duration</span>
                      <span className="info-value">{selectedSession.duration} minutes</span>
                    </div>
                  </div>
                  <div className="info-item">
                    <Users size={18} weight="duotone" className="info-icon" />
                    <div className="info-content">
                      <span className="info-label">Attendance</span>
                      <span className="info-value">{selectedSession.attendees?.length || 0} / {selectedSession.maxParticipants}</span>
                    </div>
                  </div>
                  {selectedSession.status === 'cancelled' && (
                    <div style={{ 
                      background: 'rgba(239, 68, 68, 0.15)', 
                      border: '1px solid rgba(239, 68, 68, 0.3)',
                      padding: '0.75rem',
                      borderRadius: '6px',
                      color: '#fca5a5',
                      fontSize: '0.875rem',
                      marginTop: '0.5rem'
                    }}>
                      ⚠️ This session has been cancelled
                    </div>
                  )}
                  {isPastSession(selectedSession) && selectedSession.status !== 'cancelled' && (
                    <div style={{ 
                      background: 'rgba(71, 85, 105, 0.15)', 
                      border: '1px solid rgba(71, 85, 105, 0.3)',
                      padding: '0.75rem',
                      borderRadius: '6px',
                      color: '#94a3b8',
                      fontSize: '0.875rem',
                      marginTop: '0.5rem'
                    }}>
                      ⏱ This session has already passed
                    </div>
                  )}
                </div>
                <button 
                  className="btn-modal-submit" 
                  onClick={() => { setShowDetailsModal(false); setSelectedSession(null); }}
                  style={{ background: 'rgba(59, 130, 246, 0.2)', border: '1px solid rgba(59, 130, 246, 0.4)', color: '#93c5fd' }}
                >
                  <span>Close</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {showCancelModal && selectedSession && (
          <div className="modal-overlay" onClick={() => { setShowCancelModal(false); setSelectedSession(null); }}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '450px' }}>
              <div className="modal-header">
                <h2 className="modal-title">Cancel Registration</h2>
                <button onClick={() => { setShowCancelModal(false); setSelectedSession(null); }} className="modal-close-btn">
                  <X size={24} weight="bold" />
                </button>
              </div>
              <div style={{ padding: '1rem 0' }}>
                <p style={{ color: 'var(--text-secondary)', fontSize: '1rem', marginBottom: '1.5rem' }}>
                  Are you sure you want to cancel your registration for this session?
                </p>
                <div className="session-info-grid" style={{ gridTemplateColumns: '1fr', gap: '0.75rem', marginBottom: '1.5rem' }}>
                  <div className="info-item">
                    <Tag size={18} weight="duotone" className="info-icon" />
                    <div className="info-content">
                      <span className="info-label">Session Type</span>
                      <span className="info-value" style={{ textTransform: 'capitalize' }}>{selectedSession.type}</span>
                    </div>
                  </div>
                  <div className="info-item">
                    <Calendar size={18} weight="duotone" className="info-icon" />
                    <div className="info-content">
                      <span className="info-label">Date</span>
                      <span className="info-value">{new Date(selectedSession.date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}</span>
                    </div>
                  </div>
                  <div className="info-item">
                    <Clock size={18} weight="duotone" className="info-icon" />
                    <div className="info-content">
                      <span className="info-label">Time</span>
                      <span className="info-value">{selectedSession.time}</span>
                    </div>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '0.75rem' }}>
                  <button 
                    className="btn-modal-submit" 
                    onClick={() => { setShowCancelModal(false); setSelectedSession(null); }}
                    style={{ background: 'var(--card-bg)', border: '1px solid var(--card-border)', color: 'var(--text-primary)', flex: 1 }}
                  >
                    <span>Keep Registration</span>
                  </button>
                  <button 
                    className="btn-modal-submit" 
                    onClick={handleCancelRegistration}
                    style={{ background: 'rgba(239, 68, 68, 0.2)', border: '1px solid rgba(239, 68, 68, 0.4)', color: '#fca5a5', flex: 1 }}
                  >
                    <span>Yes, Cancel</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {showRegisterModal && selectedSession && (
          <div className="modal-overlay" onClick={() => { setShowRegisterModal(false); setSelectedSession(null); }}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '450px' }}>
              <div className="modal-header">
                <h2 className="modal-title">Register for Session</h2>
                <button onClick={() => { setShowRegisterModal(false); setSelectedSession(null); }} className="modal-close-btn">
                  <X size={24} weight="bold" />
                </button>
              </div>
              <div style={{ padding: '1rem 0' }}>
                <p style={{ color: 'var(--text-secondary)', fontSize: '1rem', marginBottom: '1.5rem' }}>
                  Confirm your registration for this gym session:
                </p>
                <div className="session-info-grid" style={{ gridTemplateColumns: '1fr', gap: '0.75rem', marginBottom: '1.5rem' }}>
                  <div className="info-item">
                    <Tag size={18} weight="duotone" className="info-icon" />
                    <div className="info-content">
                      <span className="info-label">Session Type</span>
                      <span className="info-value" style={{ textTransform: 'capitalize' }}>{selectedSession.type}</span>
                    </div>
                  </div>
                  <div className="info-item">
                    <Calendar size={18} weight="duotone" className="info-icon" />
                    <div className="info-content">
                      <span className="info-label">Date</span>
                      <span className="info-value">{new Date(selectedSession.date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}</span>
                    </div>
                  </div>
                  <div className="info-item">
                    <Clock size={18} weight="duotone" className="info-icon" />
                    <div className="info-content">
                      <span className="info-label">Time</span>
                      <span className="info-value">{selectedSession.time}</span>
                    </div>
                  </div>
                  <div className="info-item">
                    <Timer size={18} weight="duotone" className="info-icon" />
                    <div className="info-content">
                      <span className="info-label">Duration</span>
                      <span className="info-value">{selectedSession.duration} minutes</span>
                    </div>
                  </div>
                  <div className="info-item">
                    <Users size={18} weight="duotone" className="info-icon" />
                    <div className="info-content">
                      <span className="info-label">Available Spots</span>
                      <span className="info-value">{selectedSession.maxParticipants - (selectedSession.attendees?.length || 0)} / {selectedSession.maxParticipants}</span>
                    </div>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '0.75rem' }}>
                  <button 
                    className="btn-modal-submit" 
                    onClick={() => { setShowRegisterModal(false); setSelectedSession(null); }}
                    style={{ background: 'var(--card-bg)', border: '1px solid var(--card-border)', color: 'var(--text-primary)', flex: 1 }}
                  >
                    <span>Cancel</span>
                  </button>
                  <button 
                    className="btn-modal-submit" 
                    onClick={() => handleRegister(selectedSession._id)}
                    style={{ background: 'rgba(59, 130, 246, 0.2)', border: '1px solid rgba(59, 130, 246, 0.4)', color: '#93c5fd', flex: 1 }}
                  >
                    <span>Confirm Registration</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
    </div>
  );
}

export default GymSession;
