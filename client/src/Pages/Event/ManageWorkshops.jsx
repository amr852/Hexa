import React, { useState, useEffect, useCallback, useRef } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import "./ManageWorkshops.css";
import Sidebar from "../../components/Sidebar"; // Import Sidebar
import {
  List,
  Bell,
  Wallet,
  Users,
} from "phosphor-react";
import WalletModal from "../../components/WalletModal";
import { createPortal } from "react-dom";
import ConfirmModal from "../../components/ConfirmModal"; // Import the modal

const ManageWorkshops = () => {
  const [workshops, setWorkshops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedWorkshopId, setSelectedWorkshopId] = useState(null);
  
  // --- Modal States ---
  const [isApproveModalOpen, setIsApproveModalOpen] = useState(false);
  const [isRejectModalOpen, setIsRejectModalOpen] = useState(false);
  const [isRequestEditsModalOpen, setIsRequestEditsModalOpen] = useState(false);
  const [rejectionReason, setRejectionReason] = useState("");
  const [allowedRoles, setAllowedRoles] = useState([]);
  const [editRequestComment, setEditRequestComment] = useState("");
  const [price, setPrice] = useState(0); // <-- State for the price

  // --- Confirmation Modal State ---
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [confirmModalContent, setConfirmModalContent] = useState({
    title: "",
    message: "",
    onConfirm: () => {},
    type: "danger",
  });

  // --- State for Header & Sidebar ---
  const [showSidebar, setShowSidebar] = useState(false);

  const navigate = useNavigate();
  const token = localStorage.getItem("token");
  const user = JSON.parse(localStorage.getItem("user"));
  const userRole = user?.role;

  // --- State from VendorDashboard Header ---
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [isWalletModalOpen, setIsWalletModalOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [balance, setBalance] = useState(null);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const canHaveWallet = user && ["student", "staff", "ta", "professor", "vendor"].includes(user.role);

  // --- Refs for click-away handlers ---
  const profileMenuRef = useRef(null);
  const avatarRef = useRef(null);
  const notificationRef = useRef(null);
  
  const fetchPendingWorkshops = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await axios.get(
        "http://localhost:3000/api/events-office/workshops",
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      // Safely find the workshops array from the response
      let allWorkshops = [];
      if (Array.isArray(res.data)) allWorkshops = res.data;
      else if (Array.isArray(res.data.data)) allWorkshops = res.data.data;
      else if (Array.isArray(res.data.workshops))
        allWorkshops = res.data.workshops;

      // The backend returns all workshops, so we filter for 'pending' status
      const pending = allWorkshops
        .filter((w) => w.status === "pending")
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)); // Sort by newest first

      setWorkshops(pending);
    } catch (err) {
      console.error("Error fetching workshops:", err);
      setError("Failed to fetch workshop requests. Please try again.");
      toast.error("Failed to fetch workshop requests.");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchPendingWorkshops();
  }, [fetchPendingWorkshops]);

  // --- Handlers & Effects from VendorDashboard Header ---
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
    fetchNotifications();
    if (canHaveWallet) fetchBalance();
    const interval = setInterval(fetchNotifications, 60000);
    return () => clearInterval(interval);
  }, [fetchNotifications, canHaveWallet, fetchBalance]);

  useEffect(() => {
    const handleWalletUpdateEvent = () => fetchBalance();
    window.addEventListener("walletUpdate", handleWalletUpdateEvent);
    return () => window.removeEventListener("walletUpdate", handleWalletUpdateEvent);
  }, [fetchBalance]);

  useEffect(() => {
    function handleClickOutside(event) {
      if (profileMenuRef.current && !profileMenuRef.current.contains(event.target) && avatarRef.current && !avatarRef.current.contains(event.target)) setIsProfileMenuOpen(false);
      if (notificationRef.current && !notificationRef.current.contains(event.target)) setIsDropdownOpen(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleRoleChange = (e) => {
    const { value, checked } = e.target;
    if (checked) {
      setAllowedRoles((prev) => [...prev, value]);
    } else {
      setAllowedRoles((prev) => prev.filter((role) => role !== value));
    }
  };

  const handleAction = async (action, workshopId) => {
    // Clear any existing toasts before showing new ones related to this action
    toast.dismiss();

    const headers = { Authorization: `Bearer ${token}` };
    let url = `http://localhost:3000/api/events-office/workshops/${workshopId}/${action}`;
    let data = {};
    let successMessage = "";
    let comment = "";

    switch (action) {
      case "accept":
        // Open the role/price selection modal instead of immediate approval
        setSelectedWorkshopId(workshopId);
        setAllowedRoles([]); // Reset roles
        setPrice(0); // Reset price to default
        setIsApproveModalOpen(true);
        return; // Stop execution here, will be continued by handleApproveSubmit
      case "approveWithRoles":
        url = `http://localhost:3000/api/events-office/workshops/${workshopId}/accept`;
        data = { allowedRoles, price: parseFloat(price) || 0 };
        successMessage = "Workshop approved successfully!";
        break;
      case "reject":
        // Open the rejection modal instead of a prompt
        setSelectedWorkshopId(workshopId);
        setRejectionReason(""); // Reset reason
        setIsRejectModalOpen(true);
        return; // Stop execution, will be continued by handleRejectSubmit
      case "rejectWithReason":
        url = `http://localhost:3000/api/events-office/workshops/${workshopId}/reject`;
        data = { comment: rejectionReason };
        successMessage = "Workshop rejected successfully!";
        break;
      case "request-edits":
        // Open the request edits modal instead of a prompt
        setSelectedWorkshopId(workshopId);
        setEditRequestComment(""); // Reset comment
        setIsRequestEditsModalOpen(true);
        return; // Stop execution, will be continued by handleRequestEditsSubmit
      case "requestEditsWithComment":
        url = `http://localhost:3000/api/events-office/workshops/${workshopId}/request-edits`;
        data = { comment: editRequestComment };
        successMessage = "Edit request sent successfully!";
        break;
      default:
        return;
    }

    try {
      // This sends the data (including price and roles) to your backend
      await axios.put(url, data, { headers }); 
      toast.success(successMessage);
      fetchPendingWorkshops(); // Refresh the list
    } catch (err) {
      console.error(`Error performing action ${action}:`, err);
      toast.error(
        err.response?.data?.message || `Failed to ${action} workshop.`
      );
    }
  };

  // --- Modal Confirmation Handlers ---
  const openConfirmationModal = (title, message, onConfirm, type = "danger") => {
    setConfirmModalContent({ title, message, onConfirm, type });
    setIsConfirmModalOpen(true);
  };

  const handleConfirmAction = () => {
    if (confirmModalContent.onConfirm) {
      confirmModalContent.onConfirm();
    }
    setIsConfirmModalOpen(false);
  };

  const handleApproveSubmit = () => {
    openConfirmationModal(
      "Approve Workshop",
      "Are you sure you want to approve this workshop with the selected roles and price?",
      () => {
        handleAction("approveWithRoles", selectedWorkshopId);
        setIsApproveModalOpen(false);
      },
      "approve" // Use a neutral/positive type for the button
    );
  };

  const handleRejectSubmit = () => {
    if (!rejectionReason.trim()) {
      toast.warn("A reason is required to reject a workshop.");
      return;
    }
    openConfirmationModal(
      "Reject Workshop",
      "Are you sure you want to reject this workshop?",
      () => {
        handleAction("rejectWithReason", selectedWorkshopId);
        setIsRejectModalOpen(false);
      }
    );
  };

  const handleRequestEditsSubmit = () => {
    if (!editRequestComment.trim()) {
      toast.warn("A comment is required to request edits.");
      return;
    }
    openConfirmationModal(
      "Request Edits",
      "Are you sure you want to request edits for this workshop?",
      () => {
        handleAction("requestEditsWithComment", selectedWorkshopId);
        setIsRequestEditsModalOpen(false);
      },
      "request-edits" // Use a neutral/warning type
    );
  };

  if (loading) {
    return <div className="mws-container">Loading...</div>;
  }

  if (error) {
    return <div className="mws-container error">{error}</div>;
  }

  return (
    <>
      <ConfirmModal
        isOpen={isConfirmModalOpen}
        onClose={() => setIsConfirmModalOpen(false)}
        onConfirm={handleConfirmAction}
        title={confirmModalContent.title}
        message={confirmModalContent.message}
        type={confirmModalContent.type}
      />

      {isApproveModalOpen && (
        <div className="role-modal-overlay">
          <div className="role-modal">
            <h3 className="mws-modal-title">Approve Workshop Details</h3>
            <p>Set the price and choose which roles can see this workshop.</p>

            {/* --- PRICE SECTION --- */}
            <div className="mws-form-field">
              <label htmlFor="workshop-price">Workshop Price (EGP)</label>
              <input
                type="number"
                id="workshop-price"
                className="price-input"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                min="0"
                placeholder="0 for free"
              />
            </div>
            {/* --- END PRICE SECTION --- */}

            <hr />

            {/* --- ROLE SECTION --- */}
            <div className="mws-form-field">
              <label>Target Audience</label>
              <p className="mws-modal-subtitle">
                Leave blank to make it available to all.
              </p>
              <div className="role-options">
                <input
                  type="checkbox"
                  id="role-student"
                  value="student"
                  onChange={handleRoleChange}
                />
                <label htmlFor="role-student">Student</label>
                <input
                  type="checkbox"
                  id="role-ta"
                  value="ta"
                  onChange={handleRoleChange}
                />
                <label htmlFor="role-ta">TA</label>
                <input
                  type="checkbox"
                  id="role-staff"
                  value="staff"
                  onChange={handleRoleChange}
                />
                <label htmlFor="role-staff">Staff</label>
                <input
                  type="checkbox"
                  id="role-professor"
                  value="professor"
                  onChange={handleRoleChange}
                />
                <label htmlFor="role-professor">Professor</label>
              </div>
            </div>
            {/* --- END ROLE SECTION --- */}

            <div className="role-modal-actions">
              <button className="mws-btn mws-btn-approve" onClick={handleApproveSubmit}>
                Approve Workshop
              </button>
              <button
                className="mws-btn mws-btn-cancel"
                onClick={() => setIsApproveModalOpen(false)}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --- REJECTION MODAL --- */}
      {isRejectModalOpen && (
        <div className="role-modal-overlay">
          <div className="role-modal">
            <h3 className="mws-modal-title">Reject Workshop</h3>
            <p className="mws-modal-subtitle">
              Please provide a clear reason for rejecting this workshop. This will be sent to the professor.
            </p>

            <div className="mws-form-field">
              <label htmlFor="rejection-reason">Rejection Reason</label>
              <textarea
                id="rejection-reason"
                className="mws-textarea"
                rows="4"
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="e.g., The proposed topic is not suitable for the event..."
              ></textarea>
            </div>

            <div className="role-modal-actions">
              <button className="mws-btn mws-btn-reject" onClick={handleRejectSubmit}>
                Confirm Rejection
              </button>
              <button className="mws-btn mws-btn-cancel" onClick={() => setIsRejectModalOpen(false)}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --- REQUEST EDITS MODAL --- */}
      {isRequestEditsModalOpen && (
        <div className="role-modal-overlay">
          <div className="role-modal">
            <h3 className="mws-modal-title">Request Edits</h3>
            <p className="mws-modal-subtitle">
              Please provide clear comments for the professor on what needs to be changed.
            </p>

            <div className="mws-form-field">
              <label htmlFor="edit-request-comment">Comments for Professor</label>
              <textarea
                id="edit-request-comment"
                className="mws-textarea"
                rows="4"
                value={editRequestComment}
                onChange={(e) => setEditRequestComment(e.target.value)}
                placeholder="e.g., Please provide a more detailed description of the workshop content..."
              ></textarea>
            </div>

            <div className="role-modal-actions">
              <button className="mws-btn mws-btn-request-edits" onClick={handleRequestEditsSubmit}>
                Send Request
              </button>
              <button className="mws-btn mws-btn-cancel" onClick={() => setIsRequestEditsModalOpen(false)}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="pd-root">
        <Sidebar
          isOpen={showSidebar}
          onClose={() => setShowSidebar(false)}
          role={userRole || "events_office"}
        />
        <main className="pd-main">
          <div className="mws-container">
            <button className="back-to-dash-btn" onClick={() => navigate(-1)}>
              &larr; Back
            </button>
            <h1 className="mws-title">Manage Workshop Requests</h1>
            <p className="mws-subtitle">Review, approve, or reject workshop proposals from professors.</p>

            {workshops.length === 0 ? (
              <div className="mws-empty-state">
                <h3>No pending workshop requests at the moment.</h3>
              </div>
            ) : (
              <div className="mws-table-wrapper">
                <table className="mws-table">
                  <thead>
                    <tr>
                      <th>Title</th>
                      <th>Professor</th>
                      <th>Date & Time</th>
                      <th>Location</th>
                      <th>Capacity</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {workshops.map((workshop) => (
                      <tr key={workshop._id}>
                        <td>{workshop.title}</td>
                        <td>
                          {workshop.organizer?.firstName}{" "}
                          {workshop.organizer?.lastName}
                        </td>
                        <td>{new Date(workshop.startDate).toLocaleString()}</td>
                        <td>{`${workshop.location?.campus || ""} - ${workshop.location?.building || ""
                          } - ${workshop.location?.room || ""}`}</td>
                        <td>{workshop.capacity}</td>
                        <td className="mws-action-buttons">
                          <button className="mws-btn mws-btn-approve" onClick={() => handleAction("accept", workshop._id)}>Approve</button>
                          <button className="mws-btn mws-btn-reject" onClick={() => handleAction("reject", workshop._id)}>Reject</button>
                          <button className="mws-btn mws-btn-request-edits" onClick={() => handleAction("request-edits", workshop._id)}>Request Edits</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </main>
      </div>
      {/* --- Modals --- */}
      {canHaveWallet && (
        <WalletModal
          isOpen={isWalletModalOpen}
          onClose={() => setIsWalletModalOpen(false)}
          onWalletUpdate={() => fetchBalance()}
        />
      )}
    </>
  );
};

export default ManageWorkshops;