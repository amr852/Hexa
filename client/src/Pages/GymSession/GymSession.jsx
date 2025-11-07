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

  const token = localStorage.getItem("token");
  const userRole = localStorage.getItem("userRole");
  const isEventsOfficer = userRole === "events_office";

  // ✅ Fetch sessions
  const fetchSessions = async () => {
    try {
      setLoading(true);
      const res = await fetch("http://localhost:3000/api/gym-sessions", {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) throw new Error("Failed to fetch sessions");
      const data = await res.json();

      const sorted = Array.isArray(data)
        ? data.sort((a, b) => new Date(a.date) - new Date(b.date))
        : [];

      setSessions(sorted);
      setError(null);
    } catch (err) {
      setError("Failed to load sessions");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSessions();
    setSelectedMonth((new Date().getMonth() + 1).toString());
  }, []);

  // ✅ Input handling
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

  // ✅ Edit session - Includes alert check
  const handleEdit = (session) => {
    // Alert logic now correctly executed when button is clicked
    if (session.status === "cancelled") {
      alert("You cannot edit a cancelled session.");
      return;
    }

    const formattedDate = new Date(session.date).toISOString().split("T")[0];
    setFormData({
      date: formattedDate,
      time: session.time,
      duration: session.duration,
      // Required for displaying context, though not sent in PUT payload
      type: session.type, 
      maxParticipants: session.maxParticipants,
    });

    setEditingId(session._id);
    setShowForm(true);
  };


  // ✅ Save session (create or update)
  const handleSubmit = async (e) => {
    e.preventDefault();
    const isCreating = !editingId; // Determine if it's a creation

    try {
      const endpoint = isCreating
        ? "http://localhost:3000/api/gym-sessions"
        : `http://localhost:3000/api/gym-sessions/${editingId}`;

      const method = isCreating ? "POST" : "PUT";

      let payload = isCreating
        ? formData // Send all fields for POST request (creation)
        : { 
            // Only send editable fields for PUT request (date, time, duration)
            date: formData.date,
            time: formData.time,
            duration: formData.duration,
          };

      const res = await fetch(endpoint, {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const result = await res.json();
      if (!res.ok) throw new Error(result.message);

      fetchSessions(); // refresh list

      // 🌟 FIX: Reset the month filter if a new session was created
      if (isCreating) {
          setSelectedMonth("");
      }

      // Reset UI state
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
      setError(err.message);
    }
  };

  // ✅ Cancel session by updating status field
  const handleCancelSession = async (id) => {
    if (!window.confirm("Cancel this session?")) return;
    try {
      const res = await fetch(
        `http://localhost:3000/api/gym-sessions/${id}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ status: "cancelled" }),
        }
      );

      const result = await res.json();
      if (!res.ok) throw new Error(result.message);

      fetchSessions();
    } catch (err) {
      setError(err.message);
    }
  };


  // ✅ Delete
  const handleDelete = async (id) => {
    if (!window.confirm("Delete this session permanently?")) return;
    try {
      const res = await fetch(`http://localhost:3000/api/gym-sessions/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });

      const result = await res.json();
      if (!res.ok) throw new Error(result.message);

      setSessions((prev) => prev.filter((s) => s._id !== id));
      setError(null);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleCancel = () => {
    setShowForm(false);
    setEditingId(null);
  };

  // ✅ Filter sessions by month
  const filteredSessions = selectedMonth
    ? sessions.filter(
        (s) => new Date(s.date).getMonth() + 1 === parseInt(selectedMonth)
      )
    : sessions;

  if (loading) return <h2>Loading...</h2>;

  const formFields = editingId
    ? ["date", "time", "duration"] // Edit: Only editable fields
    : ["date", "time", "duration", "type", "maxParticipants"]; // Create: All fields

  return (
    <div className="gym-container">
      <button className="gym-back-button" onClick={() => navigate(-1)}>
        ← Back
      </button>

      <h1>Gym Sessions</h1>

      {error && <div className="error-message">{error}</div>}

      {isEventsOfficer && (
        <button className="btn-create" onClick={() => setShowForm(!showForm)}>
          {showForm ? "Close Form" : "+ Create New Session"}
        </button>
      )}

      {/* Month filter */}
      <div className="filter-bar">
        <label>Filter by Month:</label>
        <select
          value={selectedMonth}
          onChange={(e) => setSelectedMonth(e.target.value)}
        >
          <option value="">All</option>
          {[...Array(12).keys()].map((m) => (
            <option key={m + 1} value={m + 1}>
              {new Date(0, m).toLocaleString("default", { month: "long" })}
            </option>
          ))}
        </select>
      </div>

      {/* Form */}
      {showForm && (
        <form className="session-form" onSubmit={handleSubmit}>
          <h2>{editingId ? "Edit Session" : "Create New Session"}</h2>

          {formFields.map((f) => (
            <div className="form-group" key={f}>
              <label>{f.replace(/([A-Z])/g, " $1")}</label>
              <input
                type={f === "date" ? "date" : f === "time" ? "time" : "text"}
                name={f}
                value={formData[f]}
                onChange={handleInputChange}
                required
              />
            </div>
          ))}

          <div className="form-actions">
            <button className="btn-submit" type="submit">
              {editingId ? "Update" : "Create"}
            </button>
            <button className="btn-cancel" type="button" onClick={handleCancel}>
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="sessions-grid">
        {filteredSessions.map((s) => (
          <div key={s._id} className={`session-card ${s.status}`}>
            <h3>{s.type}</h3>
            <p>
              <b>Date:</b> {new Date(s.date).toLocaleDateString()}
            </p>
            <p>
              <b>Time:</b> {s.time}
            </p>
            <p>
              <b>Duration:</b> {s.duration} mins
            </p>
            <p>
              <b>Max Participants:</b> {s.maxParticipants}
            </p>
            <p>
              <b>Status:</b>{" "}
              <span className={s.status === "cancelled" ? "cancelled" : "active"}>
                {s.status || "active"}
              </span>
            </p>

            {isEventsOfficer && (
              <div className="session-actions">
                <button
                  className="btn-edit"
                  onClick={() => handleEdit(s)}
                >
                  Edit
                </button>
                <button
                  className="btn-delete"
                  onClick={() => handleDelete(s._id)}
                >
                  Delete
                </button>
                {s.status !== "cancelled" && (
                  <button
                    className="btn-cancel-session"
                    onClick={() => handleCancelSession(s._id)}
                  >
                    Cancel Session
                  </button>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export default GymSession;