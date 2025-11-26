import React, { useEffect, useState, useCallback } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";

import { toast } from "react-toastify";
import {
  ArrowLeft,
  Plus,
  PencilSimple,
  Trash,
  Users,
  MapPin,
  Calendar,
  Clock,
  List,        // for sidebar toggle button
  Activity,
  Storefront,
  Handshake,
} from "phosphor-react";

import "./MyWorkshops.css";
import Sidebar from "../../components/Sidebar"; // same as ProfessorDashboard

export default function MyWorkshops() {
  const [workshops, setWorkshops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showSidebar, setShowSidebar] = useState(false); // sidebar state
  const navigate = useNavigate();
  const token = localStorage.getItem("token");
    useEffect(() => {
    document.body.classList.add("hexa-professor-scope");
    return () => {
      document.body.classList.remove("hexa-professor-scope");
    };
  }, []);

  // same menu config pattern as ProfessorDashboard
  const professorMenuConfig = [
    { label: "Dashboard", icon: Calendar, path: "/professor/dashboard" },
    { type: "divider" },
    { label: "Manage Workshops", icon: Calendar, path: "/professor/workshops" },
    { label: "View Events", icon: Calendar, path: "/events" },
    { label: "Registered Events", icon: Calendar, path: "/my-registrations" },
    { label: "Gym Schedule", icon: Activity, path: "/gymsessions" },
    { type: "divider" },
    { label: "Vendor Polls", icon: Storefront, path: "/polls", muted: true },
    { label: "My Favorites", icon: Activity, path: "/my-favorites", muted: true },
    { label: "Loyalty Partners", icon: Handshake, path: "/loyalty-program/partners", muted: true },
  ];

  const fetchWorkshops = useCallback(async () => {
    setLoading(true);
    try {
      const res = await axios.get(
        "http://localhost:3000/api/professor/workshops/my",
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      let fetchedData = [];
      if (Array.isArray(res.data)) fetchedData = res.data;
      else if (Array.isArray(res.data.workshops)) fetchedData = res.data.workshops;
      else if (Array.isArray(res.data.data)) fetchedData = res.data.data;

      setWorkshops(fetchedData);
    } catch (err) {
      console.error("Error fetching workshops:", err);
      setWorkshops([]);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (!token) {
      navigate("/login");
      return;
    }
    fetchWorkshops();
  }, [fetchWorkshops, navigate, token]);

  const handleDelete = (workshopId) => {
    const toastId = toast(
      ({ closeToast }) => (
        <div style={{ color: "#e6f1ff" }}>
          <p style={{ marginBottom: "10px" }}>
            Are you sure you want to delete this workshop?
          </p>
          <div
            style={{
              display: "flex",
              gap: "10px",
              justifyContent: "center",
            }}
          >
            <button
              style={{
                backgroundColor: "#ef4444",
                color: "#fff",
                border: "none",
                padding: "6px 12px",
                borderRadius: "6px",
                fontWeight: "600",
                cursor: "pointer",
              }}
              onClick={async () => {
                try {
                  toast.update(toastId, {
                    render: "Deleting workshop...",
                    type: "info",
                    autoClose: false,
                    closeButton: false,
                  });

                  await axios.delete(
                    `http://localhost:3000/api/professor/workshops/${workshopId}`,
                    {
                      headers: { Authorization: `Bearer ${token}` },
                    }
                  );

                  toast.update(toastId, {
                    render: "Workshop deleted successfully!",
                    type: "success",
                    autoClose: 2000,
                    closeButton: true,
                    isLoading: false,
                  });

                  fetchWorkshops();
                } catch (err) {
                  toast.update(toastId, {
                    render:
                      err.response?.data?.message ||
                      "Failed to delete workshop.",
                    type: "error",
                    autoClose: 3000,
                    closeButton: true,
                    isLoading: false,
                  });
                }
              }}
            >
              Yes
            </button>
            <button
              style={{
                backgroundColor: "#6c757d",
                color: "#fff",
                border: "none",
                padding: "6px 12px",
                borderRadius: "6px",
                fontWeight: "600",
                cursor: "pointer",
              }}
              onClick={closeToast}
            >
              No
            </button>
          </div>
        </div>
      ),
      {
        autoClose: false,
        closeOnClick: false,
        draggable: false,
        position: "top-center",
        style: {
          background: "#112240",
          border: "1px solid #64ffda",
          borderRadius: "10px",
        },
      }
    );
  };

  const formatStatus = (status) => {
    if (!status) return "Pending";
    if (status === "change-requested") return "Changes Requested";
    return status.charAt(0).toUpperCase() + status.slice(1);
  };

  const getStatusClass = (status) => {
    if (!status) return "pending";
    if (status === "change-requested") return "change-requested";
    return status;
  };

  // loading fallback
  if (loading) {<main className="pd-main"></main>
    return (
      <div className="mw-root">
        <p className="mw-loading-state">Loading workshops...</p>
      </div>
    );
  }

  return (
    <div className="mw-root">
    
      <Sidebar
        isOpen={showSidebar}
        onClose={() => setShowSidebar(false)}
        role="Professor"
        menuConfig={professorMenuConfig}
      />

   
      <header className="pd-topbar">
        <button
          className="pd-iconbtn"
          onClick={() => setShowSidebar(true)}
          aria-label="Open menu"
        >
          <List size={22} weight="bold" />
        </button>

        <h2
          style={{
            color: "#e6f1ff",
            fontSize: "1rem",
            margin: 0,
            fontWeight: 600,
          }}
        >
          My Workshops
        </h2>

        {/* Right side filler (you can add profile / notifications later if you want) */}
        <div style={{ width: 40 }} />
      </header>

      {/* Main page content inside pd-main to match layout */}
      <main className="pd-main">
        {/* Top bar with back + create buttons (your old mw-top-bar content) */}
       <div className="mw-top-bar">
  <button
    className="mw-back-btn"
    onClick={() => navigate("/professor/dashboard")}
    aria-label="Go back"
  >
    <ArrowLeft size={18} weight="bold" />
    <span>Back</span>
  </button>
</div>

{/* Header with centered title + create button */}
<div className="mw-header">
  <h1 className="mw-title">My Workshops</h1>
  <p className="mw-subtitle">Manage and track your workshops</p>

  <button
    className="mw-create-btn mw-create-center"
    onClick={() => navigate("/professor/workshops/new")}
  >
    <Plus size={20} weight="bold" />
    <span>Create New Workshop</span>
  </button>
</div>
        {/* Cards */}
        <div className="mw-cards-grid">
          {workshops.length > 0 ? (
            workshops.map((w) => (
              <div key={w._id} className="mw-card">
                {/* Status Badge */}
                <div
                  className={`mw-status-badge mw-status-${getStatusClass(
                    w.status
                  )}`}
                >
                  {formatStatus(w.status)}
                </div>

                {/* Card Body */}
                <div className="mw-card-body">
                  <h3 className="mw-card-title">{w.title}</h3>

                  <div className="mw-card-info">
                    <MapPin size={16} weight="duotone" />
                    <span>
                      {w.location?.campus} - {w.location?.room}
                    </span>
                  </div>

                  <div className="mw-card-info">
                    <Calendar size={16} weight="duotone" />
                    <span>
                      {w.startDate
                        ? new Date(w.startDate).toLocaleDateString()
                        : "TBA"}
                    </span>
                  </div>

                  <div className="mw-card-info">
                    <Clock size={16} weight="duotone" />
                    <span>
                      {w.startDate &&
                        new Date(w.startDate).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}{" "}
                      -{" "}
                      {w.endDate &&
                        new Date(w.endDate).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                    </span>
                  </div>

                  <div className="mw-card-info">
                    <Users size={16} weight="duotone" />
                    <span>Capacity: {w.capacity}</span>
                  </div>
                </div>

                {/* Card Actions */}
                <div className="mw-card-actions">
                  <button
                    className="mw-action-btn mw-edit-btn"
                    onClick={() =>
                      navigate(`/professor/workshops/edit/${w._id}`)
                    }
                    disabled={
                      w.status === "approved" || w.status === "rejected"
                    }
                    title="Edit Workshop"
                  >
                    <PencilSimple size={18} weight="bold" />
                    <span>Edit</span>
                  </button>

                  <button
                    className="mw-action-btn mw-delete-btn"
                    onClick={() => handleDelete(w._id)}
                    disabled={w.status === "approved"}
                    title="Delete Workshop"
                  >
                    <Trash size={18} weight="bold" />
                    <span>Delete</span>
                  </button>

                  <button
                    className="mw-action-btn mw-participants-btn"
                    onClick={() =>
                      navigate(`/professor/workshops/${w._id}/participants`)
                    }
                    disabled={w.status !== "approved"}
                    title="View Participants"
                  >
                    <Users size={18} weight="bold" />
                    <span>Participants</span>
                  </button>
                </div>
              </div>
            ))
          ) : (
            <div className="mw-empty-state">
              <Users size={48} weight="duotone" />
              <p>No workshops found.</p>
              <button
                className="mw-create-empty-btn"
                onClick={() => navigate("/professor/workshops/new")}
              >
                <Plus size={20} weight="bold" />
                <span>Create Your First Workshop</span>
              </button>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
