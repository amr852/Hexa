import React, { useEffect, useState } from "react";
import "./GymSessionView.css";
import { useNavigate } from 'react-router-dom';

const API_BASE_URL = "http://localhost:3000/api/gym-sessions";

// Format date and time for display
const formatDateTime = (date, time) => {
  const d = new Date(date);
  const dateStr = d.toLocaleDateString('en-US', { 
    weekday: 'short', 
    month: 'short', 
    day: 'numeric',
    year: 'numeric'
  });
  return { date: dateStr, time };
};

function SessionRegistrationView() {
  const navigate = useNavigate();
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [successMessage, setSuccessMessage] = useState(null);
  const [actionLoading, setActionLoading] = useState({});

  // Get auth details from localStorage
  const token = typeof localStorage !== 'undefined' ? localStorage.getItem("token") : null;
  const user = typeof localStorage !== 'undefined' ? JSON.parse(localStorage.getItem("user")) || {} : {};
  const currentUserId = user?._id || (typeof localStorage !== 'undefined' ? localStorage.getItem("userId") : null);

  // Fetch all sessions
  const fetchSessions = async () => {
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
  };

  useEffect(() => {
    fetchSessions();
  }, []);

  // Register for a session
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
      fetchSessions();
    } catch (err) {
      console.error("Registration error:", err);
      setError(err.message);
    } finally {
      setActionLoading(prev => ({ ...prev, [sessionId]: false }));
    }
  };

  // Cancel attendance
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
      fetchSessions();
    } catch (err) {
      console.error("Cancellation error:", err);
      setError(err.message);
    } finally {
      setActionLoading(prev => ({ ...prev, [sessionId]: false }));
    }
  };

  // Not authenticated
  if (!token) {
    return (
      <div className="session-dashboard">
        <div className="message-box">
          <h2>Authentication Required</h2>
          <p>Please log in to view and register for gym sessions.</p>
        </div>
      </div>
    );
  }

  // Loading state
  if (loading) {
    return (
      <div className="session-dashboard">
        <div className="loader">
          <div className="loader-spinner"></div>
          <p className="loader-text">Loading gym sessions...</p>
        </div>
      </div>
    );
  }
  const handleBackNavigation = () => {
    // Navigate to the appropriate dashboard based on user role for a more reliable UX
    switch (user.role) {
      case 'admin':
        navigate('/admin');
        break;
      case 'events_office':
        navigate('/eventsofficedashboard');
        break;
      case 'professor':
        navigate('/professor-dashboard');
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
        // Fallback for other roles or if history is preferred
        navigate(-1);
    }
  };

  return (
    <div className="session-dashboard">
      <button 
          className="events-back-button" 
          onClick={handleBackNavigation}
          aria-label="Go back"
        >
          ← Back
        </button>
      
      <h1>Gym Sessions</h1>

      {/* Success Message */}
      {successMessage && (
        <div className="message-success">
          ✓ {successMessage}
        </div>
      )}

      {/* Error Message */}
      {error && (
        <div className="message-error">
          ✗ {error}
        </div>
      )}

      {/* Sessions List */}
      {sessions.length === 0 ? (
        <div className="message-box">
          <p>No gym sessions available at the moment.</p>
        </div>
      ) : (
        <div className="sessions-list">
          {sessions.map((session) => {
            const attendees = session.attendees || [];
            const isRegistered = attendees.some(a => 
              typeof a === 'string' ? a === currentUserId : a._id === currentUserId
            );
            const isFull = attendees.length >= session.maxParticipants;
            const isLoading = actionLoading[session._id];
            const { date, time } = formatDateTime(session.date, session.time);

            return (
              <div key={session._id} className={`session-card ${isRegistered ? 'registered' : ''}`}>
                <div className="session-card-header">
                  <div>
                    <h3>{session.type}</h3>
                    <div className="session-card-info">
                      <p>📅 Date: {date}</p>
                      <p>🕐 Time: {time}</p>
                      <p>⏱️ Duration: {session.duration} minutes</p>
                    </div>
                  </div>
                  <div>
                    <div className={`session-card-participants ${isFull ? 'full' : 'available'}`}>
                      {attendees.length} / {session.maxParticipants} participants
                    </div>
                    {isRegistered && (
                      <div className="text-green-600 font-semibold text-sm mt-2">
                        ✓ You're registered
                      </div>
                    )}
                  </div>
                </div>

                <div className="mt-4">
                  <button
                    className={`session-btn ${isRegistered ? 'cancel' : isFull ? 'disabled' : 'register'}`}
                    onClick={() => isRegistered ? handleCancelAttendance(session._id) : handleRegister(session._id)}
                    disabled={isLoading || isFull}
                  >
                    {isLoading ? (isRegistered ? 'Canceling...' : 'Registering...') : (isRegistered ? 'Cancel Registration' : isFull ? 'Fully Booked' : 'Register Now')}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default SessionRegistrationView;
