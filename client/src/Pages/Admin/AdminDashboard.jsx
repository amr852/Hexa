import React, { useState, useEffect } from "react";
import axios from "axios";
import Header from "../../components/Header";
import "./AdminDashboard.css";
import { useNavigate } from "react-router-dom";

function AdminDashboard() {
  const [form, setForm] = useState({ firstName: "", lastName: "", email: "", password: "", role: "admin" });
  const [users, setUsers] = useState([]);
  const [pendingStaff, setPendingStaff] = useState([]);
  const token = localStorage.getItem("token");
  const navigate = useNavigate();

  const fetchUsers = async () => {
    try {
      const res = await axios.get("/api/admin/list", { headers: { Authorization: `Bearer ${token}` } });
      setUsers(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchPendingStaff = async () => {
    try {
      const res = await axios.get("/api/admin/pending-staff", { headers: { Authorization: `Bearer ${token}` } });
      setPendingStaff(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchUsers();
    fetchPendingStaff();
  }, []);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await axios.post("/api/admin/create", form, { headers: { Authorization: `Bearer ${token}` } });
      setForm({ firstName: "", lastName: "", email: "", password: "", role: "admin" });
      fetchUsers();
    } catch (err) {
      console.error(err);
      alert("❌ Failed to create account");
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this account?")) return;
    try {
      await axios.delete(`/api/admin/delete/${id}`, { headers: { Authorization: `Bearer ${token}` } });
      fetchUsers();
    } catch (err) {
      console.error(err);
      alert("❌ Failed to delete account");
    }
  };

  const handleApprove = async (id, role) => {
    try {
      await axios.put(`/api/admin/approve/${id}`, { role }, {
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }
      });
      fetchPendingStaff();
    } catch (err) {
      console.error(err);
      alert("❌ Failed to approve staff");
    }
  };

  return (
    <div className="admin-container">
      <div className="admin-card">
        {/* Back Button */}
        <button 
          onClick={() => navigate(-1)} 
          className="back-btn"
          style={{
            marginBottom: '1rem',
            padding: '0.5rem 1rem',
            backgroundColor: '#4a5568',
            color: 'white',
            border: 'none',
            borderRadius: '8px',
            cursor: 'pointer',
            fontSize: '0.9rem',
            fontWeight: '600',
            transition: 'background-color 0.3s ease'
          }}
          onMouseOver={(e) => e.target.style.backgroundColor = '#2d3748'}
          onMouseOut={(e) => e.target.style.backgroundColor = '#4a5568'}
        >
          ← Back
        </button>

        <h2>Admin Dashboard</h2>

        {/* Top Bar */}
        <div className="admin-topbar">
          <h3>Manage System Users & Staff</h3>
          <button 
            onClick={() => navigate('/admin/users')} 
            className="view-users-btn"
          >
            View All System Users
          </button>
        </div>

        {/* Create Admin/Events Office Form */}
        <form className="admin-form" onSubmit={handleCreate}>
          <input type="text" name="firstName" placeholder="First Name" value={form.firstName} onChange={handleChange} required />
          <input type="text" name="lastName" placeholder="Last Name" value={form.lastName} onChange={handleChange} required />
          <input type="email" name="email" placeholder="Email" value={form.email} onChange={handleChange} required />
          <input type="password" name="password" placeholder="Password" value={form.password} onChange={handleChange} required />
          <select name="role" value={form.role} onChange={handleChange}>
            <option value="admin">Admin</option>
            <option value="events_office">Events Office</option>
          </select>
          <button type="submit">Create Account</button>
        </form>

        {/* Existing Admins */}
        <h3>Existing Admin / Events Office Accounts</h3>
        <table className="admin-table">
          <thead>
            <tr>
              <th>Name</th><th>Email</th><th>Role</th><th>Action</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u._id}>
                <td>{u.firstName} {u.lastName}</td>
                <td>{u.email}</td>
                <td>{u.role}</td>
                <td>
                  <button onClick={() => handleDelete(u._id)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Pending Staff */}
        <h3>Pending Staff Requests</h3>
        <table className="admin-table">
          <thead>
            <tr>
              <th>Name</th><th>Email</th><th>GUC ID</th><th>Action</th>
            </tr>
          </thead>
          <tbody>
            {pendingStaff.map((staff) => (
              <tr key={staff._id}>
                <td>{staff.firstName} {staff.lastName}</td>
                <td>{staff.email}</td>
                <td>{staff.gucId}</td>
                <td>
                  <button onClick={() => handleApprove(staff._id, "staff")}>Approve as Staff</button>
                  <button onClick={() => handleApprove(staff._id, "ta")}>Approve as TA</button>
                  <button onClick={() => handleApprove(staff._id, "professor")}>Approve as Professor</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default AdminDashboard;
