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

  useEffect(() => {
    // Initialize empty states for frontend layout
    setBazaars([]);
    setBooths([]);
    setAccepted([]);
    setRequests([]);
  }, []);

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

  const handleBazaarSubmit = async (e) => {
    e.preventDefault();
    // Mock submission for frontend demo
    alert("Bazaar application submitted! (Frontend Demo)");
    console.log("Bazaar form data:", bazaarForm);
  };

  const handleBoothSubmit = async (e) => {
    e.preventDefault();
    try {
      const response = await fetch('/api/vendor/apply-booth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(boothForm)
      });
      if (!response.ok) throw new Error('Failed to submit booth application');
      const data = await response.json();
      alert(data.message || 'Booth application submitted!');
      // Optionally reset form here
      // setBoothForm({ location: '', attendees: [{ name: '', email: '' }], duration: '', boothSize: '' });
    } catch (err) {
      alert(err.message || 'Submission failed');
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

        <div className="vendor-tabs">
          {[
            { id: "applyBazaar", label: "Apply to Bazaar" },
            { id: "applyBooth", label: "Apply for Booth" },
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
                      onClick={() =>
                        removeAttendee(bazaarForm, setBazaarForm, idx)
                      }
                    >
                      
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
                  <option value="">-- Select a location --</option>
                  {booths.length > 0 ? (
                    booths.map((b) => (
                      <option key={b.id} value={b.location}>
                        {b.location}
                      </option>
                    ))
                  ) : (
                    <option disabled>No booth locations available</option>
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
                      onClick={() =>
                        removeAttendee(boothForm, setBoothForm, idx)
                      }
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
                      <td colSpan="3" style={{ textAlign: 'center', padding: '20px', color: '#6b7280' }}>
                        No accepted participations yet
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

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
                      <td colSpan="3" style={{ textAlign: 'center', padding: '20px', color: '#6b7280' }}>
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
