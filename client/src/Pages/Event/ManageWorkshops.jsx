import React, { useState, useEffect, useCallback } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import "./ManageWorkshops.css";
// import WorkshopActions from "../../components/WorkshopActions"; // No longer needed

const ManageWorkshops = () => {
  const [workshops, setWorkshops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isRoleModalOpen, setIsRoleModalOpen] = useState(false);
  const [selectedWorkshopId, setSelectedWorkshopId] = useState(null);
  const [allowedRoles, setAllowedRoles] = useState([]);
  const [price, setPrice] = useState(0); // <-- State for the price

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
      else if (Array.isArray(res.data.workshops))
        allWorkshops = res.data.workshops;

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

  const handleRoleChange = (e) => {
    const { value, checked } = e.target;
    if (checked) {
      setAllowedRoles((prev) => [...prev, value]);
    } else {
      setAllowedRoles((prev) => prev.filter((role) => role !== value));
    }
  };

  const handleAction = async (action, workshopId) => {
    // Clear any existing toasts before showing new ones related to this action
    toast.dismiss();

    const headers = { Authorization: `Bearer ${token}` };
    let url = `http://localhost:3000/api/events-office/workshops/${workshopId}/${action}`;
    let data = {};
    let successMessage = "";
    let comment = "";

    switch (action) {
      case "accept":
        // Open the role/price selection modal instead of immediate approval
        setSelectedWorkshopId(workshopId);
        setAllowedRoles([]); // Reset roles
        setPrice(0); // Reset price to default
        setIsRoleModalOpen(true);
        return; // Stop execution here, will be continued by handleApproveSubmit
      case "approveWithRoles":
        url = `http://localhost:3000/api/events-office/workshops/${workshopId}/accept`;
        data = {
          allowedRoles,
          price: parseFloat(price) || 0, // Pass selected roles and price
        };
        successMessage = "Workshop approved successfully!";
        break;
      case "reject":
        comment = window.prompt(
          "Please provide a reason for rejecting this workshop:"
        );
        if (!comment) {
          toast.warn("A reason is required to reject a workshop.");
          return;
        }
        successMessage = "Workshop rejected successfully!";
        data = { comment };
        break;
      case "request-edits":
        url = `http://localhost:3000/api/events-office/workshops/${workshopId}/request-edits`;
        comment = window.prompt(
          "Please provide comments for the professor on what needs to be changed:"
        );
        if (!comment) {
          toast.warn("A comment is required to request edits.");
          return;
        }
        successMessage = "Edit request sent successfully!";
        data = { comment };
        break;
      default:
        return;
    }

    try {
      // This sends the data (including price and roles) to your backend
      await axios.put(url, data, { headers }); 
      toast.success(successMessage);
      fetchPendingWorkshops(); // Refresh the list
    } catch (err) {
      console.error(`Error performing action ${action}:`, err);
      toast.error(
        err.response?.data?.message || `Failed to ${action} workshop.`
      );
    }
  };

  const handleApproveSubmit = () => {
    if (
      window.confirm(
        "Are you sure you want to approve this workshop with the selected roles and price?"
      )
    ) {
      handleAction("approveWithRoles", selectedWorkshopId);
      setIsRoleModalOpen(false);
    }
  };
  if (loading) {
    return <div className="manage-workshops-container">Loading...</div>;
  }

  if (error) {
    return <div className="manage-workshops-container error">{error}</div>;
  }

  return (
    <>
      {isRoleModalOpen && (
        <div className="role-modal-overlay">
          <div className="role-modal">
            <h3>Approve Workshop Details</h3>
            <p>Set the price and choose which roles can see this workshop.</p>

            {/* --- PRICE SECTION --- */}
            <div className="form-group">
              <label htmlFor="workshop-price">Workshop Price (EGP)</label>
              <input
                type="number"
                id="workshop-price"
                className="price-input"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                min="0"
                placeholder="0 for free"
              />
            </div>
            {/* --- END PRICE SECTION --- */}

            <hr />

            {/* --- ROLE SECTION --- */}
            <div className="form-group">
              <label>Target Audience</label>
              <p style={{ marginTop: 0, fontSize: "0.9em", color: "#666" }}>
                Leave blank to make it available to all.
              </p>
              <div className="role-options">
                <input
                  type="checkbox"
                  id="role-student"
                  value="student"
                  onChange={handleRoleChange}
                />
                <label htmlFor="role-student">Student</label>
                <input
                  type="checkbox"
                  id="role-ta"
                  value="ta"
                  onChange={handleRoleChange}
                />
                <label htmlFor="role-ta">TA</label>
                <input
                  type="checkbox"
                  id="role-staff"
                  value="staff"
                  onChange={handleRoleChange}
                />
                <label htmlFor="role-staff">Staff</label>
                <input
                  type="checkbox"
                  id="role-professor"
                  value="professor"
                  onChange={handleRoleChange}
                />
                <label htmlFor="role-professor">Professor</label>
              </div>
            </div>
            {/* --- END ROLE SECTION --- */}

            <div className="role-modal-actions">
              <button className="approve" onClick={handleApproveSubmit}>
                Approve Workshop
              </button>
              <button
                className="cancel"
                onClick={() => setIsRoleModalOpen(false)}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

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
                  <td>
                    {workshop.organizer?.firstName}{" "}
                    {workshop.organizer?.lastName}
                  </td>
                  <td>{new Date(workshop.startDate).toLocaleString()}</td>
                  <td>{`${workshop.location?.campus || ""} - ${
                    workshop.location?.building || ""
                  } - ${workshop.location?.room || ""}`}</td>
                  <td>{workshop.capacity}</td>
                  <td className="action-buttons">
                    <button
                      className="approve"
                      onClick={() => handleAction("accept", workshop._id)}
                    >
                      Approve
                    </button>
                    <button
                      className="reject"
                      onClick={() => handleAction("reject", workshop._id)}
                    >
                      Reject
                    </button>
                    <button
                      className="request-edits"
                      onClick={() =>
                        handleAction("request-edits", workshop._id)
                      }
                    >
                      Request Edits
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
};

export default ManageWorkshops;