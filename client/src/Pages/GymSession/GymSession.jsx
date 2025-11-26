import React, { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import Header from "../../components/Header";
import "./GymSession.css";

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
} from "phosphor-react";

const API_BASE_URL = "http://localhost:3000/api/gym-sessions";
const SESSION_TYPES = ["yoga", "pilates", "aerobics", "zumba", "cross circuit", "kick-boxing"];

// Custom Modal Component for Create/Edit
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

  return (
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
            <div className="form-icon-wrapper">
              <Tag size={20} weight="duotone" />
            </div>
            <div className="form-input-wrapper">
              <label htmlFor="type" className="form-label">Session Type</label>
              <select
                id="type"
                name="type"
                value={formData.type}
                onChange={handleChange}
                disabled={isEditing}
                className={`form-input ${isEditing ? 'disabled' : ''}`}
              >
                {SESSION_TYPES.map(type => (
                  <option key={type} value={type}>{type.charAt(0).toUpperCase() + type.slice(1)}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-group">
            <div className="form-icon-wrapper">
              <Calendar size={20} weight="duotone" />
            </div>
            <div className="form-input-wrapper">
              <label htmlFor="date" className="form-label">Date</label>
              <input
                id="date"
                name="date"
                type="date"
                value={formData.date}
                onChange={handleChange}
                min={minDate}
                required
                className="form-input"
              />
            </div>
          </div>

          <div className="form-group">
            <div className="form-icon-wrapper">
              <Clock size={20} weight="duotone" />
            </div>
            <div className="form-input-wrapper">
              <label htmlFor="time" className="form-label">Time</label>
              <input
                id="time"
                name="time"
                type="time"
                value={formData.time}
                onChange={handleChange}
                required
                className="form-input"
              />
            </div>
          </div>

          <div className="form-group">
            <div className="form-icon-wrapper">
              <Timer size={20} weight="duotone" />
            </div>
            <div className="form-input-wrapper">
              <label htmlFor="duration" className="form-label">Duration (minutes)</label>
              <input
                id="duration"
                name="duration"
                type="number"
                value={formData.duration}
                onChange={handleChange}
                min="30"
                max="120"
                step="5"
                required
                className="form-input"
              />
            </div>
          </div>

          <div className="form-group">
            <div className="form-icon-wrapper">
              <Users size={20} weight="duotone" />
            </div>
            <div className="form-input-wrapper">
              <label htmlFor="maxParticipants" className="form-label">Max Participants</label>
              <input
                id="maxParticipants"
                name="maxParticipants"
                type="number"
                value={formData.maxParticipants}
                onChange={handleChange}
                min="10"
                max="50"
                disabled={isEditing}
                required
                className={`form-input ${isEditing ? 'disabled' : ''}`}
              />
            </div>
          </div>

          <button type="submit" className="btn-modal-submit">
            <span>{isEditing ? "Save Changes" : "Create Session"}</span>
          </button>
        </form>
      </div>
    </div>
  );
};

function GymSession() {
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
  const navigate = useNavigate();

  const token = localStorage.getItem("token");
  const user = JSON.parse(localStorage.getItem("user"));

  const initialFormData = {
    date: "",
    time: "",
    duration: 30,
    type: "yoga",
    maxParticipants: 20,
  };

  const [formData, setFormData] = useState(initialFormData);

  const closeModal = () => {
    setShowModal(false);
    setEditingSession(null);
    setFormData(initialFormData);
  };

  const fetchSessions = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const url = filterStatus === "all" ? API_BASE_URL : `${API_BASE_URL}?status=${filterStatus}`;
      
      const res = await axios.get(url, {
        headers: { Authorization: `Bearer ${token}` },
      });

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
  }, [fetchSessions]);

  // Get available months from sessions
  const getAvailableMonths = () => {
    const months = new Set();
    sessions.forEach(session => {
      const date = new Date(session.date);
      const monthYear = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      months.add(monthYear);
    });
    return Array.from(months).sort();
  };

  // Filter sessions by month
  const getFilteredSessions = () => {
    if (filterMonth === "all") return sessions;
    
    return sessions.filter(session => {
      const date = new Date(session.date);
      const sessionMonthYear = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      return sessionMonthYear === filterMonth;
    });
  };

  const filteredSessions = getFilteredSessions();
  const availableMonths = getAvailableMonths();

  const handleCreate = async () => {
    try {
      await axios.post(API_BASE_URL, formData, {
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      });
      setSuccessMessage("Session created successfully");
      closeModal();
      fetchSessions();
    } catch (err) {
      console.error("Create Error:", err);
      setError("Error creating session.");
    }
  };

  const handleUpdate = async () => {
    try {
      await axios.put(`${API_BASE_URL}/${editingSession._id}`, {
        date: formData.date,
        time: formData.time,
        duration: formData.duration,
      }, {
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      });
      setSuccessMessage("Session updated successfully");
      closeModal();
      fetchSessions();
    } catch (err) {
      console.error("Update Error:", err);
      setError("Error updating session.");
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

  const cancelSession = async (id) => {
    if (window.confirm("Are you sure you want to cancel this session?")) {
      try {
        await axios.put(`${API_BASE_URL}/${id}`, { status: "cancelled" }, {
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
        });
        setSuccessMessage("Session cancelled successfully");
        fetchSessions();
      } catch (err) {
        console.error("Cancel Error:", err);
        setError("Error cancelling session.");
      }
    }
  };

  const deleteSession = async (id) => {
    if (window.confirm("Are you sure you want to delete this session permanently?")) {
      try {
        await axios.delete(`${API_BASE_URL}/${id}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setSuccessMessage("Session deleted successfully");
        fetchSessions();
      } catch (err) {
        console.error("Delete Error:", err);
        setError("Error deleting session.");
      }
    }
  };

  // Calendar helper functions
  const getDaysInMonth = (date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();

    return { daysInMonth, startingDayOfWeek, year, month };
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
    const monthNames = ["January", "February", "March", "April", "May", "June",
                        "July", "August", "September", "October", "November", "December"];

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
          <button onClick={() => changeMonth(-1)} className="month-nav-btn">
            <CaretLeft size={20} weight="bold" />
          </button>
          <h3 className="calendar-month-title">
            {monthNames[month]} {year}
          </h3>
          <button onClick={() => changeMonth(1)} className="month-nav-btn">
            <CaretRight size={20} weight="bold" />
          </button>
        </div>
        <div className="calendar-weekdays">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
            <div key={day} className="weekday">{day}</div>
          ))}
        </div>
        <div className="calendar-grid">
          {days}
        </div>
      </div>
    );
  };

  if (!user || (user.role !== "events_office")) {
    return (
      <div className="gym-container">
        <Header />
        <div className="msg-error" style={{ margin: '2rem' }}>
          Access denied: Events Office role required.
        </div>
      </div>
    );
  }

  return (
    <div className="gym-container">
      <Header />
      
      <div className="content-max-width">
        <button 
          className="gym-backbtn" 
          onClick={() => navigate('/eventsofficedashboard')}
        >
          <CaretLeft size={18} weight="bold" />
          <span>Back to Dashboard</span>
        </button>

        <div className="page-header">
          <div className="header-content">
            <h2 className="gym-title">Gym Sessions</h2>
          </div>
          <button
            className="gym-createbtn"
            onClick={() => { setFormData(initialFormData); setEditingSession(null); setShowModal(true); }}
          >
            <Plus size={20} weight="bold" />
            <span>New Session</span>
          </button>
        </div>

        {successMessage && (
          <div className="msg-success">
            <span className="msg-icon">✓</span>
            {successMessage}
          </div>
        )}
        {error && (
          <div className="msg-error">
            <span className="msg-icon">⚠</span>
            {error}
          </div>
        )}

        <div className="view-controls">
          <div className="filter-section">
            <Funnel size={18} weight="duotone" className="filter-icon" />
            <div className="filter-group">
              {["all", "active", "cancelled"].map((status) => (
                <button
                  key={status}
                  onClick={() => setFilterStatus(status)}
                  className={`btn-filter ${filterStatus === status ? "active" : ""}`}
                >
                  {status.charAt(0).toUpperCase() + status.slice(1)}
                </button>
              ))}
            </div>
            
            {availableMonths.length > 0 && (
              <div className="month-filter-wrapper">
                <Calendar size={18} weight="duotone" className="filter-icon" />
                <select
                  value={filterMonth}
                  onChange={(e) => setFilterMonth(e.target.value)}
                  className="month-filter-select"
                >
                  <option value="all">All Months</option>
                  {availableMonths.map(month => {
                    const [year, monthNum] = month.split('-');
                    const monthName = new Date(year, parseInt(monthNum) - 1).toLocaleString('default', { month: 'long' });
                    return (
                      <option key={month} value={month}>
                        {monthName} {year}
                      </option>
                    );
                  })}
                </select>
              </div>
            )}
          </div>

          <div className="view-toggle">
            <button
              onClick={() => setViewMode("list")}
              className={`view-btn ${viewMode === "list" ? "active" : ""}`}
            >
              <List size={20} weight="duotone" />
              <span>List</span>
            </button>
            <button
              onClick={() => setViewMode("calendar")}
              className={`view-btn ${viewMode === "calendar" ? "active" : ""}`}
            >
              <CalendarBlank size={20} weight="duotone" />
              <span>Calendar</span>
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
            <div className="empty-icon">
              <CalendarBlank size={64} weight="thin" />
            </div>
            <h3>No {filterStatus !== "all" ? filterStatus : ""} sessions found {filterMonth !== "all" ? "for selected month" : ""}</h3>
            <p>Create your first session to get started</p>
          </div>
        ) : (
          <div className="sessions-modern-grid">
            {filteredSessions.map((s) => {
              const status = s.status || "active";
              const isCancelled = status === "cancelled";
              const attendancePercentage = ((s.attendees?.length || 0) / s.maxParticipants) * 100;

              return (
                <div
                  key={s._id}
                  className={`session-modern-card ${isCancelled ? 'is-cancelled' : ''}`}
                >
                  <div className="card-header">
                    <div className="session-type-badge">
                      <Tag size={16} weight="duotone" />
                      <span>{s.type}</span>
                    </div>
                    <span className={`gym-status gym-status-${status}`}>
                      {isCancelled ? "Cancelled" : "Active"}
                    </span>
                  </div>

                  <div className="card-body">
                    <div className="session-info-grid">
                      <div className="info-item">
                        <Calendar size={18} weight="duotone" className="info-icon" />
                        <div className="info-content">
                          <span className="info-label">Date</span>
                          <span className="info-value">{new Date(s.date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}</span>
                        </div>
                      </div>

                      <div className="info-item">
                        <Clock size={18} weight="duotone" className="info-icon" />
                        <div className="info-content">
                          <span className="info-label">Time</span>
                          <span className="info-value">{s.time}</span>
                        </div>
                      </div>

                      <div className="info-item">
                        <Timer size={18} weight="duotone" className="info-icon" />
                        <div className="info-content">
                          <span className="info-label">Duration</span>
                          <span className="info-value">{s.duration} mins</span>
                        </div>
                      </div>

                      <div className="info-item">
                        <Users size={18} weight="duotone" className="info-icon" />
                        <div className="info-content">
                          <span className="info-label">Capacity</span>
                          <span className="info-value">{s.attendees?.length || 0} / {s.maxParticipants}</span>
                        </div>
                      </div>
                    </div>

                    <div className="capacity-bar-container">
                      <div className="capacity-bar">
                        <div 
                          className="capacity-bar-fill" 
                          style={{ width: `${attendancePercentage}%` }}
                        ></div>
                      </div>
                      <span className="capacity-percentage">{Math.round(attendancePercentage)}% Full</span>
                    </div>
                  </div>

                  <div className="card-actions">
                    {!isCancelled && (
                      <button
                        className="action-btn btn-edit"
                        onClick={() => handleEditClick(s)}
                        title="Edit Session"
                      >
                        <PencilSimple size={18} weight="duotone" />
                        <span>Edit</span>
                      </button>
                    )}
                    {!isCancelled && (
                      <button 
                        className="action-btn btn-cancel" 
                        onClick={() => cancelSession(s._id)}
                        title="Cancel Session"
                      >
                        <XCircle size={18} weight="duotone" />
                        <span>Cancel</span>
                      </button>
                    )}
                    <button 
                      className="action-btn btn-delete" 
                      onClick={() => deleteSession(s._id)}
                      title="Delete Session"
                    >
                      <Trash size={18} weight="duotone" />
                      <span>Delete</span>
                      </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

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