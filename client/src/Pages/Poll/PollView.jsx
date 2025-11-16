import React, { useEffect, useState, useCallback } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import Header from "../../components/Header";
import "./PollView.css"; // Import the new CSS file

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

  if (loading) {
    return (
      <div className="poll-view-container">
        <Header />
        <div className="poll-view-loading">Loading polls...</div>
      </div>
    );
  }

  return (
    <div className="poll-view-container">
      <Header />
      <div className="poll-view-content">
        <h2 className="poll-view-title">Active Vendor Polls</h2>
        <p className="poll-view-subtitle">
          Vote for your preferred vendor in each booth conflict resolution
        </p>

        {error && (
          <div className="poll-view-error">
            {error}
          </div>
        )}

        {success && (
          <div className="poll-view-success">
            {success}
          </div>
        )}

        {polls.length === 0 ? (
          <div className="poll-view-empty">
            <p style={{ fontSize: "18px", color: "#a8b2d1" }}>
              No active polls at the moment
            </p>
            <p style={{ fontSize: "14px", color: "#8892b0", marginTop: "8px" }}>
              Check back later for vendor booth voting opportunities
            </p>
          </div>
        ) : (
          polls.map((poll) => {
            const userVoted = hasUserVoted(poll);
            const votedOption = getUserVotedOption(poll);
            const totalVotes = poll.options?.reduce((sum, opt) => sum + (opt.votes?.length || 0), 0) || 0;

            return (
              <div key={poll._id} className="poll-card">
                {/* Poll Header */}
                <div className="poll-header">
                  <div className="poll-header-top">
                    <h3 className="poll-title">
                      {poll.question}
                    </h3>
                    {userVoted && (
                      <span className="poll-badge-voted">
                        ✓ Voted
                      </span>
                    )}
                  </div>

                  {poll.description && (
                    <p className="poll-description">
                      {poll.description}
                    </p>
                  )}

                  <div className="poll-meta-details">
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
                    <div className="poll-closes-at">
                      Closes: {new Date(poll.closesAt).toLocaleString()}
                    </div>
                  )}
                </div>

                {/* Vendor Options */}
                <div className="poll-options-grid">
                  {poll.options && poll.options.map((option, idx) => {
                    const app = option.vendorApplication;
                    const voteCount = option.votes?.length || 0;
                    const votePercentage = totalVotes > 0 ? Math.round((voteCount / totalVotes) * 100) : 0;
                    const isUserVote = votedOption?.vendorApplication?._id?.toString() === app?._id?.toString();
                    
                    return (
                      <div key={idx} className={`poll-option ${isUserVote ? "voted" : ""}`}>
                        {/* Vote percentage background bar */}
                        {totalVotes > 0 && (
                          <div 
                            className="poll-option-bar"
                            style={{ width: `${votePercentage}%` }} 
                          />
                        )}

                        <div className="poll-option-content">
                          <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "8px" }}>
                            <strong style={{ fontSize: "16px", color: "#f8fafc" }}>
                              {app?.vendor?.firstName} {app?.vendor?.lastName}
                            </strong>
                            {isUserVote && (
                              <span className="poll-badge-your-vote">
                                YOUR VOTE
                              </span>
                            )}
                          </div>
                          
                          <div className="poll-option-details">
                            <span style={{ fontWeight: "500" }}>
                              {app?.vendor?.vendorProfile?.companyName || "N/A"}
                            </span>
                            {" | "}
                            <span>{app?.location || "N/A"}</span>
                            {" | "}
                            <span>Booth: {app?.boothSize || "N/A"}</span>
                          </div>

                          {totalVotes > 0 && (
                            <div className="poll-option-votes">
                              {voteCount} {voteCount === 1 ? "vote" : "votes"} ({votePercentage}%)
                            </div>
                          )}
                        </div>

                        <div style={{ position: "relative", zIndex: 1 }}>
                          <button
                            onClick={() => handleVote(poll._id, app._id)}
                            disabled={userVoted || votingPollId === poll._id}
                            className="poll-vote-button"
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
                  <div className="poll-vote-info">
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