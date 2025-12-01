import React, { useState, useEffect, useMemo } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import "./AllUsers.css";
import "./Admin-Dashboard.css";

export default function AllUsers() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterRole, setFilterRole] = useState("all");
  const [sortConfig, setSortConfig] = useState({
    key: "firstName",
    direction: "asc",
  });

  const token = localStorage.getItem("token");
  const navigate = useNavigate();

  // === Fetch All Users ===
  const fetchAllUsers = async () => {
    try {
      const res = await axios.get("/api/admin/users", {
        headers: { Authorization: `Bearer ${token}` },
      });
      setUsers(res.data.users || []);
    } catch (err) {
      console.error("Error fetching all users:", err);
      if (err.response?.status === 403 || err.response?.status === 401) {
        alert("Access Denied: Admin role required or session expired.");
        navigate("/login");
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllUsers();
  }, []);

  // === BLOCK / UNBLOCK USER ===  
  const handleBlockUser = async (userId) => {
    try {
      const res = await axios.put(
        `/api/admin/block/${userId}`,
        {},
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      // Update list with updated user object
      setUsers((prev) =>
        prev.map((u) => (u._id === userId ? res.data.user : u))
      );
    } catch (err) {
      console.error("Error blocking user:", err);
    }
  };

  // === Role Counts ===
  const roleCounts = useMemo(() => {
    const counts = {};
    users.forEach((user) => {
      const role = user.role?.toLowerCase() || "unknown";
      counts[role] = (counts[role] || 0) + 1;
    });
    return counts;
  }, [users]);

  // === Filtering, Search, Sorting ===
  const filteredAndSortedUsers = useMemo(() => {
    let filtered = users.filter((u) => {
      const name = `${u.firstName || ""} ${u.lastName || ""}`.toLowerCase();
      const email = u.email?.toLowerCase() || "";
      const company = u.vendorProfile?.companyName?.toLowerCase() || "";
      const query = searchTerm.toLowerCase();

      const matchesSearch =
        name.includes(query) ||
        email.includes(query) ||
        company.includes(query);

      const matchesRole = filterRole === "all" || u.role === filterRole;

      return matchesSearch && matchesRole;
    });

    // Sorting logic
    if (sortConfig.key) {
      filtered.sort((a, b) => {
        let aVal = a[sortConfig.key] || "";
        let bVal = b[sortConfig.key] || "";

        if (typeof aVal === "string") aVal = aVal.toLowerCase();
        if (typeof bVal === "string") bVal = bVal.toLowerCase();

        if (aVal < bVal) return sortConfig.direction === "asc" ? -1 : 1;
        if (aVal > bVal) return sortConfig.direction === "asc" ? 1 : -1;
        return 0;
      });
    }

    return filtered;
  }, [users, searchTerm, filterRole, sortConfig]);

  const handleSort = (key) => {
    setSortConfig((prev) => ({
      key,
      direction:
        prev.key === key && prev.direction === "asc" ? "desc" : "asc",
    }));
  };

  // Loading State
  if (loading) {
    return (
      <div className="pd-main">
        <div className="night-admin">
          <div className="admin-panel">
            <p>Loading all users...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="pd-main">
        <div className="admin-panel">
          {/* === Header === */}
          <button className="back-to-dash-btn" onClick={() => navigate('/admin')}>
            &larr; Back
          </button>
          <div className="top-bar">
            <h1>All System Users</h1>
            <p className="subtitle">
              Manage and review all registered accounts in the system
            </p>
          </div>

          {/* === Summary === */}
          <div className="summary-boxes">
            <div className="summary-box total">
              <h3>
                Total Users: <span>{users.length}</span>
              </h3>
            </div>

            <div className="summary-box-group">
              {Object.entries(roleCounts).map(([role, count]) => (
                <div className="summary-box small" key={role}>
                  <h4 className="role-name">{role}</h4>
                  <span className="role-count">{count}</span>
                </div>
              ))}
            </div>
          </div>

          {/* === Search + Filter Controls === */}
          <div className="filter-bar">
            <input
              type="text"
              placeholder="Search by name, company, or email..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />

            <select
              value={filterRole}
              onChange={(e) => setFilterRole(e.target.value)}
            >
              <option value="all">All Roles</option>
              {Object.keys(roleCounts).map((role) => (
                <option key={role} value={role}>
                  {role.charAt(0).toUpperCase() + role.slice(1)}
                </option>
              ))}
            </select>
          </div>

          {/* === Table === */}
          <div className="table-container">
            <table className="night-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th onClick={() => handleSort("firstName")}>Name ▴▾</th>
                  <th onClick={() => handleSort("email")}>Email ▴▾</th>
                  <th onClick={() => handleSort("role")}>Role ▴▾</th>
                  <th>GUC ID</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredAndSortedUsers.length === 0 ? (
                  <tr>
                    <td colSpan="7" style={{ textAlign: "center", opacity: 0.6 }}>
                      No users found.
                    </td>
                  </tr>
                ) : (
                  filteredAndSortedUsers.map((u, i) => (
                    <tr key={u._id}>
                      <td>{i + 1}</td>
                      <td>
                        {u.firstName && u.lastName
                          ? `${u.firstName} ${u.lastName}`
                          : u.vendorProfile?.companyName || "N/A"}
                      </td>
                      <td>{u.email}</td>
                      <td style={{ textTransform: "capitalize" }}>{u.role}</td>
                      <td>{u.gucId || "—"}</td>

                      <td
                        className={`status-cell ${
                          u.isBlocked
                            ? "status-blocked"
                            : u.role === "pending"
                            ? "status-pending"
                            : "status-active"
                        }`}
                      >
                        {u.isBlocked
                          ? "Blocked"
                          : u.role === "pending"
                          ? "Pending"
                          : "Active"}
                      </td>

                      <td>
                        <button
                          onClick={() => handleBlockUser(u._id)}
                          className={`block-btn ${
                            u.isBlocked ? "unblock" : ""
                          }`}
                        >
                          {u.isBlocked ? "Unblock" : "Block"}
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
    </div>
  );
}