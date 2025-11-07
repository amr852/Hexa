import React, { useEffect, useState } from "react";
import "./GymSession.css";

function GymSessionView() {
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const token = localStorage.getItem("token");

  useEffect(() => {
    fetchSessions();
  }, []);

  const fetchSessions = async () => {
    try {
      setLoading(true);
      const res = await fetch("http://localhost:3000/api/gym-sessions", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("Failed to fetch sessions");
      const data = await res.json();
      setSessions(Array.isArray(data) ? data : data.sessions || []);
      setError(null);
    } catch (err) {
      console.error("Error fetching sessions:", err);
      setError("Failed to load sessions");
    } finally {
      setLoading(false);
    }
  };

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
      <h1>Gym Sessions</h1>

      {sessions.length === 0 ? (
        <p className="no-sessions">No gym sessions available</p>
      ) : (
        <div className="sessions-grid">
          {sessions.map((session) => (
            <div key={session._id} className="session-card">
              <div className="session-header">
                <h3>{session.type}</h3>
                <span className="session-date">
                  {session.date
                    ? `${new Date(session.date).toLocaleDateString()} ${
                        session.time || ""
                      }`
                    : ""}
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
