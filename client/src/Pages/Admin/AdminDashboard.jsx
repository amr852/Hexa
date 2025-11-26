import React, { useState, useEffect, useRef, useCallback } from "react";
import axios from "axios";
import "./AdminDashboard.css";
import "./Admin-Dashboard.css";
import { useNavigate } from "react-router-dom";
import {
  List,
  CalendarCheck,
  UsersThree,
  Storefront,
  Buildings,
  Gift,
  Handshake,
  Users,
  Activity,
  Bell
} from "phosphor-react";
import Sidebar from "../../components/Sidebar";

function AdminDashboard2() {
  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    password: "",
    role: "admin",
  });
  const [users, setUsers] = useState([]);
  const [pendingStaff, setPendingStaff] = useState([]);
  const token = localStorage.getItem("token");
  const navigate = useNavigate();

  // Sidebar
  const [showSidebar, setShowSidebar] = useState(false);

  // Notifications
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const notificationRef = useRef(null);

  // Profile dropdown
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const avatarRef = useRef(null);
  const profileMenuRef = useRef(null);

  // MENU
  const adminMenuConfig = [
    {label: "Dashboard", icon: Activity, path: "/admin" },
    {type: "divider"},
    { label: "All Campus Events", icon: CalendarCheck, path: "/events" },
    { label: "Vendor Applications", icon: Storefront, path: "/events-office/vendor-applications" },
    { label: "Admin Tools", icon: Buildings, path: "/admindashboard" },
    { label: "All System Users", icon: UsersThree, path: "/admin/users" },
    {type: "divider"},
    { label: "Event Attendees Report", icon: Activity, path: "/events-attendees-report" },
    { label: "Sales Report", icon: Activity, path: "/sales-report" },
    { label: "Loyalty Program Applications", icon: Gift, path: "/admin/loyalty-program" },
    { label: "Loyalty Program Partners", icon: Handshake, path: "/loyalty-program/partners" },
    { label: "All Vendors", icon: Users, path: "/events-office/all-vendors" },
  ];

  // Logout
  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    localStorage.removeItem("userRole");
    navigate("/login");
  };

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(e) {
      if (
        profileMenuRef.current &&
        !profileMenuRef.current.contains(e.target) &&
        avatarRef.current &&
        !avatarRef.current.contains(e.target)
      ) {
        setIsProfileMenuOpen(false);
      }

      if (
        notificationRef.current &&
        !notificationRef.current.contains(e.target)
      ) {
        setIsDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Fetch notifications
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

  const fetchUsers = async () => {
    try {
      const res = await axios.get("/api/admin/list", {
        headers: { Authorization: `Bearer ${token}` },
      });
      setUsers(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchPendingStaff = async () => {
    try {
      const res = await axios.get("/api/admin/pending-staff", {
        headers: { Authorization: `Bearer ${token}` },
      });
      setPendingStaff(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchUsers();
    fetchPendingStaff();
    fetchNotifications();

    const interval = setInterval(fetchNotifications, 60000);
    return () => clearInterval(interval);
  }, [fetchNotifications]);

  const handleChange = (e) =>
    setForm({ ...form, [e.target.name]: e.target.value });

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await axios.post("/api/admin/create", form, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setForm({
        firstName: "",
        lastName: "",
        email: "",
        password: "",
        role: "admin",
      });
      fetchUsers();
      alert("✅ Account created successfully");
    } catch (err) {
      console.error(err);
      alert("❌ Failed to create account");
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this account?")) return;
    try {
      await axios.delete(`/api/admin/delete/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      fetchUsers();
    } catch (err) {
      console.error(err);
      alert("❌ Failed to delete account");
    }
  };

  const handleApprove = async (id, role) => {
    try {
      await axios.put(
        `/api/admin/approve/${id}`,
        { role },
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );
      fetchPendingStaff();
    } catch (err) {
      console.error(err);
      alert("❌ Failed to approve staff");
    }
  };

  return (
    <div className="pd-layout">
      {/* SIDEBAR */}
      <Sidebar
        isOpen={showSidebar}
        onClose={() => setShowSidebar(false)}
        role="Admin"
        menuConfig={adminMenuConfig}
      />

      {/* TOPBAR */}
      <header className="pd-topbar">
        <button className="pd-menu-btn" onClick={() => setShowSidebar(true)}>
          <List size={22} weight="bold" />
        </button>

        <div className="pd-topbar-right">
          {/* NOTIFICATIONS */}
          <div className="notification-container" ref={notificationRef}>
            <button
              className="notification-bell"
              onClick={() => setIsDropdownOpen(prev => !prev)}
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
                </div>
                <div className="dropdown-body">
                  {notifications.length > 0 ? (
                    notifications.map((notif) => (
                      <div
                        key={notif._id}
                        className={`notification-item ${notif.read ? "read" : "unread"}`}
                      >
                        <p className="notification-title">{notif.title}</p>
                        <p className="notification-message">{notif.message}</p>
                        <span className="notification-time">
                          {new Date(notif.createdAt).toLocaleString()}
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

          {/* PROFILE AVATAR */}
          <div style={{ position: "relative" }}>
            <button
              className="pd-avatar"
              ref={avatarRef}
              onClick={() => setIsProfileMenuOpen(p => !p)}
            >
              <Users size={20} />
            </button>

            {isProfileMenuOpen && (
              <div className="pd-profile-menu" ref={profileMenuRef}>
                <button className="pd-logout-btn" onClick={handleLogout}>
                  Log Out
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* MAIN CONTENT */}
      <main className="pd-main">
        <div className="night-admin">
          <div className="admin-panel">
            <h1>Admin Dashboard</h1>
            <p className="subtitle">Manage system users, staff, and approvals</p>

            {/* === Create Form === */}
            <section className="admin-section">
              <h2>Create New Account</h2>
              <form onSubmit={handleCreate} className="admin-form">
                <input
                  type="text"
                  name="firstName"
                  placeholder="First Name"
                  value={form.firstName}
                  onChange={handleChange}
                  required
                />
                <input
                  type="text"
                  name="lastName"
                  placeholder="Last Name"
                  value={form.lastName}
                  onChange={handleChange}
                  required
                />
                <input
                  type="email"
                  name="email"
                  placeholder="Email"
                  value={form.email}
                  onChange={handleChange}
                  required
                />
                <input
                  type="password"
                  name="password"
                  placeholder="Password"
                  value={form.password}
                  onChange={handleChange}
                  required
                />
                <select name="role" value={form.role} onChange={handleChange}>
                  <option value="admin">Admin</option>
                  <option value="events_office">Events Office</option>
                </select>
                <button type="submit" className="primary-btn">
                  Create Account
                </button>
              </form>
            </section>

            {/* === Existing Users === */}
            <section className="admin-section">
              <h2>Existing Admin / Events Office Accounts</h2>
              <div className="table-container">
                <table className="night-table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Role</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((u) => (
                      <tr key={u._id}>
                        <td>
                          {u.firstName} {u.lastName}
                        </td>
                        <td>{u.email}</td>
                        <td>{u.role}</td>
                        <td>
                          <button
                            className="danger-btn"
                            onClick={() => handleDelete(u._id)}
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* === Pending Requests === */}
            <section className="admin-section">
              <h2>Pending Staff Requests</h2>
              <div className="table-container">
                <table className="night-table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Email</th>
                      <th>GUC ID</th>
                      <th>Requested Role</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pendingStaff.map((staff) => (
                      <tr key={staff._id}>
                        <td>
                          {staff.firstName} {staff.lastName}
                        </td>
                        <td>{staff.email}</td>
                        <td>{staff.gucId}</td>
                        <td>
                          <span className="requested-role-badge">
                            {staff.requestedRole === 'ta' ? 'TA' : 
                             staff.requestedRole === 'professor' ? 'Professor' : 
                             staff.requestedRole === 'staff' ? 'Staff' : 
                             staff.requestedRole ? staff.requestedRole.charAt(0).toUpperCase() + staff.requestedRole.slice(1) : 'N/A'}
                          </span>
                        </td>
                        <td className="approve-buttons">
                          <button
                            className="approve-btn"
                            onClick={() => handleApprove(staff._id, "staff")}
                          >
                            Staff
                          </button>
                          <button
                            className="approve-btn"
                            onClick={() => handleApprove(staff._id, "ta")}
                          >
                            TA
                          </button>
                          <button
                            className="approve-btn"
                            onClick={() =>
                              handleApprove(staff._id, "professor")
                            }
                          >
                            Professor
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}

export default AdminDashboard2;