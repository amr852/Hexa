import React, { useState, useEffect, useCallback } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { IdentificationCard, X } from "phosphor-react";
import "./ManageVendorApplications.css";

const ManageVendorApplications = () => {
  const [applications, setApplications] = useState([]);
  const [selectedApp, setSelectedApp] = useState(null);
  const [actionType, setActionType] = useState(null); // 'accept' or 'reject'
  const [isIdModalOpen, setIsIdModalOpen] = useState(false); // State for the new ID modal
  const [selectedAppForIds, setSelectedAppForIds] = useState(null); // App data for the ID modal
  const [inputValue, setInputValue] = useState(""); // For fee or reason
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false); // New state for modal submission
  const [error, setError] = useState(null);
  const navigate = useNavigate();
  const token = localStorage.getItem("token");

  const isActionModalOpen = !!actionType;

  const fetchPendingApplications = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await axios.get(
        "http://localhost:3000/api/events-office/vendor-applications",
        { headers: { Authorization: `Bearer ${token}` } }
      );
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

  // Handlers for the new Attendee ID modal
  const openIdModal = (app) => {
    setSelectedAppForIds(app);
    setIsIdModalOpen(true);
  };

  const closeIdModal = () => {
    setSelectedAppForIds(null);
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
      {isActionModalOpen && (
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

      {/* Attendee ID Viewer Modal */}
      {isIdModalOpen && selectedAppForIds && (
        <div className="action-modal-overlay" onClick={closeIdModal}>
          <div className="attendee-viewer-modal" onClick={(e) => e.stopPropagation()}>
            <button className="attendee-viewer-close" onClick={closeIdModal}>
              <X size={20} weight="bold" />
            </button>
            <h3>
              Attendee IDs for{" "}
              <strong>
                {selectedAppForIds.vendor?.vendorProfile?.companyName || "Vendor"}
              </strong>
            </h3>
            <div className="attendee-viewer-body">
              <div className="attendee-id-grid">
                {selectedAppForIds.attendees
                  .filter((att) => att.idImage)
                  .map((attendee, idx) => (
                    <div key={idx} className="attendee-id-item">
                      <a href={attendee.idImage} target="_blank" rel="noopener noreferrer">
                        <img
                          src={attendee.idImage}
                          alt={`ID for ${attendee.name}`}
                          className="attendee-id-thumbnail"
                        />
                      </a>
                      <div className="attendee-id-info">
                        <span className="attendee-name">{attendee.name}</span>
                        <span className="attendee-email">
                          {attendee.email}
                        </span>
                      </div>
                    </div>
                  ))}
              </div>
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
                    <div className="attendee-cell">
                      <span>{app.attendees.length} attendee(s)</span>
                      {app.attendees.some(att => att.idImage) && (
                        <button
                          className="view-ids-btn"
                          onClick={() => openIdModal(app)}
                          title="View Attendee IDs"
                        >
                          <IdentificationCard size={16} />
                          <span>View IDs</span>
                        </button>
                      )}
                    </div>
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
