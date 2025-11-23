import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import Header from "../../components/Header";
import "./vendor-dashboard.css";



function VendorDashboard() {
  const [tab, setTab] = useState("applyBazaar");
  const [bazaars, setBazaars] = useState([]);
  const [booths, setBooths] = useState([]);
  const [accepted, setAccepted] = useState([]);
  const [uploads, setUploads] = useState([]);
  const [requests, setRequests] = useState([]);
  const [attendeeGroups, setAttendeeGroups] = useState([]);
  const [selectedApplication, setSelectedApplication] = useState(null);
  const [editingAttendees, setEditingAttendees] = useState([]);
  const [cancellingId, setCancellingId] = useState(null);
  const [loyaltyProgramStatus, setLoyaltyProgramStatus] = useState(null);
  const [cancellingLoyaltyProgram, setCancellingLoyaltyProgram] = useState(false);
  const [bazaarForm, setBazaarForm] = useState({
    payingId: null,
    bazaarId: "",
    attendees: [{ name: "", email: "" }],
    boothSize: "",
  });
  const [boothForm, setBoothForm] = useState({
    location: "",
    attendees: [{ name: "", email: "" }],
    duration: "",
    boothSize: "",
  });
  const [loyaltyProgramForm, setLoyaltyProgramForm] = useState({
    discountRate: "",
    promoCode: "",
    termsAndConditions: "",
  });

  const navigate = useNavigate();

  

  // -------------------------------
  // Fetch helpers
  // -------------------------------
  const fetchBazaars = async () => {
    try {
      const token = localStorage.getItem("token");
      const headers = { "Content-Type": "application/json" };
      if (token) headers["Authorization"] = `Bearer ${token}`;
      const response = await fetch("/api/vendor/bazaars", { headers });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Failed to fetch bazaars");
      setBazaars(data.bazaars || []);
    } catch {
      setBazaars([]);
    }
  };

  const fetchRequests = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch("/api/vendor/requests", {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Failed to fetch requests");
      setRequests(data.applications || []);
    } catch (err) {
      console.error("Error fetching requests:", err.message);
      setRequests([]);
    }
  };

  const fetchAccepted = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch("/api/vendor/accepted", {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Failed to fetch accepted participations");
      setAccepted(data.participations || []);
    } catch (err) {
      console.error("Error fetching accepted participations:", err.message);
      setAccepted([]);
    }
  };

  const fetchUploads = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch("/api/vendor/uploads", {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Failed to fetch uploads");
      setUploads(data.documents || []);
    } catch (err) {
      console.error("Error fetching uploads:", err.message);
      setUploads([]);
    }
  };

  const fetchLoyaltyProgramStatus = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch("/api/vendor/loyalty-program-status", {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Failed to fetch loyalty program status");
      setLoyaltyProgramStatus(data.hasApplication ? data.application : null);
    } catch (err) {
      console.error("Error fetching loyalty program status:", err.message);
      setLoyaltyProgramStatus(null);
    }
  };

  const fetchAttendeeIds = async () => {
  try {
    const token = localStorage.getItem("token");
    const response = await fetch("/api/vendor/applications/attendee-ids", {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });

    const data = await response.json();
    if (!response.ok) throw new Error(data.message || "Failed to fetch attendee IDs");

    setAttendeeGroups(data.applications || []);
  } catch (err) {
    console.error("Error fetching attendee IDs:", err.message);
    setAttendeeGroups([]);
  }
};

  

  useEffect(() => {
    fetchBazaars();
    fetchRequests();
    fetchAccepted();
    fetchUploads();
    fetchAttendeeIds();
    fetchLoyaltyProgramStatus();
    setBooths([]);
  }, []);

  // -------------------------------
  // Form helpers
  // -------------------------------
  const handleAttendeeChange = (form, setForm, idx, field, value) => {
    const attendees = [...form.attendees];
    attendees[idx][field] = value;
    setForm({ ...form, attendees });
  };

  const addAttendee = (form, setForm) => {
    if (form.attendees.length < 5)
      setForm({ ...form, attendees: [...form.attendees, { name: "", email: "" }] });
  };

  const removeAttendee = (form, setForm, idx) => {
    const attendees = form.attendees.filter((_, i) => i !== idx);
    setForm({ ...form, attendees });
  };

  // -------------------------------
  // Submit Handlers
  // -------------------------------
  const handleBazaarSubmit = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem("token");
      const response = await fetch("/api/vendor/apply-bazaar", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(bazaarForm),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Failed to submit bazaar application");

      toast.success(data.message || "Bazaar application submitted!");
      setBazaarForm({
        bazaarId: "",
        attendees: [{ name: "", email: "" }],
        boothSize: "",
      });

      await fetchRequests(); // ✅ refresh requests instantly
      setTab("viewRequests"); // ✅ switch to My Requests tab
    } catch (err) {
      toast.error(err.message || "Submission failed");
    }
  };

  const handleBoothSubmit = async (e) => {
    e.preventDefault();
    
    if (!boothForm.location) {
      toast.warn("Please select a booth location from the map.");
      return;
    }
    
    try {
      const token = localStorage.getItem("token");
      const response = await fetch("/api/vendor/apply-booth", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(boothForm),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Failed to submit booth application");

      toast.success(data.message || "Booth application submitted!");
      setBoothForm({
        location: "",
        attendees: [{ name: "", email: "" }],
        duration: "",
        boothSize: "",
      });

      await fetchRequests(); // ✅ refresh requests instantly
      setTab("viewRequests"); // ✅ switch to My Requests tab
    } catch (err) {
      toast.error(err.message || "Submission failed");
    }
  };

  const handleCancelRequest = async (applicationId) => {
    if (!window.confirm("Are you sure you want to cancel this participation request?")) {
      return;
    }

    try {
      setCancellingId(applicationId);
      const token = localStorage.getItem("token");
      const response = await fetch(`/api/vendor/cancel-request/${applicationId}`, {
        method: "DELETE",
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Failed to cancel request");

      toast.success(data.message || "Participation request cancelled successfully");
      await fetchRequests(); // Refresh requests
    } catch (err) {
      toast.error(err.message || "Failed to cancel request");
    } finally {
      setCancellingId(null);
    }
  };

  const handleLoyaltyProgramSubmit = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem("token");
      const response = await fetch("/api/vendor/apply-loyalty-program", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(loyaltyProgramForm),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Failed to submit loyalty program application");

      toast.success(data.message || "Loyalty program application submitted successfully!");
      setLoyaltyProgramForm({
        discountRate: "",
        promoCode: "",
        termsAndConditions: "",
      });

      await fetchLoyaltyProgramStatus(); // Refresh status
    } catch (err) {
      toast.error(err.message || "Submission failed");
    }
  };

  const handleCancelLoyaltyProgram = async () => {
    if (!window.confirm("Are you sure you want to cancel your participation in the GUC Loyalty Program? This action cannot be undone.")) {
      return;
    }

    try {
      setCancellingLoyaltyProgram(true);
      const token = localStorage.getItem("token");
      const response = await fetch("/api/vendor/cancel-loyalty-program", {
        method: "DELETE",
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Failed to cancel loyalty program participation");

      toast.success(data.message || "Loyalty program participation cancelled successfully");
      await fetchLoyaltyProgramStatus(); // Refresh status
    } catch (err) {
      toast.error(err.message || "Failed to cancel loyalty program participation");
    } finally {
      setCancellingLoyaltyProgram(false);
    }
  };

  const handlePayWithWallet = async (applicationId, fee) => {
    if (!window.confirm(`Confirm payment of ${fee} EGP from your wallet?`)) {
      return;
    }

    try {
      setBazaarForm(prev => ({ ...prev, payingId: applicationId }));
      const token = localStorage.getItem("token");
      const response = await fetch(`/api/vendor/applications/${applicationId}/pay-with-wallet`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || "Payment failed");
      }

      toast.success(data.message || "Payment successful!");

      // Refresh data to reflect the change
      await Promise.all([fetchRequests(), fetchAccepted()]);

    } catch (err) {
      toast.error(`Payment Error: ${err.message}`);
    } finally {
      setBazaarForm(prev => ({ ...prev, payingId: null }));
    }
  };



  const handleSaveAttendeeIds = async () => {
    if (!selectedApplication) return;

    if (editingAttendees.length === 0) {
      toast.warn("Please add at least one attendee.");
      return;
    }

    try {
      const token = localStorage.getItem("token");

      const response = await fetch(
        `/api/vendor/applications/${selectedApplication}/attendee-ids`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({ attendeeIds: editingAttendees }),
        }
      );

      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Failed to save IDs");

      toast.success("Attendee IDs saved successfully!");
      await fetchAttendeeIds();
      setSelectedApplication(null);
      setEditingAttendees([]);

    } catch (err) {
      toast.error(err.message || "Save failed");
    }
  };


  // -------------------------------
  // Render
  // -------------------------------
  return (
    <>
      <Header />
      <div className="vendor-page">
        <div className="vendor-header">
          <div>
            <h2>Vendor Dashboard</h2>
            <p>Apply to bazaars and booths, and track your requests</p>
          </div>
        </div>

        {/* Tabs */}
        <div className="vendor-tabs">
          {[
            { id: "applyBazaar", label: "Apply to Bazaar" },
            { id: "applyBooth", label: "Apply for Booth" },
            { id: "viewUpcomingBazaars", label: "Upcoming Bazaars" },
            { id: "viewAccepted", label: "Upcoming Participations" },
            { id: "viewUploads", label: "My Uploads" },
            { id: "viewRequests", label: "My Requests" },
            { id: "loyaltyProgram", label: "Loyalty Program" },
            { id: "attendeeIds", label: "Attendee IDs" },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`tab-btn ${tab === t.id ? "active" : ""}`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Apply to Bazaar */}
        {tab === "applyBazaar" && (
          <form onSubmit={handleBazaarSubmit} className="vendor-card">
            <h3>Apply to Join a Bazaar</h3>
            <div className="form-grid">
              <div className="form-field">
                <label>Select Bazaar</label>
                <select
                  value={bazaarForm.bazaarId}
                  onChange={(e) =>
                    setBazaarForm({ ...bazaarForm, bazaarId: e.target.value })
                  }
                  required
                >
                  <option value="">-- Select a bazaar --</option>
                  {bazaars.length > 0 ? (
                    bazaars.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name} ({new Date(b.date).toLocaleDateString()})
                      </option>
                    ))
                  ) : (
                    <option disabled>No bazaars available</option>
                  )}
                </select>
              </div>

              <div className="form-field">
                <label>Booth Size</label>
                <select
                  value={bazaarForm.boothSize}
                  onChange={(e) =>
                    setBazaarForm({ ...bazaarForm, boothSize: e.target.value })
                  }
                  required
                >
                  <option value="">-- Select booth size --</option>
                  <option value="2x2">2x2</option>
                  <option value="4x4">4x4</option>
                </select>
              </div>
            </div>

            {/* Attendees */}
            <div className="attendees-section">
              <div className="attendees-header">
                <b>Attendees (max 5)</b>
                {bazaarForm.attendees.length < 5 && (
                  <button
                    type="button"
                    className="small-btn"
                    onClick={() => addAttendee(bazaarForm, setBazaarForm)}
                  >
                    Add
                  </button>
                )}
              </div>

              {bazaarForm.attendees.map((att, idx) => (
                <div key={idx} className="attendee-row">
                  <input
                    type="text"
                    placeholder="Name"
                    value={att.name}
                    onChange={(e) =>
                      handleAttendeeChange(
                        bazaarForm,
                        setBazaarForm,
                        idx,
                        "name",
                        e.target.value
                      )
                    }
                    required
                  />
                  <input
                    type="email"
                    placeholder="Email"
                    value={att.email}
                    onChange={(e) =>
                      handleAttendeeChange(
                        bazaarForm,
                        setBazaarForm,
                        idx,
                        "email",
                        e.target.value
                      )
                    }
                    required
                  />
                  {bazaarForm.attendees.length > 1 && (
                    <button
                      type="button"
                      className="remove-btn"
                      onClick={() => removeAttendee(bazaarForm, setBazaarForm, idx)}
                    >
                      Remove
                    </button>
                  )}
                </div>
              ))}
            </div>

            <div className="form-actions">
              <button type="submit" className="primary-btn">
                Apply
              </button>
            </div>
          </form>
        )}

        {/* Apply for Booth */}
        {tab === "applyBooth" && (
          <form onSubmit={handleBoothSubmit} className="vendor-card">
            <h3>Apply for a Booth</h3>
            <div className="form-grid">
              <div className="form-field" style={{ gridColumn: "1 / -1" }}>
                <label>Booth Location</label>
                <div className="booth-map-container">
                  <div className="booth-map-grid">
                    {["A", "B", "C"].map((col) =>
                      [1, 2, 3, 4, 5].map((row) => {
                        const location = `${col}${row}`;
                        const isMiddle = col === "B" && row === 3 || col === "C" && row === 1 || col === "A" && row === 5;
                        const isSelected = boothForm.location === location;
                        
                        if (isMiddle) {
                          return (
                            <div
                              key={location}
                              className="booth-cell empty"
                            >
                            </div>
                          );
                        }
                        
                        return (
                          <button
                            key={location}
                            type="button"
                            className={`booth-cell ${isSelected ? "selected" : ""}`}
                            onClick={() => {
                              setBoothForm({ ...boothForm, location });
                            }}
                          >
                            {location}
                          </button>
                        );
                      })
                    )}
                  </div>
                  {boothForm.location && (
                    <p style={{ marginTop: "12px", color: "#2563eb", fontSize: "14px", fontWeight: "500" }}>
                      Selected: <strong>{boothForm.location}</strong>
                    </p>
                  )}
                </div>
              </div>

              <div className="form-field">
                <label>Booth Size</label>
                <select
                  value={boothForm.boothSize}
                  onChange={(e) =>
                    setBoothForm({ ...boothForm, boothSize: e.target.value })
                  }
                  required
                >
                  <option value="">-- Select booth size --</option>
                  <option value="2x2">2x2</option>
                  <option value="4x4">4x4</option>
                </select>
              </div>

              <div className="form-field">
                <label>Duration of Booth Setup</label>
                <select
                  value={boothForm.duration}
                  onChange={(e) =>
                    setBoothForm({ ...boothForm, duration: e.target.value })
                  }
                  required
                >
                  <option value="">-- Select the duration --</option>
                  <option value="1">1 week</option>
                  <option value="2">2 weeks</option>
                  <option value="3">3 weeks</option>
                  <option value="4">4 weeks</option>
                </select>
              </div>
            </div>

            {/* Attendees */}
            <div className="attendees-section">
              <div className="attendees-header">
                <b>Attendees (max 5)</b>
                {boothForm.attendees.length < 5 && (
                  <button
                    type="button"
                    className="small-btn"
                    onClick={() => addAttendee(boothForm, setBoothForm)}
                  >
                    Add
                  </button>
                )}
              </div>

              {boothForm.attendees.map((att, idx) => (
                <div key={idx} className="attendee-row">
                  <input
                    type="text"
                    placeholder="Name"
                    value={att.name}
                    onChange={(e) =>
                      handleAttendeeChange(
                        boothForm,
                        setBoothForm,
                        idx,
                        "name",
                        e.target.value
                      )
                    }
                    required
                  />
                  <input
                    type="email"
                    placeholder="Email"
                    value={att.email}
                    onChange={(e) =>
                      handleAttendeeChange(
                        boothForm,
                        setBoothForm,
                        idx,
                        "email",
                        e.target.value
                      )
                    }
                    required
                  />
                  {boothForm.attendees.length > 1 && (
                    <button
                      type="button"
                      className="remove-btn"
                      onClick={() => removeAttendee(boothForm, setBoothForm, idx)}
                    >
                      Remove
                    </button>
                  )}
                </div>
              ))}
            </div>

            <div className="form-actions">
              <button type="submit" className="primary-btn">
                Apply
              </button>
            </div>
          </form>
        )}

        {/* Upcoming Bazaars */}
        {tab === "viewUpcomingBazaars" && (
          <div className="vendor-card">
            <h3>Upcoming Bazaars</h3>
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Bazaar Name</th>
                    <th>Date</th>
                    <th>Location</th>
                  </tr>
                </thead>
                <tbody>
                  {bazaars.length > 0 ? (
                    bazaars.map((bazaar, idx) => (
                      <tr key={idx}>
                        <td>{bazaar.name}</td>
                        <td>{new Date(bazaar.date).toLocaleDateString()}</td>
                        <td>{bazaar.location || "N/A"}</td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="3" style={{ textAlign: "center", padding: "20px", color: "#6b7280" }}>
                        No upcoming bazaars found
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Upcoming Participations */}
        {tab === "viewAccepted" && (
          <div className="vendor-card">
            <h3>Upcoming Participations (Accepted)</h3>
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Type</th>
                    <th>Name/Location</th>
                    <th>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {accepted.length > 0 ? (
                    accepted.map((item, idx) => (
                      <tr key={idx}>
                        <td>{item.type}</td>
                        <td>{item.name || item.location}</td>
                        <td>{new Date(item.date).toLocaleDateString()}</td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="3" style={{ textAlign: "center", padding: "20px", color: "#6b7280" }}>
                        No accepted participations yet
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
        

        {/* My Requests */}
        {tab === "viewRequests" && (
          <div className="vendor-card">
            <h3>My Requests (Pending/Rejected)</h3>
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Type</th>
                    <th>Name/Location</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {requests.length > 0 ? (
                    requests.map((item, idx) => {
                      const isAcceptedUnpaid = item.status.toLowerCase() === 'accepted' && item.payment?.status === 'pending';
                      const isPaid = item.payment?.status === 'paid' || item.status.toLowerCase() === 'confirmed';

                      // ✅ UPDATED: Allow cancellation for 'accepted' status as well, as long as it is not paid
                      const canCancel = 
                        !isPaid &&
                        item.status.toLowerCase() !== 'rejected' &&
                        (item.status.toLowerCase() === 'pending' || 
                         item.status.toLowerCase() === 'in_poll' || 
                         item.status.toLowerCase() === 'accepted');

                      const deadline = item.payment?.deadline ? new Date(item.payment.deadline) : null;
                      const isOverdue = deadline && new Date() > deadline;

                      return (
                        <tr key={idx}>
                          <td>{item.type}</td>
                          <td>{item.name || item.location}</td>
                          <td>
                            <span className={`badge ${item.status.toLowerCase()}`}>
                              {item.status}
                            </span>
                          </td>
                          <td>
                            {/* Refactored Action Column to show both buttons if applicable */}
                            <div className="action-group" style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                              
                              {/* 1. Pay Button (Only if Accepted & Unpaid) */}
                              {isAcceptedUnpaid && (
                                <>
                                  <button
                                    className="primary-btn"
                                    onClick={() => handlePayWithWallet(item.id, item.payment.fee)}
                                    disabled={isOverdue || bazaarForm.payingId === item.id}
                                  >
                                    {bazaarForm.payingId === item.id ? "Processing..." : `Pay Now (${item.payment.fee} EGP)`}
                                  </button>
                                  {deadline && (
                                    <small style={{ color: isOverdue ? '#ef4444' : '#6b7280', fontSize: '0.75rem' }}>
                                      {isOverdue ? 'Deadline passed' : `Due: ${deadline.toLocaleDateString()}`}
                                    </small>
                                  )}
                                </>
                              )}

                              {/* 2. Cancel Button (If Pending OR Accepted+Unpaid) */}
                              {canCancel && (
                                <button
                                  className="cancel-btn"
                                  onClick={() => handleCancelRequest(item.id)}
                                  disabled={cancellingId === item.id}
                                  style={{ marginTop: isAcceptedUnpaid ? '4px' : '0' }}
                                >
                                  {cancellingId === item.id ? "Cancelling..." : "Cancel Request"}
                                </button>
                              )}

                              {/* 3. Status Labels (If Paid or Rejected) */}
                              {isPaid && (
                                <span style={{ color: "#10b981", fontSize: "0.875rem", fontWeight: "500" }}>
                                  ✅ Paid
                                </span>
                              )}

                              {!isAcceptedUnpaid && !canCancel && !isPaid && (
                                <span style={{ color: "#9ca3af", fontSize: "0.875rem" }}>
                                  {item.status.toLowerCase() === 'rejected' ? "Rejected/Cancelled" : "-"}
                                </span>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan="4" style={{ textAlign: "center", padding: "20px", color: "#6b7280" }}>
                        No pending or rejected requests
                      </td>
                    </tr>
                  )}
                </tbody>
                
              </table>
              
            </div>
            
          </div>
          
        )}

        {/* My Uploads */}
        {tab === "viewUploads" && (
          <div className="vendor-card">
            <h3>My Uploads</h3>
            <p>This section displays images you have uploaded, such as your company logo.</p>
            <div className="uploads-grid">
              {uploads.length > 0 ? (
                uploads.map((doc) => (
                  <div key={doc._id} className="upload-item">
                    <img src={doc.url} alt={doc.filename || 'Uploaded document'} />
                    <p>{doc.filename || 'Image'}</p>
                  </div>
                ))
              ) : (
                <p>No uploads found.</p>
              )}
            </div>
          </div>
        )}

        {/* Loyalty Program */}
        {tab === "loyaltyProgram" && (
          <div className="vendor-card">
            <h3>GUC Loyalty Program</h3>
            <p style={{ marginBottom: "20px", color: "#6b7280" }}>
              Apply to participate in the GUC Loyalty Program. Provide your discount rate, promo code, and terms and conditions.
            </p>

            {loyaltyProgramStatus ? (
              <div>
                {/* Show status info */}
                <div className="loyalty-status-card" style={{
                  padding: "20px",
                  background: "#f9fafb",
                  borderRadius: "12px",
                  border: "1px solid #e5e7eb",
                  marginBottom: loyaltyProgramStatus.status === 'cancelled' || loyaltyProgramStatus.status === 'rejected' ? "20px" : "0"
                }}>
                  <h4>Application Status</h4>
                  <div style={{ marginTop: "16px" }}>
                    <div style={{ marginBottom: "12px" }}>
                      <strong>Status:</strong>{" "}
                      <span className={`badge ${loyaltyProgramStatus.status.toLowerCase()}`}>
                        {loyaltyProgramStatus.status.charAt(0).toUpperCase() + loyaltyProgramStatus.status.slice(1)}
                      </span>
                    </div>
                    <div style={{ marginBottom: "12px" }}>
                      <strong>Discount Rate:</strong> {loyaltyProgramStatus.discountRate}%
                    </div>
                    <div style={{ marginBottom: "12px" }}>
                      <strong>Promo Code:</strong> {loyaltyProgramStatus.promoCode}
                    </div>
                    <div style={{ marginBottom: "12px" }}>
                      <strong>Applied At:</strong> {new Date(loyaltyProgramStatus.appliedAt).toLocaleString()}
                    </div>
                    {loyaltyProgramStatus.termsAndConditions && (
                      <div style={{ marginBottom: "12px" }}>
                        <strong>Terms and Conditions:</strong>
                        <p style={{ marginTop: "8px", padding: "12px", background: "#fff", borderRadius: "8px", whiteSpace: "pre-wrap", border: "1px solid #e5e7eb" }}>
                          {loyaltyProgramStatus.termsAndConditions}
                        </p>
                      </div>
                    )}
                    {loyaltyProgramStatus.rejectionReason && (
                      <div style={{ marginBottom: "12px", color: "#ef4444" }}>
                        <strong>Rejection Reason:</strong> {loyaltyProgramStatus.rejectionReason}
                      </div>
                    )}

                    {/* PENDING OR APPROVED STATUS */}
                    {(loyaltyProgramStatus.status === "pending" || loyaltyProgramStatus.status === "approved") && (
                      <>
                        {loyaltyProgramStatus.status === "pending" && (
                          <p style={{ color: "#f59e0b", marginTop: "16px" }}>
                            Your application is pending review. You will be notified once it's reviewed.
                          </p>
                        )}
                        {loyaltyProgramStatus.status === "approved" && (
                          <p style={{ color: "#10b981", marginTop: "16px" }}>
                            ✅ You are enrolled in the GUC Loyalty Program!
                          </p>
                        )}

                        {/* UPDATED LOGIC: 
                            Only show cancel button if payment status is NOT 'paid'.
                            We use optional chaining ?. incase payment object doesn't exist yet.
                        */}
                        {loyaltyProgramStatus.payment?.status !== 'paid' && (
                          <div style={{ marginTop: "20px" }}>
                            <button
                              className="cancel-btn"
                              onClick={handleCancelLoyaltyProgram}
                              disabled={cancellingLoyaltyProgram}
                            >
                              {cancellingLoyaltyProgram 
                                ? "Cancelling..." 
                                : loyaltyProgramStatus.status === "pending" 
                                  ? "Cancel Application" 
                                  : "Cancel Participation"
                              }
                            </button>
                          </div>
                        )}
                      </>
                    )}

                    {loyaltyProgramStatus.status === "cancelled" && (
                      <>
                        {loyaltyProgramStatus.cancelledAt && (
                          <div style={{ marginBottom: "12px" }}>
                            <strong>Cancelled At:</strong> {new Date(loyaltyProgramStatus.cancelledAt).toLocaleString()}
                          </div>
                        )}
                        <p style={{ color: "#ef4444", marginTop: "16px", marginBottom: "12px" }}>
                          Your participation in the loyalty program has been cancelled.
                        </p>
                        <p style={{ color: "#6b7280", fontSize: "0.9rem" }}>
                          You can reapply to the loyalty program below.
                        </p>
                      </>
                    )}
                    {loyaltyProgramStatus.status === "rejected" && (
                      <p style={{ color: "#6b7280", marginTop: "16px" }}>
                        You can reapply to the loyalty program below.
                      </p>
                    )}
                  </div>
                </div>
              
              {/* Show reapply form for cancelled or rejected applications */}
              {(loyaltyProgramStatus.status === "cancelled" || loyaltyProgramStatus.status === "rejected") && (
                <div style={{ marginTop: "24px", paddingTop: "24px", borderTop: "1px solid #e5e7eb" }}>
                  <h4 style={{ marginBottom: "16px" }}>Reapply to Loyalty Program</h4>
                  <form onSubmit={handleLoyaltyProgramSubmit}>
                    <div className="form-grid">
                      <div className="form-field">
                        <label>Discount Rate (%)</label>
                        <input
                          type="number"
                          min="0"
                          max="100"
                          step="0.1"
                          value={loyaltyProgramForm.discountRate}
                          onChange={(e) =>
                            setLoyaltyProgramForm({
                              ...loyaltyProgramForm,
                              discountRate: e.target.value,
                            })
                          }
                          placeholder="e.g., 10"
                          required
                        />
                        <small style={{ color: "#6b7280", marginTop: "4px", display: "block" }}>
                          Enter a discount rate between 0 and 100
                        </small>
                      </div>

                      <div className="form-field">
                        <label>Promo Code</label>
                        <input
                          type="text"
                          value={loyaltyProgramForm.promoCode}
                          onChange={(e) =>
                            setLoyaltyProgramForm({
                              ...loyaltyProgramForm,
                              promoCode: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""),
                            })
                          }
                          placeholder="e.g., GUC10"
                          maxLength="20"
                          required
                        />
                        <small style={{ color: "#6b7280", marginTop: "4px", display: "block" }}>
                          3-20 alphanumeric characters (uppercase)
                        </small>
                      </div>
                    </div>

                    <div className="form-field" style={{ marginTop: "16px" }}>
                      <label>Terms and Conditions</label>
                      <textarea
                        value={loyaltyProgramForm.termsAndConditions}
                        onChange={(e) =>
                          setLoyaltyProgramForm({
                            ...loyaltyProgramForm,
                            termsAndConditions: e.target.value,
                          })
                        }
                        placeholder="Enter the terms and conditions for your discount offer..."
                        rows="6"
                        required
                        style={{
                          width: "100%",
                          padding: "10px 12px",
                          border: "1px solid #e5e7eb",
                          borderRadius: "10px",
                          outline: "none",
                          fontFamily: "inherit",
                          resize: "vertical",
                        }}
                      />
                      <small style={{ color: "#6b7280", marginTop: "4px", display: "block" }}>
                        Minimum 10 characters required
                      </small>
                    </div>

                    <div className="form-actions" style={{ marginTop: "20px" }}>
                      <button type="submit" className="primary-btn">
                        Submit Application
                      </button>
                    </div>
                  </form>
                </div>
              )}
            </div>
            ) : (
              <form onSubmit={handleLoyaltyProgramSubmit}>
                <div className="form-grid">
                  <div className="form-field">
                    <label>Discount Rate (%)</label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="0.1"
                      value={loyaltyProgramForm.discountRate}
                      onChange={(e) =>
                        setLoyaltyProgramForm({
                          ...loyaltyProgramForm,
                          discountRate: e.target.value,
                        })
                      }
                      placeholder="e.g., 10"
                      required
                    />
                    <small style={{ color: "#6b7280", marginTop: "4px", display: "block" }}>
                      Enter a discount rate between 0 and 100
                    </small>
                  </div>

                  <div className="form-field">
                    <label>Promo Code</label>
                    <input
                      type="text"
                      value={loyaltyProgramForm.promoCode}
                      onChange={(e) =>
                        setLoyaltyProgramForm({
                          ...loyaltyProgramForm,
                          promoCode: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""),
                        })
                      }
                      placeholder="e.g., GUC10"
                      maxLength="20"
                      required
                    />
                    <small style={{ color: "#6b7280", marginTop: "4px", display: "block" }}>
                      3-20 alphanumeric characters (uppercase)
                    </small>
                  </div>
                </div>

                <div className="form-field" style={{ marginTop: "16px" }}>
                  <label>Terms and Conditions</label>
                  <textarea
                    value={loyaltyProgramForm.termsAndConditions}
                    onChange={(e) =>
                      setLoyaltyProgramForm({
                        ...loyaltyProgramForm,
                        termsAndConditions: e.target.value,
                      })
                    }
                    placeholder="Enter the terms and conditions for your discount offer..."
                    rows="6"
                    required
                    style={{
                      width: "100%",
                      padding: "10px 12px",
                      border: "1px solid #e5e7eb",
                      borderRadius: "10px",
                      outline: "none",
                      fontFamily: "inherit",
                      resize: "vertical",
                    }}
                  />
                  <small style={{ color: "#6b7280", marginTop: "4px", display: "block" }}>
                    Minimum 10 characters required
                  </small>
                </div>

                <div className="form-actions" style={{ marginTop: "20px" }}>
                  <button type="submit" className="primary-btn">
                    Submit Application
                  </button>
                </div>
              </form>
            )}
          </div>
        )}
        
        {/* Attendee IDs */}
        {tab === "attendeeIds" && (
          <div className="vendor-card">
            <h3>Attendee IDs</h3>
            <p style={{ color: "#6b7280", marginBottom: "20px" }}>
              Upload ID numbers for individuals attending your bazaar or booth setup.
            </p>

            {/* Select application */}
            <div className="form-field" style={{ marginBottom: "20px" }}>
              <label>Select Bazaar / Booth</label>
              {attendeeGroups.length === 0 ? (
                <div style={{ padding: "20px", textAlign: "center", color: "#6b7280", background: "#f9fafb", borderRadius: "8px", border: "1px solid #e5e7eb" }}>
                  <p>No applications found.</p>
                  <p style={{ fontSize: "0.9rem", marginTop: "8px" }}>
                    Apply to a bazaar or booth first, then return here to upload attendee IDs.
                  </p>
                </div>
              ) : (
                <select
                  value={selectedApplication || ""}
                  onChange={(e) => {
                    const appId = e.target.value;
                    setSelectedApplication(appId);

                    const app = attendeeGroups.find(a => a.applicationId === appId);
                    if (app) {
                      // If attendeeIds exist, use them; otherwise initialize with original attendees
                      if (app.attendeeIds && app.attendeeIds.length > 0) {
                        setEditingAttendees([...app.attendeeIds]);
                      } else if (app.attendees && app.attendees.length > 0) {
                        // Initialize with original attendees, adding empty idNumber field
                        setEditingAttendees(app.attendees.map(att => ({
                          name: att.name || "",
                          email: att.email || "",
                          idNumber: ""
                        })));
                      } else {
                        setEditingAttendees([]);
                      }
                    } else {
                      setEditingAttendees([]);
                    }
                  }}
                >
                  <option value="">-- Select Application --</option>

                  <optgroup label="Bazaars">
                    {attendeeGroups
                      .filter(a => (a.type === "bazaar" || a.applicationType === "bazaar"))
                      .map(a => (
                        <option key={a.applicationId} value={a.applicationId}>
                          {a.bazaarName || a.name} — {a.bazaarDate ? new Date(a.bazaarDate).toLocaleDateString() : "N/A"}
                        </option>
                      ))}
                  </optgroup>

                  <optgroup label="Booths">
                    {attendeeGroups
                      .filter(a => (a.type === "booth" || a.applicationType === "booth"))
                      .map(a => (
                        <option key={a.applicationId} value={a.applicationId}>
                          Booth {a.location} — {a.duration} week(s)
                        </option>
                      ))}
                  </optgroup>

                </select>
              )}
            </div>

            {/* Attendee list */}
            {selectedApplication && (
              <>
                <div style={{ marginBottom: "16px" }}>
                  <h4 style={{ margin: "10px 0", display: "inline-block" }}>Attendees</h4>
                  {editingAttendees.length < 5 && (
                    <button
                      type="button"
                      className="small-btn"
                      style={{ marginLeft: "12px" }}
                      onClick={() => {
                        setEditingAttendees([...editingAttendees, { name: "", email: "", idNumber: "" }]);
                      }}
                    >
                      Add Attendee
                    </button>
                  )}
                </div>

                {editingAttendees.length === 0 ? (
                  <p style={{ color: "#6b7280", padding: "20px", textAlign: "center" }}>
                    No attendees found. Click "Add Attendee" to add attendees and their ID numbers.
                  </p>
                ) : (
                  <>
                    {editingAttendees.map((att, idx) => (
                      <div key={idx} className="attendee-row">
                        <input
                          type="text"
                          placeholder="Name (optional)"
                          value={att.name || ""}
                          onChange={(e) => {
                            const updated = [...editingAttendees];
                            updated[idx].name = e.target.value;
                            setEditingAttendees(updated);
                          }}
                        />

                        <input
                          type="email"
                          placeholder="Email (optional)"
                          value={att.email || ""}
                          onChange={(e) => {
                            const updated = [...editingAttendees];
                            updated[idx].email = e.target.value;
                            setEditingAttendees(updated);
                          }}
                        />

                        <input
                          type="text"
                          placeholder="ID Number"
                          value={att.idNumber || ""}
                          onChange={(e) => {
                            const updated = [...editingAttendees];
                            updated[idx].idNumber = e.target.value;
                            setEditingAttendees(updated);
                          }}
                        />

                        {editingAttendees.length > 1 && (
                          <button
                            type="button"
                            className="remove-btn"
                            onClick={() => {
                              const updated = editingAttendees.filter((_, i) => i !== idx);
                              setEditingAttendees(updated);
                            }}
                          >
                            Remove
                          </button>
                        )}
                      </div>
                    ))}

                    <div className="form-actions" style={{ marginTop: "20px" }}>
                      <button
                        className="primary-btn"
                        onClick={handleSaveAttendeeIds}
                      >
                        Save IDs
                      </button>
                    </div>
                  </>
                )}
              </>
            )}
          </div>
        )}

      </div>
    </>
  );
}

export default VendorDashboard;
