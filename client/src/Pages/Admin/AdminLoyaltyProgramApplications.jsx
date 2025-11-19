import React, { useCallback, useEffect, useMemo, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import "../Event/LoyaltyProgramApplications.css";

const STATUS_FILTERS = [
  { value: "pending", label: "Pending" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
  { value: "cancelled", label: "Cancelled" },
];

const AdminLoyaltyProgramApplications = () => {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedStatuses, setSelectedStatuses] = useState(["pending"]);
  const navigate = useNavigate();
  const token = localStorage.getItem("token");

  const headers = useMemo(
    () => ({
      Authorization: `Bearer ${token}`,
    }),
    [token]
  );

  const buildStatusQuery = () => {
    if (!selectedStatuses.length) return "";
    return `?status=${selectedStatuses.join(",")}`;
  };

  const fetchApplications = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const query = buildStatusQuery();
      const res = await axios.get(
        `http://localhost:3000/api/admin/loyalty-program/applications${query}`,
        { headers }
      );
      setApplications(res.data.applications || []);
    } catch (err) {
      console.error("Error fetching loyalty program applications:", err);
      setError("Failed to fetch loyalty program applications. Please try again.");
      toast.error(err.response?.data?.message || "Failed to fetch loyalty applications.");
    } finally {
      setLoading(false);
    }
  }, [headers, selectedStatuses]);

  useEffect(() => {
    fetchApplications();
  }, [fetchApplications]);

  const handleStatusToggle = (status) => {
    setSelectedStatuses((prev) => {
      if (prev.includes(status)) {
        const next = prev.filter((s) => s !== status);
        return next.length ? next : ["pending"];
      }
      return [...prev, status];
    });
  };

  const handleDecision = async (decision, application) => {
    if (application.status !== "pending") {
      toast.warn("Only pending applications can be reviewed.");
      return;
    }

    if (decision === "approve" && !window.confirm("Approve this loyalty partner?")) {
      return;
    }

    let payload = { decision };
    if (decision === "reject") {
      const reason = window.prompt("Please provide the rejection reason:");
      if (!reason || !reason.trim()) {
        toast.warn("Rejection reason is required.");
        return;
      }
      payload = { decision: "reject", rejectionReason: reason.trim() };
    }

    try {
      await axios.put(
        `http://localhost:3000/api/admin/loyalty-program/applications/${application._id}/review`,
        payload,
        { headers }
      );
      toast.success(
        decision === "approve"
          ? "Application approved and broadcast sent!"
          : "Application rejected."
      );
      fetchApplications();
    } catch (err) {
      console.error(`Error trying to ${decision} loyalty application:`, err);
      toast.error(err.response?.data?.message || `Failed to ${decision} application.`);
    }
  };

  if (loading) {
    return <div className="loyalty-apps-container">Loading...</div>;
  }

  if (error) {
    return <div className="loyalty-apps-container error">{error}</div>;
  }

  return (
    <div className="loyalty-apps-container">
      <button className="back-btn" onClick={() => navigate("/admin")}>
        ← Back to Admin Dashboard
      </button>
      <h1>GUC Loyalty Program Applications</h1>
      <p>
        Review loyalty program applications submitted by vendors. Approving an application will
        notify all Students, Staff, TAs, and Professors about the newly added partner.
      </p>

      <div className="status-filters">
        {STATUS_FILTERS.map((status) => (
          <label key={status.value}>
            <input
              type="checkbox"
              checked={selectedStatuses.includes(status.value)}
              onChange={() => handleStatusToggle(status.value)}
            />
            {status.label}
          </label>
        ))}
      </div>

      {applications.length === 0 ? (
        <div className="no-requests">
          <h3>No applications match the selected filters.</h3>
        </div>
      ) : (
        <table className="loyalty-apps-table">
          <thead>
            <tr>
              <th>Vendor</th>
              <th>Discount</th>
              <th>Promo Code</th>
              <th>Status</th>
              <th>Applied On</th>
              <th>Reviewed By</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {applications.map((app) => (
              <tr key={app._id}>
                <td>{app.vendor?.vendorProfile?.companyName || `${app.vendor?.firstName || ""} ${app.vendor?.lastName || ""}`.trim()}</td>
                <td>{app.discountRate}%</td>
                <td>
                  <span className="promo-pill">{app.promoCode}</span>
                </td>
                <td>
                  <span className={`status-badge ${app.status}`}>
                    {app.status.charAt(0).toUpperCase() + app.status.slice(1)}
                  </span>
                </td>
                <td>{new Date(app.appliedAt).toLocaleString()}</td>
                <td>
                  {app.reviewedBy
                    ? `${app.reviewedBy.firstName || ""} ${app.reviewedBy.lastName || ""}`.trim() ||
                      app.reviewedBy.email
                    : "-"}
                </td>
                <td className="action-buttons">
                  <button
                    className="approve"
                    disabled={app.status !== "pending"}
                    onClick={() => handleDecision("approve", app)}
                  >
                    Approve
                  </button>
                  <button
                    className="reject"
                    disabled={app.status !== "pending"}
                    onClick={() => handleDecision("reject", app)}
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

export default AdminLoyaltyProgramApplications;

