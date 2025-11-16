import React, { useEffect, useState, useCallback } from "react";
import "./GymSessionView.css";
import { useNavigate } from 'react-router-dom';
import Header from "../../components/Header"; // Import the Header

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
  }, [token]); // Added token dependency

  useEffect(() => {
    fetchSessions();
  }, [fetchSessions]); // fetchSessions is now memoized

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

  const handleBackNavigation = () => {
    // Navigate to the appropriate dashboard based on user role
    switch (user.role) {
      case 'admin':
        navigate('/admin');
        break;
      case 'events_office':
        navigate('/eventsofficedashboard');
        break;
      case 'professor':
        navigate('/professor/dashboard'); // Corrected path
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

  // Not authenticated
  if (!token) {
    return (
      <div className="gs-view-container">
        <Header />
        <div className="gs-view-messagebox">
          <h2>Authentication Required</h2>
          <p>Please log in to view and register for gym sessions.</p>
        </div>
      </div>
    );
  }

  // Loading state
  if (loading) {
    return (
      <div className="gs-view-container">
        <Header />
        <div className="loader">
          <div className="loader-spinner"></div>
          <p className="loader-text">Loading gym sessions...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="gs-view-container">
      <Header />
      <div className="gs-view-content">
        <button 
          className="gs-view-backbtn" 
          onClick={handleBackNavigation}
          aria-label="Go back"
        >
          ← Back
        </button>
        
        <h1 className="gs-view-title">Gym Sessions</h1>

        {successMessage && (
          <div className="gs-view-success">
            ✓ {successMessage}
          </div>
        )}

        {error && (
          <div className="gs-view-error">
            ✗ {error}
          </div>
        )}

        {sessions.length === 0 ? (
          <div className="gs-view-messagebox">
            <p>No gym sessions available at the moment.</p>
          </div>
        ) : (
          <div className="gs-view-list">
            {sessions.map((session) => {
              const attendees = session.attendees || [];
              const isRegistered = attendees.some(a => 
                typeof a === 'string' ? a === currentUserId : a._id === currentUserId
              );
              const isFull = attendees.length >= session.maxParticipants;
              const isLoading = actionLoading[session._id];
              const { date, time } = formatDateTime(session.date, session.time);

              return (
                <div key={session._id} className={`gs-view-card ${isRegistered ? 'registered' : ''}`}>
                  <div className="gs-view-card-header">
                    <div>
                      <h3>{session.type}</h3>
                      <div className="gs-view-card-info">
                        <p>📅 Date: {date}</p>
                        <p>🕐 Time: {time}</p>
                        <p>⏱️ Duration: {session.duration} minutes</p>
                      </div>
                    </div>
                    <div className="gs-view-header-right">
                      <div className={`gs-view-participants ${isFull ? 'full' : 'available'}`}>
                        {attendees.length} / {session.maxParticipants} participants
                      </div>
                      {isRegistered && (
                        <div className="gs-view-registered-text">
                          ✓ You're registered
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="gs-view-card-footer">
                    <button
                      className={`session-btn ${isRegistered ? 'cancel' : isFull ? 'disabled' : 'register'}`}
                      onClick={() => isRegistered ? handleCancelAttendance(session._id) : handleRegister(session._id)}
                      disabled={isLoading || (isFull && !isRegistered)} // Can still cancel if full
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
    </div>
  );
}

export default SessionRegistrationView;