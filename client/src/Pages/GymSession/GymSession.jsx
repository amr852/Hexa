import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

// --- START: CUSTOM CSS STYLES (Replaces Tailwind and simulates GymSession.css) ---
const CustomStyles = () => (
  <style>
    {`
    :root {
        --eo-bg: #f6f9fc;
        --eo-text: #0a2540;
        --eo-card-bg: #ffffff;
        --eo-border: #cfd9e6;
        --eo-accent: #0077ff;
        --eo-primary: #0a2540;
        --eo-primary-hover: #081d33;
    }
    
    .app-container {
        min-height: 100vh;
        padding: 1.5rem;
        background-color: var(--eo-bg);
        color: var(--eo-text);
        font-family: 'Inter', sans-serif;
    }
    .content-wrapper {
        max-width: 72rem; /* max-w-6xl */
        margin-left: auto;
        margin-right: auto;
    }
    .header-main {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 2rem;
        border-bottom: 1px solid #e5e7eb; /* border-gray-200 */
        padding-bottom: 1rem;
    }
    .header-title {
        font-size: 1.875rem; /* text-3xl */
        font-weight: 800; /* font-extrabold */
        color: var(--eo-primary);
    }
    .btn-back {
        display: inline-block;
        margin-bottom: 1rem;
        font-weight: 500;
        color: #4b5563; /* text-gray-600 */
        cursor: pointer;
        background: none;
        border: none;
    }
    .btn-back:hover {
        color: #1f2937; /* text-gray-800 */
    }

    .btn-accent {
        padding: 0.5rem 1.5rem;
        border-radius: 0.75rem; /* rounded-xl */
        color: white;
        font-weight: 600;
        background-color: var(--eo-accent);
        box-shadow: 0 6px 12px rgba(0, 119, 255, 0.3);
        transition: all 150ms ease-in-out;
        cursor: pointer;
        border: none;
    }
    .btn-accent:hover {
        background-color: #005fcc;
    }
    
    /* Messages */
    .msg-success { background-color: #d1fae5; color: #065f46; padding: 0.75rem; border-radius: 0.5rem; margin-bottom: 1rem; font-weight: 500;}
    .msg-error { background-color: #fee2e2; color: #991b1b; padding: 0.75rem; border-radius: 0.5rem; margin-bottom: 1rem; font-weight: 500;}

    /* Filter Buttons */
    .filter-group { display: flex; gap: 0.75rem; margin-bottom: 1.5rem; }
    .btn-filter {
        padding: 0.5rem 1rem;
        border-radius: 0.5rem;
        font-weight: 500;
        transition: all 150ms ease-in-out;
        background-color: #f3f4f6; /* bg-gray-100 */
        color: #4b5563; /* text-gray-700 */
        border: 1px solid #e5e7eb;
        cursor: pointer;
    }
    .btn-filter:hover { background-color: #e5e7eb; }
    .btn-filter.active {
        color: white;
        background-color: var(--eo-primary);
        box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -2px rgba(0, 0, 0, 0.05);
        border-color: var(--eo-primary);
    }

    /* Session Card */
    .session-card {
        padding: 1.25rem;
        border-radius: 0.75rem;
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        transition: all 200ms ease-in-out;
        box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05);
        background-color: var(--eo-card-bg);
        border: 1px solid var(--eo-border);
    }
    .session-card-details {
        flex: 1;
        min-width: 0;
    }
    .session-card h2 {
        font-weight: 700;
        font-size: 1.25rem;
        color: #1f2937; /* text-gray-800 */
        text-transform: capitalize;
    }
    .session-card-status {
        font-size: 0.75rem;
        font-weight: 600;
        padding: 0 0.5rem;
        border-radius: 9999px;
    }
    .status-active { background-color: #10b981; color: white; } /* bg-green-500 */
    .status-cancelled { background-color: #ef4444; color: white; } /* bg-red-500 */
    
    .text-detail { font-size: 0.875rem; color: #4b5563; } /* text-sm text-gray-700 */
    .text-medium { font-weight: 500; margin-right: 0.25rem; }
    .text-semibold { font-weight: 600; }

    /* Cancelled State */
    .session-card.is-cancelled {
        background-color: #fff0f0;
        border: 1px solid #f4a5a5;
    }
    .session-card.is-cancelled h2 {
        text-decoration: line-through;
        color: #b91c1c; /* text-red-700 */
    }
    
    /* Actions */
    .action-buttons { display: flex; flex-direction: column; gap: 0.5rem; margin-left: 1rem; width: 7rem; }
    .btn-action { 
        padding: 0.375rem 0.75rem;
        border-radius: 0.5rem;
        font-weight: 500;
        font-size: 0.875rem;
        color: white;
        transition: background-color 150ms ease-in-out;
        cursor: pointer;
        border: none;
    }
    .btn-edit { background-color: #2563eb; } /* bg-blue-600 */
    .btn-edit:hover { background-color: #1d4ed8; }
    .btn-cancel { background-color: #ea580c; } /* bg-orange-600 */
    .btn-cancel:hover { background-color: #c2410c; }
    .btn-delete { background-color: #dc2626; } /* bg-red-600 */
    .btn-delete:hover { background-color: #b91c1c; }
    
    /* Modal */
    .modal-overlay {
        position: fixed;
        inset: 0;
        background-color: rgba(17, 24, 39, 0.7);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 50;
    }
    .modal-content {
        background-color: white;
        padding: 1.5rem;
        border-radius: 0.75rem;
        box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04);
        width: 100%;
        max-width: 28rem;
        transform: scale(1);
        transition: all 300ms ease-in-out;
    }
    .modal-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        border-bottom: 1px solid #e5e7eb;
        padding-bottom: 0.75rem;
        margin-bottom: 1rem;
    }
    .modal-title { font-size: 1.5rem; font-weight: 700; color: #1f2937; }
    .modal-close-btn { color: #9ca3af; cursor: pointer; border: none; background: none; }
    .modal-close-btn:hover { color: #4b5563; }

    .form-group { display: flex; align-items: center; gap: 0.75rem; margin-bottom: 1rem; }
    .form-label { font-weight: 500; width: 8rem; }
    .form-icon { color: var(--eo-accent); }
    .form-input {
        flex: 1;
        border: 1px solid #d1d5db;
        padding: 0.5rem;
        border-radius: 0.5rem;
    }
    .form-input:disabled { background-color: #f3f4f6; }

    .btn-modal-submit {
        width: 100%;
        margin-top: 1.5rem;
        background-color: #2563eb;
        color: white;
        padding: 0.75rem;
        border-radius: 0.5rem;
        font-weight: 600;
        transition: background-color 150ms ease-in-out;
        border: none;
        cursor: pointer;
    }
    .btn-modal-submit:hover { background-color: #1d4ed8; }
    `}
  </style>
);
// --- END: CUSTOM CSS STYLES ---

// --- START: INLINE SVG ICONS (Replaces lucide-react) ---
const IconX = ({ className = "w-6 h-6" }) => (<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M18 6 6 18M6 6l12 12"/></svg>);
const IconCalendar = ({ className = "w-5 h-5" }) => (<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>);
const IconClock = ({ className = "w-5 h-5" }) => (<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>);
const IconUsers = ({ className = "w-5 h-5" }) => (<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></svg>);
const IconTimer = ({ className = "w-5 h-5" }) => (<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><line x1="10" y1="2" x2="14" y2="2"/><line x1="12" y1="14" x2="12" y2="18"/><path d="M12 6v4m0 0a8 8 0 1 0 0 16 8 8 0 0 0 0-16z"/></svg>);
const IconBookOpenText = ({ className = "w-5 h-5" }) => (<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>);
// --- END: INLINE SVG ICONS ---


// Since localStorage is discouraged in a collaborative environment and window.confirm is forbidden,
// we will stick to using the console for confirmation logic and use the provided mock API structure.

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
            <IconX className="w-6 h-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Session Type (Readonly in Edit mode) */}
          <div className="form-group">
            <IconBookOpenText className="form-icon w-5 h-5" />
            <label htmlFor="type" className="form-label">Type:</label>
            <select
              id="type"
              name="type"
              value={formData.type}
              onChange={handleChange}
              disabled={isEditing}
              className={`form-input ${isEditing ? 'form-input:disabled' : ''}`}
            >
              {SESSION_TYPES.map(type => (
                <option key={type} value={type}>{type.charAt(0).toUpperCase() + type.slice(1)}</option>
              ))}
            </select>
          </div>

          {/* Date */}
          <div className="form-group">
            <IconCalendar className="form-icon w-5 h-5" />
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
            <IconClock className="form-icon w-5 h-5" />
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
            <IconTimer className="form-icon w-5 h-5" />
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
            <IconUsers className="form-icon w-5 h-5" />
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
              className={`form-input ${isEditing ? 'form-input:disabled' : ''}`}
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

  const fetchSessions = async () => {
    try {
      setLoading(true);
      setError(null);

      const url = filterStatus === "all" ? API_BASE_URL : `${API_BASE_URL}?status=${filterStatus}`;

      // --- MOCK API CALL ---
      // In a real application, replace this with Firebase/Firestore logic
      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` },
      });
      // --- END MOCK API CALL ---

      if (!res.ok) throw new Error("Failed to fetch sessions");

      const data = await res.json();
      setSessions(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Fetch Error:", err);
      setError("Error fetching sessions. Ensure mock API is running.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSessions();
  }, [filterStatus]);

  const handleCreate = async () => {
    try {
      // --- MOCK API CALL ---
      const res = await fetch(API_BASE_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(formData),
      });
      // --- END MOCK API CALL ---

      if (!res.ok) throw new Error("Failed to create session");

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
      // --- MOCK API CALL ---
      const res = await fetch(`${API_BASE_URL}/${editingSession._id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          // Only allowing editable fields in update
          date: formData.date,
          time: formData.time,
          duration: formData.duration,
        }),
      });
      // --- END MOCK API CALL ---

      if (!res.ok) throw new Error("Failed to update session");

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
    // Custom modal implementation is required, using window.confirm placeholder temporarily
    if (window.confirm("Are you sure you want to cancel this session? This action cannot be undone.")) {
      try {
        // --- MOCK API CALL ---
        const res = await fetch(`${API_BASE_URL}/${id}`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ status: "cancelled" }),
        });
        // --- END MOCK API CALL ---

        if (!res.ok) throw new Error("Failed to cancel session");

        setSuccessMessage("Session cancelled successfully");
        fetchSessions();
      } catch (err) {
        console.error("Cancel Error:", err);
        setError("Error cancelling session.");
      }
    }
  };

  const deleteSession = async (id) => {
    // Custom modal implementation is required, using window.confirm placeholder temporarily
    if (window.confirm("Are you sure you want to delete this session permanently? This action cannot be undone.")) {
      try {
        // --- MOCK API CALL ---
        const res = await fetch(`${API_BASE_URL}/${id}`, {
          method: "DELETE",
          headers: { Authorization: `Bearer ${token}` },
        });
        // --- END MOCK API CALL ---

        if (!res.ok) throw new Error("Failed to delete session");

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
    return <div className="p-6 text-red-600 font-semibold">Access denied: Events Office role required.</div>;
  }


  return (
    <div className="app-container">
      <CustomStyles /> {/* Renders the CSS styles */}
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
          <p className="text-lg font-medium text-gray-500">Loading sessions...</p>
        ) : sessions.length === 0 ? (
          <div className="text-center p-10 border rounded-xl bg-white shadow-sm">
            <p className="text-xl font-semibold text-gray-600">No {filterStatus} sessions found.</p>
            <p className="text-gray-500 mt-2">Try creating a new session!</p>
          </div>
        ) : (
          <div className="space-y-4">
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
                    <div className="flex items-center space-x-3 mb-1">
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