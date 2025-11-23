import React, { useEffect, useState } from "react";
import axios from "axios";
import Header from "../../components/Header";

const PollView = () => {
  const [user, setUser] = useState(null);
  const [polls, setPolls] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [votingPollId, setVotingPollId] = useState(null);

  useEffect(() => {
    const userData = JSON.parse(localStorage.getItem("user"));
    setUser(userData);
  }, []);

  const fetchActivePolls = async () => {
    try {
      const res = await axios.get(
        `http://localhost:3000/api/polls?status=active`,
        { headers: { Authorization: `Bearer ${localStorage.getItem("token")}` } }
      );
      console.log("Active polls:", res.data);
      setPolls(res.data.polls || []);
    } catch (err) {
      console.error("Error fetching polls:", err);
      setError(err.response?.data?.message || "Failed to fetch polls");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      fetchActivePolls();
    }
  }, [user]);

  const handleVote = async (pollId, vendorApplicationId) => {
    if (!user) {
      setError("Please log in to vote");
      return;
    }

    setVotingPollId(pollId);
    setError("");

    try {
      const res = await axios.post(
        `http://localhost:3000/api/polls/${pollId}/vote`,
        { vendorApplicationId },
        { headers: { Authorization: `Bearer ${localStorage.getItem("token")}` } }
      );

      setSuccess(res.data.message || "Vote cast successfully!");
      
      // Refresh polls to show updated vote counts
      await fetchActivePolls();
      
      setTimeout(() => setSuccess(""), 3000);
    } catch (err) {
      console.error("Error voting:", err);
      setError(err.response?.data?.message || "Failed to cast vote");
      setTimeout(() => setError(""), 5000);
    } finally {
      setVotingPollId(null);
    }
  };

  const hasUserVoted = (poll) => {
    if (!user) return false;
    return poll.options?.some(option => 
      option.votes?.some(vote => vote.toString() === user._id || vote._id === user._id)
    );
  };

  const getUserVotedOption = (poll) => {
    if (!user) return null;
    return poll.options?.find(option => 
      option.votes?.some(vote => vote.toString() === user._id || vote._id === user._id)
    );
  };

  if (!user) return <div style={{ padding: "20px" }}>Loading user...</div>;
  if (loading) return <div style={{ padding: "20px" }}>Loading polls...</div>;

  return (
    <div>
      <Header />
      <div style={{ padding: "20px", maxWidth: "1200px", margin: "0 auto" }}>
        <h2 style={{ marginBottom: "10px" }}>Active Vendor Polls</h2>
        <p style={{ color: "#666", marginBottom: "30px" }}>
          Vote for your preferred vendor in each booth conflict resolution
        </p>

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

        {polls.length === 0 ? (
          <div style={{
            padding: "40px",
            textAlign: "center",
            backgroundColor: "#f9fafb",
            borderRadius: "8px",
            border: "1px solid #e5e7eb"
          }}>
            <p style={{ fontSize: "18px", color: "#666" }}>
              No active polls at the moment
            </p>
            <p style={{ fontSize: "14px", color: "#999", marginTop: "8px" }}>
              Check back later for vendor booth voting opportunities
            </p>
          </div>
        ) : (
          polls.map((poll) => {
            const userVoted = hasUserVoted(poll);
            const votedOption = getUserVotedOption(poll);
            const totalVotes = poll.options?.reduce((sum, opt) => sum + (opt.votes?.length || 0), 0) || 0;

            return (
              <div key={poll._id} style={{
                border: "1px solid #ddd",
                borderRadius: "8px",
                padding: "24px",
                marginBottom: "24px",
                backgroundColor: "#fff",
                boxShadow: "0 1px 3px rgba(0,0,0,0.1)"
              }}>
                {/* Poll Header */}
                <div style={{ marginBottom: "20px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "start", marginBottom: "12px" }}>
                    <h3 style={{ margin: 0, fontSize: "20px", color: "#111" }}>
                      {poll.question}
                    </h3>
                    {userVoted && (
                      <span style={{
                        padding: "4px 12px",
                        backgroundColor: "#dcfce7",
                        color: "#166534",
                        borderRadius: "20px",
                        fontSize: "13px",
                        fontWeight: "600"
                      }}>
                        ✓ Voted
                      </span>
                    )}
                  </div>

                  {poll.description && (
                    <p style={{ margin: "0 0 12px 0", color: "#666", fontSize: "15px" }}>
                      {poll.description}
                    </p>
                  )}

                  <div style={{ display: "flex", gap: "20px", fontSize: "14px", color: "#666" }}>
                    <span>
                      <strong>Location:</strong> {poll.conflictDetails?.location || "N/A"}
                    </span>
                    <span>
                      <strong>Duration:</strong> {poll.conflictDetails?.duration || "N/A"}
                    </span>
                    <span>
                      <strong>Total Votes:</strong> {totalVotes}
                    </span>
                  </div>

                  {poll.closesAt && (
                    <div style={{ marginTop: "8px", fontSize: "13px", color: "#999" }}>
                      Closes: {new Date(poll.closesAt).toLocaleString()}
                    </div>
                  )}
                </div>

                {/* Vendor Options */}
                <div style={{ display: "grid", gap: "12px" }}>
                  {poll.options && poll.options.map((option, idx) => {
                    const app = option.vendorApplication;
                    const voteCount = option.votes?.length || 0;
                    const votePercentage = totalVotes > 0 ? Math.round((voteCount / totalVotes) * 100) : 0;
                    const isUserVote = votedOption?.vendorApplication?._id?.toString() === app?._id?.toString();
                    
                    return (
                      <div key={idx} style={{
                        padding: "16px",
                        backgroundColor: isUserVote ? "#f0fdf4" : "#f9fafb",
                        borderRadius: "8px",
                        border: isUserVote ? "2px solid #16a34a" : "1px solid #e5e7eb",
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        position: "relative",
                        overflow: "hidden"
                      }}>
                        {/* Vote percentage background bar */}
                        {totalVotes > 0 && (
                          <div style={{
                            position: "absolute",
                            left: 0,
                            top: 0,
                            bottom: 0,
                            width: `${votePercentage}%`,
                            backgroundColor: isUserVote ? "#bbf7d0" : "#e0e7ff",
                            opacity: 0.3,
                            transition: "width 0.3s ease"
                          }} />
                        )}

                        <div style={{ position: "relative", zIndex: 1, flex: 1 }}>
                          <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "8px" }}>
                            <strong style={{ fontSize: "16px" }}>
                              {app?.vendor?.firstName} {app?.vendor?.lastName}
                            </strong>
                            {isUserVote && (
                              <span style={{
                                padding: "2px 8px",
                                backgroundColor: "#16a34a",
                                color: "white",
                                borderRadius: "4px",
                                fontSize: "12px",
                                fontWeight: "bold"
                              }}>
                                YOUR VOTE
                              </span>
                            )}
                          </div>
                          
                          <div style={{ fontSize: "14px", color: "#666" }}>
                            <span style={{ fontWeight: "500" }}>
                              {app?.vendor?.vendorProfile?.companyName || "N/A"}
                            </span>
                            {" | "}
                            <span>{app?.location || "N/A"}</span>
                            {" | "}
                            <span>Booth: {app?.boothSize || "N/A"}</span>
                          </div>

                          {totalVotes > 0 && (
                            <div style={{ marginTop: "8px", fontSize: "13px", color: "#666" }}>
                              {voteCount} {voteCount === 1 ? "vote" : "votes"} ({votePercentage}%)
                            </div>
                          )}
                        </div>

                        <div style={{ position: "relative", zIndex: 1 }}>
                          <button
                            onClick={() => handleVote(poll._id, app._id)}
                            disabled={userVoted || votingPollId === poll._id}
                            style={{
                              padding: "10px 24px",
                              backgroundColor: 
                                userVoted ? "#d1d5db" : 
                                votingPollId === poll._id ? "#9ca3af" : 
                                "#3b82f6",
                              color: "white",
                              border: "none",
                              borderRadius: "6px",
                              cursor: userVoted || votingPollId === poll._id ? "not-allowed" : "pointer",
                              fontWeight: "600",
                              fontSize: "14px",
                              minWidth: "100px",
                              transition: "all 0.2s"
                            }}
                          >
                            {votingPollId === poll._id ? "Voting..." : 
                             userVoted ? "Voted" : 
                             "Vote"}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {userVoted && !poll.allowMultipleVotes && (
                  <div style={{
                    marginTop: "16px",
                    padding: "12px",
                    backgroundColor: "#fffbeb",
                    border: "1px solid #fbbf24",
                    borderRadius: "6px",
                    fontSize: "14px",
                    color: "#92400e"
                  }}>
                    ℹ️ You have already voted in this poll. Your vote has been recorded.
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export default PollView;