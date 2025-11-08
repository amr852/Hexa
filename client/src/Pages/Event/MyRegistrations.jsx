import React, { useEffect, useState, useCallback } from "react";
import axios from "axios";
import { toast } from 'react-toastify';
import { useNavigate } from "react-router-dom";
import Header from "../../components/Header";
import "./MyRegistrations.css";

const MyRegistrations = () => {
  const [registrations, setRegistrations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const navigate = useNavigate();
  const token = localStorage.getItem("token");

  const fetchRegistrations = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await axios.get("http://localhost:3000/api/users/events/my-registrations", {
        headers: { Authorization: `Bearer ${token}` },
      });
      // The backend might return the data in `res.data.registrations` or `res.data.data`.
      // This handles both cases to make the component more robust.
      const registrationsData = res.data.registrations || res.data.data || [];
      setRegistrations(registrationsData);

    } catch (err) {
      console.error("Error fetching registrations:", err);
      setError("Failed to fetch your registered events. Please try again later.");
      setRegistrations([]);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (!token) {
      navigate("/login");
      return;
    }
    fetchRegistrations();
  }, [fetchRegistrations, token, navigate]);

  const formatStatus = (status) => {
    if (!status) return 'Unknown';
    return status.charAt(0).toUpperCase() + status.slice(1);
  };

  const getEventStatus = (startDate, endDate) => {
    const now = new Date();
    const start = new Date(startDate);
    const end = new Date(endDate);

    if (now > end) return 'Passed';
    if (now < start) return 'Upcoming';
    return 'Ongoing';
  };

  const handleUnregister = async (registrationId) => {
    if (window.confirm("Are you sure you want to unregister from this event?")) {
      try {
        const res = await axios.delete(`http://localhost:3000/api/users/events/unregister/${registrationId}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        toast.success(res.data.message || "Unregistered successfully.");
        fetchRegistrations(); // Refresh the list
        // Dispatch a custom event to notify the header to update the balance
        window.dispatchEvent(new CustomEvent('walletUpdate'));
      } catch (error) {
        console.error("Unregistration failed:", error);
        toast.error(
          error.response?.data?.message || "Failed to unregister. Please try again."
        );
      }
    }
  };


  return (
    <div className="my-registrations-page">
      <Header />
      <div className="my-registrations-content">
        <button 
          className="registrations-back-btn" 
          onClick={() => navigate(-1)}
          aria-label="Go back"
        >
          ← Back
        </button>

        <h1 className="my-registrations-title">My Registered Events</h1>

        {loading && <div className="registrations-loading">Loading your events...</div>}
        {error && <div className="registrations-error">{error}</div>}

        {!loading && !error && (
          <table className="registrations-table">
            <thead>
              <tr>
                <th>Event Title</th>
                <th>Type</th>
                <th>Start Date</th>
                <th>Event Status</th>
                <th>Registration Status</th>
              </tr>
            </thead>
            <tbody>
              {registrations.length > 0 ? (
                registrations.map((reg) => (
                  <tr key={reg._id}>
                    <td>{reg.event?.title || 'N/A'}</td>
                    <td>{formatStatus(reg.event?.type)}</td>
                    <td>{reg.event ? new Date(reg.event.startDate).toLocaleString() : 'N/A'}</td>
                    <td>
                      <span className={`event-status-badge ${getEventStatus(reg.event?.startDate, reg.event?.endDate).toLowerCase()}`}>
                        {getEventStatus(reg.event?.startDate, reg.event?.endDate)}
                      </span>
                    </td>
                    <td>
                      <span className={`registration-status-badge status-${reg.status}`}>
                        {formatStatus(reg.status)}
                      </span>
                    </td>
                    <td>
                      <button className="registrations-unregister-btn" onClick={() => handleUnregister(reg._id)}>
                        Unregister
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="5" className="no-registrations">You have not registered for any events yet.</td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

export default MyRegistrations;