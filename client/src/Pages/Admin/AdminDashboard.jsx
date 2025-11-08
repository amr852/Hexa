import React, { useState, useEffect } from "react";
import axios from "axios";
import "./AdminDashboard.css";
import { useNavigate } from "react-router-dom";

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
  }, []);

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
    <div className="night-admin">
      <div className="admin-panel">
        <button className="back-btn-admin" onClick={() => navigate(-1)}>
          ← Back
        </button>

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
  );
}

export default AdminDashboard2;
