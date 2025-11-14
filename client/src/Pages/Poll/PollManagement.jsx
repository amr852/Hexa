import React, { useEffect, useState } from "react";
import axios from "axios";

const PollManagement = () => {
  const [user, setUser] = useState(null);
  const [pendingApplications, setPendingApplications] = useState([]);
  const [myRequests, setMyRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  
  // Poll creation state
  const [showCreatePoll, setShowCreatePoll] = useState(false);
  const [selectedApps, setSelectedApps] = useState([]);
  const [pollData, setPollData] = useState({
    question: "",
    description: "",
    conflictType: "location",
    conflictDetails: "",
    closesAt: ""
  });

  // Polls viewing state
  const [polls, setPolls] = useState([]);
  const [showPolls, setShowPolls] = useState(false);

  // Get user from localStorage
  useEffect(() => {
    const userData = JSON.parse(localStorage.getItem("user"));
    setUser(userData);
  }, []);

  const fetchPendingApplications = async () => {
    if (!user) return;

    try {
      if (user.role === "events_office") {
        const res = await axios.get(
          `http://localhost:3000/api/events-office/vendor-applications/pending`,
          { headers: { Authorization: `Bearer ${localStorage.getItem("token")}` } }
        );
        console.log("Pending applications:", res.data);
        setPendingApplications(res.data.applications || []);
      } else if (user.role === "vendor") {
        const res = await axios.get(
          `http://localhost:3000/api/vendor/requests`,
          { headers: { Authorization: `Bearer ${localStorage.getItem("token")}` } }
        );
        console.log("My requests:", res.data);
        setMyRequests(res.data.applications || []);
      }
    } catch (err) {
      console.error("Error fetching applications:", err);
      setError(err.response?.data?.message || "Failed to fetch applications");
    } finally {
      setLoading(false);
    }
  };

  const fetchPolls = async () => {
    try {
      const res = await axios.get(
        `http://localhost:3000/api/polls`,
        { headers: { Authorization: `Bearer ${localStorage.getItem("token")}` } }
      );
      console.log("Polls:", res.data);
      setPolls(res.data.polls || []);
    } catch (err) {
      console.error("Error fetching polls:", err);
      setError(err.response?.data?.message || "Failed to fetch polls");
    }
  };

  useEffect(() => {
    fetchPendingApplications();
  }, [user]);

  useEffect(() => {
    if (user?.role === "events_office") {
      fetchPolls();
    }
  }, [user]);

  // Handle checkbox selection
  const handleSelectApp = (appId) => {
    setSelectedApps(prev => {
      if (prev.includes(appId)) {
        return prev.filter(id => id !== appId);
      } else {
        return [...prev, appId];
      }
    });
  };

  // Create poll
  const handleCreatePoll = async (e) => {
    e.preventDefault();
    
    if (selectedApps.length < 2) {
      setError("Please select at least 2 applications to create a poll");
      return;
    }

    try {
      // Get the selected applications to extract location/duration
      const selectedApplications = pendingApplications.filter(app => 
        selectedApps.includes(app._id)
      );

      // Extract location from first app (they should all have same conflict location)
      const location = selectedApplications[0]?.location || 
                       selectedApplications[0]?.bazaar?.title || 
                       "Unknown Location";
      
      // Extract duration or use a default
      const duration = selectedApplications[0]?.duration || "TBD";

      // Map frontend conflict type to model's enum values
      const conflictTypeMap = {
        "location": "location_only",
        "time": "time_only",
        "capacity": "location_time",
        "other": "location_time"
      };

      const pollPayload = {
        question: pollData.question || "Which vendor should be approved for this booth slot?",
        description: pollData.description,
        conflictType: conflictTypeMap[pollData.conflictType] || "location_only",
        conflictDetails: {
          location: location,
          duration: duration
        },
        closesAt: pollData.closesAt ? new Date(pollData.closesAt) : null,
        options: selectedApps.map(appId => ({
          vendorApplication: appId
        })),
        status: "active"
      };

      console.log("Creating poll with payload:", pollPayload);

      const res = await axios.post(
        `http://localhost:3000/api/polls`,
        pollPayload,
        { headers: { Authorization: `Bearer ${localStorage.getItem("token")}` } }
      );

      setSuccess("Poll created successfully!");
      setError("");
      
      // Update applications to in_poll status
      await axios.put(
        `http://localhost:3000/api/events-office/vendor-applications/update-poll-status`,
        { applicationIds: selectedApps, pollId: res.data.poll._id },
        { headers: { Authorization: `Bearer ${localStorage.getItem("token")}` } }
      );

      // Reset form
      setShowCreatePoll(false);
      setSelectedApps([]);
      setPollData({
        question: "",
        description: "",
        conflictType: "location",
        conflictDetails: "",
        closesAt: ""
      });
      
      // Refresh applications and polls
      fetchPendingApplications();
      fetchPolls();

      // Clear success message after 3 seconds
      setTimeout(() => setSuccess(""), 3000);
    } catch (err) {
      console.error("Error creating poll:", err);
      setError(err.response?.data?.message || "Failed to create poll");
    }
  };

  // Close and resolve poll
  const handleClosePoll = async (pollId) => {
    if (!window.confirm("Are you sure you want to close and resolve this poll? This will determine the winner.")) {
      return;
    }

    try {
      const res = await axios.patch(
        `http://localhost:3000/api/polls/${pollId}/close`,
        {},
        { headers: { Authorization: `Bearer ${localStorage.getItem("token")}` } }
      );
      
      setSuccess(res.data.message || "Poll closed successfully!");
      setError("");
      fetchPolls();
      fetchPendingApplications();
      setTimeout(() => setSuccess(""), 3000);
    } catch (err) {
      console.error("Error closing poll:", err);
      setError(err.response?.data?.message || "Failed to close poll");
    }
  };

  if (!user) return <div style={{ padding: "20px" }}>Loading user...</div>;
  if (loading) return <div style={{ padding: "20px" }}>Loading applications...</div>;

  return (
    <div style={{ padding: "20px", maxWidth: "1400px", margin: "0 auto" }}>
      <h2 style={{ marginBottom: "10px" }}>Poll Management</h2>

      {error && (
        <div style={{
          padding: "12px",
          marginBottom: "20px",
          backgroundColor: "#fee",
          border: "1px solid #fcc",
          borderRadius: "4px",
          color: "#c00"
        }}>
          {error}
        </div>
      )}

      {success && (
        <div style={{
          padding: "12px",
          marginBottom: "20px",
          backgroundColor: "#efe",
          border: "1px solid #cfc",
          borderRadius: "4px",
          color: "#060"
        }}>
          {success}
        </div>
      )}

      {user.role === "events_office" && (
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
            <h3>Pending Vendor Applications</h3>
            <button
              onClick={() => setShowCreatePoll(!showCreatePoll)}
              style={{
                padding: "10px 20px",
                backgroundColor: "#2563eb",
                color: "white",
                border: "none",
                borderRadius: "6px",
                cursor: "pointer",
                fontWeight: "500"
              }}
            >
              {showCreatePoll ? "Cancel" : "Create Poll from Selected"}
            </button>
          </div>

          {selectedApps.length > 0 && (
            <div style={{ marginBottom: "15px", padding: "10px", backgroundColor: "#e0f2fe", borderRadius: "4px" }}>
              <strong>{selectedApps.length}</strong> application(s) selected
            </div>
          )}

          {showCreatePoll && (
            <div style={{
              padding: "20px",
              backgroundColor: "#f9fafb",
              border: "1px solid #ddd",
              borderRadius: "8px",
              marginBottom: "20px"
            }}>
              <h4 style={{ marginTop: 0 }}>Create New Poll</h4>
              <form onSubmit={handleCreatePoll}>
                <div style={{ marginBottom: "15px" }}>
                  <label style={{ display: "block", marginBottom: "5px", fontWeight: "500" }}>
                    Poll Question *
                  </label>
                  <input
                    type="text"
                    value={pollData.question}
                    onChange={(e) => setPollData({...pollData, question: e.target.value})}
                    placeholder="e.g., Which vendor should be approved for this location?"
                    required
                    style={{
                      width: "100%",
                      padding: "8px",
                      borderRadius: "4px",
                      border: "1px solid #ccc"
                    }}
                  />
                </div>

                <div style={{ marginBottom: "15px" }}>
                  <label style={{ display: "block", marginBottom: "5px", fontWeight: "500" }}>
                    Description
                  </label>
                  <textarea
                    value={pollData.description}
                    onChange={(e) => setPollData({...pollData, description: e.target.value})}
                    placeholder="Additional context about this poll..."
                    rows="3"
                    style={{
                      width: "100%",
                      padding: "8px",
                      borderRadius: "4px",
                      border: "1px solid #ccc"
                    }}
                  />
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "15px", marginBottom: "15px" }}>
                  <div>
                    <label style={{ display: "block", marginBottom: "5px", fontWeight: "500" }}>
                      Conflict Type *
                    </label>
                    <select
                      value={pollData.conflictType}
                      onChange={(e) => setPollData({...pollData, conflictType: e.target.value})}
                      required
                      style={{
                        width: "100%",
                        padding: "8px",
                        borderRadius: "4px",
                        border: "1px solid #ccc"
                      }}
                    >
                      <option value="location">Location Only</option>
                      <option value="time">Time Only</option>
                      <option value="capacity">Location & Time</option>
                    </select>
                  </div>

                  <div>
                    <label style={{ display: "block", marginBottom: "5px", fontWeight: "500" }}>
                      Poll Closes At
                    </label>
                    <input
                      type="datetime-local"
                      value={pollData.closesAt}
                      onChange={(e) => setPollData({...pollData, closesAt: e.target.value})}
                      style={{
                        width: "100%",
                        padding: "8px",
                        borderRadius: "4px",
                        border: "1px solid #ccc"
                      }}
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={selectedApps.length < 2}
                  style={{
                    padding: "10px 24px",
                    backgroundColor: selectedApps.length < 2 ? "#ccc" : "#16a34a",
                    color: "white",
                    border: "none",
                    borderRadius: "6px",
                    cursor: selectedApps.length < 2 ? "not-allowed" : "pointer",
                    fontWeight: "500"
                  }}
                >
                  Create Poll ({selectedApps.length} applications)
                </button>
              </form>
            </div>
          )}

          {pendingApplications.length === 0 ? (
            <p>No pending applications.</p>
          ) : (
            <table style={{ width: "100%", borderCollapse: "collapse", marginTop: "20px" }}>
              <thead>
                <tr style={{ backgroundColor: "#f0f0f0" }}>
                  <th style={{ border: "1px solid #ddd", padding: "8px", width: "50px" }}>
                    <input
                      type="checkbox"
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSelectedApps(pendingApplications.filter(app => app.status === 'pending').map(app => app._id));
                        } else {
                          setSelectedApps([]);
                        }
                      }}
                      checked={selectedApps.length === pendingApplications.filter(app => app.status === 'pending').length && pendingApplications.filter(app => app.status === 'pending').length > 0}
                    />
                  </th>
                  <th style={{ border: "1px solid #ddd", padding: "8px" }}>Vendor</th>
                  <th style={{ border: "1px solid #ddd", padding: "8px" }}>Company</th>
                  <th style={{ border: "1px solid #ddd", padding: "8px" }}>Type</th>
                  <th style={{ border: "1px solid #ddd", padding: "8px" }}>Location/Bazaar</th>
                  <th style={{ border: "1px solid #ddd", padding: "8px" }}>Booth Size</th>
                  <th style={{ border: "1px solid #ddd", padding: "8px" }}>Status</th>
                  <th style={{ border: "1px solid #ddd", padding: "8px" }}>Applied At</th>
                </tr>
              </thead>
              <tbody>
                {pendingApplications.map((app) => (
                  <tr key={app._id}>
                    <td style={{ border: "1px solid #ddd", padding: "8px", textAlign: "center" }}>
                      <input
                        type="checkbox"
                        checked={selectedApps.includes(app._id)}
                        onChange={() => handleSelectApp(app._id)}
                        disabled={app.status === 'in_poll'}
                      />
                    </td>
                    <td style={{ border: "1px solid #ddd", padding: "8px" }}>
                      {app.vendor?.firstName} {app.vendor?.lastName}
                    </td>
                    <td style={{ border: "1px solid #ddd", padding: "8px" }}>
                      {app.vendor?.vendorProfile?.companyName || "N/A"}
                    </td>
                    <td style={{ border: "1px solid #ddd", padding: "8px" }}>
                      {app.applicationType === "bazaar" ? "Bazaar" : "Booth"}
                    </td>
                    <td style={{ border: "1px solid #ddd", padding: "8px" }}>
                      {app.applicationType === "bazaar" 
                        ? app.bazaar?.title || "N/A"
                        : app.location || "N/A"}
                    </td>
                    <td style={{ border: "1px solid #ddd", padding: "8px" }}>
                      {app.boothSize}
                    </td>
                    <td style={{ border: "1px solid #ddd", padding: "8px" }}>
                      <span style={{
                        padding: "4px 8px",
                        borderRadius: "4px",
                        backgroundColor: app.status === "in_poll" ? "#ffa500" : "#ffeb3b",
                        color: "#000"
                      }}>
                        {app.status}
                      </span>
                    </td>
                    <td style={{ border: "1px solid #ddd", padding: "8px" }}>
                      {new Date(app.appliedAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {/* My Created Polls Section */}
          <div style={{ marginTop: "40px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
              <h3>My Created Polls</h3>
              <button
                onClick={() => setShowPolls(!showPolls)}
                style={{
                  padding: "8px 16px",
                  backgroundColor: "#6366f1",
                  color: "white",
                  border: "none",
                  borderRadius: "6px",
                  cursor: "pointer",
                  fontWeight: "500"
                }}
              >
                {showPolls ? "Hide Polls" : "Show Polls"}
              </button>
            </div>

            {showPolls && (
              <div>
                {polls.length === 0 ? (
                  <p>No polls created yet.</p>
                ) : (
                  polls.map((poll) => (
                    <div key={poll._id} style={{
                      border: "1px solid #ddd",
                      borderRadius: "8px",
                      padding: "20px",
                      marginBottom: "20px",
                      backgroundColor: "#fff"
                    }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "start", marginBottom: "15px" }}>
                        <div>
                          <h4 style={{ margin: "0 0 8px 0" }}>{poll.question}</h4>
                          {poll.description && (
                            <p style={{ margin: "0 0 8px 0", color: "#666" }}>{poll.description}</p>
                          )}
                          <div style={{ display: "flex", gap: "15px", fontSize: "14px", color: "#666" }}>
                            <span><strong>Type:</strong> {poll.conflictType}</span>
                            <span><strong>Location:</strong> {poll.conflictDetails?.location}</span>
                            <span><strong>Duration:</strong> {poll.conflictDetails?.duration}</span>
                          </div>
                        </div>
                        <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
                          <span style={{
                            padding: "6px 12px",
                            borderRadius: "20px",
                            fontSize: "13px",
                            fontWeight: "500",
                            backgroundColor: 
                              poll.status === "active" ? "#dcfce7" :
                              poll.status === "resolved" ? "#dbeafe" : "#f3f4f6",
                            color:
                              poll.status === "active" ? "#166534" :
                              poll.status === "resolved" ? "#1e40af" : "#374151"
                          }}>
                            {poll.status.toUpperCase()}
                          </span>
                          {poll.status === "active" && (
                            <button
                              onClick={() => handleClosePoll(poll._id)}
                              style={{
                                padding: "6px 12px",
                                backgroundColor: "#dc2626",
                                color: "white",
                                border: "none",
                                borderRadius: "6px",
                                cursor: "pointer",
                                fontSize: "13px",
                                fontWeight: "500"
                              }}
                            >
                              Close & Resolve
                            </button>
                          )}
                        </div>
                      </div>

                      <div style={{ marginTop: "15px" }}>
                        <strong style={{ display: "block", marginBottom: "10px" }}>Options & Votes:</strong>
                        {poll.options && poll.options.map((option, idx) => {
                          const app = option.vendorApplication;
                          const voteCount = option.votes?.length || 0;
                          
                          return (
                            <div key={idx} style={{
                              padding: "12px",
                              backgroundColor: "#f9fafb",
                              borderRadius: "6px",
                              marginBottom: "8px",
                              display: "flex",
                              justifyContent: "space-between",
                              alignItems: "center",
                              border: poll.winner?.toString() === app?._id?.toString() ? "2px solid #16a34a" : "1px solid #e5e7eb"
                            }}>
                              <div>
                                <strong>{app?.vendor?.firstName} {app?.vendor?.lastName}</strong>
                                {" - "}
                                <span style={{ color: "#666" }}>
                                  {app?.vendor?.vendorProfile?.companyName || "N/A"}
                                </span>
                                {" | "}
                                <span style={{ fontSize: "14px", color: "#666" }}>
                                  {app?.location || "N/A"} ({app?.boothSize})
                                </span>
                                {poll.winner?.toString() === app?._id?.toString() && (
                                  <span style={{
                                    marginLeft: "10px",
                                    padding: "2px 8px",
                                    backgroundColor: "#16a34a",
                                    color: "white",
                                    borderRadius: "4px",
                                    fontSize: "12px",
                                    fontWeight: "bold"
                                  }}>
                                    WINNER
                                  </span>
                                )}
                              </div>
                              <div style={{
                                padding: "6px 12px",
                                backgroundColor: voteCount > 0 ? "#3b82f6" : "#e5e7eb",
                                color: voteCount > 0 ? "white" : "#6b7280",
                                borderRadius: "20px",
                                fontSize: "14px",
                                fontWeight: "600"
                              }}>
                                {voteCount} {voteCount === 1 ? "vote" : "votes"}
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {poll.closesAt && (
                        <div style={{ marginTop: "15px", fontSize: "14px", color: "#666" }}>
                          <strong>Closes:</strong> {new Date(poll.closesAt).toLocaleString()}
                        </div>
                      )}

                      {poll.resolvedAt && (
                        <div style={{ marginTop: "10px", fontSize: "14px", color: "#666" }}>
                          <strong>Resolved:</strong> {new Date(poll.resolvedAt).toLocaleString()}
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {user.role === "vendor" && (
        <div>
          <h3>My Requests</h3>
          {myRequests.length === 0 ? (
            <p>No requests found.</p>
          ) : (
            <ul>
              {myRequests.map((req) => (
                <li key={req.id} style={{ marginBottom: "10px" }}>
                  <strong>{req.type}</strong> - Status: {req.status}
                  {req.name && ` - ${req.name}`}
                  {req.location && ` - Location: ${req.location}`}
                  <br />
                  <small>Applied: {new Date(req.appliedAt).toLocaleDateString()}</small>
                  {req.rejectionReason && (
                    <div style={{ color: "red", marginTop: "5px" }}>
                      Reason: {req.rejectionReason}
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
};

export default PollManagement;