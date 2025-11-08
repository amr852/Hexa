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
  const [selectedMonth, setSelectedMonth] = useState("");
  const [formData, setFormData] = useState({
    date: "",
    time: "",
    duration: "",
    type: "",
    maxParticipants: "",
  });
  const [userRole, setUserRole] = useState(null);
  const token = localStorage.getItem("token");

  // Decode token (unchanged)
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

  useEffect(() => {
    const currentMonth = new Date().getMonth() + 1;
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
      setError("Failed to load sessions");
    } finally {
      setLoading(false);
    }
  };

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

  const handleEdit = (session) => {
    const formattedDate = session.date
      ? new Date(session.date).toISOString().split("T")[0]
      : "";
    setFormData({
      date: formattedDate,
      time: session.time || "",
      duration: session.duration || "",
      type: session.type || "",
      maxParticipants: session.maxParticipants || "",
    });
    setEditingId(session._id);
    setShowForm(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      let res;
      if (editingId) {
        res = await fetch(`http://localhost:3000/api/gym-sessions/${editingId}`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(formData),
        });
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

      if (!res.ok) throw new Error("Failed to save session");
      const data = await res.json();

      setSessions((prev) =>
        editingId
          ? prev.map((s) => (s._id === editingId ? data : s))
          : [...prev, data]
      );
      setFormData({
        date: "",
        time: "",
        duration: "",
        type: "",
        maxParticipants: "",
      });
      setEditingId(null);
      setShowForm(false);
    } catch (err) {
      setError(err.message || "Failed to save session");
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this session?")) return;
    try {
      const res = await fetch(`http://localhost:3000/api/gym-sessions/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("Failed to delete session");
      setSessions((prev) => prev.filter((s) => s._id !== id));
    } catch (err) {
      setError(err.message || "Failed to delete session");
    }
  };

  const handleCancel = () => {
    setShowForm(false);
    setEditingId(null);
  };

  const filteredSessions = selectedMonth
    ? sessions.filter((s) => {
        if (!s.date) return false;
        return new Date(s.date).getMonth() + 1 === parseInt(selectedMonth);
      })
    : sessions;

  const isEventsOfficer = userRole === "events_office";

  if (loading)
    return (
      <div className="gymdark-container">
        <h2>Loading sessions...</h2>
      </div>
    );

  return (
    <div className="gymdark-container">
      <button className="gymdark-backbtn" onClick={() => navigate(-1)}>
        ← Back
      </button>
      <h2 className="gymdark-title">Gym Sessions</h2>

      {error && <div className="gymdark-error">{error}</div>}

      {isEventsOfficer && (
        <button
          className="gymdark-createbtn"
          onClick={() => setShowForm((prev) => !prev)}
        >
          {showForm ? "Close Form" : "+ Create New Session"}
        </button>
      )}

      <div className="gymdark-filter">
        <label htmlFor="monthFilter">Filter by Month:</label>
        <select
          id="monthFilter"
          value={selectedMonth}
          onChange={(e) => setSelectedMonth(e.target.value)}
        >
          <option value="">All</option>
          {[
            "January","February","March","April","May","June",
            "July","August","September","October","November","December"
          ].map((m, i) => (
            <option key={i + 1} value={i + 1}>
              {m}
            </option>
          ))}
        </select>
      </div>

      {showForm && (
        <form className="gymdark-form" onSubmit={handleSubmit}>
          <h3>{editingId ? "Edit Session" : "Create New Session"}</h3>

          {["date", "time", "duration", "type", "maxParticipants"].map((f) => (
            <div className="gymdark-formgroup" key={f}>
              <label htmlFor={f}>{f.replace(/([A-Z])/g, " $1")}</label>
              <input
                type={f === "date" ? "date" : f === "time" ? "time" : "text"}
                id={f}
                name={f}
                value={formData[f]}
                onChange={handleInputChange}
                required
              />
            </div>
          ))}

          <div className="gymdark-actions">
            <button type="submit" className="gymdark-submitbtn">
              {editingId ? "Update Session" : "Create Session"}
            </button>
            <button type="button" className="gymdark-cancelbtn" onClick={handleCancel}>
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="gymdark-grid">
        {filteredSessions.length > 0 ? (
          filteredSessions.map((s) => (
            <div className="gymdark-card" key={s._id}>
              <div className="gymdark-cardheader">
                <h4>{s.type}</h4>
                <span>{new Date(s.date).toLocaleDateString()} {s.time}</span>
              </div>
              <div className="gymdark-cardbody">
                <p><strong>Duration:</strong> {s.duration} min</p>
                <p><strong>Max Participants:</strong> {s.maxParticipants}</p>
              </div>
              {isEventsOfficer && (
                <div className="gymdark-cardactions">
                  <button onClick={() => handleEdit(s)} className="edit">Edit</button>
                  <button onClick={() => handleDelete(s._id)} className="delete">Delete</button>
                </div>
              )}
            </div>
          ))
        ) : (
          <p className="gymdark-empty">No sessions for this month</p>
        )}
      </div>
    </div>
  );
}

export default GymSession;
