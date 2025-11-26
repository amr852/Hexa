import React, { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import "./GymSessionView.css";
import Header from "../../components/Header";

import {
  Calendar,
  Clock,
  Users,
  Timer,
  Tag,
  CaretLeft,
  CaretRight,
  CheckCircle,
  XCircle,
} from "phosphor-react";

const API_BASE_URL = "http://localhost:3000/api/gym-sessions";

function GymSessionView() {
  const navigate = useNavigate();
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [successMessage, setSuccessMessage] = useState(null);
  const [actionLoading, setActionLoading] = useState({});
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedSession, setSelectedSession] = useState(null);

  const token = typeof localStorage !== 'undefined' ? localStorage.getItem("token") : null;
  const user = typeof localStorage !== 'undefined' ? JSON.parse(localStorage.getItem("user")) || {} : {};
  const currentUserId = user?._id || (typeof localStorage !== 'undefined' ? localStorage.getItem("userId") : null);

  const fetchSessions = useCallback(async () => {
    if (!token) {
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      setError(null);
      const res = await fetch(API_BASE_URL, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.message || "Failed to fetch sessions");
      }
      const data = await res.json();
      setSessions(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Fetch error:", err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchSessions();
  }, [fetchSessions]);

  const handleRegister = async (sessionId) => {
    if (!token) return;
    setError(null);
    setSuccessMessage(null);
    setActionLoading(prev => ({ ...prev, [sessionId]: true }));
    try {
      const res = await fetch(`${API_BASE_URL}/${sessionId}/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        }
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.message || "Failed to register");
      setSuccessMessage(result.message);
      setSelectedSession(null);
      fetchSessions();
    } catch (err) {
      console.error("Registration error:", err);
      setError(err.message);
    } finally {
      setActionLoading(prev => ({ ...prev, [sessionId]: false }));
    }
  };

  const handleCancelAttendance = async (sessionId) => {
    if (!token) return;
    setError(null);
    setSuccessMessage(null);
    setActionLoading(prev => ({ ...prev, [sessionId]: true }));
    try {
      const res = await fetch(`${API_BASE_URL}/${sessionId}/register`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        }
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.message || "Failed to cancel attendance");
      setSuccessMessage(result.message);
      setSelectedSession(null);
      fetchSessions();
    } catch (err) {
      console.error("Cancellation error:", err);
      setError(err.message);
    } finally {
      setActionLoading(prev => ({ ...prev, [sessionId]: false }));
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

  const handleSessionClick = (session) => {
    setSelectedSession(session);
  };

  const closeSessionModal = () => {
    setSelectedSession(null);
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
            {daySessions.map(session => {
              const attendees = session.attendees || [];
              const isRegistered = attendees.some(a => 
                typeof a === 'string' ? a === currentUserId : a._id === currentUserId
              );
              return (
                <div
                  key={session._id}
                  className={`calendar-session ${session.status === 'cancelled' ? 'cancelled' : ''} ${isRegistered ? 'registered' : ''}`}
                  onClick={() => handleSessionClick(session)}
                  title={`${session.type} - ${session.time}`}
                >
                  <span className="session-type">{session.type}</span>
                  <span className="session-time">{session.time}</span>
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

  const SessionDetailModal = () => {
    if (!selectedSession) return null;

    const attendees = selectedSession.attendees || [];
    const isRegistered = attendees.some(a => 
      typeof a === 'string' ? a === currentUserId : a._id === currentUserId
    );
    const isFull = attendees.length >= selectedSession.maxParticipants;
    const isLoading = actionLoading[selectedSession._id];
    const attendancePercentage = (attendees.length / selectedSession.maxParticipants) * 100;
    const isCancelled = selectedSession.status === 'cancelled';

    return (
      <div className="modal-overlay" onClick={closeSessionModal}>
        <div className="modal-content session-detail-modal" onClick={(e) => e.stopPropagation()}>
          <div className="modal-header">
            <h2 className="modal-title">Session Details</h2>
            <button onClick={closeSessionModal} className="modal-close-btn">
              <XCircle size={24} weight="bold" />
            </button>
          </div>

          <div className="session-detail-body">
            <div className="session-type-badge-large">
              <Tag size={20} weight="duotone" />
              <span>{selectedSession.type}</span>
            </div>

            {isCancelled && (
              <div className="cancelled-notice">
                <XCircle size={20} weight="duotone" />
                <span>This session has been cancelled</span>
              </div>
            )}

            {isRegistered && !isCancelled && (
              <div className="registered-notice">
                <CheckCircle size={20} weight="duotone" />
                <span>You're registered for this session</span>
              </div>
            )}

            <div className="session-info-grid">
              <div className="info-item">
                <Calendar size={20} weight="duotone" className="info-icon" />
                <div className="info-content">
                  <span className="info-label">Date</span>
                  <span className="info-value">
                    {new Date(selectedSession.date).toLocaleDateString('en-US', { 
                      weekday: 'long', 
                      month: 'long', 
                      day: 'numeric',
                      year: 'numeric'
                    })}
                  </span>
                </div>
              </div>

              <div className="info-item">
                <Clock size={20} weight="duotone" className="info-icon" />
                <div className="info-content">
                  <span className="info-label">Time</span>
                  <span className="info-value">{selectedSession.time}</span>
                </div>
              </div>

              <div className="info-item">
                <Timer size={20} weight="duotone" className="info-icon" />
                <div className="info-content">
                  <span className="info-label">Duration</span>
                  <span className="info-value">{selectedSession.duration} minutes</span>
                </div>
              </div>

              <div className="info-item">
                <Users size={20} weight="duotone" className="info-icon" />
                <div className="info-content">
                  <span className="info-label">Capacity</span>
                  <span className="info-value">
                    {attendees.length} / {selectedSession.maxParticipants} participants
                  </span>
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
              <span className="capacity-percentage">
                {Math.round(attendancePercentage)}% Full
              </span>
            </div>

            {!isCancelled && (
              <div className="modal-actions">
                {isRegistered ? (
                  <button
                    className="btn-modal-submit btn-cancel-registration"
                    onClick={() => handleCancelAttendance(selectedSession._id)}
                    disabled={isLoading}
                  >
                    <XCircle size={20} weight="duotone" />
                    <span>{isLoading ? 'Canceling...' : 'Cancel Registration'}</span>
                  </button>
                ) : (
                  <button
                    className={`btn-modal-submit ${isFull ? 'btn-disabled' : ''}`}
                    onClick={() => handleRegister(selectedSession._id)}
                    disabled={isLoading || isFull}
                  >
                    <CheckCircle size={20} weight="duotone" />
                    <span>
                      {isLoading ? 'Registering...' : isFull ? 'Fully Booked' : 'Register Now'}
                    </span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  if (!token) {
    return (
      <div className="gym-container">
        <Header />
        <div className="content-max-width">
          <div className="msg-error">
            <span className="msg-icon">⚠</span>
            Authentication Required. Please log in to view gym sessions.
          </div>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="gym-container">
        <Header />
        <div className="content-max-width">
          <div className="loading-container">
            <div className="loading-spinner"></div>
            <p className="gym-loading">Loading gym sessions...</p>
          </div>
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
          onClick={handleBackNavigation}
        >
          <CaretLeft size={18} weight="bold" />
          <span>Back to Dashboard</span>
        </button>

        <div className="page-header">
          <div className="header-content">
            <h2 className="gym-title">Gym Sessions</h2>
          </div>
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

        {renderCalendar()}
      </div>

      <SessionDetailModal />
    </div>
  );
}

export default GymSessionView;