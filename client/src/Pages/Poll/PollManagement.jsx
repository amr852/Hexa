import React, { useEffect, useState, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { 
  Calendar, 
  Clock, 
  Users, 
  Plus, 
  Funnel, 
  Tag, 
  MapPin, 
  Buildings, 
  Check, 
  XCircle, 
  ChartBar, 
  Trophy, 
  ArrowLeft, 
  X,
  WarningCircle // Added for the confirmation modal
} from "phosphor-react";
import { List, Bell } from "phosphor-react";
import Sidebar from "../../components/Sidebar";
import "./PollManagement.css";
import "../Professor/ProfessorDashboard.css"; // Use topbar/sidebar shared styles

const PollManagement = () => {
  const navigate = useNavigate();
  const [showSidebar, setShowSidebar] = useState(false);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const profileMenuRef = useRef(null);
  const avatarRef = useRef(null);
  const notificationRef = useRef(null);
  const [user, setUser] = useState(null);
  const [pendingApplications, setPendingApplications] = useState([]);
  const [myRequests, setMyRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  
  // Poll creation state
  const [showCreatePoll, setShowCreatePoll] = useState(false);
  const [selectedApps, setSelectedApps] = useState([]);
  const [pollData, setPollData] = useState({
    question: "",
    description: "",
    conflictType: "location",
    conflictDetails: "",
    closesAt: ""
  });

  // Polls viewing state
  const [polls, setPolls] = useState([]);
  const [showPolls, setShowPolls] = useState(false);

  // Accept/Reject modal state
  const [actionModal, setActionModal] = useState({
    isOpen: false,
    type: null,
    application: null
  });
  const [actionInput, setActionInput] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // NEW: Close Poll Confirmation Modal State
  const [closeModal, setCloseModal] = useState({
    isOpen: false,
    pollId: null
  });

  useEffect(() => {
    const userData = JSON.parse(localStorage.getItem("user"));
    setUser(userData);
  }, []);

  useEffect(() => {
    function handleClickOutside(event) {
      if (profileMenuRef.current && !profileMenuRef.current.contains(event.target) && avatarRef.current && !avatarRef.current.contains(event.target)) {
        setIsProfileMenuOpen(false);
      }
      if (notificationRef.current && !notificationRef.current.contains(event.target)) {
        setIsDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const fetchNotifications = useCallback(async () => {
    const token = localStorage.getItem("token");
    if (!token) return;
    try {
      const res = await axios.get("http://localhost:3000/api/notifications", { headers: { Authorization: `Bearer ${token}` } });
      setNotifications(res.data.notifications || []);
      setUnreadCount(res.data.unreadCount || 0);
    } catch (err) {
      console.error("Failed to fetch notifications:", err);
    }
  }, []);

  const handleNotificationClick = async (notification) => {
    if (notification.data?.link) navigate(notification.data.link);
    if (!notification.read) {
      try {
        const token = localStorage.getItem("token");
        await axios.put(`http://localhost:3000/api/notifications/${notification._id}/read`, {}, { headers: { Authorization: `Bearer ${token}` } });
        fetchNotifications();
      } catch (err) { console.error("Failed to mark notification read:", err); }
    }
    setIsDropdownOpen(false);
  };

  const handleMarkAllAsRead = async () => {
    try {
      const token = localStorage.getItem("token");
      await axios.put("http://localhost:3000/api/notifications/read-all", {}, { headers: { Authorization: `Bearer ${token}` } });
      fetchNotifications();
    } catch (err) { console.error("Failed to mark all read:", err); }
  };

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (token) {
      fetchNotifications();
      const interval = setInterval(fetchNotifications, 60000);
      return () => clearInterval(interval);
    }
  }, [fetchNotifications]);

  const fetchPendingApplications = async () => {
    if (!user) return;

    try {
      const token = localStorage.getItem("token");
      const headers = {
        "Authorization": `Bearer ${token}`,
        "Content-Type": "application/json"
      };

      if (user.role === "events_office") {
        const res = await fetch(
          `http://localhost:3000/api/events-office/vendor-applications`,
          { headers }
        );
        const data = await res.json();
        const pending = (data.applications || []).filter(
          (app) => app.status === "pending"
        );
        setPendingApplications(pending);
      } else if (user.role === "vendor") {
        const res = await fetch(
          `http://localhost:3000/api/vendor/requests`,
          { headers }
        );
        const data = await res.json();
        setMyRequests(data.applications || []);
      }
    } catch (err) {
      console.error("Error fetching applications:", err);
      setError(err.message || "Failed to fetch applications");
      setTimeout(() => setError(""), 5000);
    } finally {
      setLoading(false);
    }
  };

  const fetchPolls = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(
        `http://localhost:3000/api/polls`,
        { 
          headers: { 
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json"
          } 
        }
      );
      const data = await res.json();
      setPolls(data.polls || []);
    } catch (err) {
      console.error("Error fetching polls:", err);
      setError(err.message || "Failed to fetch polls");
      setTimeout(() => setError(""), 5000);
    }
  };

  useEffect(() => {
    fetchPendingApplications();
  }, [user]);

  useEffect(() => {
    if (user?.role === "events_office") {
      fetchPolls();
    }
  }, [user]);

  const handleSelectApp = (appId) => {
    setSelectedApps(prev => {
      if (prev.includes(appId)) {
        return prev.filter(id => id !== appId);
      } else {
        return [...prev, appId];
      }
    });
  };

  const handleCreatePoll = async (e) => {
    e.preventDefault();
    
    if (selectedApps.length < 2) {
      setError("Please select at least 2 applications to create a poll");
      setTimeout(() => setError(""), 5000);
      return;
    }

    try {
      const selectedApplications = pendingApplications.filter(app => 
        selectedApps.includes(app._id)
      );

      const location = selectedApplications[0]?.location || 
                       selectedApplications[0]?.bazaar?.title || 
                       "Unknown Location";
      
      const duration = selectedApplications[0]?.duration || "TBD";

      const conflictTypeMap = {
        "location": "location_only",
        "time": "time_only",
        "capacity": "location_time",
        "other": "location_time"
      };

      const pollPayload = {
        question: pollData.question || "Which vendor should be approved for this booth slot?",
        description: pollData.description,
        conflictType: conflictTypeMap[pollData.conflictType] || "location_only",
        conflictDetails: {
          location: location,
          duration: duration
        },
        closesAt: pollData.closesAt ? new Date(pollData.closesAt) : null,
        options: selectedApps.map(appId => ({
          vendorApplication: appId
        })),
        status: "active"
      };

      const token = localStorage.getItem("token");
      const res = await fetch(
        `http://localhost:3000/api/polls`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify(pollPayload)
        }
      );

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || "Failed to create poll");
      }

      setSuccess("Poll created successfully!");
      
      await fetch(
        `http://localhost:3000/api/events-office/vendor-applications/update-poll-status`,
        {
          method: "PUT",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            applicationIds: selectedApps,
            pollId: data.poll._id
          })
        }
      );

      setShowCreatePoll(false);
      setSelectedApps([]);
      setPollData({
        question: "",
        description: "",
        conflictType: "location",
        conflictDetails: "",
        closesAt: ""
      });
      
      fetchPendingApplications();
      fetchPolls();

      setTimeout(() => setSuccess(""), 5000);
    } catch (err) {
      console.error("Error creating poll:", err);
      setError(err.message || "Failed to create poll");
      setTimeout(() => setError(""), 5000);
    }
  };

  // 1. Trigger the Close Modal instead of window.confirm
  const initiateClosePoll = (pollId) => {
    setCloseModal({ isOpen: true, pollId });
  };

  // 2. Confirm Logic
  const confirmClosePoll = async () => {
    const { pollId } = closeModal;
    if (!pollId) return;

    setIsSubmitting(true);

    try {
      const token = localStorage.getItem("token");
      const res = await fetch(
        `http://localhost:3000/api/polls/${pollId}/close`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json"
          }
        }
      );

      const data = await res.json();
      
      if (!res.ok) {
        throw new Error(data.message || "Failed to close poll");
      }

      setSuccess(data.message || "Poll closed successfully!");
      fetchPolls();
      fetchPendingApplications();
      setCloseModal({ isOpen: false, pollId: null });
      setTimeout(() => setSuccess(""), 5000);
    } catch (err) {
      console.error("Error closing poll:", err);
      setError(err.message || "Failed to close poll");
      setTimeout(() => setError(""), 5000);
    } finally {
      setIsSubmitting(false);
    }
  };

  const openActionModal = (type, application) => {
    setActionModal({
      isOpen: true,
      type: type,
      application: application
    });
    setActionInput("");
  };

  const closeActionModal = () => {
    setActionModal({
      isOpen: false,
      type: null,
      application: null
    });
    setActionInput("");
  };

  const handleModalSubmit = async () => {
    if (!actionModal.application || !actionModal.type) return;

    setIsSubmitting(true);

    const token = localStorage.getItem("token");
    const headers = {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json"
    };
    const url = `http://localhost:3000/api/events-office/vendor-applications/${actionModal.application._id}/${actionModal.type}`;
    let data = {};
    let successMessage = "";

    if (actionModal.type === "accept") {
      const fee = Number(actionInput);
      if (isNaN(fee) || fee < 0) {
        setError("Invalid fee. Please enter a valid non-negative number.");
        setTimeout(() => setError(""), 5000);
        setIsSubmitting(false);
        return;
      }
      data = { fee };
      successMessage = "Application accepted successfully!";
    } else if (actionModal.type === "reject") {
      if (!actionInput.trim()) {
        setError("A reason is required to reject an application.");
        setTimeout(() => setError(""), 5000);
        setIsSubmitting(false);
        return;
      }
      data = { rejectionReason: actionInput.trim() };
      successMessage = "Application rejected successfully!";
    }

    try {
      const res = await fetch(url, {
        method: "PUT",
        headers,
        body: JSON.stringify(data)
      });

      const responseData = await res.json();

      if (!res.ok) {
        throw new Error(responseData.message || `Failed to ${actionModal.type} application`);
      }

      setSuccess(successMessage);
      setTimeout(() => setSuccess(""), 5000);
      fetchPendingApplications();
      closeActionModal();
    } catch (err) {
      console.error(`Error performing action ${actionModal.type}:`, err);
      setError(err.message || `Failed to ${actionModal.type} application.`);
      setTimeout(() => setError(""), 5000);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleBack = () => {
    window.history.back();
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    localStorage.removeItem("userRole");
    navigate("/login");
  };

  if (!user) return <div className="poll-loading">Loading user...</div>;
  if (loading) return <div className="poll-loading">Loading applications...</div>;

  // Minimal menu configuration for events office
  const eventsOfficeMenuConfig = [
    { label: "Dashboard", icon: Calendar, path: "/eventsofficedashboard" },
    { label: "Vendor Applications", icon: Users, path: "/events-office/vendor-applications" },
    { label: "Poll Management", icon: ChartBar, path: "/events-office/polls" },
  ];

  return (
    <div className="pd-root">
      <Sidebar isOpen={showSidebar} onClose={() => setShowSidebar(false) } role={user?.role || "student"} />
      <header className="pd-topbar">
        <button className="pd-iconbtn" onClick={() => setShowSidebar(true)} aria-label="Open menu">
          <List size={22} weight="bold" />
        </button>
        <div className="pd-topbar-right">
          {/* Notifications - Bell */}
          <div className="notification-container" ref={notificationRef}>
            <button className="notification-bell" aria-label="Notifications" onClick={() => setIsDropdownOpen((s) => !s)}>
              <Bell size={20} />
              {unreadCount > 0 && <span className="notification-badge">{unreadCount}</span>}
            </button>
            {isDropdownOpen && (
              <div className="notification-dropdown">
                <div className="dropdown-header">
                  <h3>Notifications</h3>
                  {unreadCount > 0 && <button className="mark-all-read" onClick={handleMarkAllAsRead}>Mark all read</button>}
                </div>
                <div className="dropdown-body">
                  {notifications.length > 0 ? (
                    notifications.map((notif) => (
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
            <button className="pd-avatar" aria-label="Open profile menu" ref={avatarRef} onClick={() => setIsProfileMenuOpen((p) => !p)}>
              <Users size={20} weight="duotone" />
            </button>
            {isProfileMenuOpen && (
              <div className="pd-profile-menu" ref={profileMenuRef}>
                <div className="pd-menu-user-info">
                  <strong>Events Office</strong>
                </div>
                <button className="pd-logout-btn" onClick={handleLogout}>Log Out</button>
              </div>
            )}
          </div>
        </div>
      </header>
      {/* NEW: Close Poll Confirmation Modal */}
      {closeModal.isOpen && (
        <div className="modal-overlay" onClick={() => setCloseModal({ isOpen: false, pollId: null })}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Confirm Resolution</h3>
              <button className="modal-close-btn" onClick={() => setCloseModal({ isOpen: false, pollId: null })}>
                <X size={24} weight="bold" />
              </button>
            </div>
            <div className="modal-body">
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '1rem 0' }}>
                <WarningCircle size={48} weight="duotone" color="#ef4444" style={{ marginBottom: '1rem' }} />
                <p style={{ textAlign: 'center', fontSize: '1.1rem', color: '#e6f1ff', marginBottom: '0.5rem' }}>
                  Are you sure you want to close this poll?
                </p>
                <p style={{ textAlign: 'center', color: '#a8b2d1', fontSize: '0.95rem' }}>
                  This will calculate the winner based on votes and resolve the conflict. This cannot be undone.
                </p>
              </div>
            </div>
            <div className="modal-footer">
              <button 
                className="btn-modal-confirm" 
                onClick={confirmClosePoll}
                disabled={isSubmitting}
                style={{ background: '#ef4444', border: 'none' }}
              >
                {isSubmitting ? 'Closing...' : 'Close & Resolve'}
              </button>
              <button className="btn-modal-cancel" onClick={() => setCloseModal({ isOpen: false, pollId: null })}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Action Modal (Accept/Reject) */}
      {actionModal.isOpen && (
        <div className="modal-overlay" onClick={closeActionModal}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>
                {actionModal.type === 'accept' ? 'Set Participation Fee' : 'Provide Rejection Reason'}
              </h3>
              <button className="modal-close-btn" onClick={closeActionModal}>
                <X size={24} weight="bold" />
              </button>
            </div>
            <div className="modal-body">
              <p className="modal-vendor-name">
                For vendor: <strong>
                  {actionModal.application?.vendor?.vendorProfile?.companyName || 
                   `${actionModal.application?.vendor?.firstName} ${actionModal.application?.vendor?.lastName}`}
                </strong>
              </p>
              {actionModal.type === 'accept' ? (
                <input
                  type="number"
                  placeholder="Enter fee in EGP"
                  value={actionInput}
                  onChange={(e) => setActionInput(e.target.value)}
                  autoFocus
                  className="form-input"
                />
              ) : (
                <textarea
                  placeholder="Enter reason for rejection"
                  value={actionInput}
                  onChange={(e) => setActionInput(e.target.value)}
                  rows="4"
                  autoFocus
                  className="form-input"
                />
              )}
            </div>
            <div className="modal-footer">
              <button 
                className="btn-modal-confirm" 
                onClick={handleModalSubmit}
                disabled={isSubmitting}
              >
                {isSubmitting ? 'Processing...' : 'Confirm'}
              </button>
              <button className="btn-modal-cancel" onClick={closeActionModal}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create Poll Modal */}
      {showCreatePoll && (
        <div className="modal-overlay" onClick={() => setShowCreatePoll(false)}>
          <div className="modal-content modal-large" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Create New Poll</h3>
              <button className="modal-close-btn" onClick={() => setShowCreatePoll(false)}>
                <X size={24} weight="bold" />
              </button>
            </div>
            <div className="modal-body">
              <div className="poll-form">
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">
                      <Tag size={18} weight="duotone" />
                      Poll Question *
                    </label>
                    <input
                      type="text"
                      value={pollData.question}
                      onChange={(e) => setPollData({...pollData, question: e.target.value})}
                      placeholder="e.g., Which vendor should be approved for this location?"
                      required
                      className="form-input"
                    />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Description</label>
                    <textarea
                      value={pollData.description}
                      onChange={(e) => setPollData({...pollData, description: e.target.value})}
                      placeholder="Additional context about this poll..."
                      rows="3"
                      className="form-input"
                    />
                  </div>
                </div>

                <div className="form-row-split">
                  <div className="form-group">
                    <label className="form-label">Conflict Type *</label>
                    <select
                      value={pollData.conflictType}
                      onChange={(e) => setPollData({...pollData, conflictType: e.target.value})}
                      required
                      className="form-input"
                    >
                      <option value="location">Location Only</option>
                      <option value="time">Time Only</option>
                      <option value="capacity">Location & Time</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <label className="form-label">
                      <Clock size={18} weight="duotone" />
                      Poll Closes At
                    </label>
                    <input
                      type="datetime-local"
                      value={pollData.closesAt}
                      onChange={(e) => setPollData({...pollData, closesAt: e.target.value})}
                      className="form-input"
                    />
                  </div>
                </div>

                <button
                  onClick={handleCreatePoll}
                  disabled={selectedApps.length < 2}
                  className="btn-submit-poll"
                >
                  Create Poll ({selectedApps.length} applications)
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <main className="pd-main">
        <div className="poll-container">
        <div className="content-max-width">
          <button className="back-btn" onClick={handleBack}>
            <ArrowLeft size={20} weight="bold" />
            Back
          </button>

          <div className="page-header">
            <div className="header-content">
              <h2 className="poll-title">Poll Management</h2>
            </div>
          </div>

          {error && (
            <div className="msg-error">
              <span className="msg-icon">⚠</span>
              {error}
            </div>
          )}

          {success && (
            <div className="msg-success">
              <span className="msg-icon">✓</span>
              {success}
            </div>
          )}

          {user.role === "events_office" && (
            <div>
              <div className="section-header">
                <h3 className="section-title">
                  <Users size={24} weight="duotone" className="section-icon" />
                  Pending Vendor Applications
                </h3>
                <button
                  onClick={() => {
                    if (selectedApps.length < 2) {
                      setError("Please select at least 2 applications to create a poll");
                      setTimeout(() => setError(""), 3000);
                    } else {
                      setShowCreatePoll(true);
                    }
                  }}
                  className="btn-create-poll"
                >
                  <Plus size={20} weight="bold" />
                  <span>Create Poll</span>
                </button>
              </div>

              {selectedApps.length > 0 && (
                <div className="selection-banner">
                  <Funnel size={20} weight="duotone" />
                  <strong>{selectedApps.length}</strong> application(s) selected
                </div>
              )}

              {pendingApplications.length === 0 ? (
                <div className="empty-state">
                  <Users size={64} weight="thin" />
                  <h3>No pending applications</h3>
                  <p>All vendor applications have been processed</p>
                </div>
              ) : (
                <div className="applications-grid">
                  {pendingApplications.map((app) => {
                    const isPending = app.status === 'pending';
                    const isInPoll = app.status === 'in_poll';
                    
                    return (
                      <div key={app._id} className={`application-card ${isInPoll ? 'in-poll' : ''}`}>
                        <div className="card-checkbox">
                          <input
                            type="checkbox"
                            checked={selectedApps.includes(app._id)}
                            onChange={() => handleSelectApp(app._id)}
                            disabled={isInPoll}
                            className="custom-checkbox"
                          />
                        </div>

                        <div className="card-content">
                          <div className="card-header-section">
                            <div className="vendor-info">
                              <h4 className="vendor-name">
                                {app.vendor?.vendorProfile?.companyName || 
                                `${app.vendor?.firstName || ''} ${app.vendor?.lastName || ''}`.trim() ||
                                app.vendor?.email || 'Unknown Vendor'}
                              </h4>
                              <p className="company-name">
                                <Buildings size={16} weight="duotone" />
                                {app.vendor?.email || "N/A"}
                              </p>
                            </div>
                            <span className={`status-badge status-${app.status}`}>
                              {app.status === 'in_poll' ? 'In Poll' : 'Pending'}
                            </span>
                          </div>

                          <div className="card-details">
                            <div className="detail-item">
                              <Tag size={18} weight="duotone" className="detail-icon" />
                              <div className="detail-content">
                                <span className="detail-label">Type</span>
                                <span className="detail-value">
                                  {app.applicationType === "bazaar" ? "Bazaar" : "Booth"}
                                </span>
                              </div>
                            </div>

                            <div className="detail-item">
                              <MapPin size={18} weight="duotone" className="detail-icon" />
                              <div className="detail-content">
                                <span className="detail-label">Location</span>
                                <span className="detail-value">
                                  {app.applicationType === "bazaar" 
                                    ? app.bazaar?.title || "N/A"
                                    : app.location || "N/A"}
                                </span>
                              </div>
                            </div>

                            <div className="detail-item">
                              <Users size={18} weight="duotone" className="detail-icon" />
                              <div className="detail-content">
                                <span className="detail-label">Booth Size</span>
                                <span className="detail-value">{app.boothSize}</span>
                              </div>
                            </div>

                            <div className="detail-item">
                              <Calendar size={18} weight="duotone" className="detail-icon" />
                              <div className="detail-content">
                                <span className="detail-label">Applied</span>
                                <span className="detail-value">
                                  {new Date(app.appliedAt).toLocaleDateString()}
                                </span>
                              </div>
                            </div>
                          </div>

                          {isPending && (
                            <div className="card-actions">
                              <button
                                onClick={() => openActionModal('accept', app)}
                                className="btn-action btn-accept"
                              >
                                <Check size={18} weight="bold" />
                                <span>Accept</span>
                              </button>
                              <button
                                onClick={() => openActionModal('reject', app)}
                                className="btn-action btn-reject"
                              >
                                <XCircle size={18} weight="bold" />
                                <span>Reject</span>
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="polls-section">
                <div className="section-header">
                  <h3 className="section-title">
                    <ChartBar size={24} weight="duotone" className="section-icon" />
                    My Created Polls
                  </h3>
                  <button
                    onClick={() => setShowPolls(!showPolls)}
                    className="btn-toggle-polls"
                  >
                    {showPolls ? "Hide Polls" : "Show Polls"}
                  </button>
                </div>

                {showPolls && (
                  <div className="polls-container">
                    {polls.length === 0 ? (
                      <div className="empty-state">
                        <ChartBar size={64} weight="thin" />
                        <h3>No polls created yet</h3>
                        <p>Create a poll from pending applications</p>
                      </div>
                    ) : (
                      <div className="polls-grid">
                        {polls.map((poll) => (
                          <div key={poll._id} className="poll-card">
                            <div className="poll-header">
                              <div className="poll-title-section">
                                <h4 className="poll-question">{poll.question}</h4>
                                {poll.description && (
                                  <p className="poll-description">{poll.description}</p>
                                )}
                                <div className="poll-meta">
                                  <span className="meta-item">
                                    <Tag size={16} weight="duotone" />
                                    {poll.conflictType}
                                  </span>
                                  <span className="meta-item">
                                    <MapPin size={16} weight="duotone" />
                                    {poll.conflictDetails?.location}
                                  </span>
                                  <span className="meta-item">
                                    <Clock size={16} weight="duotone" />
                                    {poll.conflictDetails?.duration}
                                  </span>
                                </div>
                              </div>
                              
                              {/* STATUS AND ACTION BUTTONS - Separated */}
                              <div className="poll-status-section">
                                <span className={`poll-status poll-status-${poll.status}`}>
                                  {poll.status.toUpperCase()}
                                </span>
                                {poll.status === "active" && (
                                  <button
                                    onClick={() => initiateClosePoll(poll._id)}
                                    className="btn-close-poll"
                                  >
                                    Close & Resolve
                                  </button>
                                )}
                              </div>
                            </div>

                            <div className="poll-options">
                              <strong className="options-title">Options & Votes:</strong>
                              {poll.options && poll.options.map((option, idx) => {
                                // --- SAFE VENDOR CHECK START ---
                                // Ensure 'app' is an object before accessing properties
                                const app = typeof option.vendorApplication === 'object' && option.vendorApplication !== null 
                                            ? option.vendorApplication 
                                            : {};
                                            
                                const vendor = app.vendor || {};
                                const profile = vendor.vendorProfile || {};
                                
                                let displayName = "Vendor Info Unavailable";
                                  if (profile.companyName) {
                                    displayName = profile.companyName;
                                  } else if (vendor.firstName && vendor.lastName) {
                                    displayName = `${vendor.firstName} ${vendor.lastName}`;
                                  } else if (vendor.email) {
                                    displayName = vendor.email;
                                  }

                                  const secondaryInfo = vendor.email || "No contact info";
                                // --- SAFE VENDOR CHECK END ---

                                const voteCount = option.votes?.length || 0;
                                const isWinner = poll.winner?.toString() === app?._id?.toString();
                                
                                return (
                                  <div key={idx} className={`option-card ${isWinner ? 'winner' : ''}`}>
                                    <div className="option-info">
                                      <div className="option-vendor">
                                        <strong>{displayName}</strong>
                                        <span className="option-company">
                                          {secondaryInfo}
                                        </span>
                                      </div>
                                      <span className="option-location">
                                        <MapPin size={14} weight="duotone" />
                                          {app?.location || app?.bazaar?.title || "N/A"} ({app?.boothSize || "N/A"})   
                                                                             </span>
                                      {isWinner && (
                                        <span className="winner-badge">
                                          <Trophy size={16} weight="fill" />
                                          WINNER
                                        </span>
                                      )}
                                    </div>
                                    <div className="option-votes">
                                      <span className="vote-count">{voteCount}</span>
                                      <span className="vote-label">{voteCount === 1 ? "vote" : "votes"}</span>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>

                            {poll.closesAt && (
                              <div className="poll-footer">
                                <Clock size={16} weight="duotone" />
                                <strong>Closes:</strong> {new Date(poll.closesAt).toLocaleString()}
                              </div>
                            )}

                            {poll.resolvedAt && (
                              <div className="poll-footer">
                                <Check size={16} weight="duotone" />
                                <strong>Resolved:</strong> {new Date(poll.resolvedAt).toLocaleString()}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {user.role === "vendor" && (
            <div className="vendor-section">
              <h3 className="section-title">My Requests</h3>
              {myRequests.length === 0 ? (
                <div className="empty-state">
                  <Users size={64} weight="thin" />
                  <h3>No requests found</h3>
                </div>
              ) : (
                <div className="requests-list">
                  {myRequests.map((req) => (
                    <div key={req.id} className="request-item">
                      <div className="request-header">
                        <strong>{req.type}</strong>
                        <span className={`status-badge status-${req.status}`}>{req.status}</span>
                      </div>
                      {req.name && <p className="request-detail">Name: {req.name}</p>}
                      {req.location && <p className="request-detail">Location: {req.location}</p>}
                      <small className="request-date">Applied: {new Date(req.appliedAt).toLocaleDateString()}</small>
                      {req.rejectionReason && (
                        <div className="rejection-reason">
                          Reason: {req.rejectionReason}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
        </div>
      </main>
    </div>
  );
};

export default PollManagement;