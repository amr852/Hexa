import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import axios from "axios";
import "./ViewParticipants.css";

export default function ViewParticipants() {
  const { workshopId } = useParams();
  const navigate = useNavigate();
  const token = localStorage.getItem("token");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [data, setData] = useState(null);

  useEffect(() => {
    if (!workshopId) {
      setError("Workshop ID is missing.");
      setLoading(false);
      return;
    }

    if (!token) {
      navigate("/login");
      return;
    }

    const fetchData = async () => {
      try {
        setLoading(true);
        setError("");

        const res = await axios.get(
          `http://localhost:3000/api/professor/workshops/${workshopId}/participants`,
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );

        setData(res.data);
      } catch (err) {
        const status = err?.response?.status;
        const msg =
          err?.response?.data?.message ||
          "Failed to load workshop participants.";

        if (status === 403) setError(msg || "Access denied.");
        else if (status === 404) setError("Workshop not found.");
        else setError(msg);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [workshopId, token, navigate]);

  if (loading) {
    return (
      <div className="professor-page">
        <button
          className="back-btn"
          onClick={() => navigate("/professor/workshops")}
        >
          ← Back
        </button>
        <div className="vp-loading">Loading participants...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="professor-page">
        <button
          className="back-btn"
          onClick={() => navigate("/professor/workshops")}
        >
          ← Back
        </button>
        <div className="vp-error">{error}</div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="professor-page">
        <button
          className="back-btn"
          onClick={() => navigate("/professor/workshops")}
        >
          ← Back
        </button>
        <div className="vp-error">No data received from server.</div>
      </div>
    );
  }

  const {
    workshop,
    totalParticipants,
    spotsRemaining,
    participants,
  } = data;

  return (
    <div className="professor-page">
      {/* Same back button style & position as MyWorkshops */}
      <button
        className="back-btn"
        onClick={() => navigate("/professor/workshops")}
        aria-label="Back to My Workshops"
      >
        ← Back
      </button>

      {/* Same title style */}
      <h2 className="title">Participants – {workshop?.title}</h2>

      <p className="vp-caption">
        Capacity: <strong>{workshop?.capacity ?? "Not set"}</strong>{" "}
        | Registered: <strong>{totalParticipants}</strong>{" "}
        | Spots remaining: <strong>{spotsRemaining ?? "N/A"}</strong>
      </p>

      <div className="vp-table-wrapper">
        <table className="vp-table">
          <thead>
            <tr>
              <th>#</th>
              <th>Name</th>
              <th>GUC ID</th>
              <th>Email</th>
              <th>Role</th>
              <th>Phone</th>
              <th>Status</th>
              <th>Registered At</th>
            </tr>
          </thead>
          <tbody>
            {participants && participants.length > 0 ? (
              participants.map((p, index) => (
                <tr key={p.registrationId || `${p.email}-${index}`}>
                  <td>{index + 1}</td>
                  <td>{p.name || "-"}</td>
                  <td>{p.gucId || "-"}</td>
                  <td>{p.email || "-"}</td>
                  <td>{p.role || "-"}</td>
                  <td>{p.phone || "-"}</td>
                  <td>
                    <span className="vp-status">
                      {p.status || "-"}
                    </span>
                  </td>
                  <td>
                    {p.registeredAt
                      ? new Date(p.registeredAt).toLocaleString()
                      : "-"}
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="8" className="vp-no-data">
                  No participants yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
