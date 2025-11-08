import React, { useState, useEffect, useCallback } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import "./ManageVendorApplications.css";

const ManageVendorApplications = () => {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const navigate = useNavigate();
  const token = localStorage.getItem("token");

  const fetchPendingApplications = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await axios.get(
        "http://localhost:3000/api/events-office/vendor-applications",
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const pending = (res.data.applications || []).filter(
        (app) => app.status === "pending"
      );
      setApplications(pending);
    } catch (err) {
      console.error("Error fetching vendor applications:", err);
      setError("Failed to fetch vendor applications. Please try again.");
      toast.error("Failed to fetch vendor applications.");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchPendingApplications();
  }, [fetchPendingApplications]);

  const handleAction = async (action, appId) => {
    const headers = { Authorization: `Bearer ${token}` };
    const url = `http://localhost:3000/api/events-office/vendor-applications/${appId}/${action}`;
    let data = {};
    let successMessage = "";

    if (action === "accept") {
      if (!window.confirm("Are you sure you want to accept this application?")) return;
      successMessage = "Application accepted successfully!";
    } else if (action === "reject") {
      const reason = window.prompt("Please provide a reason for rejecting this application:");
      if (!reason) {
        toast.warn("A reason is required to reject an application.");
        return;
      }
      data = { rejectionReason: reason };
      successMessage = "Application rejected successfully!";
    } else return;

    try {
      await axios.put(url, data, { headers });
      toast.success(successMessage);
      fetchPendingApplications();
    } catch (err) {
      console.error(`Error performing action ${action}:`, err);
      toast.error(err.response?.data?.message || `Failed to ${action} application.`);
    }
  };

  if (loading) return <div className="managevendor-container">Loading...</div>;
  if (error) return <div className="managevendor-container managevendor-error">{error}</div>;

  return (
    <div className="managevendor-container">
      <button className="managevendor-backbtn" onClick={() => navigate(-1)}>
        ← Back
      </button>

      <h1 className="managevendor-title">Manage Vendor Applications</h1>
      <p className="managevendor-subtitle">
        Review, approve, or reject applications from vendors for bazaars and booths.
      </p>

      {applications.length === 0 ? (
        <div className="managevendor-empty">
          <h3>No pending vendor applications at the moment.</h3>
        </div>
      ) : (
        <table className="managevendor-table">
          <thead>
            <tr>
              <th>Vendor</th>
              <th>Type</th>
              <th>Event / Location</th>
              <th>Booth Size</th>
              <th>Duration</th>
              <th>Attendees</th>
              <th>Applied On</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {applications.map((app) => (
              <tr key={app._id}>
                <td>
                  {app.vendor?.vendorProfile?.companyName ||
                    `${app.vendor?.firstName} ${app.vendor?.lastName}`}
                </td>
                <td>{app.applicationType}</td>
                <td>
                  {app.applicationType === "bazaar" ? app.bazaar?.title : app.location}
                </td>
                <td>{app.boothSize}</td>
                <td>
                  {app.applicationType === "booth" ? `${app.duration} week(s)` : "N/A"}
                </td>
                <td>
                  <details>
                    <summary>{app.attendees.length} attendee(s)</summary>
                    <ul>
                      {app.attendees.map((a, i) => (
                        <li key={i}>
                          {a.name} ({a.email})
                        </li>
                      ))}
                    </ul>
                  </details>
                </td>
                <td>{new Date(app.appliedAt).toLocaleDateString()}</td>
                <td className="managevendor-actions">
                  <button
                    className="managevendor-approve"
                    onClick={() => handleAction("accept", app._id)}
                  >
                    Accept
                  </button>
                  <button
                    className="managevendor-reject"
                    onClick={() => handleAction("reject", app._id)}
                  >
                    Reject
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
};

export default ManageVendorApplications;
