import React, { useState, useEffect, useCallback, useRef } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { Bell, Wallet, Users, List, ChatCircleDots, Ticket } from "phosphor-react";
import "./Header.css";
import Sidebar from "./Sidebar";
import WalletModal from "./WalletModal";
import logo from "../assets/logo.png";
import { useSocket } from "../SocketContext.jsx";

const Header = () => {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem("user"));
  const token = localStorage.getItem("token");

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [unreadMessagesCount, setUnreadMessagesCount] = useState(0);
  const [ticketCount, setTicketCount] = useState(0); // ✅ NEW: State for ticket count
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  const [isWalletModalOpen, setIsWalletModalOpen] = useState(false);
  const [balance, setBalance] = useState(null);

  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [showSidebar, setShowSidebar] = useState(false);

  const notificationRef = useRef(null);
  const avatarRef = useRef(null);
  const profileMenuRef = useRef(null);
  const { socket } = useSocket(); // Get socket instance

  const ALLOWED_ROLES_FOR_WALLET = ["student", "staff", "ta", "professor", "vendor"];
  const canHaveWallet = user && ALLOWED_ROLES_FOR_WALLET.includes(user.role);
  const isStaffForTickets = user && ['admin', 'events_office'].includes(user.role); // ✅ NEW: Role check for tickets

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

  const fetchBalance = useCallback(async () => {
    if (!token) return;
    try {
      const { data } = await axios.get("http://localhost:3000/api/wallet", {
        headers: { Authorization: `Bearer ${token}` },
      });
      setBalance(data.balance);
    } catch (error) {
      console.error("Failed to fetch wallet balance:", error);
    }
  }, [token]);

  const fetchUnreadMessages = useCallback(async () => {
    if (!token) return;
    try {
      const { data: conversations } = await axios.get(
        "http://localhost:3000/api/chat/conversations",
        { headers: { Authorization: `Bearer ${token}` } }
      );
      // Sum up the unread counts from all conversations
      const totalUnread = conversations.reduce(
        (sum, convo) => sum + (convo.unreadCount || 0), 0
      );
      setUnreadMessagesCount(totalUnread);
    } catch (error) {
      console.error("Failed to fetch unread message count:", error);
    }
  }, [token]);

  // ✅ NEW: Fetch ticket count for staff
  const fetchTicketCount = useCallback(async () => {
    if (!token || !isStaffForTickets) return;
    try {
      const { data } = await axios.get("http://localhost:3000/api/tickets/count", {
        headers: { Authorization: `Bearer ${token}` },
      });
      setTicketCount(data.count);
    } catch (error) {
      console.error("Failed to fetch ticket count:", error);
    }
  }, [token, isStaffForTickets]);

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 60000);
    return () => clearInterval(interval);
  }, [fetchNotifications]);

  useEffect(() => {
    if (canHaveWallet) fetchBalance();
    fetchUnreadMessages(); // Fetch message count on initial load
    if (isStaffForTickets) fetchTicketCount(); // Fetch ticket count on load
  }, [fetchBalance, canHaveWallet, fetchUnreadMessages, fetchTicketCount, isStaffForTickets]);

  // Listen for socket events and dispatch a window event for global updates
  useEffect(() => {
    if (socket) {
      socket.on("walletUpdate", () => {
        // Dispatch a custom event that other components (like this one) can listen to.
        window.dispatchEvent(new Event("walletUpdate"));
      });
    }
    const handleWalletUpdate = () => {
      if (canHaveWallet) fetchBalance();
    };
    window.addEventListener("walletUpdate", handleWalletUpdate);
    return () => window.removeEventListener("walletUpdate", handleWalletUpdate); // Cleanup window listener
  }, [canHaveWallet, fetchBalance, socket]);

  // Listen for new messages to update the unread count
  useEffect(() => {
    if (!socket) return;

    socket.on("refetchMessages", fetchUnreadMessages);
    // ✅ NEW: Listen for ticket list updates to refresh the count
    if (isStaffForTickets) {
      socket.on("ticket-list-updated", fetchTicketCount);
    }

    return () => { 
      socket.off("refetchMessages", fetchUnreadMessages);
      if (isStaffForTickets) socket.off("ticket-list-updated", fetchTicketCount);
    };
  }, [socket, fetchUnreadMessages, fetchTicketCount, isStaffForTickets]);

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      // Close notification dropdown
      if (
        isDropdownOpen &&
        notificationRef.current &&
        !notificationRef.current.contains(event.target)
      ) {
        setIsDropdownOpen(false);
      }

      // Close profile menu
      if (
        isProfileMenuOpen &&
        avatarRef.current &&
        !avatarRef.current.contains(event.target) &&
        profileMenuRef.current &&
        !profileMenuRef.current.contains(event.target)
      ) {
        setIsProfileMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isDropdownOpen, isProfileMenuOpen]);

  const openSidebar = () => setShowSidebar(true);

  const handleMarkAllAsRead = async () => {
    try {
      await axios.put(
        "http://localhost:3000/api/notifications/read-all",
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      fetchNotifications();
    } catch (err) {
      console.error(err);
    }
  };

  const handleNotificationClick = async (notif) => {
  const title = notif.title?.toLowerCase();

  // Highlight helper
  const highlightEvent = () => {
    localStorage.setItem("highlightEvent", "true");
    navigate("/events");

    setTimeout(() => {
      localStorage.removeItem("highlightEvent");
    }, 2000);
  };

  /* ----------------------------------------------------
     1. NEW WORKSHOP REQUEST (Event Office only)
     Title: "New Workshop Request"
  ---------------------------------------------------- */
  if (title === "new workshop request") {
    if (user.role === "events_office") {
      navigate("/events-office/workshops");
    }
  }

  /* ----------------------------------------------------
     2. NEW EVENTS CREATED (All roles)
     Titles:
       - "New Bazaar Event Created"
       - "New Conference Created"
       - "New Trip Created"
       - "New Booth Created"
       - "Workshop Approved"
  ---------------------------------------------------- */
  const eventCreatedTitles = [
    "new bazaar event created",
    "new conference created",
    "new trip created",
    "new booth created",
    "workshop approved",
  ];

  if (eventCreatedTitles.includes(title)) {
    highlightEvent();
  }

  /* ----------------------------------------------------
     3. NEW LOYALTY PARTNER (Students/Staff/TA/Professors)
     Title: "New Loyalty program partner"
  ---------------------------------------------------- */
  if (title === "new loyalty program enrollment") {
    navigate("/loyalty-program/partners");
  }

  /* ----------------------------------------------------
     4. NEW VENDOR / BOOTH / BAZAR APPLICATIONS
        (Event Office + Admin)
     Titles:
        - "New Vendor Request"
        - "New Booth Application"
        - "New Bazar Vendor Application"  <-- ADDED NOW
  ---------------------------------------------------- */
  const vendorRequestTitles = [
    "new vendor request",
    "new booth application",
    "new bazaar vendor application",
  ];

  if (vendorRequestTitles.includes(title)) {
    if (["events_office", "admin"].includes(user.role)) {
      navigate("/events-office/vendor-applications");
    }
  }

  /* ----------------------------------------------------
     5. WORKSHOP REJECTED (Professor only)
     Title: "Workshop Rejected"
  ---------------------------------------------------- */
  if (title === "workshop rejected" || title === "edits requested for your workshop" || title === "workshop approved") {
    if (user.role === "professor") {
      navigate("/professor/workshops");
    }
  }


  /* ----------------------------------------------------
     MARK AS READ
  ---------------------------------------------------- */
  if (!notif.isRead) {
    await axios.put(
      `http://localhost:3000/api/notifications/${notif._id}/read`,
      {},
      { headers: { Authorization: `Bearer ${token}` } }
    );
    fetchNotifications();
  }

  setIsDropdownOpen(false);
};




  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  };

  if (!user) return null;

  const userDisplayName =
    user?.vendorProfile?.companyName ||
    `${user.firstName || ""} ${user.lastName || ""}`.trim() ||
    user.email;

  return (
    <>
      {/* =========================
          NEW HEADER EXACT MATCH
      ========================== */}
      <header className="pd-topbar">
        {/* --- Left: Sidebar button --- */}
        <button
          className="pd-iconbtn"
          onClick={openSidebar}
          aria-label="Open menu"
        >
          <List size={22} weight="bold" />
        </button>

        {/* --- Middle: Logo (center) --- */}
        <button
          className="pd-topbar-center-button"
          role="button"
          aria-label="Go to dashboard"
          onClick={() => {
            let dashboardPath = "/";
            if (user.role === "admin") dashboardPath = "/admin";
            else if (user.role === "professor") dashboardPath = "/professor/dashboard";
            else if (user.role === "vendor") dashboardPath = "/vendor-dashboard";
            else if (user.role === "events_office") dashboardPath = "/eventsofficedashboard";
            else if (user.role === "student") dashboardPath = "/student-dashboard";
            else if (user.role === "ta") dashboardPath = "/ta-dashboard";
            else if (user.role === "staff") dashboardPath = "/staff-dashboard";
            navigate(dashboardPath);
          }}
        >
          <div className="pd-topbar-logo-with-text">
            <img src={logo} alt="Hexa" className="pd-topbar-logo" />
            <div className="pd-topbar-logo-text">
              <span className="pd-logo-title">HEXA</span>
              <span className="pd-logo-sub">SYSTEM</span>
            </div>
          </div>
        </button>

        {/* --- Right section --- */}
        <div className="pd-topbar-right">
          {/* ------------------------
              Notifications
          ------------------------- */}
          <div className="notification-container" ref={notificationRef}>
            <button
              className="notification-bell"
              aria-label="Notifications"
              onClick={() => setIsDropdownOpen((s) => !s)}
            >
              <Bell size={20} />
              {unreadCount > 0 && (
                <span className="notification-badge">{unreadCount}</span>
              )}
            </button>

            {isDropdownOpen && (
              <div className="notification-dropdown">
                <div className="dropdown-header">
                  <h3>Notifications</h3>
                  {unreadCount > 0 && (
                    <button className="mark-all-read" onClick={handleMarkAllAsRead}>
                      Mark all read
                    </button>
                  )}
                </div>

                <div className="dropdown-body">
                  {notifications.length > 0 ? (
                    notifications.map((n) => (
                      <div
                        key={n._id}
                        className={`notif-item ${n.isRead ? "notif-read" : "notif-unread"}`}
                        onClick={() => handleNotificationClick(n)}
                      >
                        <p className="notification-title">{n.title}</p>
                        <p className="notification-message">{n.message}</p>
                        <span className="notification-time">
                          {new Date(n.createdAt).toLocaleString()}
                        </span>
                      </div>
                    ))
                  ) : (
                    <p className="no-notifications">No notifications yet.</p>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* ------------------------
              Chat/Messages button
          ------------------------- */}
          <div className="chat-icon-container">
            <button
              className="pd-iconbtn"
              onClick={() => navigate("/conversations")}
              aria-label="Open Messages"
              title="Messages"
            >
              <ChatCircleDots size={22} weight="bold" />
              {unreadMessagesCount > 0 && (
                <span className="notification-badge">{unreadMessagesCount}</span>
              )}
            </button>
          </div>

          {/* ------------------------
              Tickets button (Staff only)
          ------------------------- */}
          {isStaffForTickets && (
            <div className="ticket-icon-container">
              <button
                className="pd-iconbtn"
                onClick={() => navigate("/conversations", { state: { defaultTab: "tickets" } })} // Navigate and set default tab
                aria-label="Open Tickets"
                title="Support Tickets"
              >
                <Ticket size={22} weight="bold" />
                {ticketCount > 0 && (
                  <span className="notification-badge yellow-badge">{ticketCount}</span>
                )}
              </button>
            </div>
          )}

          {/* ------------------------
              Wallet button
          ------------------------- */}
          {canHaveWallet && (
            <button
              className="wallet-display"
              onClick={() => setIsWalletModalOpen(true)}
            >
              <Wallet size={18} weight="duotone" />
              <span>{balance !== null ? `EGP ${balance.toFixed(2)}` : "Loading..."}</span>
            </button>
          )}

          {/* ------------------------
              Profile avatar
          ------------------------- */}
          <div style={{ position: "relative" }}>
            <button
              className="pd-avatar"
              aria-label="Open profile menu"
              ref={avatarRef}
              onClick={() => setIsProfileMenuOpen((v) => !v)}
            >
              <Users size={20} weight="duotone" />
            </button>

            {isProfileMenuOpen && (
              <div className="pd-profile-menu" ref={profileMenuRef}>
                <div className="pd-profile-menu-header">
                  <p>Signed in as</p>
                  <strong>{userDisplayName}</strong>
                </div>

                <button
                  className="pd-profile-link"
                  onClick={() => {
                    setIsProfileModalOpen(true);
                    setIsProfileMenuOpen(false);
                  }}
                >
                  View Profile
                </button>

                <button className="pd-logout-btn" onClick={handleLogout}>
                  Log Out
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Wallet Modal */}
      <WalletModal
        isOpen={canHaveWallet && isWalletModalOpen}
        onClose={() => setIsWalletModalOpen(false)}
        onWalletUpdate={() => window.dispatchEvent(new Event("walletUpdate"))}
      />

      {/* Profile Modal */}
      {isProfileModalOpen && (
        <div className="profile-modal-overlay" onClick={() => setIsProfileModalOpen(false)}>
          <div className="profile-modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="profile-modal-header">
              <h3>User Profile</h3>
              <button
                className="profile-modal-close"
                onClick={() => setIsProfileModalOpen(false)}
              >
                ×
              </button>
            </div>

            <div className="profile-modal-body">
              <div className="profile-detail-item">
                <span>Name</span>
                <strong>{userDisplayName}</strong>
              </div>

              <div className="profile-detail-item">
                <span>Email</span>
                <strong>{user.email}</strong>
              </div>

              <div className="profile-detail-item">
                <span>Role</span>
                <strong>{user.role}</strong>
              </div>
            </div>

            <div className="profile-modal-footer">
              <button className="pd-logout-btn" onClick={handleLogout}>
                Log Out
              </button>
            </div>
          </div>
        </div>
      )}
      
      <Sidebar
        isOpen={showSidebar}
        onClose={() => setShowSidebar(false)}
        role={user?.role || "student"}
      />
    </>
  );
};

export default Header;