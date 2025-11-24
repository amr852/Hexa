import React, { useState, useEffect, useCallback, useRef } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import axios from "axios";
import {
  List,
  Storefront,
  PaperPlaneTilt,
  CheckSquare,
  Upload,
  ListChecks,
  Handshake,
  IdentificationCard,
  Wallet,
  Bell,
  Users,
  DownloadSimple,
  Info,
  X,
} from "phosphor-react";
import "./vendor-dashboard.css"; // Will be updated to match student dashboard styles
import Sidebar from "../../components/Sidebar";
import WalletModal from "../../components/WalletModal";

function VendorDashboard() {
  const navigate = useNavigate();

  // --- State from original component ---
  const [activeView, setActiveView] = useState("dashboard");
  const [bazaars, setBazaars] = useState([]);
  const [accepted, setAccepted] = useState([]);
  const [uploads, setUploads] = useState([]);
  const [requests, setRequests] = useState([]);
  const [attendeeGroups, setAttendeeGroups] = useState([]);
  const [selectedApplication, setSelectedApplication] = useState(null);
  const [editingAttendees, setEditingAttendees] = useState([]);
  const [cancellingId, setCancellingId] = useState(null);
  const [loyaltyProgramStatus, setLoyaltyProgramStatus] = useState(null);
  const [cancellingLoyaltyProgram, setCancellingLoyaltyProgram] = useState(false);

  const [bazaarForm, setBazaarForm] = useState({
    payingId: null,
    bazaarId: "",
    attendees: [{ name: "", email: "" }],
    boothSize: "",
  });

  const [boothForm, setBoothForm] = useState({
    location: "",
    attendees: [{ name: "", email: "" }],
    duration: "",
    boothSize: "",
  });

  const [loyaltyProgramForm, setLoyaltyProgramForm] = useState({
    discountRate: "",
    promoCode: "",
    termsAndConditions: "",
  });

  // --- State ported from StudentDashboard ---
  const [showSidebar, setShowSidebar] = useState(false);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [isWalletModalOpen, setIsWalletModalOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [balance, setBalance] = useState(null);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  // State for image modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);

  // --- Refs for click-away handlers ---
  const profileMenuRef = useRef(null);
  const avatarRef = useRef(null);
  const notificationRef = useRef(null);

  // --- User & Auth Info ---
  const token = localStorage.getItem("token");
  const user = JSON.parse(localStorage.getItem("user"));
  const canHaveWallet = user && user.role === "vendor";

  // --- Sidebar Menu Configuration ---
  const vendorMenuConfig = [
    { label: "Dashboard", icon: Storefront, viewId: "dashboard" },
    { type: "divider" },
    { label: "Apply to Bazaar", icon: PaperPlaneTilt, viewId: "applyBazaar" },
    { label: "Apply for Booth", icon: PaperPlaneTilt, viewId: "applyBooth" },
    { type: "divider" },
    { label: "Upcoming Bazaars", icon: List, viewId: "viewUpcomingBazaars" },
    { label: "Upcoming Participations", icon: CheckSquare, viewId: "viewAccepted" },
    { label: "My Requests", icon: ListChecks, viewId: "viewRequests" },
    { type: "divider" },
    { label: "My Uploads", icon: Upload, viewId: "viewUploads" },
    { label: "Attendee IDs", icon: IdentificationCard, viewId: "attendeeIds" },
    { label: "Loyalty Program", icon: Handshake, viewId: "loyaltyProgram" },
  ];

  const handleViewChange = (viewId) => {
    setActiveView(viewId);
    setShowSidebar(false);
  };

  // -------------------------------
  // Fetch helpers
  // -------------------------------
  const fetchBazaars = async () => {
    try {
      const headers = { "Content-Type": "application/json" };
      if (token) headers["Authorization"] = `Bearer ${token}`;
      const response = await fetch("/api/vendor/bazaars", { headers });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Failed to fetch bazaars");
      setBazaars(data.bazaars || []);
    } catch (err) {
      console.error("Error fetching bazaars:", err.message);
      setBazaars([]);
    }
  };

  const fetchRequests = async () => {
    try {
      const response = await fetch("/api/vendor/requests", {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Failed to fetch requests");
      setRequests(data.applications || []);
    } catch (err) {
      console.error("Error fetching requests:", err.message);
      setRequests([]);
    }
  };

  const fetchAccepted = async () => {
    try {
      const response = await fetch("/api/vendor/accepted", {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Failed to fetch accepted participations");
      setAccepted(data.participations || []);
    } catch (err) {
      console.error("Error fetching accepted participations:", err.message);
      setAccepted([]);
    }
  };

  const fetchUploads = async () => {
    try {
      const response = await fetch("/api/vendor/uploads", {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Failed to fetch uploads");
      setUploads(data.documents || []);
    } catch (err) {
      console.error("Error fetching uploads:", err.message);
      setUploads([]);
    }
  };

  const fetchLoyaltyProgramStatus = async () => {
    try {
      const response = await fetch("/api/vendor/loyalty-program-status", {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Failed to fetch loyalty program status");
      setLoyaltyProgramStatus(data.hasApplication ? data.application : null);
    } catch (err) {
      console.error("Error fetching loyalty program status:", err.message);
      setLoyaltyProgramStatus(null);
    }
  };

  const fetchAttendeeIds = async () => {
    try {
      const response = await fetch("/api/vendor/applications/attendee-ids", {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Failed to fetch attendee IDs");
      setAttendeeGroups(data.applications || []);
    } catch (err) {
      console.error("Error fetching attendee IDs:", err.message);
      setAttendeeGroups([]);
    }
  };

  // --- Handlers from StudentDashboard ---
  const fetchBalance = useCallback(async () => {
    if (!canHaveWallet || !token) return;
    try {
      const { data } = await axios.get("http://localhost:3000/api/wallet", {
        headers: { Authorization: `Bearer ${token}` },
      });
      setBalance(data.balance);
    } catch (error) {
      console.error("Failed to fetch wallet balance:", error);
      setBalance(0);
    }
  }, [token, canHaveWallet]);

  const fetchNotifications = useCallback(async () => {
    if (!token) return;
    try {
      const res = await axios.get("http://localhost:3000/api/notifications", {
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
          `http://localhost:3000/api/notifications/${notification._id}/read`,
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

  const handleMarkAllAsRead = async () => {
    try {
      await axios.put(
        "http://localhost:3000/api/notifications/read-all",
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      fetchNotifications();
    } catch (error) {
      console.error("Failed to mark all read:", error);
    }
  };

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
    fetchBazaars();
    fetchRequests();
    fetchAccepted();
    fetchUploads();
    fetchAttendeeIds();
    fetchLoyaltyProgramStatus();
    fetchNotifications();
    if (canHaveWallet) fetchBalance();
    const interval = setInterval(fetchNotifications, 60000);
    return () => clearInterval(interval);
  }, [token, navigate, canHaveWallet]);

  useEffect(() => {
    const handleWalletUpdateEvent = () => fetchBalance();
    window.addEventListener("walletUpdate", handleWalletUpdateEvent);
    return () => window.removeEventListener("walletUpdate", handleWalletUpdateEvent);
  }, [fetchBalance]);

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
  }, [profileMenuRef, avatarRef, notificationRef]);

  // -------------------------------
  // Form helpers
  // -------------------------------
  const handleAttendeeChange = (form, setForm, idx, field, value) => {
    const attendees = [...form.attendees];
    attendees[idx][field] = value;
    setForm({ ...form, attendees });
  };

  const addAttendee = (form, setForm) => {
    if (form.attendees.length < 5)
      setForm({ ...form, attendees: [...form.attendees, { name: "", email: "" }] });
  };

  const removeAttendee = (form, setForm, idx) => {
    const attendees = form.attendees.filter((_, i) => i !== idx);
    setForm({ ...form, attendees });
  };

  // -------------------------------
  // Submit Handlers
  // -------------------------------
  const handleBazaarSubmit = async (e) => {
    e.preventDefault();
    try {
      const response = await fetch("/api/vendor/apply-bazaar", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(bazaarForm),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Failed to submit bazaar application");
      toast.success(data.message || "Bazaar application submitted!");
      setBazaarForm({
        bazaarId: "",
        attendees: [{ name: "", email: "" }],
        boothSize: "",
      });
      await fetchRequests(); 
      setActiveView("viewRequests"); 
    } catch (err) {
      toast.error(err.message || "Submission failed");
    }
  };

  const handleBoothSubmit = async (e) => {
    e.preventDefault();
    
    if (!boothForm.location) {
      toast.warn("Please select a booth location from the map.");
      return;
    }
    
    try {
      const response = await fetch("/api/vendor/apply-booth", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(boothForm),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Failed to submit booth application");
      toast.success(data.message || "Booth application submitted!");
      setBoothForm({
        location: "",
        attendees: [{ name: "", email: "" }],
        duration: "",
        boothSize: "",
      });
      await fetchRequests(); 
      setActiveView("viewRequests"); 
    } catch (err) {
      toast.error(err.message || "Submission failed");
    }
  };

  const handleCancelRequest = async (applicationId) => {
    if (!window.confirm("Are you sure you want to cancel this participation request?")) {
      return;
    }
    try {
      setCancellingId(applicationId);
      const response = await fetch(`/api/vendor/cancel-request/${applicationId}`, {
        method: "DELETE",
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Failed to cancel request");
      toast.success(data.message || "Participation request cancelled successfully");
      await fetchRequests(); 
    } catch (err) {
      toast.error(err.message || "Failed to cancel request");
    } finally {
      setCancellingId(null);
    }
  };

  const handleLoyaltyProgramSubmit = async (e) => {
    e.preventDefault();
    try {
      const response = await fetch("/api/vendor/apply-loyalty-program", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(loyaltyProgramForm),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Failed to submit loyalty program application");
      toast.success(data.message || "Loyalty program application submitted successfully!");
      setLoyaltyProgramForm({
        discountRate: "",
        promoCode: "",
        termsAndConditions: "",
      });
      await fetchLoyaltyProgramStatus(); 
    } catch (err) {
      toast.error(err.message || "Submission failed");
    }
  };

  const handleCancelLoyaltyProgram = async () => {
    if (!window.confirm("Are you sure you want to cancel your participation in the GUC Loyalty Program? This action cannot be undone.")) {
      return;
    }
    try {
      setCancellingLoyaltyProgram(true);
      const response = await fetch("/api/vendor/cancel-loyalty-program", {
        method: "DELETE",
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Failed to cancel loyalty program participation");
      toast.success(data.message || "Loyalty program participation cancelled successfully");
      await fetchLoyaltyProgramStatus(); 
    } catch (err) {
      toast.error(err.message || "Failed to cancel loyalty program participation");
    } finally {
      setCancellingLoyaltyProgram(false);
    }
  };

  const handlePayWithWallet = async (applicationId, fee) => {
    if (!window.confirm(`Confirm payment of ${fee} EGP from your wallet?`)) {
      return;
    }
    try {
      setBazaarForm(prev => ({ ...prev, payingId: applicationId }));
      const response = await fetch(`/api/vendor/applications/${applicationId}/pay-with-wallet`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || "Payment failed");
      }
      toast.success(data.message || "Payment successful!");
      await Promise.all([fetchRequests(), fetchAccepted()]);
    } catch (err) {
      toast.error(`Payment Error: ${err.message}`);
    } finally {
      setBazaarForm(prev => ({ ...prev, payingId: null }));
    }
  };

  const handleSaveAttendeeIds = async () => {
    if (!selectedApplication) return;
    if (editingAttendees.length === 0) {
      toast.warn("Please add at least one attendee.");
      return;
    }
    try {
      const response = await fetch(
        `/api/vendor/applications/${selectedApplication}/attendee-ids`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({ attendeeIds: editingAttendees }),
        }
      );
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Failed to save IDs");
      toast.success("Attendee IDs saved successfully!");
      await fetchAttendeeIds();
      setSelectedApplication(null);
      setEditingAttendees([]);
    } catch (err) {
      toast.error(err.message || "Save failed");
    }
  };

  // --- Modal Handlers ---
  const handleViewImage = (imageUrl) => {
    setSelectedImage(imageUrl);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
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

  // -------------------------------
  // Render
  // -------------------------------
  return (
    <>
      <div className="pd-root">
        <Sidebar
          isOpen={showSidebar}
          onClose={() => setShowSidebar(false)}
          role="Vendor"
          menuConfig={vendorMenuConfig.map(item => {
            if (item.type === 'divider') return item;
            return {
              ...item,
              onClick: () => handleViewChange(item.viewId)
            };
          })}
        />
        <header className="pd-topbar">
          <button className="pd-iconbtn" onClick={() => setShowSidebar(true)} aria-label="Open menu">
            <List size={22} weight="bold" />
          </button>
          <div className="pd-topbar-right">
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
            {canHaveWallet && (
              <button className="wallet-display" onClick={() => setIsWalletModalOpen(true)}>
                <Wallet size={18} weight="duotone" />
                <span>{balance !== null ? `EGP ${balance.toFixed(2)}` : "Loading..."}</span>
              </button>
            )}
            <div style={{ position: 'relative' }}>
              <button className="pd-avatar" aria-label="Open profile menu" ref={avatarRef} onClick={() => setIsProfileMenuOpen((p) => !p)}>
                <Users size={20} weight="duotone" />
              </button>
              {isProfileMenuOpen && (
                <div className="pd-profile-menu" ref={profileMenuRef}>
                  <button className="pd-logout-btn" onClick={handleLogout}>Log Out</button>
                </div>
              )}
            </div>
          </div>
        </header>
        <main className="pd-main">
          {/* Main Dashboard View */}
          {activeView === "dashboard" && (
            <section className="pd-hero-modern">
              <div className="pd-hero-bg"></div>
              <div className="pd-hero-content-modern">
                <h1 className="pd-hero-title-modern">Welcome, {user?.vendorProfile?.companyName || user?.firstName || 'Vendor'}</h1>
                <p className="pd-hero-subtitle-modern">Apply to bazaars, manage your participations, and connect with the GUC community.</p>
                <div className="pd-stats-grid">
                  <div className="pd-stat-card" onClick={() => setActiveView('viewRequests')}>
                    <div className="pd-stat-icon"><ListChecks size={32} weight="duotone" /></div>
                    <div className="pd-stat-value">{requests.length}</div>
                    <div className="pd-stat-label">Active Requests</div>
                  </div>
                  <div className="pd-stat-card" onClick={() => setActiveView('viewAccepted')}>
                    <div className="pd-stat-icon"><CheckSquare size={32} weight="duotone" /></div>
                    <div className="pd-stat-value">{accepted.length}</div>
                    <div className="pd-stat-label">Upcoming Participations</div>
                  </div>
                  <div className="pd-stat-card" onClick={() => setActiveView('loyaltyProgram')}>
                    <div className="pd-stat-icon"><Handshake size={32} weight="duotone" /></div>
                    <div className="pd-stat-value">{loyaltyProgramStatus ? 'Active' : 'Inactive'}</div>
                    <div className="pd-stat-label">Loyalty Program</div>
                  </div>
                </div>
              </div>
            </section>
          )}
          
          {activeView === 'dashboard' && (
            <>
              {/* ✅ FEATURED BAZAAR — OUTSIDE GRID */}
              {bazaars.length > 0 && (
                <div className="dashboard-section featured-section">
                  <div className="dashboard-section-header">
                    <h3>Featured Bazaar</h3>
                  </div>
                  <div className="featured-grid">
                    <div
                      className="featured-bazaar-card"
                      style={{
                        backgroundImage: `url('https://images.unsplash.com/photo-1571060492916-93b251851ca5?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8Mnx8YmF6YWFyfGVufDB8MHwwfHx8MA%3D%3D')`
                      }}
                    >
                      <div className="featured-overlay"></div>
                      <div className="featured-content">
                        <h4>{bazaars[0].name}</h4>
                        <p>{bazaars[0].location}</p>
                        <button
                          className="primary-btn"
                          onClick={() => setActiveView('applyBazaar')}
                        >
                          Apply Now
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}
              {/* ✅ EVERYTHING ELSE — MODIFIED GRID to STACK VERTICALLY */}
              <div className="dashboard-sections-grid" style={{ display: 'flex', flexDirection: 'column', gap: '30px' }}>
                {/* Upcoming Bazaars */}
                <div className="dashboard-section" style={{ width: '100%' }}>
                  <div className="dashboard-section-header">
                    <h3>Upcoming Bazaars</h3>
                    <button
                      className="view-all-btn"
                      onClick={() => setActiveView('viewUpcomingBazaars')}
                    >
                      View All →
                    </button>
                  </div>
                  <div className="bazaar-cards-grid compact">
                    {bazaars.length > 0 ? (
                      bazaars.slice(0, 3).map(bazaar => {
                        const startDate = new Date(bazaar.date);
                        const endDate = bazaar.endDate ? new Date(bazaar.endDate) : startDate;
                        return (
                          <div key={bazaar.id} className="bazaar-info-card">
                            <div className="bazaar-info-header">
                              <h4 className="bazaar-info-name">{bazaar.name}</h4>
                              <p className="bazaar-info-location">
                                {bazaar.location || "Location TBD"}
                              </p>
                            </div>
                            <div className="bazaar-timeline">
                              <div className="bazaar-timeline-date start">
                                <span>{startDate.toLocaleDateString('en-US', { month: 'short' })}</span>
                                {startDate.toLocaleDateString('en-US', { day: '2-digit' })}
                              </div>
                              <div className="bazaar-timeline-bar"></div>
                              <div className="bazaar-timeline-date end">
                                <span>{endDate.toLocaleDateString('en-US', { month: 'short' })}</span>
                                {endDate.toLocaleDateString('en-US', { day: '2-digit' })}
                              </div>
                            </div>
                          </div>
                        );
                      })
                    ) : (
                      <div className="empty-state-card full-width">
                        <p>No upcoming bazaars found.</p>
                      </div>
                    )}
                  </div>
                </div>
                {/* My Participations */}
                <div className="dashboard-section" style={{ width: '100%' }}>
                  <div className="dashboard-section-header">
                    <h3>My Upcoming Participations</h3>
                    <button
                      className="view-all-btn"
                      onClick={() => setActiveView('viewAccepted')}
                    >
                      View All →
                    </button>
                  </div>
                  <div className="bazaar-cards-grid compact">
                    {accepted.length > 0 ? (
                      accepted.slice(0, 3).map(item => {
                        const startDate = new Date(item.date);
                        const endDate = item.endDate ? new Date(item.endDate) : startDate;
                        return (
                          <div key={item.id} className="bazaar-info-card">
                            <div className="bazaar-info-header">
                              <h4 className="bazaar-info-name">{item.name || item.location}</h4>
                              <p className="bazaar-info-location">{item.type}</p>
                            </div>
                            <div className="bazaar-timeline">
                              <div className="bazaar-timeline-date start">
                                <span>{startDate.toLocaleDateString('en-US', { month: 'short' })}</span>
                                {startDate.toLocaleDateString('en-US', { day: '2-digit' })}
                              </div>
                              <div className="bazaar-timeline-bar"></div>
                              <div className="bazaar-timeline-date end">
                                <span>{endDate.toLocaleDateString('en-US', { month: 'short' })}</span>
                                {endDate.toLocaleDateString('en-US', { day: '2-digit' })}
                              </div>
                            </div>
                          </div>
                        );
                      })
                    ) : (
                      <div className="empty-state-card full-width">
                        <p>You have no upcoming participations.</p>
                      </div>
                    )}
                  </div>
                </div>
                {/* My Requests */}
                <div className="dashboard-section" style={{ width: '100%' }}>
                  <div className="dashboard-section-header">
                    <h3>My Recent Requests</h3>
                    <button
                      className="view-all-btn"
                      onClick={() => setActiveView('viewRequests')}
                    >
                      View All →
                    </button>
                  </div>
                  <div className="requests-cards-grid compact">
                    {requests.length > 0 ? (
                      requests.slice(0, 4).map(item => (
                        <div key={item.id} className="request-card compact">
                          <div className="request-card-header">
                            <h4 className="request-name">{item.name || item.location}</h4>
                            <span className="request-type">{item.type}</span>
                          </div>
                          <div className="request-card-body">
                            <div className="request-status-line">
                              <span>Status:</span>
                              <span className={`badge ${item.status.toLowerCase()}`}>
                                {item.status}
                              </span>
                            </div>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="empty-state-card full-width">
                        <p>You have no active requests.</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </>
          )}

        {/* Apply to Bazaar */}
        {activeView === "applyBazaar" && (
          <form onSubmit={handleBazaarSubmit} className="vendor-card">
            <button type="button" className="back-to-dash-btn" onClick={() => setActiveView('dashboard')}>
              &larr; Back to Dashboard
            </button>
            <h3>Apply to Join a Bazaar</h3>
            <div className="form-grid">
              <div className="form-field">
                <label>Select Bazaar</label>
                <select
                  value={bazaarForm.bazaarId}
                  onChange={(e) =>
                    setBazaarForm({ ...bazaarForm, bazaarId: e.target.value })
                  }
                  required
                >
                  <option value="">-- Select a bazaar --</option>
                  {bazaars.length > 0 ? (
                    bazaars.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name} ({new Date(b.date).toLocaleDateString()})
                      </option>
                    ))
                  ) : (
                    <option disabled>No bazaars available</option>
                  )}
                </select>
              </div>
              <div className="form-field">
                <label>Booth Size</label>
                <select
                  value={bazaarForm.boothSize}
                  onChange={(e) =>
                    setBazaarForm({ ...bazaarForm, boothSize: e.target.value })
                  }
                  required
                >
                  <option value="">-- Select booth size --</option>
                  <option value="2x2">2x2</option>
                  <option value="4x4">4x4</option>
                </select>
              </div>
            </div>
            {/* Attendees */}
            <div className="attendees-section">
              <div className="attendees-header">
                <b>Attendees (max 5)</b>
                {bazaarForm.attendees.length < 5 && (
                  <button
                    type="button"
                    className="small-btn"
                    onClick={() => addAttendee(bazaarForm, setBazaarForm)}
                  >
                    Add
                  </button>
                )}
              </div>
              {bazaarForm.attendees.map((att, idx) => (
                <div key={idx} className="attendee-row">
                  <input
                    type="text"
                    placeholder="Name"
                    value={att.name}
                    onChange={(e) =>
                      handleAttendeeChange(
                        bazaarForm,
                        setBazaarForm,
                        idx,
                        "name",
                        e.target.value
                      )
                    }
                    required
                  />
                  <input
                    type="email"
                    placeholder="Email"
                    value={att.email}
                    onChange={(e) =>
                      handleAttendeeChange(
                        bazaarForm,
                        setBazaarForm,
                        idx,
                        "email",
                        e.target.value
                      )
                    }
                    required
                  />
                  {bazaarForm.attendees.length > 1 && (
                    <button
                      type="button"
                      className="remove-btn"
                      onClick={() => removeAttendee(bazaarForm, setBazaarForm, idx)}
                    >
                      Remove
                    </button>
                  )}
                </div>
              ))}
            </div>
            <div className="form-actions">
              <button type="submit" className="primary-btn">
                Apply
              </button>
            </div>
          </form>
        )}
        {/* Apply for Booth */}
        {activeView === "applyBooth" && (
          <form onSubmit={handleBoothSubmit} className="vendor-card">
            <button type="button" className="back-to-dash-btn" onClick={() => setActiveView('dashboard')}>
              &larr; Back to Dashboard
            </button>
            <h3>Apply for a Booth</h3>
            <div className="booth-apply-grid">
              {/* Left Side: Booth Map */}
              <div className="form-field">
                <label>Select Booth Location</label>
                <div className="booth-map-container compact">
                  <div className="booth-map-grid compact">
                    {["A", "B", "C"].map((col) =>
                      [1, 2, 3, 4, 5].map((row) => {
                        const location = `${col}${row}`;
                        const isMiddle = col === "B" && row === 3 || col === "C" && row === 1 || col === "A" && row === 5;
                        const isSelected = boothForm.location === location;

                        if (isMiddle) {
                          return (
                            <div
                              key={location}
                              className="booth-cell empty"
                            />
                          );
                        }

                        return (
                          <button
                            key={location}
                            type="button"
                            className={`booth-cell ${isSelected ? "selected" : ""}`}
                            onClick={() => setBoothForm({ ...boothForm, location })}
                          >
                            {location}
                          </button>
                        );
                      })
                    )}
                  </div>
                  {boothForm.location && (
                    <p className="booth-selected-text">
                      Selected: <strong>{boothForm.location}</strong>
                    </p>
                  )}
                </div>
              </div>
              {/* Right Side: Other Details */}
              <div className="booth-details-fields">
                <div className="form-field">
                  <label>Booth Size</label>
                  <select
                    value={boothForm.boothSize}
                    onChange={(e) => setBoothForm({ ...boothForm, boothSize: e.target.value })}
                    required
                  >
                    <option value="">-- Select booth size --</option>
                    <option value="2x2">2x2</option>
                    <option value="4x4">4x4</option>
                  </select>
                </div>
                <div className="form-field">
                  <label>Duration of Booth Setup</label>
                  <select
                    value={boothForm.duration}
                    onChange={(e) => setBoothForm({ ...boothForm, duration: e.target.value })}
                    required
                  >
                    <option value="">-- Select the duration --</option>
                    <option value="1">1 week</option>
                    <option value="2">2 weeks</option>
                    <option value="3">3 weeks</option>
                    <option value="4">4 weeks</option>
                  </select>
                </div>
                {/* Attendees */}
                <div className="attendees-section">
                  <div className="attendees-header">
                    <b>Attendees (max 5)</b>
                    {boothForm.attendees.length < 5 && (
                      <button
                        type="button"
                        className="small-btn"
                        onClick={() => addAttendee(boothForm, setBoothForm)}
                      >
                        Add
                      </button>
                    )}
                  </div>
                  {boothForm.attendees.map((att, idx) => (
                    <div key={idx} className="attendee-row">
                      <input
                        type="text"
                        placeholder="Name"
                        value={att.name}
                        onChange={(e) =>
                          handleAttendeeChange(
                            boothForm,
                            setBoothForm,
                            idx,
                            "name",
                            e.target.value
                          )
                        }
                        required
                      />
                      <input
                        type="email"
                        placeholder="Email"
                        value={att.email}
                        onChange={(e) =>
                          handleAttendeeChange(
                            boothForm,
                            setBoothForm,
                            idx,
                            "email",
                            e.target.value
                          )
                        }
                        required
                      />
                      {boothForm.attendees.length > 1 && (
                        <button
                          type="button"
                          className="remove-btn"
                          onClick={() => removeAttendee(boothForm, setBoothForm, idx)}
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <div className="form-actions">
              <button type="submit" className="primary-btn">
                Apply
              </button>
            </div>
          </form>
        )}
        {/* Upcoming Bazaars */}
        {activeView === "viewUpcomingBazaars" && (
          <div className="vendor-card">
            <button type="button" className="back-to-dash-btn" onClick={() => setActiveView('dashboard')}>
              &larr; Back to Dashboard
            </button>
            <h3>Upcoming Bazaars</h3>
            <div className="bazaar-cards-grid">
              {(() => {
                if (bazaars.length === 0) {
                  return [...Array(3)].map((_, idx) => (
                    <div key={`empty-${idx}`} className="bazaar-info-card empty">
                      <div className="bazaar-info-header"><h4 className="bazaar-info-name">No Bazaars Available</h4><p className="bazaar-info-location">Check back later for new events</p></div>
                      <div className="bazaar-timeline"><div className="bazaar-timeline-date start"><span>---</span>--</div><div className="bazaar-timeline-bar"></div><div className="bazaar-timeline-date end"><span>---</span>--</div></div>
                    </div>
                  ));
                }
                const allApplications = [...requests, ...accepted];
                return bazaars
                  .slice()
                  .sort((a, b) => new Date(a.date) - new Date(b.date))
                  .map((bazaar) => {
                    const application = allApplications.find(app => app.bazaar === bazaar.id || app.name === bazaar.name);
                    const startDate = new Date(bazaar.date);
                    const endDate = bazaar.endDate ? new Date(bazaar.endDate) : startDate;
                    const startDay = startDate.toLocaleDateString('en-US', { day: '2-digit' });
                    const startMonth = startDate.toLocaleDateString('en-US', { month: 'short' });
                    const endDay = endDate.toLocaleDateString('en-US', { day: '2-digit' });
                    const endMonth = endDate.toLocaleDateString('en-US', { month: 'short' });
                    return (
                      <div key={bazaar.id} className="bazaar-info-card">
                        <div className="bazaar-info-header">
                          <h4 className="bazaar-info-name">{bazaar.name}</h4>
                          <p className="bazaar-info-location">{bazaar.location || "Location TBD"}</p>
                        </div>
                        <div className="bazaar-timeline">
                          <div className="bazaar-timeline-date start"><span>{startMonth}</span>{startDay}</div>
                          <div className="bazaar-timeline-bar"></div>
                          <div className="bazaar-timeline-date end"><span>{endMonth}</span>{endDay}</div>
                        </div>
                        {/* Vendor-specific details overlay */}
                        <div className="bazaar-vendor-details">
                          <h4>My Status</h4>
                          {application ? (
                            <ul>
                              <li><strong>Status:</strong> <span className={`badge ${application.status?.toLowerCase()}`}>{application.status || 'N/A'}</span></li>
                              {application.boothSize && <li><strong>Booth:</strong> {application.boothSize}</li>}
                              {application.payment?.status && <li><strong>Payment:</strong> {application.payment.status === 'paid' ? '✅ Paid' : 'Payment Due'}</li>}
                            </ul>
                          ) : (
                            <p className="not-applied">Not Applied</p>
                          )}
                        </div>
                      </div>
                    );
                  });
              })()}
            </div>
          </div>
        )}
        {/* Upcoming Participations */}
        {activeView === "viewAccepted" && (
          <div className="vendor-card">
            <button type="button" className="back-to-dash-btn" onClick={() => setActiveView('dashboard')}>
              &larr; Back to Dashboard
            </button>
            <h3>Upcoming Participations</h3>
            <div className="bazaar-cards-grid">
              {accepted.length > 0 ? (
                accepted
                  .slice()
                  .sort((a, b) => new Date(a.date) - new Date(b.date))
                  .map((item, idx) => {
                    const startDate = new Date(item.date);
                    const endDate = item.endDate ? new Date(item.endDate) : startDate;
                    const startDay = startDate.toLocaleDateString('en-US', { day: '2-digit' });
                    const startMonth = startDate.toLocaleDateString('en-US', { month: 'short' });
                    const endDay = endDate.toLocaleDateString('en-US', { day: '2-digit' });
                    const endMonth = endDate.toLocaleDateString('en-US', { month: 'short' });
                    return (
                      <div key={idx} className="bazaar-info-card">
                        <div className="bazaar-info-header">
                          <h4 className="bazaar-info-name">{item.name || item.location}</h4>
                          <p className="bazaar-info-location">{item.type}</p>
                        </div>
                        <div className="bazaar-timeline">
                          <div className="bazaar-timeline-date start"><span>{startMonth}</span>{startDay}</div>
                          <div className="bazaar-timeline-bar"></div>
                          <div className="bazaar-timeline-date end"><span>{endMonth}</span>{endDay}</div>
                        </div>
                        {/* Hover details overlay */}
                        <div className="bazaar-vendor-details">
                          <h4>My Participation Details</h4>
                          <ul>
                            {item.boothSize && <li><strong>Booth:</strong> {item.boothSize}</li>}
                            {item.payment?.status && <li><strong>Payment:</strong> <span className="badge confirmed">Paid</span></li>}
                            {item.attendees?.length > 0 && <li><strong>Attendees:</strong> {item.attendees.map(a => a.name).join(', ')}</li>}
                          </ul>
                        </div>
                      </div>
                    );
                  })
              ) : (
                [...Array(3)].map((_, idx) => (
                  <div key={`empty-${idx}`} className="bazaar-info-card empty">
                    <div className="bazaar-info-header"><h4 className="bazaar-info-name">No Participations Yet</h4><p className="bazaar-info-location">Your accepted events will show here</p></div>
                    <div className="bazaar-timeline"><div className="bazaar-timeline-date start"><span>---</span>--</div><div className="bazaar-timeline-bar"></div><div className="bazaar-timeline-date end"><span>---</span>--</div></div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
        
        {/* My Requests */}
        {activeView === "viewRequests" && (
          <div className="vendor-card">
            <button type="button" className="back-to-dash-btn" onClick={() => setActiveView('dashboard')}>
              &larr; Back to Dashboard
            </button>
            <h3>My Requests</h3>
            <div className="requests-cards-grid">
              {requests.length > 0 ? (
                requests.map((item, idx) => {
                  const isAcceptedUnpaid = item.status.toLowerCase() === 'accepted' && item.payment?.status === 'pending';
                  const isPaid = item.payment?.status === 'paid' || item.status.toLowerCase() === 'confirmed';
                  const canCancel = !isPaid && item.status.toLowerCase() !== 'rejected' && (item.status.toLowerCase() === 'pending' || item.status.toLowerCase() === 'in_poll' || item.status.toLowerCase() === 'accepted');
                  const deadline = item.payment?.deadline ? new Date(item.payment.deadline) : null;
                  const isOverdue = deadline && new Date() > deadline;
                  return (
                    <div key={idx} className="request-card">
                      <div className="request-card-header">
                        <h4 className="request-name">{item.name || item.location}</h4>
                        <span className="request-type">{item.type}</span>
                      </div>
                      <div className="request-card-body">
                        <div className="request-status-line">
                          <span>Status:</span>
                          <div>
                            <span className={`badge ${item.status.toLowerCase()}`}>{item.status}</span>
                            {isAcceptedUnpaid && deadline && (
                              <small className={`due-date ${isOverdue ? 'overdue' : ''}`}>
                                {isOverdue ? 'Deadline Passed' : `Payment Due: ${deadline.toLocaleDateString()}`}
                              </small>
                            )}
                          </div>
                        </div>
                        {item.rejectionReason && (
                          <p className="rejection-reason"><strong>Reason:</strong> {item.rejectionReason}</p>
                        )}
                      </div>
                      <div className="request-card-footer">
                        <div className="footer-actions-wrapper">
                          {isAcceptedUnpaid && (
                            <button
                              className="primary-btn"
                              onClick={() => handlePayWithWallet(item.id, item.payment.fee)}
                              disabled={isOverdue || bazaarForm.payingId === item.id}
                            >
                              {bazaarForm.payingId === item.id ? "Processing..." : (
                                <>
                                  <span className="btn-line-one">Pay Now</span>
                                  <span className="btn-line-two">({item.payment.fee} EGP)</span>
                                </>
                              )}
                            </button>
                          )}
                          {canCancel && (
                            <button
                              className="cancel-btn"
                              onClick={() => handleCancelRequest(item.id)}
                              disabled={cancellingId === item.id}
                            >
                              {cancellingId === item.id ? "Cancelling..." : "Cancel Request"}
                            </button>
                          )}
                        </div>
                        {isPaid && <span className="paid-status">✅ Paid</span>}
                      </div>
                    </div>
                  );
                })
              ) : (
                [...Array(3)].map((_, idx) => (
                  <div key={`empty-${idx}`} className="request-card empty">
                    <div className="request-card-header">
                      <h4 className="request-name">No Requests Found</h4>
                    </div>
                    <div className="request-card-body">
                      <p>Your pending and rejected applications will appear here.</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
        {/* My Uploads */}
        {activeView === "viewUploads" && (
          <div className="vendor-card">
            <button type="button" className="back-to-dash-btn" onClick={() => setActiveView('dashboard')}>
              &larr; Back to Dashboard
            </button>
            <h3>My Uploads</h3>
            <p>This section displays images you have uploaded, such as your company logo.</p>
            <div className="uploads-grid">
              {uploads.length > 0 ? (
                uploads.map((doc) => {
                  let docLabel = "Other Upload";
                  if (user.vendorProfile?.logo === doc.url) {
                    docLabel = "Company Logo"; 
                  } else if (user.vendorProfile?.taxCard === doc.url) {
                    docLabel = "Tax Card";
                  }
                  return (
                    <div key={doc._id} className="upload-item" onClick={() => handleViewImage(doc.url)}>
                      <img src={doc.url} alt={docLabel} />
                      <p>{docLabel}</p>
                    </div>
                  );
                })
              ) : (
                <p>No uploads found.</p>
              )}
            </div>
          </div>
        )}
        {/* Loyalty Program */}
        {activeView === "loyaltyProgram" && (
          <div className="vendor-card">
            <button type="button" className="back-to-dash-btn" onClick={() => setActiveView('dashboard')}>
              &larr; Back to Dashboard
            </button>
            <h3>GUC Loyalty Program</h3>
            <p className="section-subtitle">
              Apply to participate in the GUC Loyalty Program. Provide your discount rate, promo code, and terms and conditions.
            </p>
            {loyaltyProgramStatus ? (
              <div>
                {/* Show status info */}
                <div 
                  className="loyalty-status-card" 
                  style={{ marginBottom: loyaltyProgramStatus.status === 'cancelled' || loyaltyProgramStatus.status === 'rejected' ? "20px" : "0" }}
                >
                  <h4>Application Status</h4>
                  <div>
                    <div>
                      <strong>Status:</strong>{" "}
                      <span className={`badge ${loyaltyProgramStatus.status.toLowerCase()}`}>
                        {loyaltyProgramStatus.status.charAt(0).toUpperCase() + loyaltyProgramStatus.status.slice(1)}
                      </span>
                    </div>
                    <div>
                      <strong>Discount Rate:</strong> {loyaltyProgramStatus.discountRate}%
                    </div>
                    <div>
                      <strong>Promo Code:</strong> {loyaltyProgramStatus.promoCode}
                    </div>
                    <div>
                      <strong>Applied At:</strong> {new Date(loyaltyProgramStatus.appliedAt).toLocaleString()}
                    </div>
                    {loyaltyProgramStatus.termsAndConditions && (
                      <div>
                        <strong>Terms and Conditions:</strong>
                        <p className="terms-preview">
                          {loyaltyProgramStatus.termsAndConditions}
                        </p>
                      </div>
                    )}
                    {loyaltyProgramStatus.rejectionReason && (
                      <div className="rejection-reason" style={{ gridColumn: '1 / -1' }}>
                        <span><strong>Rejection Reason:</strong> {loyaltyProgramStatus.rejectionReason}</span>
                        <Info size={14} weight="fill" className="info-icon" data-tooltip="This is the reason provided by the Events Office for this status." />
                      </div>
                    )}
                    {/* PENDING OR APPROVED STATUS */}
                    {(loyaltyProgramStatus.status === "pending" || loyaltyProgramStatus.status === "approved") && (
                      <>
                        {loyaltyProgramStatus.status === "pending" && <p className="status-message pending">Your application is pending review. You will be notified once it's reviewed.</p>}
                        {loyaltyProgramStatus.status === "approved" && <p className="status-message approved">✅ You are enrolled in the GUC Loyalty Program!</p>}
                        {/* UPDATED LOGIC: 
                            Only show cancel button if payment status is NOT 'paid'.
                            We use optional chaining ?. incase payment object doesn't exist yet.
                        */}
                        {loyaltyProgramStatus.payment?.status !== 'paid' && (
                          <div className="form-actions">
                            <button
                              className="cancel-btn"
                              onClick={handleCancelLoyaltyProgram}
                              disabled={cancellingLoyaltyProgram}
                            >
                              {cancellingLoyaltyProgram ? "Cancelling..." : loyaltyProgramStatus.status === "pending" ? "Cancel Application" : "Cancel Participation"}
                            </button>
                          </div>
                        )}
                      </>
                    )}
                    {loyaltyProgramStatus.status === "cancelled" && (
                      <>
                        {loyaltyProgramStatus.cancelledAt && <div><strong>Cancelled At:</strong> {new Date(loyaltyProgramStatus.cancelledAt).toLocaleString()}</div>}
                        <p className="status-message cancelled">Your participation in the loyalty program has been cancelled.</p>
                        <p style={{ color: "#a8b2d1", fontSize: "0.9rem" }}>You can reapply to the loyalty program below.</p>
                      </>
                    )}
                    {loyaltyProgramStatus.status === "rejected" && (
                      <p style={{ color: "#a8b2d1", marginTop: "16px" }}>
                        You can reapply to the loyalty program below.
                      </p>
                    )}
                  </div>
                </div>
              
              {/* Show reapply form for cancelled or rejected applications */}
              {(loyaltyProgramStatus.status === "cancelled" || loyaltyProgramStatus.status === "rejected") && (
                <div className="reapply-section">
                  <h4>Reapply to Loyalty Program</h4>
                  <form onSubmit={handleLoyaltyProgramSubmit}>
                    <div className="form-grid">
                      <div className="form-field">
                        <label>Discount Rate (%)</label>
                        <input
                          type="number"
                          min="0"
                          max="100"
                          step="0.1"
                          value={loyaltyProgramForm.discountRate}
                          onChange={(e) =>
                            setLoyaltyProgramForm({
                              ...loyaltyProgramForm,
                              discountRate: e.target.value,
                            })
                          }
                          placeholder="e.g., 10"
                          required
                        />
                        <small>Enter a discount rate between 0 and 100</small>
                      </div>
                      <div className="form-field">
                        <label>Promo Code</label>
                        <input
                          type="text"
                          value={loyaltyProgramForm.promoCode}
                          onChange={(e) =>
                            setLoyaltyProgramForm({
                              ...loyaltyProgramForm,
                              promoCode: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""),
                            })
                          }
                          placeholder="e.g., GUC10"
                          maxLength="20"
                          required
                        />
                        <small>3-20 alphanumeric characters (uppercase)</small>
                      </div>
                    </div>
                    <div className="form-field">
                      <label>Terms and Conditions</label>
                      <textarea
                        value={loyaltyProgramForm.termsAndConditions}
                        onChange={(e) =>
                          setLoyaltyProgramForm({
                            ...loyaltyProgramForm,
                            termsAndConditions: e.target.value,
                          })
                        }
                        placeholder="Enter the terms and conditions for your discount offer..."
                        rows="6"
                        required
                      />
                      <small>Minimum 10 characters required</small>
                    </div>
                    <div className="form-actions">
                      <button type="submit" className="primary-btn">
                        Submit Application
                      </button>
                    </div>
                  </form>
                </div>
              )}
            </div>
            ) : (
              <form onSubmit={handleLoyaltyProgramSubmit}>
                <div className="form-grid">
                  <div className="form-field">
                    <label>Discount Rate (%)</label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="0.1"
                      value={loyaltyProgramForm.discountRate}
                      onChange={(e) =>
                        setLoyaltyProgramForm({
                          ...loyaltyProgramForm,
                          discountRate: e.target.value,
                        })
                      }
                      placeholder="e.g., 10"
                      required
                    />
                    <small>Enter a discount rate between 0 and 100</small>
                  </div>
                  <div className="form-field">
                    <label>Promo Code</label>
                    <input
                      type="text"
                      value={loyaltyProgramForm.promoCode}
                      onChange={(e) =>
                        setLoyaltyProgramForm({
                          ...loyaltyProgramForm,
                          promoCode: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""),
                        })
                      }
                      placeholder="e.g., GUC10"
                      maxLength="20"
                      required
                    />
                    <small>3-20 alphanumeric characters (uppercase)</small>
                  </div>
                </div>
                <div className="form-field">
                  <label>Terms and Conditions</label>
                  <textarea
                    value={loyaltyProgramForm.termsAndConditions}
                    onChange={(e) =>
                      setLoyaltyProgramForm({
                        ...loyaltyProgramForm,
                        termsAndConditions: e.target.value,
                      })
                    }
                    placeholder="Enter the terms and conditions for your discount offer..."
                    rows="6"
                    required
                  />
                  <small>Minimum 10 characters required</small>
                </div>
                <div className="form-actions">
                  <button type="submit" className="primary-btn">
                    Submit Application
                  </button>
                </div>
              </form>
            )}
          </div>
        )}
        
        {/* Attendee IDs */}
        {activeView === "attendeeIds" && (
          <div className="vendor-card">
            <button type="button" className="back-to-dash-btn" onClick={() => setActiveView('dashboard')}>
              &larr; Back to Dashboard
            </button>
            <h3>Attendee IDs</h3>
            <p style={{ color: "#6b7280", marginBottom: "20px" }}>
              Upload ID numbers for individuals attending your bazaar or booth setup.
            </p>
            {/* Select application */}
            <div className="form-field" style={{ marginBottom: "20px" }}>
              <label>Select Bazaar / Booth</label>
              {attendeeGroups.length === 0 ? (
                <div style={{ padding: "20px", textAlign: "center", color: "#6b7280", background: "#f9fafb", borderRadius: "8px", border: "1px solid #e5e7eb" }}>
                  <p>No applications found.</p>
                  <p style={{ fontSize: "0.9rem", marginTop: "8px" }}>
                    Apply to a bazaar or booth first, then return here to upload attendee IDs.
                  </p>
                </div>
              ) : (
                <select
                  value={selectedApplication || ""}
                  onChange={(e) => {
                    const appId = e.target.value;
                    setSelectedApplication(appId);
                    const app = attendeeGroups.find(a => a.applicationId === appId);
                    if (app) {
                      // If attendeeIds exist, use them; otherwise initialize with original attendees
                      if (app.attendeeIds && app.attendeeIds.length > 0) {
                        setEditingAttendees([...app.attendeeIds]);
                      } else if (app.attendees && app.attendees.length > 0) {
                        // Initialize with original attendees, adding empty idNumber field
                        setEditingAttendees(app.attendees.map(att => ({
                          name: att.name || "",
                          email: att.email || "",
                          idNumber: ""
                        })));
                      } else {
                        setEditingAttendees([]);
                      }
                    } else {
                      setEditingAttendees([]);
                    }
                  }}
                >
                  <option value="">-- Select Application --</option>
                  <optgroup label="Bazaars">
                    {attendeeGroups
                      .filter(a => (a.type === "bazaar" || a.applicationType === "bazaar"))
                      .map(a => (
                        <option key={a.applicationId} value={a.applicationId}>
                          {a.bazaarName || a.name} — {a.bazaarDate ? new Date(a.bazaarDate).toLocaleDateString() : "N/A"}
                        </option>
                      ))}
                  </optgroup>
                  <optgroup label="Booths">
                    {attendeeGroups
                      .filter(a => (a.type === "booth" || a.applicationType === "booth"))
                      .map(a => (
                        <option key={a.applicationId} value={a.applicationId}>
                          Booth {a.location} — {a.duration} week(s)
                        </option>
                      ))}
                  </optgroup>
                </select>
              )}
            </div>
            {/* Attendee list */}
            {selectedApplication && (
              <>
                <div style={{ marginBottom: "16px" }}>
                  <h4 style={{ margin: "10px 0", display: "inline-block" }}>Attendees</h4>
                  {editingAttendees.length < 5 && (
                    <button
                      type="button"
                      className="small-btn"
                      style={{ marginLeft: "12px" }}
                      onClick={() => {
                        setEditingAttendees([...editingAttendees, { name: "", email: "", idNumber: "" }]);
                      }}
                    >
                      Add Attendee
                    </button>
                  )}
                </div>
                {editingAttendees.length === 0 ? (
                  <p style={{ color: "#6b7280", padding: "20px", textAlign: "center" }}>
                    No attendees found. Click "Add Attendee" to add attendees and their ID numbers.
                  </p>
                ) : (
                  <>
                    {editingAttendees.map((att, idx) => (
                      <div key={idx} className="attendee-row">
                        <input
                          type="text"
                          placeholder="Name (optional)"
                          value={att.name || ""}
                          onChange={(e) => {
                            const updated = [...editingAttendees];
                            updated[idx].name = e.target.value;
                            setEditingAttendees(updated);
                          }}
                        />
                        <input
                          type="email"
                          placeholder="Email (optional)"
                          value={att.email || ""}
                          onChange={(e) => {
                            const updated = [...editingAttendees];
                            updated[idx].email = e.target.value;
                            setEditingAttendees(updated);
                          }}
                        />
                        <input
                          type="text"
                          placeholder="ID Number"
                          value={att.idNumber || ""}
                          onChange={(e) => {
                            const updated = [...editingAttendees];
                            updated[idx].idNumber = e.target.value;
                            setEditingAttendees(updated);
                          }}
                        />
                        {editingAttendees.length > 1 && (
                          <button
                            type="button"
                            className="remove-btn"
                            onClick={() => {
                              const updated = editingAttendees.filter((_, i) => i !== idx);
                              setEditingAttendees(updated);
                            }}
                          >
                            Remove
                          </button>
                        )}
                      </div>
                    ))}
                    <div className="form-actions" style={{ marginTop: "20px" }}>
                      <button
                        className="primary-btn"
                        onClick={handleSaveAttendeeIds}
                      >
                        Save IDs
                      </button>
                    </div>
                  </>
                )}
              </>
            )}
          </div>
        )}
        </main>
        {canHaveWallet && (
          <WalletModal
            isOpen={isWalletModalOpen}
            onClose={() => setIsWalletModalOpen(false)}
            onWalletUpdate={() => fetchBalance()}
          />
        )}
        {isModalOpen && createPortal(
          <div className="image-modal-overlay" onClick={handleCloseModal}>
            <div className="image-modal-content" onClick={(e) => e.stopPropagation()}>
              <img src={selectedImage} alt="Document Preview" className="modal-image" />
              <button onClick={handleCloseModal} className="close-modal-btn">&times;</button>
              <button
                onClick={() => handleDownload(selectedImage)}
                className="download-modal-btn"
              >
                <DownloadSimple size={20} />
                <span>Download</span>
              </button>
            </div>
          </div>,
          document.body
        )}
      </div>
    </>
  );
}

export default VendorDashboard;