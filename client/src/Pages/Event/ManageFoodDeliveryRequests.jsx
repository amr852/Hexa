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
  Link as LinkIcon,
  X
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
  const [previewImage, setPreviewImage] = useState(null);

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
      // Filter: Show ONLY pending
      const pendingApps = (res.data || [])
        .filter(app => app.status === 'pending')
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      
      setApplications(pendingApps);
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
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 style={{ margin: 0 }}>{actionType === 'approved' ? 'Approve Request' : actionType === 'view_menu' ? 'Menu Items' : 'Reject Request'}</h3>
              <button 
                onClick={closeModal}
                style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
              >
                <X size={24} />
              </button>
            </div>
            <p>For vendor: <strong>{selectedApp.vendor?.vendorProfile?.companyName || selectedApp.vendor?.firstName || 'Unknown'}</strong></p>
            
            {actionType === 'approved' ? (
              <p>Are you sure you want to approve this food delivery service request?</p>
            ) : actionType === 'view_menu' ? (
              <div className="mva-menu-list" style={{ maxHeight: '60vh', overflowY: 'auto', paddingRight: '10px' }}>
                 {selectedApp.menuItems?.map((item, idx) => (
                    <div key={idx} style={{ 
                        display: 'flex', 
                        gap: '20px', 
                        marginBottom: '15px', 
                        background: 'rgba(255, 255, 255, 0.03)', 
                        padding: '15px', 
                        borderRadius: '8px', 
                        border: '1px solid rgba(255, 255, 255, 0.1)',
                        alignItems: 'flex-start'
                    }}>
                       <div style={{ flexShrink: 0, width: '140px' }}>
                           {item.image ? (
                             <img 
                                src={item.image} 
                                alt={item.name} 
                                style={{ width: '100%', borderRadius: '6px', border: '1px solid rgba(255,255,255,0.05)' }} 
                              />
                           ) : (
                             <div style={{ width: '100%', height: '100px', background: 'rgba(255,255,255,0.05)', borderRadius: '6px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#64748b' }}>
                               No Image
                             </div>
                           )}
                       </div>
                       <div style={{ flex: 1 }}>
                         <h4 style={{ margin: '0 0 8px 0', color: '#e2e8f0', fontSize: '1.1rem' }}>{item.name}</h4>
                         <p style={{ margin: 0, fontSize: '0.9rem', color: '#cbd5e1', lineHeight: '1.5', whiteSpace: 'pre-wrap' }}>{item.description}</p>
                       </div>
                    </div>
                 ))}
              </div>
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
            
            {actionType !== 'view_menu' && (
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
            )}
          </div>
        </div>
      )}

      {/* Image Preview Modal */}
      {!!previewImage && (
        <div className="mva-modal-overlay" onClick={() => setPreviewImage(null)} style={{ zIndex: 10000 }}>
          <div className="mva-modal" onClick={(e) => e.stopPropagation()} style={{ width: 'auto', maxWidth: '90vw', maxHeight: '90vh', padding: '10px', background: 'transparent', boxShadow: 'none', border: 'none' }}>
             <button 
                onClick={() => setPreviewImage(null)}
                style={{ 
                  position: 'absolute', 
                  top: '20px', 
                  right: '20px', 
                  background: 'rgba(0,0,0,0.5)', 
                  border: 'none', 
                  color: 'white', 
                  borderRadius: '50%', 
                  width: '40px', 
                  height: '40px', 
                  display: 'flex', 
                  alignItems: 'center', 
                  justifyContent: 'center',
                  cursor: 'pointer',
                  zIndex: 10001
                }}
              >
                <X size={24} />
              </button>
             <img src={previewImage} alt="Full Preview" style={{ maxWidth: '100%', maxHeight: '85vh', borderRadius: '8px', boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.5)' }} />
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
                  <th>Service Profile</th>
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
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <div 
                          style={{ 
                            width: '40px', 
                            height: '40px', 
                            borderRadius: '4px', 
                            overflow: 'hidden', 
                            background: '#1e293b', 
                            border: '1px solid #334155',
                            cursor: app.serviceImage ? 'pointer' : 'default'
                          }}
                          onClick={() => app.serviceImage && setPreviewImage(app.serviceImage)}
                        >
                          {app.serviceImage ? (
                            <img src={app.serviceImage} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                          ) : (
                            <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '10px', color: '#64748b' }}>N/A</div>
                          )}
                        </div>
                        <span style={{ fontWeight: '500', color: '#e2e8f0' }}>{app.serviceName || 'N/A'}</span>
                      </div>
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
                      <button 
                         className="view-menu-btn" 
                         onClick={() => openModal("view_menu", app)}
                         style={{ background: 'none', border: 'none', color: '#64ffda', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '5px' }}
                      >
                         <LinkIcon size={14} /> View Items ({app.menuItems?.length || 0})
                      </button>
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
                    <td colSpan="7" style={{ textAlign: 'center', padding: '2rem' }}>No requests found.</td>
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
