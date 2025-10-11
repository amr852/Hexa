import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Header from "../../components/Header";
import "./vendor-dashboard.css";

function VendorDashboard() {
  const [tab, setTab] = useState("applyBazaar");
  const [bazaars, setBazaars] = useState([]);
  const [booths, setBooths] = useState([]);
  const [accepted, setAccepted] = useState([]);
  const [requests, setRequests] = useState([]);
  const [bazaarForm, setBazaarForm] = useState({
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

  const navigate = useNavigate();

  // Fetch data
  useEffect(() => {
    const fetchBazaars = async () => {
      try {
        const token = localStorage.getItem("token");
        const headers = { "Content-Type": "application/json" };
        if (token) headers["Authorization"] = `Bearer ${token}`;
        const response = await fetch("/api/vendor/bazaars", { headers });
        if (!response.ok) throw new Error("Failed to fetch bazaars");
        const data = await response.json();
        setBazaars(data.bazaars || []);
      } catch (err) {
        setBazaars([]);
      }
    };

    const fetchRequests = async () => {
      try {
        const token = localStorage.getItem("token");
        const response = await fetch("/api/vendor/requests", {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        if (!response.ok) throw new Error("Failed to fetch requests");
        const data = await response.json();
        setRequests(data.applications || []);
      } catch (err) {
        setRequests([]);
      }
    };

    fetchBazaars();
    fetchRequests();
    setBooths([]);
    setAccepted([]);
  }, []);

  // Form helpers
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

  // Bazaar submit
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
      if (!response.ok) throw new Error("Failed to submit bazaar application");
      const data = await response.json();
      alert(data.message || "Bazaar application submitted!");
      setBazaarForm({ bazaarId: "", attendees: [{ name: "", email: "" }], boothSize: "" });
    } catch (err) {
      alert(err.message || "Submission failed");
    }
  };

  // Booth submit
  const handleBoothSubmit = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem("token");

      // optional debugging line to verify what you're sending
      console.log("Submitting boothForm:", boothForm);

      const response = await fetch("/api/vendor/apply-booth", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(boothForm),
      });
      if (!response.ok) throw new Error("Failed to submit booth application");
      const data = await response.json();
      alert(data.message || "Booth application submitted!");
      setBoothForm({ location: "", attendees: [{ name: "", email: "" }], duration: "", boothSize: "" });
    } catch (err) {
      alert(err.message || "Submission failed");
    }
  };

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
            { id: "viewRequests", label: "My Requests" },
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
              <div className="form-field">
                <label>Booth Location</label>
                <select
                  value={boothForm.location}
                  onChange={(e) =>
                    setBoothForm({ ...boothForm, location: e.target.value })
                  }
                  required
                >
                  <option value="">-- Select booth location --</option>
                  <option value="A1">A1</option>
                  <option value="A2">A2</option>
                  <option value="B1">B1</option>
                  <option value="B2">B2</option>
                  <option value="C1">C1</option>
                  <option value="C2">C2</option>
                  <option value="D1">D1</option>
                  <option value="D2">D2</option>
                </select>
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
                  </tr>
                </thead>
                <tbody>
                  {requests.length > 0 ? (
                    requests.map((item, idx) => (
                      <tr key={idx}>
                        <td>{item.type}</td>
                        <td>{item.name || item.location}</td>
                        <td>
                          <span className={`badge ${item.status.toLowerCase()}`}>
                            {item.status}
                          </span>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="3" style={{ textAlign: "center", padding: "20px", color: "#6b7280" }}>
                        No pending or rejected requests
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </>
  );
}

export default VendorDashboard;
