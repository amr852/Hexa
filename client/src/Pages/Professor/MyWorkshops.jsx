import React, { useEffect, useState, useCallback } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import "./MyWorkshops.css";

export default function MyWorkshops() {
  const [workshops, setWorkshops] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const token = localStorage.getItem("token");

  const fetchWorkshops = useCallback(async () => {
    setLoading(true);
    try {
      const res = await axios.get("http://localhost:3000/api/professor/workshops/my", {
        headers: { Authorization: `Bearer ${token}` },
      });

      let fetchedData = [];
      if (Array.isArray(res.data)) fetchedData = res.data;
      else if (Array.isArray(res.data.workshops)) fetchedData = res.data.workshops;
      else if (Array.isArray(res.data.data)) fetchedData = res.data.data;

      setWorkshops(fetchedData);
    } catch (err) {
      console.error("Error fetching workshops:", err);
      setWorkshops([]);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchWorkshops();
  }, [fetchWorkshops]);

  const handleDelete = (workshopId) => {
    toast.info(
      <div>
        <p>Are you sure you want to delete this workshop?</p>
        <div style={{ display: "flex", gap: "10px", marginTop: "8px" }}>
          <button
            style={{
              backgroundColor: "#d9534f",
              color: "white",
              border: "none",
              padding: "5px 10px",
              borderRadius: "4px",
              cursor: "pointer",
            }}
            onClick={async () => {
              try {
                await axios.delete(`http://localhost:3000/api/professor/workshops/${workshopId}`, {
                  headers: { Authorization: `Bearer ${token}` },
                });
                toast.success("Workshop deleted successfully!");
                fetchWorkshops();
              } catch (err) {
                console.error("Error deleting workshop:", err);
                toast.error(err.response?.data?.message || "Failed to delete workshop.");
              }
            }}
          >
            Yes
          </button>
          <button
            style={{
              backgroundColor: "#6c757d",
              color: "white",
              border: "none",
              padding: "5px 10px",
              borderRadius: "4px",
              cursor: "pointer",
            }}
            onClick={() => toast.dismiss()}
          >
            No
          </button>
        </div>
      </div>,
      { autoClose: false }
    );
  };

  // Helper function to format status text
  const formatStatus = (status) => {
    if (!status) return 'Pending';
    if (status === 'change-requested') return 'Changes Requested';
    return status.charAt(0).toUpperCase() + status.slice(1);
  };

  if (loading) return <p>Loading workshops...</p>;

  return (
    <div className="professor-page">
      {/* Back Button */}
      <button 
        className="back-btn" 
        onClick={() => navigate("/professor-dashboard")}
        aria-label="Go back"
      >
        ← Back
      </button>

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
            <th>Title</th>
            <th>Location</th>
            <th>Start</th>
            <th>End</th>
            <th>Capacity</th>
            <th>Status</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {workshops.length > 0 ? (
            workshops.map((w) => (
              <tr key={w._id}>
                <td>{w.title}</td>
                <td>{w.location?.campus} - {w.location?.room}</td>
                <td>{new Date(w.startDate).toLocaleString()}</td>
                <td>{new Date(w.endDate).toLocaleString()}</td>
                <td>{w.capacity}</td>
                <td>
                  <span className={`status-badge status-${w.status}`}>
                    {formatStatus(w.status)}
                  </span>
                </td>
              <td className="actions-cell">
  <div className="actions-row">
    <button
      className="edit-btn"
      onClick={() => navigate(`/professor/workshops/edit/${w._id}`)}
      disabled={w.status === "approved" || w.status === "rejected"}
    >
      Edit
    </button>

    <button
      className="delete-btn"
      onClick={() => handleDelete(w._id)}
      disabled={w.status === "approved"}
    >
      Delete
    </button>
  </div>

<button
  className="participants-btn"
  onClick={() =>
    navigate(`/professor/workshops/${w._id}/participants`)
  }
  disabled={w.status !== "approved"}
>
  View Participants
</button>

</td>

              </tr>
            ))
          ) : (
            <tr>
              <td colSpan="7">No workshops found.</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
