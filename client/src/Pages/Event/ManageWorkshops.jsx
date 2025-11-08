import React, { useState, useEffect, useCallback } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import "./ManageWorkshops.css";
import WorkshopActions from "../../components/WorkshopActions"; // Import the new component
 
const ManageWorkshops = () => {
  const [workshops, setWorkshops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const navigate = useNavigate();
  const token = localStorage.getItem("token");

  const fetchPendingWorkshops = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await axios.get(
        "http://localhost:3000/api/events-office/workshops",
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      // Safely find the workshops array from the response
      let allWorkshops = [];
      if (Array.isArray(res.data)) allWorkshops = res.data;
      else if (Array.isArray(res.data.data)) allWorkshops = res.data.data;
      else if (Array.isArray(res.data.workshops)) allWorkshops = res.data.workshops;

      // The backend returns all workshops, so we filter for 'pending' status
      const pending = allWorkshops
        .filter((w) => w.status === "pending")
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)); // Sort by newest first

      setWorkshops(pending);
    } catch (err) {
      console.error("Error fetching workshops:", err);
      setError("Failed to fetch workshop requests. Please try again.");
      toast.error("Failed to fetch workshop requests.");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchPendingWorkshops();
  }, [fetchPendingWorkshops]);

  /**
   * This function is called by the WorkshopActions component after an action
   * (approve/reject) is successfully completed. It refreshes the list of pending workshops.
   */
  const handleActionComplete = (updatedWorkshop) => {
    console.log("Action complete, refreshing list. Updated workshop:", updatedWorkshop);
    fetchPendingWorkshops();
  };

  if (loading) {
    return <div className="manage-workshops-container">Loading...</div>;
  }

  if (error) {
    return <div className="manage-workshops-container error">{error}</div>;
  }

  return (
    <div className="manage-workshops-container">
      <button className="back-btn" onClick={() => navigate(-1)}>
        ← Back
      </button>
      <h1>Manage Workshop Requests</h1>
      <p>Review, approve, or reject workshop proposals from professors.</p>

      {workshops.length === 0 ? (
        <div className="no-requests">
          <h3>No pending workshop requests at the moment.</h3>
        </div>
      ) : (
        <table className="workshops-table">
          <thead>
            <tr>
              <th>Title</th>
              <th>Professor</th>
              <th>Date & Time</th>
              <th>Location</th>
              <th>Capacity</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {workshops.map((workshop) => (
              <tr key={workshop._id}>
                <td>{workshop.title}</td>
                <td>{workshop.organizer?.firstName} {workshop.organizer?.lastName}</td>
                <td>{new Date(workshop.startDate).toLocaleString()}</td>
                <td>{`${workshop.location?.campus || ''} - ${workshop.location?.building || ''} - ${workshop.location?.room || ''}`}</td>
                <td>{workshop.capacity}</td>
                <td className="action-buttons">
                  <WorkshopActions workshop={workshop} onAction={handleActionComplete} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
};

export default ManageWorkshops;
