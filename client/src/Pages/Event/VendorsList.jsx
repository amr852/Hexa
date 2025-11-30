import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import './VendorsList.css';
import {
  CheckCircle,
  Clock,
  PaperPlaneTilt,
  Users,
  ArrowLeft,
  CalendarCheck,
  Buildings,
  Activity,
  ChalkboardTeacher,
  Storefront,
  Handshake,
  ArchiveBox,
  Users as UsersIcon,
} from 'phosphor-react';
// Sidebar removed for this page

const VendorsList = () => {
  const navigate = useNavigate();
  const [vendors, setVendors] = useState([]);
  const [loading, setLoading] = useState({});
  const [fetchingVendors, setFetchingVendors] = useState(true);
  const [filter, setFilter] = useState('all');
  const [error, setError] = useState(null);

  // Header & Sidebar removed for this page (keep only local state)

  // --- Custom Modal State ---
  const [modal, setModal] = useState({ isOpen: false, message: '', type: 'alert' });
  const [confirmation, setConfirmation] = useState({
    isOpen: false,
    message: '',
    onConfirm: () => {},
  });
  // header refs removed
  const token = localStorage.getItem("token");

  // --- Menu Configuration for Events Office ---
  const eventsOfficeMenuConfig = [
    { label: "Dashboard", icon: CalendarCheck, path: "/eventsofficedashboard" },
    { type: "divider" },
    { label: "All Upcoming Events", icon: CalendarCheck, path: "/events" },
    {
      label: "All Vendors",
      icon: UsersIcon,
      path: "/events-office/all-vendors",
    },
    { label: "Create Events", icon: Buildings, path: "/create-event" },
    { label: "Poll Management", icon: Activity, path: "/events-office/polls" },
    { label: "Gym Sessions", icon: Activity, path: "/gymsessions/manage" },
    {
      label: "Professor Workshops Requests",
      icon: ChalkboardTeacher,
      path: "/events-office/workshops",
    },
    {
      label: "Vendor Applications",
      icon: Storefront,
      path: "/events-office/vendor-applications",
    },
    {
      label: "Loyalty Program",
      icon: Handshake,
      path: "/loyalty-program/partners",
    },
    {
      label: "Archived Events",
      icon: ArchiveBox,
      path: "/events-office/archived-events",
    },
    { type: "divider" },
    {
      label: "Attendees Report",
      icon: Users,
      path: "/events-attendees-report",
    },
    { label: "Sales Report", icon: Storefront, path: "/sales-report" },
    { label: "Vendors List", icon: Users, path: "/vendors-list" },
  ];

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    localStorage.removeItem("userRole");
    navigate("/login");
  };

  useEffect(() => {
    if (!token) {
      navigate("/login");
      return;
    }
    fetchVendors();
  }, []);

  const fetchVendors = async () => {
    setFetchingVendors(true);
    setError(null);
    try {
      const response = await fetch('/api/events-office/vendor-applications/accepted', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      
      if (!response.ok) {
        throw new Error('Failed to fetch vendors');
      }
      
      const data = await response.json();
      
      if (data.applications && Array.isArray(data.applications)) {
        setVendors(data.applications);
      } else if (Array.isArray(data)) {
        setVendors(data);
      } else {
        console.error('Unexpected data format:', data);
        setVendors([]);
        setError('Unexpected data format received from server');
      }
    } catch (error) {
      console.error('Error fetching vendors:', error);
      setError(error.message);
      setVendors([]);
    } finally {
      setFetchingVendors(false);
    }
  };

  // Header notifications and interactions removed for this page

  // Click away handler removed for header elements since the header is hidden for this page

  const triggerConfirmation = (applicationId, vendorName) => {
    setConfirmation({
      isOpen: true,
      message: `Are you sure you want to send a QR code to ${vendorName}?`,
      onConfirm: () => handleSendQRCode(applicationId),
    });
  };

  const handleSendQRCode = async (applicationId) => {
    setLoading((prev) => ({ ...prev, [applicationId]: true }));

    try {
      const response = await fetch(
        `/api/events-office/vendor-applications/${applicationId}/send-qr`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${localStorage.getItem('token')}`,
          },
        }
      );

      const data = await response.json();

      if (data.success) {
        setModal({
          isOpen: true,
          message: data.message,
          type: 'success',
        });
        await fetchVendors();
      } else {
        throw new Error(data.error || 'An unknown error occurred.');
      }
    } catch (error) {
      setModal({
        isOpen: true,
        message: error.message,
        type: 'error',
      });
    } finally {
      setLoading((prev) => ({ ...prev, [applicationId]: false }));
    }
  };

  // Helper function to get vendor name
  const getVendorName = (vendor) => {
    if (!vendor) return 'N/A';
    return vendor.name || vendor.vendorProfile?.companyName || 'N/A';
  };

  // Helper function to get vendor email
  const getVendorEmail = (vendor) => {
    if (!vendor) return 'N/A';
    return vendor.email || 'N/A';
  };

  const filteredVendors = vendors.filter(vendor => {
    if (filter === 'all') return ['confirmed', 'accepted'].includes(vendor.status);
    return vendor.status === filter;
  });

  const getStatusBadge = (status) => {
    const badges = {
      confirmed: 'status-badge confirmed',
      accepted: 'status-badge accepted'
    };
    return badges[status] || 'status-badge';
  };

  const formatDate = (date) => {
    if (!date) return 'TBA';
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  if (error) {
    return (
      <div className="vl-root">
        <div className="error-state">
          <div className="error-icon">⚠️</div>
          <h3>Error Loading Vendors</h3>
          <p>{error}</p>
          <button className="refresh-btn" onClick={fetchVendors}>
            Try Again
          </button>
        </div>
      </div>
    );
  }

  const confirmedCount = vendors.filter(v => v.status === 'confirmed').length;
  const acceptedCount = vendors.filter(v => v.status === 'accepted').length;
  const totalCount = vendors.filter(v => ['confirmed', 'accepted'].includes(v.status)).length;

  return (
    <div className="vl-root">
      {/* Sidebar and header removed for this page */}

      <main className="vl-main">
        <div className="vendors-container">
          <div className="vl-page-header">
            <button className="vl-back-btn" onClick={() => navigate("/eventsofficedashboard")}>
              <ArrowLeft size={20} /> 
            </button>
          </div>
          <div className="vendors-header">
            <h1>Vendors List</h1>
            <p className="subtitle">
              Manage and send QR codes to confirmed and accepted vendors for campus events.
            </p>
          </div>

          {filteredVendors.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">📋</div>
              <h3>No vendors found</h3>
              <p>There are no {filter !== 'all' ? filter : 'confirmed or accepted'} vendors at the moment.</p>
            </div>
          ) : (
            <div className="vendors-table-container">
              <table className="vendors-table">
                <thead>
                  <tr>
                    <th>Vendor Name</th>
                    <th>Event/Location</th>
                    <th>Type</th>
                    <th>Booth Size</th>
                    <th style={{ textAlign: 'center' }}>Attendees</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredVendors.map(vendor => (
                    <tr key={vendor._id}>
                      <td className="vendor-name">
                        <div className="name-cell"><span className="name">{getVendorName(vendor.vendor)}</span></div>
                      </td>
                      <td>
                        {vendor.applicationType === 'bazaar' ? (
                          <div className="event-info">
                            <strong>{vendor.bazaar?.title || 'N/A'}</strong>
                            <small>{formatDate(vendor.bazaar?.date)}</small>
                          </div>
                        ) : (
                          <div className="event-info">
                            <strong>{vendor.location || 'N/A'}</strong>
                            <small>{vendor.duration || 'N/A'}</small>
                          </div>
                        )}
                      </td>
                      <td><span className={`type-badge ${vendor.applicationType}`}>{vendor.applicationType}</span></td>
                      <td>{vendor.boothSize}</td>
                      <td className="attendees-count">
                        <Users size={16} weight="duotone" />
                        <span>{vendor.attendees?.length || 0}</span>
                      </td>
                      <td>
                        {vendor.qrCodeSent ? (
                          <div className="qr-sent-info">
                            <span className="qr-sent-badge">✓ Sent</span>
                            <small>{new Date(vendor.qrCodeSentAt).toLocaleDateString()}</small>
                          </div>
                        ) : (
                          <button className="send-qr-btn" onClick={() => triggerConfirmation(vendor._id, getVendorName(vendor.vendor))} disabled={loading[vendor._id]}>
                            {loading[vendor._id] ? (
                              <><span className="btn-spinner"></span>Sending...</>
                            ) : (
                              <><PaperPlaneTilt size={16} />Send QR Code</>
                            )}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>

      {/* Custom Alert Modal */}
      {modal.isOpen && (
        <div className="vl-modal-overlay">
          <div className="vl-modal-content">
            <div className={`vl-modal-icon ${modal.type}`}>
              {modal.type === 'success' ? '✓' : '✗'}
            </div>
            <p className="vl-modal-message">{modal.message}</p>
            <button
              className="vl-modal-close-btn"
              onClick={() => setModal({ ...modal, isOpen: false })}
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* Custom Confirmation Modal */}
      {confirmation.isOpen && (
        <div className="vl-modal-overlay">
          <div className="vl-modal-content">
            <p className="vl-modal-message">{confirmation.message}</p>
            <div className="vl-modal-actions">
              <button className="vl-modal-btn vl-modal-cancel-btn" onClick={() => setConfirmation({ ...confirmation, isOpen: false })}>
                Cancel
              </button>
              <button className="vl-modal-btn vl-modal-confirm-btn" onClick={() => {
                  confirmation.onConfirm();
                  setConfirmation({ ...confirmation, isOpen: false });
                }}>
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default VendorsList;
