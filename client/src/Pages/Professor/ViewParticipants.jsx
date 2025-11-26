import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { createPortal } from "react-dom";
import axios from "axios";
import { ArrowLeft, User, EnvelopeSimple, IdentificationCard, Clock, Users, X } from "phosphor-react";
import "./ViewParticipants.css";

export default function ViewParticipants() {
  const { workshopId } = useParams();
  const navigate = useNavigate();
  const token = localStorage.getItem("token");
  useEffect(() => {
    document.body.classList.add("hexa-professor-scope");
    return () => {
      document.body.classList.remove("hexa-professor-scope");
    };
  }, []);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [data, setData] = useState(null);
  const [selectedParticipant, setSelectedParticipant] = useState(null);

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

  // Lock body scroll when modal is open
  useEffect(() => {
    if (selectedParticipant) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "auto";
    }
    return () => {
      document.body.style.overflow = "auto";
    };
  }, [selectedParticipant]);

  if (loading) {
    return (
      <div className="vp-root">
        <button
          className="vp-back-btn"
          onClick={() => navigate("/professor/workshops")}
        >
          <ArrowLeft size={18} weight="bold" />
          <span>Back</span>
        </button>
        <div className="vp-loading-state">Loading participants...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="vp-root">
        <button
          className="vp-back-btn"
          onClick={() => navigate("/professor/workshops")}
        >
          <ArrowLeft size={18} weight="bold" />
          <span>Back</span>
        </button>
        <div className="vp-error-state">{error}</div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="vp-root">
        <button
          className="vp-back-btn"
          onClick={() => navigate("/professor/workshops")}
        >
          <ArrowLeft size={18} weight="bold" />
          <span>Back</span>
        </button>
        <div className="vp-error-state">No data received from server.</div>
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
    <div className="vp-root">
      <button
        className="vp-back-btn"
        onClick={() => navigate("/professor/workshops")}
        aria-label="Back to My Workshops"
      >
        <ArrowLeft size={18} weight="bold" />
        <span>Back</span>
      </button>

      <div className="vp-header">
        <h1 className="vp-title">Workshop Participants</h1>
        <p className="vp-subtitle">{workshop?.title}</p>
      </div>

      <div className="vp-stats-bar">
        <div className="vp-stat-item">
          <Users size={20} weight="duotone" />
          <span className="vp-stat-label">Capacity:</span>
          <strong className="vp-stat-value">{workshop?.capacity ?? "Not set"}</strong>
        </div>
        <div className="vp-stat-item">
          <Users size={20} weight="duotone" />
          <span className="vp-stat-label">Registered:</span>
          <strong className="vp-stat-value">{totalParticipants}</strong>
        </div>
        <div className="vp-stat-item">
          <Users size={20} weight="duotone" />
          <span className="vp-stat-label">Spots Remaining:</span>
          <strong className="vp-stat-value">{spotsRemaining ?? "N/A"}</strong>
        </div>
      </div>

      <div className="vp-cards-grid">
        {participants && participants.length > 0 ? (
          participants.map((p, index) => (
            <div 
              key={p.registrationId || `${p.email}-${index}`}
              className="vp-card"
              onClick={() => setSelectedParticipant({ ...p, index: index + 1 })}
            >
              <div className="vp-card-header">
                <div className="vp-avatar">
                  <User size={24} weight="duotone" />
                </div>
                <div className="vp-card-number">#{index + 1}</div>
              </div>

              <div className="vp-card-body">
                <h3 className="vp-card-name">{p.name || "-"}</h3>
                
                <div className="vp-card-info">
                  <IdentificationCard size={16} weight="duotone" />
                  <span>{p.gucId || "N/A"}</span>
                </div>

                <div className="vp-card-info">
                  <EnvelopeSimple size={16} weight="duotone" />
                  <span className="vp-email">{p.email || "N/A"}</span>
                </div>

                <div className="vp-card-info">
                  <Clock size={16} weight="duotone" />
                  <span>
                    {p.registeredAt
                      ? new Date(p.registeredAt).toLocaleDateString()
                      : "N/A"}
                  </span>
                </div>
              </div>

              <div className="vp-card-footer">
                <div className="vp-role-badge">
                  {p.role || "N/A"}
                </div>
                <div className="vp-status-badge">
                  {p.status || "N/A"}
                </div>
              </div>
            </div>
          ))
        ) : (
          <div className="vp-empty-state">
            <Users size={48} weight="duotone" />
            <p>No participants yet.</p>
          </div>
        )}
      </div>

      {/* Participant Detail Modal */}
      {selectedParticipant && createPortal(
        <div className="vp-modal-overlay" onClick={() => setSelectedParticipant(null)}>
          <div className="vp-modal" onClick={(e) => e.stopPropagation()}>
            <div className="vp-modal-header">
              <h3 className="vp-modal-title">Participant Details</h3>
              <button
                className="vp-modal-close-btn"
                onClick={() => setSelectedParticipant(null)}
                aria-label="Close details"
              >
                <X size={24} weight="bold" />
              </button>
            </div>
            
            <div className="vp-modal-body">
              <div className="vp-modal-avatar-section">
                <div className="vp-modal-avatar">
                  <User size={48} weight="duotone" />
                </div>
                <div className="vp-modal-number">#{selectedParticipant.index}</div>
              </div>

              <div className="vp-modal-detail">
                <span className="vp-modal-label">Full Name:</span>
                <span className="vp-modal-value">{selectedParticipant.name || "N/A"}</span>
              </div>

              <div className="vp-modal-detail">
                <span className="vp-modal-label">GUC ID:</span>
                <span className="vp-modal-value">{selectedParticipant.gucId || "N/A"}</span>
              </div>

              <div className="vp-modal-detail">
                <span className="vp-modal-label">Email:</span>
                <span className="vp-modal-value">{selectedParticipant.email || "N/A"}</span>
              </div>

              <div className="vp-modal-detail">
                <span className="vp-modal-label">Role:</span>
                <span className="vp-modal-value">
                  <span className="vp-modal-role-badge">
                    {selectedParticipant.role || "N/A"}
                  </span>
                </span>
              </div>

              <div className="vp-modal-detail">
                <span className="vp-modal-label">Status:</span>
                <span className="vp-modal-value">
                  <span className="vp-modal-status-badge">
                    {selectedParticipant.status || "N/A"}
                  </span>
                </span>
              </div>

              <div className="vp-modal-detail">
                <span className="vp-modal-label">Registered At:</span>
                <span className="vp-modal-value">
                  {selectedParticipant.registeredAt
                    ? new Date(selectedParticipant.registeredAt).toLocaleString()
                    : "N/A"}
                </span>
              </div>

              {selectedParticipant.registrationId && (
                <div className="vp-modal-detail">
                  <span className="vp-modal-label">Registration ID:</span>
                  <span className="vp-modal-value vp-modal-id">
                    {selectedParticipant.registrationId}
                  </span>
                </div>
              )}
            </div>

            <div className="vp-modal-footer">
              <button 
                className="vp-modal-close-footer-btn" 
                onClick={() => setSelectedParticipant(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}