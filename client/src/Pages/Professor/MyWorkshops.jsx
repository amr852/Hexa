import React, { useEffect, useState, useCallback } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import "./ProfessorDashboard.css";

// Assuming you have a CSS class for delete buttons, e.g., '.delete-btn'
// If not, you can add a simple style or create the class in ProfessorDashboard.css

export default function MyWorkshops() {
  const [workshops, setWorkshops] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const token = localStorage.getItem("token");

  // Use useCallback to memoize the fetch function, avoiding re-creation on every render
  const fetchWorkshops = useCallback(async () => {
    setLoading(true);
    try {
      const res = await axios.get("http://localhost:3000/api/professor/workshops/my", {
        headers: { Authorization: `Bearer ${token}` },
      });

      // Safely handle any response shape
      let fetchedData = [];
      if (Array.isArray(res.data)) {
        fetchedData = res.data;
      } else if (Array.isArray(res.data.workshops)) {
        fetchedData = res.data.workshops;
      } else if (Array.isArray(res.data.data)) {
        fetchedData = res.data.data;
      }
      
      setWorkshops(fetchedData);
    } catch (err) {
      console.error("Error fetching workshops:", err);
      setWorkshops([]);
    } finally {
      setLoading(false);
    }
  }, [token]); // Dependency on token

  useEffect(() => {
    fetchWorkshops();
  }, [fetchWorkshops]); // Dependency on the memoized function

  // --- NEW FUNCTION: Handle Delete ---
  const handleDelete = async (workshopId) => {
    if (!window.confirm("Are you sure you want to delete this workshop? This action cannot be undone.")) {
      return;
    }

    try {
      // Send DELETE request to the backend
      await axios.delete(`http://localhost:3000/api/professor/workshops/${workshopId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      
      alert("✅ Workshop deleted successfully!");
      // Re-fetch the list to update the UI
      fetchWorkshops();
    } catch (err) {
      console.error("Error deleting workshop:", err.response?.data || err.message);
      alert(err.response?.data?.message || "❌ Failed to delete workshop.");
    }
  };
  // ------------------------------------

  if (loading) return <p>Loading workshops...</p>;

  return (
    <div className="professor-page">
      <h2 className="title">My Workshops</h2>
      <button
        className="create-btn"
        onClick={() => navigate("/professor/workshops/new")}
      >
        + Create New Workshop
      </button>

      <table className="professor-table">
        <thead>
          <tr>
            <th>Name</th>
            <th>Location</th>
            <th>Start</th>
            <th>End</th>
            <th>Capacity</th>
            <th>Actions</th> {/* Changed 'Edit' to 'Actions' */}
          </tr>
        </thead>
        <tbody>
          {Array.isArray(workshops) && workshops.length > 0 ? (
            workshops.map((w) => (
              <tr key={w._id}>
  <td>{w.title}</td> {/* Changed 'w.name' to 'w.title' as per your form data */}
  <td>{w.location?.campus} - {w.location?.room}</td>
  <td>{new Date(w.startDate).toLocaleString()}</td>
  <td>{new Date(w.endDate).toLocaleString()}</td>
  <td>{w.capacity}</td>
  <td>
    <button
      className="edit-btn"
      onClick={() => navigate(`/professor/workshops/edit/${w._id}`)}
      style={{ marginRight: '8px' }}
    >
      Edit
    </button>
    {/* NEW DELETE BUTTON */}
    <button
      className="delete-btn"
      onClick={() => handleDelete(w._id)}
      style={{ backgroundColor: '#cc0000', color: 'white', border: 'none', borderRadius: '6px', padding: '0.5rem 0.75rem', cursor: 'pointer' }}
    >
      Delete
    </button>
  </td>
</tr>
              
            ))
          ) : (
            <tr>
              <td colSpan="6">No workshops found.</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}