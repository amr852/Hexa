import React, { useState, useEffect, useCallback, useRef } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import {
  CheckCircle,
  XCircle,
  ForkKnife, 
  Clock,
  Phone, 
  Link as LinkIcon
} from "phosphor-react";
import "./ManageVendorApplications.css"; // Reusing the same CSS
import Sidebar from "../../components/Sidebar";

const ManageFoodDeliveryRequests = () => {
  const [applications, setApplications] = useState([]);
  const [selectedApp, setSelectedApp] = useState(null);
  const [actionType, setActionType] = useState(null); // 'approved' or 'rejected'
  const [inputValue, setInputValue] = useState(""); // For rejection reason
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  // --- State for Header & Sidebar ---
  const [showSidebar, setShowSidebar] = useState(false);
  const token = localStorage.getItem("token");
  const user = JSON.parse(localStorage.getItem("user"));
  const userRole = user?.role;

  const handleBackToDashboard = () => {
    if (userRole === 'admin') {
      navigate('/admin');
    } else if (userRole === 'events_office') {
      navigate('/eventsofficedashboard');
    } else {
      navigate(-1);
    }
  };

  const fetchApplications = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await axios.get(
        "http://localhost:3000/api/food-delivery/manage/applications",
        { headers: { Authorization: `Bearer ${token}` } }
      );
      // Sort: Pending first, then by date
      const sorted = (res.data || []).sort((a, b) => {
        if (a.status === 'pending' && b.status !== 'pending') return -1;
        if (a.status !== 'pending' && b.status === 'pending') return 1;
        return new Date(b.createdAt) - new Date(a.createdAt);
      });
      setApplications(sorted);
    } catch (err) {
      console.error("Error fetching food delivery applications:", err);
      setError("Failed to fetch applications.");
      toast.error("Failed to fetch applications.");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchApplications();
  }, [fetchApplications]);

  const openModal = (action, app) => {
    setSelectedApp(app);
    setActionType(action);
    setInputValue("");
  };

  const closeModal = () => {
    setSelectedApp(null);
    setActionType(null);
    setInputValue("");
  };

  const handleModalSubmit = async () => {
    if (!selectedApp || !actionType) return;

    if (actionType === "rejected" && !inputValue.trim()) {
      toast.warn("A reason is required to reject an application.");
      return;
    }

    setIsSubmitting(true);
    const headers = { Authorization: `Bearer ${token}` };
    const url = `http://localhost:3000/api/food-delivery/manage/applications/${selectedApp._id}/status`;
    
    const data = {
      status: actionType, // 'approved' or 'rejected'
      rejectionReason: actionType === "rejected" ? inputValue.trim() : undefined
    };

    try {
      await axios.patch(url, data, { headers });
      toast.success(`Application ${actionType} successfully!`);
      fetchApplications(); // Refresh list
      closeModal();
    } catch (err) {
      console.error(`Error performing action ${actionType}:`, err);
      toast.error(err.response?.data?.message || `Failed to ${actionType} application.`);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) return <div className="mva-container"><div className="mva-status-box"><p>Loading requests...</p></div></div>;
  if (error) return <div className="mva-container"><div className="mva-status-box error"><p>{error}</p></div></div>;

  return (
    <div className="pd-root mva-container">
      <Sidebar
        isOpen={showSidebar}
        onClose={() => setShowSidebar(false)}
        role={userRole || "events_office"}
      />

      {/* Action Modal */}
      {!!selectedApp && !!actionType && (
        <div className="mva-modal-overlay" onClick={closeModal}>
          <div className="mva-modal" onClick={(e) => e.stopPropagation()}>
            <h3>{actionType === 'approved' ? 'Approve Request' : 'Reject Request'}</h3>
            <p>For vendor: <strong>{selectedApp.vendor?.vendorProfile?.companyName || selectedApp.vendor?.firstName || 'Unknown'}</strong></p>
            
            {actionType === 'approved' ? (
              <p>Are you sure you want to approve this food delivery service request?</p>
            ) : (
              <>
                <label>Rejection Reason</label>
                <textarea
                  className="mva-modal-textarea"
                  placeholder="Enter reason..."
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

      <main className="pd-main">
        <div className="mva-content-wrapper">
          <button className="mva-back-btn" onClick={handleBackToDashboard}>
            Back
          </button>

          <div className="mva-header">
            <h1 className="mva-title">Manage Food Delivery Requests</h1>
            <p className="mva-subtitle">Review and manage food delivery service requests from vendors.</p>
          </div>

          <div className="mva-table-container">
            <table className="mva-table">
              <thead>
                <tr>
                  <th>Vendor</th>
                  <th>Booth Location</th>
                  <th>Details</th>
                  <th>Menu</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {applications.map((app) => (
                  <tr key={app._id}>
                    <td className="mva-text-highlight">
                      {app.vendor?.vendorProfile?.companyName || `${app.vendor?.firstName} ${app.vendor?.lastName}`}
                    </td>
                    <td>
                      {app.booth ? `${app.booth.location} (${app.booth.boothSize})` : "N/A"}
                    </td>
                    <td>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '0.9rem' }}>
                        <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <Clock size={14} /> {app.deliveryHours}
                        </span>
                        <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <Phone size={14} /> {app.contactNumber}
                        </span>
                      </div>
                    </td>
                    <td>
                      <a href={app.menuUrl} target="_blank" rel="noopener noreferrer" style={{ display: 'flex', alignItems: 'center', gap: '5px', color: '#64ffda' }}>
                        <LinkIcon size={14} /> View Menu
                      </a>
                    </td>
                    <td>
                      <span className={`badge ${app.status.toLowerCase()}`}>
                        {app.status}
                      </span>
                    </td>
                    <td>
                      {app.status === 'pending' && (
                        <div className="mva-actions">
                          <button className="mva-action-btn mva-approve-btn" onClick={() => openModal("approved", app)} title="Approve">
                            <CheckCircle size={18} />
                          </button>
                          <button className="mva-action-btn mva-reject-btn" onClick={() => openModal("rejected", app)} title="Reject">
                            <XCircle size={18} />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
                {applications.length === 0 && (
                  <tr>
                    <td colSpan="6" style={{ textAlign: 'center', padding: '2rem' }}>No requests found.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
};

export default ManageFoodDeliveryRequests;
