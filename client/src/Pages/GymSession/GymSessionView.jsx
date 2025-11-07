import React, { useEffect, useState } from "react";
import "./GymSession.css";

function GymSessionView() {
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const token = localStorage.getItem("token");

  // API call relies on the fixed backend to return only non-cancelled sessions 
  const apiEndpoint = "http://localhost:3000/api/gym-sessions"; 

  useEffect(() => {
    fetchSessions();
  }, []);

  const fetchSessions = async () => {
    try {
      setLoading(true);
      const res = await fetch(apiEndpoint, {
        headers: { Authorization: `Bearer ${token}` },
      });
      
      if (!res.ok) throw new Error("Failed to fetch sessions");
      
      const data = await res.json();
      
      // 1. Ensure data is an array
      const sessionData = Array.isArray(data) ? data : data.sessions || [];

      // 2. Sort sessions by date and time
      const sortedSessions = sessionData.sort((a, b) => {
            const dateA = new Date(`${a.date}T${a.time}`);
            const dateB = new Date(`${b.date}T${b.time}`);
            return dateA - dateB;
      });
      
      setSessions(sortedSessions);
      setError(null);
    } catch (err) {
      console.error("Error fetching sessions:", err);
      setError("Failed to load sessions");
    } finally {
      setLoading(false);
    }
  };const now = new Date();
  const upcomingSessions = sessions.filter(s => {
      // Create a combined Date object for accurate comparison
      const sessionDateTime = new Date(`${s.date}T${s.time}`);
      return sessionDateTime > now;
  });

  if (loading)
    return (
      <div className="gym-container">
        <h2>Loading sessions...</h2>
      </div>
    );

  if (error)
    return (
      <div className="gym-container">
        <h2>{error}</h2>
      </div>
    );

  return (
    <div className="gym-container">
      <h1>Upcoming Gym Sessions</h1>

      {upcomingSessions.length === 0 ? (
        <p className="no-sessions">No upcoming gym sessions available</p>
      ) : (
        <div className="sessions-grid">
          {upcomingSessions.map((session) => (
            <div key={session._id} className="session-card">
              <div className="session-header">
                <h3>{session.type}</h3>
                {/* Display date and time clearly */}
                <span className="session-date">
                  {new Date(session.date).toLocaleDateString()}
                </span>
              </div>

              <div className="session-details">
                <p>
                  <strong>Time:</strong> {session.time}
                </p>
                <p>
                  <strong>Duration:</strong> {session.duration} minutes
                </p>
                <p>
                  <strong>Max Participants:</strong> {session.maxParticipants}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default GymSessionView;