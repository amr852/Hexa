import React, { useEffect, useState, useCallback } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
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
    if (!status) return "Unknown";
    return status.charAt(0).toUpperCase() + status.slice(1);
  };

  const getEventStatus = (startDate, endDate) => {
    const now = new Date();
    const start = new Date(startDate);
    const end = new Date(endDate);
    if (now > end) return "Passed";
    if (now < start) return "Upcoming";
    return "Ongoing";
  };

  return (
    <div className="myregistrationsdark-container">
      <div className="myregistrationsdark-card">
        <button
          className="myregistrationsdark-backbtn"
          onClick={() => navigate(-1)}
        >
          ← Back
        </button>

        <h2 className="myregistrationsdark-title">My Registered Events</h2>

        {loading && <p className="myregistrationsdark-loading">Loading your events...</p>}
        {error && <p className="myregistrationsdark-error">{error}</p>}

        {!loading && !error && (
          <div className="myregistrationsdark-tablewrapper">
            <table className="myregistrationsdark-table">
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
                      <td>{reg.event?.title || "N/A"}</td>
                      <td>{formatStatus(reg.event?.type)}</td>
                      <td>
                        {reg.event
                          ? new Date(reg.event.startDate).toLocaleString()
                          : "N/A"}
                      </td>
                      <td>
                        <span
                          className={`myregistrationsdark-eventstatus ${getEventStatus(
                            reg.event?.startDate,
                            reg.event?.endDate
                          ).toLowerCase()}`}
                        >
                          {getEventStatus(reg.event?.startDate, reg.event?.endDate)}
                        </span>
                      </td>
                      <td>
                        <span
                          className={`myregistrationsdark-regstatus status-${reg.status}`}
                        >
                          {formatStatus(reg.status)}
                        </span>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="5" className="myregistrationsdark-empty">
                      You have not registered for any events yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default MyRegistrations;
