import React, { useEffect, useState, useCallback, useRef } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";

import {
  ArrowLeft,
  Plus,
  PencilSimple,
  Trash,
  Users,
  MapPin,
  Calendar,
  Clock,
  List,
  Activity,
  Storefront,
  Handshake,
  Bell,
  Wallet,
  CalendarCheck,
} from "phosphor-react";

import "./ProfessorDashboard.css";
import "./MyWorkshops.css";

import Sidebar from "../../components/Sidebar";
import WalletModal from "../../components/WalletModal";

export default function MyWorkshops() {
  const [workshops, setWorkshops] = useState([]);
  const [loading, setLoading] = useState(true);

  // sidebar + topbar
  const [showSidebar, setShowSidebar] = useState(false);

  // notifications / wallet / profile
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [balance, setBalance] = useState(null);
  const [isWalletModalOpen, setIsWalletModalOpen] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [isViewChangesOpen, setIsViewChangesOpen] = useState(false);
  const [viewingChangesText, setViewingChangesText] = useState("");
  const [viewingWorkshopId, setViewingWorkshopId] = useState(null);
  const [viewingWorkshopStatus, setViewingWorkshopStatus] = useState(null);

  // 🔍 search / filter / pagination
  const [searchTerm, setSearchTerm] = useState("");      // search by workshop name only
  const [statusFilter, setStatusFilter] = useState("all");
  const [locationTerm, setLocationTerm] = useState("");  // search by location
  const [currentPage, setCurrentPage] = useState(1);
  const PAGE_SIZE = 6;                                   // ✅ 6 per page

  // refs for click-away
  const profileMenuRef = useRef(null);
  const avatarRef = useRef(null);
  const notificationRef = useRef(null);

  const navigate = useNavigate();
  const token = localStorage.getItem("token");
  const user = JSON.parse(localStorage.getItem("user"));

  useEffect(() => {
    document.body.classList.add("hexa-professor-scope");
    return () => {
      document.body.classList.remove("hexa-professor-scope");
    };
  }, []);

  const ALLOWED_ROLES_FOR_WALLET = [
    "student",
    "staff",
    "ta",
    "professor",
    "vendor",
  ];
  const canHaveWallet = user && ALLOWED_ROLES_FOR_WALLET.includes(user.role);

  const professorMenuConfig = [
    { label: "Dashboard", icon: CalendarCheck, path: "/professor/dashboard" },
    { type: "divider" },
    { label: "Manage Workshops", icon: CalendarCheck, path: "/professor/workshops" },
    { label: "View Events", icon: CalendarCheck, path: "/events" },
    { label: "Registered Events", icon: CalendarCheck, path: "/my-registrations" },
    { label: "Gym Schedule", icon: Activity, path: "/gymsessions" },
    { type: "divider" },
    { label: "Vendor Polls", icon: Storefront, path: "/polls", muted: true },
    { label: "My Favorites", icon: Activity, path: "/my-favorites", muted: true },
    { label: "Loyalty Partners", icon: Handshake, path: "/loyalty-program/partners", muted: true },
  ];

  // ====== WORKSHOPS FETCH ======
  const fetchWorkshops = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const res = await axios.get(
        "http://localhost:3000/api/professor/workshops/my",
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      let fetchedData = [];
      if (Array.isArray(res.data)) fetchedData = res.data;
      else if (Array.isArray(res.data.workshops)) fetchedData = res.data.workshops;
      else if (Array.isArray(res.data.data)) fetchedData = res.data.data;

      setWorkshops(fetchedData);
    } catch (err) {
      console.error("Error fetching workshops:", err);
      setWorkshops([]);
    } finally {
      setLoading(false);
    }
  }, [token]);

  const handleViewChanges = async (workshopId) => {
    if (!token) return;
    try {
      const res = await axios.get(
        `http://localhost:3000/api/professor/workshops/${workshopId}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const wk = res.data.workshop || res.data;
      // Prefer top-level comment, but fall back to last approval comment
      let commentText = wk?.comment || "";
      if (!commentText && wk?.approvals && wk.approvals.length > 0) {
        const lastApproval = wk.approvals[wk.approvals.length - 1];
        commentText = lastApproval?.comment || "";
      }
      setViewingChangesText(commentText || "No details provided.");
      setViewingWorkshopId(workshopId);
      setViewingWorkshopStatus(wk?.status || null);
      setIsViewChangesOpen(true);
    } catch (err) {
      console.error("Failed to fetch workshop comment:", err);
      setViewingChangesText("Failed to fetch details. Please try again later.");
      setViewingWorkshopId(workshopId);
      setIsViewChangesOpen(true);
    }
  };

  // ====== WALLET FETCH ======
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

  // ====== NOTIFICATIONS FETCH ======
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

  // ====== EFFECTS ======

  useEffect(() => {
    if (!token) {
      navigate("/login");
      return;
    }
    fetchWorkshops();
    fetchNotifications();
    if (canHaveWallet) fetchBalance();

    const interval = setInterval(fetchNotifications, 60000);
    return () => clearInterval(interval);
  }, [fetchWorkshops, fetchNotifications, fetchBalance, token, navigate, canHaveWallet]);

  useEffect(() => {
    const handleWalletUpdateEvent = () => fetchBalance();
    window.addEventListener("walletUpdate", handleWalletUpdateEvent);
    return () => window.removeEventListener("walletUpdate", handleWalletUpdateEvent);
  }, [fetchBalance]);

  useEffect(() => {
    function handleClickOutside(event) {
      if (
        profileMenuRef.current &&
        !profileMenuRef.current.contains(event.target) &&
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
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (isProfileMenuOpen || isDropdownOpen || isWalletModalOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "auto";
    }
    return () => {
      document.body.style.overflow = "auto";
    };
  }, [isProfileMenuOpen, isDropdownOpen, isWalletModalOpen]);

  // reset page when any filter changes
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, statusFilter, locationTerm]);

  // ====== WORKSHOP HELPERS ======

  const handleDelete = (workshopId) => {
    const toastId = toast(
      ({ closeToast }) => (
        <div style={{ color: "#e6f1ff" }}>
          <p style={{ marginBottom: "10px" }}>
            Are you sure you want to delete this workshop?
          </p>
          <div
            style={{
              display: "flex",
              gap: "10px",
              justifyContent: "center",
            }}
          >
            <button
              style={{
                backgroundColor: "#ef4444",
                color: "#fff",
                border: "none",
                padding: "6px 12px",
                borderRadius: "6px",
                fontWeight: "600",
                cursor: "pointer",
              }}
              onClick={async () => {
                try {
                  toast.update(toastId, {
                    render: "Deleting workshop...",
                    type: "info",
                    autoClose: false,
                    closeButton: false,
                  });

                  await axios.delete(
                    `http://localhost:3000/api/professor/workshops/${workshopId}`,
                    {
                      headers: { Authorization: `Bearer ${token}` },
                    }
                  );

                  toast.update(toastId, {
                    render: "Workshop deleted successfully!",
                    type: "success",
                    autoClose: 2000,
                    closeButton: true,
                    isLoading: false,
                  });

                  fetchWorkshops();
                } catch (err) {
                  toast.update(toastId, {
                    render:
                      err.response?.data?.message ||
                      "Failed to delete workshop.",
                    type: "error",
                    autoClose: 3000,
                    closeButton: true,
                    isLoading: false,
                  });
                }
              }}
            >
              Yes
            </button>
            <button
              style={{
                backgroundColor: "#6c757d",
                color: "#fff",
                border: "none",
                padding: "6px 12px",
                borderRadius: "6px",
                fontWeight: "600",
                cursor: "pointer",
              }}
              onClick={closeToast}
            >
              No
            </button>
          </div>
        </div>
      ),
      {
        autoClose: false,
        closeOnClick: false,
        draggable: false,
        position: "top-center",
        style: {
          background: "#112240",
          border: "1px solid #64ffda",
          borderRadius: "10px",
        },
      }
    );
  };

  const formatStatus = (status) => {
    if (!status) return "Pending";
    if (status === "change-requested") return "Changes Requested";
    return status.charAt(0).toUpperCase() + status.slice(1);
  };

  const getStatusClass = (status) => {
    if (!status) return "pending";
    if (status === "change-requested") return "change-requested";
    return status;
  };

  // ====== FILTER + SORT + PAGINATION LOGIC ======

  const normalizedSearch = searchTerm.trim().toLowerCase();
  const normalizedLocation = locationTerm.trim().toLowerCase();

  const filteredWorkshopsRaw = workshops.filter((w) => {
    const title = w.title || "";
    const campus = w.location?.campus || "";
    const room = w.location?.room || "";

    // search ONLY by name/title
    const matchesSearch =
      !normalizedSearch || title.toLowerCase().includes(normalizedSearch);

    const locationCombined = `${campus} ${room}`.toLowerCase();
    const matchesLocation =
      !normalizedLocation || locationCombined.includes(normalizedLocation);

    let matchesStatus = true;
    if (statusFilter !== "all") {
      if (statusFilter === "pending") {
        matchesStatus = !w.status || w.status === "pending";
      } else if (statusFilter === "change-requested") {
        matchesStatus = w.status === "change-requested";
      } else {
        matchesStatus = w.status === statusFilter;
      }
    }

    return matchesSearch && matchesStatus && matchesLocation;
  });

  // keep automatic sort by date DESC (no button in UI)
  const filteredWorkshops = [...filteredWorkshopsRaw].sort((a, b) => {
    const aTime = a.startDate ? new Date(a.startDate).getTime() : 0;
    const bTime = b.startDate ? new Date(b.startDate).getTime() : 0;

    if (!aTime && !bTime) return 0;
    if (!aTime) return 1;
    if (!bTime) return -1;

    return bTime - aTime; // newest first
  });

  const totalFiltered = filteredWorkshops.length;
  const totalPages = Math.max(1, Math.ceil(totalFiltered / PAGE_SIZE));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const startIndex = (safeCurrentPage - 1) * PAGE_SIZE;
  const paginatedWorkshops = filteredWorkshops.slice(
    startIndex,
    startIndex + PAGE_SIZE
  );

  // ====== RENDER ======

  return (
    <div className="pd-root">
      <Sidebar
        isOpen={showSidebar}
        onClose={() => setShowSidebar(false)}
        role="Professor"
        menuConfig={professorMenuConfig}
      />


      <main className="pd-main">
        {/* Back button */}
        <div className="mw-top-bar">
          <button
            className="mw-back-btn"
            onClick={() => navigate("/professor/dashboard")}
            aria-label="Go back"
          >
            <ArrowLeft size={18} weight="bold" />
            <span>Back</span>
          </button>
        </div>

        {/* Header */}
        <div className="mw-header">
          <h1 className="mw-title">My Workshops</h1>
          <p className="mw-subtitle">Manage and track your workshops</p>
        </div>

        {/* 🔍 Filter bar – name + status + location + Create button (inside bar) */}
        <div className="mw-filters-wrapper">
          <div className="events-dark-filter-bar">
            {/* Search by name */}
            <input
              type="text"
              placeholder="Search by name..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="events-dark-input"
            />

            {/* Status */}
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="events-dark-input"
            >
              <option value="all">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
              <option value="change-requested">Changes Requested</option>
            </select>

            {/* Location */}
            <input
              type="text"
              placeholder="Search by location..."
              value={locationTerm}
              onChange={(e) => setLocationTerm(e.target.value)}
              className="events-dark-input"
            />

            {/* Create button back in the bar */}
            <button
              className="events-dark-button"
              onClick={() => navigate("/professor/workshops/new")}
            >
              <Plus size={20} weight="bold" />
              <span>Create New Workshop</span>
            </button>
          </div>
        </div>

        {/* Meta: count */}
        <div className="mw-results-meta">
          <span>
            Showing{" "}
            {totalFiltered === 0
              ? "0"
              : `${startIndex + 1}-${Math.min(
                  startIndex + PAGE_SIZE,
                  totalFiltered
                )}`}{" "}
            of {totalFiltered} workshop{totalFiltered !== 1 ? "s" : ""}
          </span>
        </div>

        {/* Cards */}
        <div className="mw-cards-grid">
          {loading ? (
            <p className="mw-loading-state">Loading workshops...</p>
          ) : totalFiltered > 0 ? (
            paginatedWorkshops.map((w) => (
              <div key={w._id} className="mw-card">
                <div
                  className={`mw-status-badge mw-status-${getStatusClass(
                    w.status
                  )}`}
                >
                  {formatStatus(w.status)}
                </div>

                <div className="mw-card-body">
                  <h3 className="mw-card-title">{w.title}</h3>

                  <div className="mw-card-info">
                    <MapPin size={16} weight="duotone" />
                    <span>
                      {w.location?.campus} - {w.location?.room}
                    </span>
                  </div>

                  <div className="mw-card-info">
                    <Calendar size={16} weight="duotone" />
                    <span>
                      {w.startDate
                        ? new Date(w.startDate).toLocaleDateString()
                        : "TBA"}
                    </span>
                  </div>

                  <div className="mw-card-info">
                    <Clock size={16} weight="duotone" />
                    <span>
                      {w.startDate &&
                        new Date(w.startDate).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}{" "}
                      -{" "}
                      {w.endDate &&
                        new Date(w.endDate).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                    </span>
                  </div>

                  <div className="mw-card-info">
                    <Users size={16} weight="duotone" />
                    <span>Capacity: {w.capacity}</span>
                  </div>
                </div>

                {/* --- NEW: Display for Comments/Reasons --- */}
                {(w.status === "change-requested" || w.status === "rejected") && (
                    <div
                      className={`mw-comment-display mw-comment-${w.status}`}
                    >
                      <strong className="mw-comment-title">
                        {w.status === "rejected"
                          ? "Reason for Rejection"
                          : "Edits Requested"}
                      </strong>
                      <p className="mw-comment-text">{w.comment}</p>
                      { (w.status === "change-requested" || w.status === "rejected") && (
                        <div style={{ marginTop: 12, textAlign: 'right' }}>
                          <button
                            className="events-dark-button"
                            onClick={() => handleViewChanges(w._id)}
                          >
                            {w.status === 'rejected' ? 'View Reason' : 'View Changes'}
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                <div className="mw-card-actions">
                  <button
                    className="mw-action-btn mw-edit-btn"
                    onClick={() =>
                      navigate(`/professor/workshops/edit/${w._id}`)
                    }
                    disabled={
                      w.status === "approved" || w.status === "rejected"
                    }
                    title="Edit Workshop"
                  >
                    <PencilSimple size={18} weight="bold" />
                    <span>Edit</span>
                  </button>

                  <button
                    className="mw-action-btn mw-delete-btn"
                    onClick={() => handleDelete(w._id)}
                    disabled={w.status === "approved"}
                    title="Delete Workshop"
                  >
                    <Trash size={18} weight="bold" />
                    <span>Delete</span>
                  </button>

                  <button
                    className="mw-action-btn mw-participants-btn"
                    onClick={() =>
                      navigate(`/professor/workshops/${w._id}/participants`)
                    }
                    disabled={w.status !== "approved"}
                    title="View Participants"
                  >
                    <Users size={18} weight="bold" />
                    <span>Participants</span>
                  </button>
                </div>
              </div>
            ))
          ) : (
            <div className="mw-empty-state">
              <Users size={48} weight="duotone" />
              <p>No workshops found.</p>
              <button
                className="mw-create-empty-btn"
                onClick={() => navigate("/professor/workshops/new")}
              >
                <Plus size={20} weight="bold" />
                <span>Create Your First Workshop</span>
              </button>
            </div>
          )}
        </div>

        {/* 🔢 Pagination */}
        {totalFiltered > PAGE_SIZE && (
          <div className="mw-pagination">
            <button
              className="events-dark-button mw-page-btn"
              disabled={safeCurrentPage === 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </button>
            <span className="mw-page-info">
              Page {safeCurrentPage} of {totalPages}
            </span>
            <button
              className="events-dark-button mw-page-btn"
              disabled={safeCurrentPage === totalPages}
              onClick={() =>
                setCurrentPage((p) => Math.min(totalPages, p + 1))
              }
            >
              Next
            </button>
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

      {/* ====== View Changes Modal ====== */}
      {isViewChangesOpen && (
        <div
          className="mw-modal-overlay"
          onClick={() => setIsViewChangesOpen(false)}
        >
          <div
            className="mw-modal-content"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 style={{ marginTop: 0 }}>{viewingWorkshopStatus === 'rejected' ? 'Reason for Rejection' : 'Changes Requested'}</h3>
            <div style={{ marginTop: 8, marginBottom: 12, color: '#d1d5db' }}>
              <p style={{ whiteSpace: 'pre-wrap' }}>{viewingChangesText}</p>
            </div>
              <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                {viewingWorkshopStatus === 'change-requested' && (
                  <button
                    onClick={() => {
                      setIsViewChangesOpen(false);
                      if (viewingWorkshopId) navigate(`/professor/workshops/edit/${viewingWorkshopId}`);
                    }}
                    className="events-dark-button"
                  >
                    Edit Workshop
                  </button>
                )}
                <button
                  onClick={() => setIsViewChangesOpen(false)}
                  className="events-dark-button"
                  style={{ background: 'transparent', color: '#a8b2d1', border: '1px solid rgba(168,178,209,0.12)' }}
                >
                  Close
                </button>
              </div>
          </div>
        </div>
      )}
    </div>
  );
}
