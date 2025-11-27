import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import './VendorsList.css';
import {
  CheckCircle,
  Clock,
  PaperPlaneTilt,
  Users,
  List,
  Bell,
  Wallet,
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
import Sidebar from '../../components/Sidebar'; // Assuming path to Sidebar component

const VendorsList = () => {
  const navigate = useNavigate();
  const [vendors, setVendors] = useState([]);
  const [loading, setLoading] = useState({});
  const [fetchingVendors, setFetchingVendors] = useState(true);
  const [filter, setFilter] = useState('all');
  const [error, setError] = useState(null);

  // --- Header & Sidebar State ---
  const [showSidebar, setShowSidebar] = useState(false);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  // --- Custom Modal State ---
  const [modal, setModal] = useState({ isOpen: false, message: '', type: 'alert' });
  const [confirmation, setConfirmation] = useState({
    isOpen: false,
    message: '',
    onConfirm: () => {},
  });
  const profileMenuRef = useRef(null);
  const avatarRef = useRef(null);
  const notificationRef = useRef(null);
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
    fetchNotifications();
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

  const fetchNotifications = useCallback(async () => {
    if (!token) return;
    try {
        const res = await axios.get("/api/notifications", {
            headers: { Authorization: `Bearer ${token}` },
        });
        setNotifications(res.data.notifications || []);
        setUnreadCount(res.data.unreadCount || 0);
    } catch (error) {
        console.error("Failed to fetch notifications:", error);
    }
  }, [token]);

  const handleNotificationClick = async (notification) => {
    if (notification.data?.link) navigate(notification.data.link);
    if (!notification.read) {
      try {
        await axios.put(
          `/api/notifications/${notification._id}/read`,
          {},
          { headers: { Authorization: `Bearer ${token}` } }
        );
        fetchNotifications();
      } catch (error) {
        console.error("Failed to mark notification read:", error);
      }
    }
    setIsDropdownOpen(false);
  };

  // Click away handlers
  useEffect(() => {
    function handleClickOutside(event) {
      if (
        profileMenuRef.current &&
        !profileMenure.current.contains(event.target) &&
        avatarRef.current &&
        !avatarRef.current.contains(event.target)
      ) {
        setIsProfileMenuOpen(false);
      }
      if (
        notificationRef.current &&
        !notificationRef.current.contains(event.target)
      ) {
        setIsDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [profileMenuRef, avatarRef, notificationRef]);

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

  if (fetchingVendors) {
    return (
      <div className="vl-root">
        <div className="loading-spinner">
          <div className="spinner"></div>
          <p>Loading vendors...</p>
        </div>
      </div>
    );
  }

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
      <Sidebar
        isOpen={showSidebar}
        onClose={() => setShowSidebar(false)}
        role="Events Office"
        menuConfig={eventsOfficeMenuConfig}
      />

      <header className="vl-topbar">
        <button className="vl-iconbtn" onClick={() => setShowSidebar(true)} aria-label="Open menu">
          <List size={22} weight="bold" />
        </button>
        <div className="vl-topbar-right">
          <div className="notification-container" ref={notificationRef}>
            <button className="notification-bell" aria-label="Notifications" onClick={() => setIsDropdownOpen(s => !s)}>
              <Bell size={20} />
              {unreadCount > 0 && <span className="notification-badge">{unreadCount}</span>}
            </button>
            {isDropdownOpen && (
              <div className="notification-dropdown">
                <div className="dropdown-header"><h3>Notifications</h3></div>
                <div className="dropdown-body">
                  {notifications.length > 0 ? (
                    notifications.map(notif => (
                      <div key={notif._id} className={`notification-item ${notif.read ? "read" : "unread"}`} onClick={() => handleNotificationClick(notif)}>
                        <p className="notification-title">{notif.title}</p>
                        <p className="notification-message">{notif.message}</p>
                        <span className="notification-time">{new Date(notif.createdAt).toLocaleString()}</span>
                      </div>
                    ))
                  ) : (
                    <p className="no-notifications">No notifications yet.</p>
                  )}
                </div>
              </div>
            )}
          </div>
          <div style={{ position: 'relative' }}>
            <button className="vl-avatar" aria-label="Open profile menu" ref={avatarRef} onClick={() => setIsProfileMenuOpen(p => !p)}>
              <Users size={20} weight="duotone" />
            </button>
            {isProfileMenuOpen && (
              <div className="vl-profile-menu" ref={profileMenuRef}>
                <button className="vl-logout-btn" onClick={handleLogout}>Log Out</button>
              </div>
            )}
          </div>
        </div>
      </header>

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

          <div className="vendors-controls">
            <button className="refresh-btn" onClick={fetchVendors}>
              <span>↻</span> Refresh
            </button>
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
