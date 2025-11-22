import React, { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import Header from "../../components/Header";
import "./GymSession.css"; 

// Import icons from phosphor-react
import {
  X,
  Calendar,
  Clock,
  Users,
  Timer,
  Tag, // <-- CORRECTED ICON: Replaced BookOpenText with Tag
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

  // Determine minimum date (tomorrow)
  const today = new Date();
  today.setDate(today.getDate() + 1);
  const minDate = today.toISOString().split('T')[0];

  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <div className="modal-header">
          <h2 className="modal-title">
            {isEditing ? "Edit Gym Session" : "Create New Session"}
          </h2>
          <button onClick={onClose} className="modal-close-btn">
            <X size={24} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="modal-form">
          {/* Session Type (Readonly in Edit mode) */}
          <div className="form-group">
            <Tag className="form-icon" size={20} /> {/* <-- CORRECTED ICON */}
            <label htmlFor="type" className="form-label">Type:</label>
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

          {/* Date */}
          <div className="form-group">
            <Calendar className="form-icon" size={20} />
            <label htmlFor="date" className="form-label">Date:</label>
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

          {/* Time */}
          <div className="form-group">
            <Clock className="form-icon" size={20} />
            <label htmlFor="time" className="form-label">Time:</label>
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

          {/* Duration */}
          <div className="form-group">
            <Timer className="form-icon" size={20} />
            <label htmlFor="duration" className="form-label">Duration (mins):</label>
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

          {/* Max Participants (Readonly in Edit mode) */}
          <div className="form-group">
            <Users className="form-icon" size={20} />
            <label htmlFor="maxParticipants" className="form-label">Max Participants:</label>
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

          <button
            type="submit"
            className="btn-modal-submit"
          >
            {isEditing ? "Save Changes" : "Create Session"}
          </button>
        </form>
      </div>
    </div>
  );
};

// Main Component
function GymSession() {
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [successMessage, setSuccessMessage] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [editingSession, setEditingSession] = useState(null);
  const [filterStatus, setFilterStatus] = useState("all");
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

  // Helper to reset modal state and form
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
    if (window.confirm("Are you sure you want to cancel this session? This action cannot be undone.")) {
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
    if (window.confirm("Are you sure you want to delete this session permanently? This action cannot be undone.")) {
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

  // Access control check
  if (!user || (user.role !== "events_office")) {
    return (
      <div className="app-container">
        <Header />
        <div className="msg-error" style={{ margin: '2rem' }}>
          Access denied: Events Office role required.
        </div>
      </div>
    );
  }

  return (
    <div className="app-container">
      <Header /> {/* Added the header */}
      <div className="content-wrapper">
        {/* Back Button */}
        <button 
          className="btn-back" 
          onClick={() => navigate('/eventsofficedashboard')}
        >
          ← Back to Dashboard
        </button>
        {/* Header */}
        <div className="header-main">
          <h1 className="header-title">Gym Sessions Management</h1>
          <button
            className="btn-accent"
            onClick={() => { setFormData(initialFormData); setEditingSession(null); setShowModal(true); }}
          >
            + New Session
          </button>
        </div>

        {/* Messages */}
        {successMessage && <div className="msg-success">{successMessage}</div>}
        {error && <div className="msg-error">{error}</div>}

        {/* Filter Buttons */}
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

        {/* Session List */}
        {loading ? (
          <p className="loading-text">Loading sessions...</p>
        ) : sessions.length === 0 ? (
          <div className="empty-state">
            <p className="empty-text-header">No {filterStatus} sessions found.</p>
            <p className="empty-text-sub">Try creating a new session!</p>
          </div>
        ) : (
          <div className="sessions-grid">
            {sessions.map((s) => {
              const status = s.status || "active";
              const isCancelled = status === "cancelled";

              return (
                <div
                  key={s._id}
                  className={`session-card ${isCancelled ? 'is-cancelled' : ''}`}
                >
                  {/* Session Details */}
                  <div className="session-card-details">
                    <div className="session-card-title-group">
                      <h2>{s.type}</h2>
                      <span
                        className={`session-card-status ${isCancelled ? 'status-cancelled' : 'status-active'}`}
                      >
                        {isCancelled ? "CANCELLED" : "ACTIVE"}
                      </span>
                    </div>

                    <p className="text-detail">
                      <span className="text-medium">Date:</span> {new Date(s.date).toLocaleDateString()} at {s.time}
                    </p>
                    <p className="text-detail">
                      <span className="text-medium">Duration:</span> {s.duration} mins
                    </p>
                    <p className="text-detail">
                      <span className="text-medium">Capacity:</span> <span className="text-semibold">{s.attendees?.length || 0}</span> / {s.maxParticipants}
                    </p>
                  </div>

                  {/* Actions */}
                  <div className="action-buttons">
                    {!isCancelled && (
                      <button
                        className="btn-action btn-edit"
                        onClick={() => handleEditClick(s)}
                      >
                        Edit
                      </button>
                    )}

                    {status !== "cancelled" && (
                      <button className="btn-action btn-cancel" onClick={() => cancelSession(s._id)}>
                        Cancel
                      </button>
                    )}
                    <button className="btn-action btn-delete" onClick={() => deleteSession(s._id)}>
                      Delete
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Reusable Modal Component */}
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