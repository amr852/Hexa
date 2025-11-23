// client/src/pages/Admin/AllUsers.jsx

import React, { useState, useEffect } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
// Use the same CSS as the Admin Dashboard for consistent styling
import "./AllUsers.css"; 

export default function AllUsers() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const token = localStorage.getItem("token");
  const navigate = useNavigate();

  const fetchAllUsers = async () => {
    try {
      // Fetches data from the new backend route /api/admin/users
      const res = await axios.get("/api/admin/users", { 
        headers: { Authorization: `Bearer ${token}` } 
      });
      setUsers(res.data.users || []); // Expects { users: [...] }
    } catch (err) {
      console.error("Error fetching all users:", err);
      // Handle unauthorized access (e.g., if token is bad or role is wrong)
      if (err.response?.status === 403 || err.response?.status === 401) {
        alert("Access Denied: Admin role required or session expired.");
        navigate('/login');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllUsers();
  }, []);

  const handleBlockUser = async (userId) => {
    try {
      const res = await axios.put(`/api/admin/block/${userId}`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setUsers(users.map(user => user._id === userId ? res.data.user : user));
    } catch (err) {
      console.error("Error blocking user:", err);
    }
  };

  if (loading) return <div className="admin-container"><p>Loading all users...</p></div>;

  return (
    <div className="admin-container">
      <div className="admin-card" style={{ maxWidth: '1200px' }}>
        <h2>All System Users ({users.length})</h2>
        
        {/* Button to return to the main dashboard */}
        <button 
            onClick={() => navigate('/admin')} 
            className="back-btn"
            >
            ← Back to Dashboard
            </button>
        
        <table className="admin-table">
          <thead>
            <tr>
              <th>Name / Company Name</th>
              <th>Email</th>
              <th>Role</th>
              <th>GUC ID</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u._id}>
                <td>{u.firstName} {u.lastName}  {u.vendorProfile?.companyName}</td>
                <td>{u.email}</td>
                <td>{u.role}</td>
                <td>{u.gucId ||'N/A'}</td>
                <td style={{ color: u.isBlocked ? 'red' : (u.role === 'pending' ? 'orange' : 'green'), fontWeight: 'bold' }}>
                  {u.isBlocked ? 'Blocked' : (u.role === 'pending' ? 'Pending' : 'Active')}
                </td>
                <td>
                  <button onClick={() => handleBlockUser(u._id)} className={`block-btn ${u.isBlocked ? 'unblock' : ''}`}>
                    {u.isBlocked ? 'Unblock' : 'Block'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}