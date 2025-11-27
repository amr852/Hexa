import React, { useState, useEffect, useCallback } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { IdentificationCard, X, DownloadSimple, Image } from "phosphor-react";
import "./ManageVendorApplications.css";

const ManageVendorApplications = () => {
  const [applications, setApplications] = useState([]);
  const [selectedApp, setSelectedApp] = useState(null);
  const [actionType, setActionType] = useState(null); // 'accept' or 'reject'
  const [isIdModalOpen, setIsIdModalOpen] = useState(false); // State for the new ID modal
  const [isImageModalOpen, setIsImageModalOpen] = useState(false); // State for viewing a single image
  const [selectedImage, setSelectedImage] = useState(null); // URL of the image to view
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
  setIsIdModalOpen(false);
};

  // Handlers for the image viewer modal
  const handleViewImage = (imageUrl) => {
    setSelectedImage(imageUrl);
    setIsImageModalOpen(true);
  };

  const handleCloseImageModal = () => {
    setIsImageModalOpen(false);
    setSelectedImage(null);
  };

  const handleDownload = async (imageUrl) => {
    if (!imageUrl) return;
    try {
      const response = await fetch(imageUrl);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      
      const link = document.createElement('a');
      link.href = url;
      const filename = imageUrl.substring(imageUrl.lastIndexOf('/') + 1) || 'download';
      link.setAttribute('download', filename);
      
      document.body.appendChild(link);
      link.click();
      
      link.parentNode.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Download failed:", error);
      toast.error("Could not download the image.");
    }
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
    return (
      <div className="mva-container">
        <div className="mva-status-box"><p>Loading applications...</p></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="mva-container">
        <div className="mva-status-box error"><p>{error}</p></div>
      </div>
    );
  }

  return (
    <>
      {isActionModalOpen && (
        <div className="mva-modal-overlay" onClick={closeModal}>
          <div className="mva-modal" onClick={(e) => e.stopPropagation()}>
            <h3>{actionType === 'accept' ? 'Set Participation Fee' : 'Provide Rejection Reason'}</h3>
            <p>For vendor: <strong>{selectedApp?.vendor?.vendorProfile?.companyName || 'N/A'}</strong></p>
            
            {actionType === 'accept' ? (
              <>
                <label htmlFor="feeInput">Participation Fee (EGP)</label>
                <input
                  id="feeInput"
                  className="mva-modal-input"
                  type="number"
                  placeholder="e.g., 500"
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  autoFocus
                />
              </>
            ) : (
              <>
                <label htmlFor="reasonInput">Rejection Reason</label>
                <textarea
                  id="reasonInput"
                  className="mva-modal-textarea"
                  placeholder="Enter reason for rejection"
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  rows="4"
                  autoFocus
                />
              </>
            )}

            <div className="mva-modal-actions">
              <button className="mva-modal-btn cancel" onClick={closeModal}>Cancel</button>
              <button 
                className="mva-modal-btn confirm" 
                onClick={handleModalSubmit}
                disabled={isSubmitting}
              >
                {isSubmitting ? 'Processing...' : 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Attendee ID Sidebar */}
      {isIdModalOpen && selectedAppForIds && (
        <>
          <div className="id-sidebar-overlay" onClick={closeIdModal}></div>
          <div className="id-sidebar">
            <div className="id-sidebar-header">
              <h3>
                Attendee IDs for{' '}
                <strong>{selectedAppForIds.vendor?.vendorProfile?.companyName || 'Vendor'}</strong>
              </h3>
              <button className="id-sidebar-close" onClick={closeIdModal}>
                <X size={20} weight="bold" />
              </button>
            </div>
            <div className="id-sidebar-body">
              {(selectedAppForIds.attendees || [])
                .filter(att => att.idImage)
                .map((attendee, idx) => (
                  <div key={idx} className="id-sidebar-item" onClick={() => handleViewImage(attendee.idImage)}>
                    <img src={attendee.idImage} alt={`ID for ${attendee.name}`} className="id-sidebar-thumbnail" />
                    <div className="id-sidebar-info">
                      <span className="id-sidebar-name">{attendee.name}</span>
                      <span className="id-sidebar-email">{attendee.email}</span>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </>
      )}

      {/* Image Viewer Modal */}
      {isImageModalOpen && (
        <div className="image-modal-overlay" onClick={handleCloseImageModal}>
          <div className="image-modal-content" onClick={(e) => e.stopPropagation()}>
            <img src={selectedImage} alt="ID Preview" className="modal-image" />
            <button onClick={handleCloseImageModal} className="close-modal-btn">&times;</button>
            <button
              onClick={() => handleDownload(selectedImage)}
              className="download-modal-btn"
            >
              <DownloadSimple size={20} />
              <span>Download</span>
            </button>
          </div>
        </div>
      )}

      <div className="mva-container">
        <div className="mva-content-wrapper">
          <button className="mva-back-btn" onClick={() => navigate(-1)}>
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16">
              <path fillRule="evenodd" d="M15 8a.5.5 0 0 0-.5-.5H2.707l3.147-3.146a.5.5 0 1 0-.708-.708l-4 4a.5.5 0 0 0 0 .708l4 4a.5.5 0 0 0 .708-.708L2.707 8.5H14.5A.5.5 0 0 0 15 8z"/>
            </svg>
            Back
          </button>

          <div className="mva-header">
            <h1 className="mva-title">Manage Vendor Applications</h1>
            <p className="mva-subtitle">Review, approve, or reject applications from vendors for bazaars and booths.</p>
          </div>

          {applications.length === 0 ? (
            <div className="mva-status-box">
              <p>No pending vendor applications at the moment.</p>
            </div>
          ) : (
            <div className="mva-table-container">
              <table className="mva-table">
                <thead>
                  <tr>
                    <th>Vendor</th>
                    <th>Type</th>
                    <th>Event / Location</th>
                    <th>Details</th>
                    <th>Applied On</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {applications.map((app) => (
                    <tr key={app._id}>
                      <td className="mva-text-highlight">{app.vendor?.vendorProfile?.companyName || `${app.vendor?.firstName} ${app.vendor?.lastName}`}</td>
                      <td>{app.applicationType}</td>
                      <td>{app.applicationType === 'bazaar' ? app.bazaar?.title : app.location}</td>
                      <td>
                        <details>
                          <summary>Details</summary>
                          <ul>
                            <li><strong>Booth Size:</strong> {app.boothSize}</li>
                            {app.applicationType === 'booth' && <li><strong>Duration:</strong> {app.duration} week(s)</li>}
                          </ul>
                        </details>
                      </td>
                      <td>{new Date(app.appliedAt).toLocaleDateString()}</td>
                      <td>
                        <div className="mva-actions">
                          <button className="mva-action-btn mva-view-ids-btn" onClick={() => openIdModal(app)}><IdentificationCard size={16} /> View IDs</button>
                          <button className="mva-action-btn mva-approve-btn" onClick={() => openModal("accept", app)}>Accept</button>
                          <button className="mva-action-btn mva-reject-btn" onClick={() => openModal("reject", app)}>Reject</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </>
  );
};

export default ManageVendorApplications;
