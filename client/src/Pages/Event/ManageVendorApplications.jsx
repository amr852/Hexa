import React, { useState, useEffect, useCallback } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import "./ManageVendorApplications.css";

const ManageVendorApplications = () => {
  const [applications, setApplications] = useState([]);
  const [selectedApp, setSelectedApp] = useState(null);
  const [actionType, setActionType] = useState(null); // 'accept' or 'reject'
  const [inputValue, setInputValue] = useState(""); // For fee or reason
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false); // New state for modal submission
  const [error, setError] = useState(null);
  const navigate = useNavigate();
  const token = localStorage.getItem("token");

  const isModalOpen = !!actionType;

  const fetchPendingApplications = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      // This endpoint needs to be created on the backend
      const res = await axios.get(
        "http://localhost:3000/api/events-office/vendor-applications",
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      // Filter for pending applications on the client-side
      const pending = (res.data.applications || []).filter(
        (app) => app.status === "pending"
      );
      setApplications(pending);
    } catch (err) {
      console.error("Error fetching vendor applications:", err);
      setError("Failed to fetch vendor applications. Please try again.");
      toast.error("Failed to fetch vendor applications.");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchPendingApplications();
  }, [fetchPendingApplications]);

  const openModal = (action, app) => {
    setSelectedApp(app);
    setActionType(action);
    setInputValue(action === 'accept' ? '' : ''); // Reset input
  };

  const closeModal = () => {
    setSelectedApp(null);
    setActionType(null);
    setInputValue("");
  };

  const handleModalSubmit = async () => {
    if (!selectedApp || !actionType) return;

    setIsSubmitting(true); // Start submission

    const headers = { Authorization: `Bearer ${token}` };
    const url = `http://localhost:3000/api/events-office/vendor-applications/${selectedApp._id}/${actionType}`;
    let data = {};
    let successMessage = "";

    if (actionType === "accept") {
      const fee = Number(inputValue);
      if (isNaN(fee) || fee < 0) {
        toast.warn("Invalid fee. Please enter a valid non-negative number.");
        setIsSubmitting(false);
        return;
      }
      data = { fee };
      successMessage = "Application accepted successfully!";
    } else if (actionType === "reject") {
      if (!inputValue.trim()) {
        toast.warn("A reason is required to reject an application.");
        setIsSubmitting(false);
        return;
      }
      data = { rejectionReason: inputValue.trim() };
      successMessage = "Application rejected successfully!";
    }

    try {
      await axios.put(url, data, { headers });
      toast.success(successMessage);
      fetchPendingApplications(); // Refresh the list
      closeModal(); // Close modal on success
    } catch (err) {
      console.error(`Error performing action ${actionType}:`, err);
      toast.error(err.response?.data?.message || `Failed to ${actionType} application.`);
    } finally {
      setIsSubmitting(false); // End submission
    }
  };

  if (loading) {
    return <div className="vendor-apps-container"><h2>Loading...</h2></div>;
  }

  if (error) {
    return <div className="vendor-apps-container error">{error}</div>;
  }

  return (
    <>
      {isModalOpen && (
        <div className="action-modal-overlay">
          <div className="action-modal">
            <h3>{actionType === 'accept' ? 'Set Participation Fee' : 'Provide Rejection Reason'}</h3>
            <p>For vendor: <strong>{selectedApp?.vendor?.vendorProfile?.companyName || 'N/A'}</strong></p>
            {actionType === 'accept' ? (
              <input
                type="number"
                placeholder="Enter fee in EGP"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                autoFocus
              />
            ) : (
              <textarea
                placeholder="Enter reason for rejection"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                rows="4"
                autoFocus
              />
            )}
            <div className="modal-actions">
              <button 
                className="confirm-btn" 
                onClick={handleModalSubmit}
                disabled={isSubmitting}
              >
                {isSubmitting ? 'Processing...' : 'Confirm'}
              </button>
              <button className="cancel-btn" onClick={closeModal}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      <div className="vendor-apps-container">
        <button className="back-btn" onClick={() => navigate(-1)}>
          ← Back
        </button>
        <h1>Manage Vendor Applications</h1>
        <p>Review, approve, or reject applications from vendors for bazaars and booths.</p>

        {applications.length === 0 ? (
          <div className="no-requests">
            <h3>No pending vendor applications at the moment.</h3>
          </div>
        ) : (
          <table className="vendor-apps-table">
            <thead>
              <tr>
                <th>Vendor</th>
                <th>Type</th>
                <th>Event / Location</th>
                <th>Booth Size</th>
                <th>Duration</th>
                <th>Attendees</th>
                <th>Applied On</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {applications.map((app) => (
                <tr key={app._id}>
                  <td>{app.vendor?.vendorProfile?.companyName || `${app.vendor?.firstName} ${app.vendor?.lastName}`}</td>
                  <td>{app.applicationType}</td>
                  <td>{app.applicationType === 'bazaar' ? app.bazaar?.title : app.location}</td>
                  <td>{app.boothSize}</td>
                  <td>{app.applicationType === 'booth' ? `${app.duration} week(s)` : 'N/A'}</td>
                  <td>
                    <details>
                      <summary>{app.attendees.length} attendee(s)</summary>
                      <ul>
                        {app.attendees.map((attendee, i) => <li key={i}>{attendee.name} ({attendee.email})</li>)}
                      </ul>
                    </details>
                  </td>
                  <td>{new Date(app.appliedAt).toLocaleDateString()}</td>
                  <td className="action-buttons">
                    <button className="approve" onClick={() => openModal("accept", app)}>Accept</button>
                    <button className="reject" onClick={() => openModal("reject", app)}>Reject</button>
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

export default ManageVendorApplications;