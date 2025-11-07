import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./GymSession.css";

function GymSession() {
  const navigate = useNavigate();
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [selectedMonth, setSelectedMonth] = useState(""); // 🟢 Filter by Month
  const [formData, setFormData] = useState({
    date: "",
    time: "",
    duration: "",
    type: "",
    maxParticipants: "",
  });
  const [userRole, setUserRole] = useState(null);

  const token = localStorage.getItem("token");

  // Decode JWT
  const decodeToken = (token) => {
    if (!token) return null;
    try {
      const base64Url = token.split(".")[1];
      const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
      const jsonPayload = decodeURIComponent(
        atob(base64)
          .split("")
          .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
          .join("")
      );
      return JSON.parse(jsonPayload);
    } catch (err) {
      console.error("Error decoding token:", err);
      return null;
    }
  };

  // Fetch role + sessions
  useEffect(() => {
    let role = localStorage.getItem("userRole");

    if (!role && token) {
      const decoded = decodeToken(token);
      role = decoded?.role;
      if (role) localStorage.setItem("userRole", role);
    }

    setUserRole(role);
    fetchSessions();
  }, []);

  // 🟢 Automatically select current month on load
  useEffect(() => {
    const currentMonth = new Date().getMonth() + 1; // months are 0-indexed
    setSelectedMonth(currentMonth.toString());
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

  // Handle form input change
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]:
        name === "maxParticipants" || name === "duration"
          ? parseInt(value)
          : value,
    }));
  };

  // Handle edit
  const handleEdit = (session) => {
    const formattedDate = session.date
      ? new Date(session.date).toISOString().split("T")[0]
      : "";

    let formattedTime = session.time || "";
    if (formattedTime.includes("AM") || formattedTime.includes("PM")) {
      const [time, modifier] = formattedTime.split(" ");
      let [hours, minutes] = time.split(":");
      if (modifier === "PM" && hours !== "12") hours = String(+hours + 12);
      if (modifier === "AM" && hours === "12") hours = "00";
      formattedTime = `${hours.padStart(2, "0")}:${minutes}`;
    }

    setFormData({
      date: formattedDate,
      time: formattedTime,
      duration: session.duration || "",
      type: session.type || "",
      maxParticipants: session.maxParticipants || "",
    });

    setEditingId(session._id);
    setShowForm(true);
  };

  // Handle create/update submit
  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      let res;

      if (editingId) {
        res = await fetch(
          `http://localhost:3000/api/gym-sessions/${editingId}`,
          {
            method: "PUT",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify(formData),
          }
        );
      } else {
        res = await fetch("http://localhost:3000/api/gym-sessions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(formData),
        });
      }

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(
          errorData.msg || errorData.message || "Failed to save session"
        );
      }

      const sessionData = await res.json();

      if (editingId) {
        setSessions((prev) =>
          prev.map((s) => (s._id === editingId ? sessionData : s))
        );
      } else {
        setSessions((prev) => [...prev, sessionData]);
      }

      setFormData({
        date: "",
        time: "",
        duration: "",
        type: "",
        maxParticipants: "",
      });
      setEditingId(null);
      setShowForm(false);
      setError(null);
    } catch (err) {
      console.error("Error saving session:", err);
      setError(err.message || "Failed to save session");
    }
  };

  // Handle delete
  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this session?")) return;
    try {
      const res = await fetch(`http://localhost:3000/api/gym-sessions/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.msg || errorData.message);
      }
      setSessions((prev) => prev.filter((s) => s._id !== id));
      setError(null);
    } catch (err) {
      console.error("Error deleting session:", err);
      setError(err.message || "Failed to delete session");
    }
  };

  // Handle cancel
  const handleCancel = () => {
    if (!editingId) {
      setFormData({
        date: "",
        time: "",
        duration: "",
        type: "",
        maxParticipants: "",
      });
    }
    setShowForm(false);
    setEditingId(null);
  };

  // 🟢 Apply month filter
  const filteredSessions = selectedMonth
    ? sessions.filter((session) => {
        if (!session.date) return false;
        const sessionMonth = new Date(session.date).getMonth() + 1;
        return sessionMonth === parseInt(selectedMonth);
      })
    : sessions;

  if (loading)
    return (
      <div className="gym-container">
        <h2>Loading sessions...</h2>
      </div>
    );

  const isEventsOfficer = userRole === "events_office";

  return (
    <div className="gym-container">
      {/* Back Button */}
      <button
        className="gym-back-button"
        onClick={() => navigate(-1)}
        aria-label="Go back"
      >
        ← Back
      </button>

      <h1>Gym Sessions</h1>

      {error && <div className="error-message">{error}</div>}

      {isEventsOfficer && (
        <button
          className="btn-create"
          onClick={() => setShowForm((prev) => !prev)}
        >
          {showForm ? "Close Form" : "+ Create New Session"}
        </button>
      )}

      {/* 🟢 Filter by Month Dropdown */}
      <div className="filter-bar">
        <label htmlFor="monthFilter">Filter by Month:</label>
        <select
          id="monthFilter"
          value={selectedMonth}
          onChange={(e) => setSelectedMonth(e.target.value)}
        >
          <option value="">All Months</option>
          <option value="1">January</option>
          <option value="2">February</option>
          <option value="3">March</option>
          <option value="4">April</option>
          <option value="5">May</option>
          <option value="6">June</option>
          <option value="7">July</option>
          <option value="8">August</option>
          <option value="9">September</option>
          <option value="10">October</option>
          <option value="11">November</option>
          <option value="12">December</option>
        </select>
      </div>

      {showForm && (
        <form className="session-form" onSubmit={handleSubmit}>
          <h2>{editingId ? "Edit Session" : "Create New Session"}</h2>

          <div className="form-group">
            <label htmlFor="date">Date</label>
            <input
              type="date"
              id="date"
              name="date"
              value={formData.date}
              onChange={handleInputChange}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="time">Time</label>
            <input
              type="time"
              id="time"
              name="time"
              value={formData.time}
              onChange={handleInputChange}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="duration">Duration (minutes)</label>
            <input
              type="number"
              id="duration"
              name="duration"
              value={formData.duration}
              onChange={handleInputChange}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="type">Type</label>
            <input
              type="text"
              id="type"
              name="type"
              value={formData.type}
              onChange={handleInputChange}
              placeholder="e.g., Yoga, CrossFit, etc."
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="maxParticipants">Max Participants</label>
            <input
              type="number"
              id="maxParticipants"
              name="maxParticipants"
              value={formData.maxParticipants}
              onChange={handleInputChange}
              required
            />
          </div>

          <div className="form-actions">
            <button type="submit" className="btn-submit">
              {editingId ? "Update Session" : "Create Session"}
            </button>
            <button
              type="button"
              className="btn-cancel"
              onClick={handleCancel}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {filteredSessions.length === 0 ? (
        <p className="no-sessions">No gym sessions available for this month</p>
      ) : (
        <div className="sessions-grid">
          {filteredSessions.map((session) => (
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

              {isEventsOfficer && (
                <div className="session-actions">
                  <button
                    className="btn-edit"
                    onClick={() => handleEdit(session)}
                  >
                    Edit
                  </button>
                  <button
                    className="btn-delete"
                    onClick={() => handleDelete(session._id)}
                  >
                    Delete
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default GymSession;
