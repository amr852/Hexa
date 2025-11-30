import React, { useEffect, useState, useCallback, useRef } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import WalletModal from "../../components/WalletModal";
import {
  Calendar, 
  Clock, 
  MapPin, 
  Tag, 
  ChartBar, 
  CheckCircle,
  Buildings,
  WarningCircle,
  X,
  ArrowLeft,
  List,
  // Bell, Wallet, Users removed from header in this page
} from "phosphor-react";
import "./PollView.css"; 

const PollView = () => {
  const navigate = useNavigate();
  const token = localStorage.getItem("token");
  const [user, setUser] = useState(null);
  const [polls, setPolls] = useState([]);
  const [loading, setLoading] = useState(true);
  
  const [pollMessages, setPollMessages] = useState({});
  const [votingPollId, setVotingPollId] = useState(null);

  // Layout State (Wallet only)
  const [isWalletModalOpen, setIsWalletModalOpen] = useState(false);
  const [balance, setBalance] = useState(null);

  // Refs (none required for this page)

  // Wallet eligibility
  const ALLOWED_ROLES_FOR_WALLET = ["student", "staff", "ta", "professor", "vendor"];
  const canHaveWallet = user && ALLOWED_ROLES_FOR_WALLET.includes(user.role);

  useEffect(() => {
    const userData = JSON.parse(localStorage.getItem("user"));
    setUser(userData);
    
    if (!token || !userData) {
      navigate("/login");
    }
  }, [token, navigate]);

  const fetchBalance = useCallback(async () => {
    if (!canHaveWallet || !token) return;
    try {
        const { data } = await axios.get("http://localhost:3000/api/wallet", {
            headers: { Authorization: `Bearer ${token}` },
        });
        setBalance(data.balance);
    } catch (error) {
        console.error("Failed to fetch wallet balance:", error);
        setBalance(0);
    }
  }, [token, canHaveWallet]);

  // Notifications and profile menu removed from this page

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    localStorage.removeItem("userRole"); 
    navigate("/login");
  };

  // click outside handler removed as header elements hidden on this page

  // Listen for wallet updates
  useEffect(() => {
    const handleWalletUpdateEvent = () => fetchBalance();
    window.addEventListener("walletUpdate", handleWalletUpdateEvent);
    return () => window.removeEventListener("walletUpdate", handleWalletUpdateEvent);
  }, [fetchBalance]);

  

  const setPollMessage = (pollId, type, msg) => {
    setPollMessages(prev => ({
      ...prev,
      [pollId]: { type, msg }
    }));
    setTimeout(() => {
      setPollMessages(prev => {
        const newState = { ...prev };
        delete newState[pollId];
        return newState;
      });
    }, 5000);
  };

  const clearPollMessage = (pollId) => {
    setPollMessages(prev => {
      const newState = { ...prev };
      delete newState[pollId];
      return newState;
    });
  };

  const fetchActivePolls = async () => {
    try {
      const res = await axios.get(
        `http://localhost:3000/api/polls?status=active`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      const now = new Date();
      const validPolls = (res.data.polls || []).filter(poll => {
        return !poll.closesAt || new Date(poll.closesAt) > now;
      });

      setPolls(validPolls);
    } catch (err) {
      console.error("Error fetching polls:", err);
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
      setPollMessage(pollId, "error", "Please log in to vote");
      return;
    }

    setVotingPollId(pollId);
    clearPollMessage(pollId);

    try {
      const res = await axios.post(
        `http://localhost:3000/api/polls/${pollId}/vote`,
        { vendorApplicationId },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setPollMessage(pollId, "success", res.data.message || "Vote cast successfully!");
      await fetchActivePolls();
    } catch (err) {
      console.error("Error voting:", err);
      const errorMsg = err.response?.data?.message || "Failed to cast vote";
      setPollMessage(pollId, "error", errorMsg);
    } finally {
      setVotingPollId(null);
    }
  };

  const handleBack = () => {
    window.history.back();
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
      <div className="pd-root">
        <main className="pd-main">
          <div className="content-max-width">
             <div className="poll-loading">Loading polls...</div>
          </div>
        </main>
      </div>
    );
  }

    return (
    <div className="pd-root">
      <main className="pd-main">
        <div className="content-max-width">
          <button className="back-btn" onClick={handleBack}>
            <ArrowLeft size={20} weight="bold" />
            Back
          </button>

          <div className="page-header">
            <div className="header-content">
              <h2 className="poll-title">Active Vendor Polls</h2>
            </div>
          </div>

          {polls.length === 0 ? (
            <div className="empty-state">
              <ChartBar size={64} weight="thin" />
              <h3>No active polls</h3>
              <p>Check back later for voting opportunities</p>
            </div>
          ) : (
            <div className="polls-grid">
              {polls.map((poll) => {
                const userVoted = hasUserVoted(poll);
                const votedOption = getUserVotedOption(poll);
                const totalVotes = poll.options?.reduce((sum, opt) => sum + (opt.votes?.length || 0), 0) || 0;
                const message = pollMessages[poll._id];

                return (
                  <div key={poll._id} className="poll-card-wrapper">
                    
                    <div className="poll-card">
                      <div className="poll-header">
                        <div className="poll-title-section">
                          <h4 className="poll-question">{poll.question}</h4>
                          {poll.description && (
                            <p className="poll-description">{poll.description}</p>
                          )}
                          
                          <div className="poll-meta">
                            <span className="meta-item">
                              <Tag size={16} weight="duotone" />
                              {poll.conflictType}
                            </span>
                            <span className="meta-item">
                              <MapPin size={16} weight="duotone" />
                              {poll.conflictDetails?.location || "N/A"}
                            </span>
                            <span className="meta-item">
                              <Clock size={16} weight="duotone" />
                              {poll.conflictDetails?.duration || "N/A"}
                            </span>
                            {userVoted && (
                              <span className="meta-item meta-voted">
                                <CheckCircle size={16} weight="fill" />
                                Voted
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="poll-options">
                        <strong className="options-title">Vendor Options:</strong>
                        
                        {poll.options && poll.options.map((option, idx) => {
                          const app = option.vendorApplication;
                          const isUserVote = votedOption?.vendorApplication?._id?.toString() === app?._id?.toString();
                          const voteCount = option.votes?.length || 0;
                          const percentage = totalVotes > 0 ? Math.round((voteCount / totalVotes) * 100) : 0;

                          return (
                            <div key={idx} className={`option-card ${isUserVote ? 'winner' : ''}`}>
                              <div className="option-info">
                                <div className="option-vendor">
                                  <strong>{app?.vendor?.firstName} {app?.vendor?.lastName}</strong>
                                  <span className="option-company">
                                    <Buildings size={14} weight="duotone" />
                                    {app?.vendor?.vendorProfile?.companyName || "N/A"}
                                  </span>
                                </div>
                                
                                <span className="option-location">
                                  <MapPin size={14} weight="duotone" />
                                  Booth: {app?.boothSize || "N/A"}
                                </span>

                                {userVoted && (
                                    <div className="vote-progress-container">
                                        <div className="vote-progress-bar" style={{width: `${percentage}%`}}></div>
                                        <span className="vote-percentage">{percentage}% ({voteCount} votes)</span>
                                    </div>
                                )}

                                {isUserVote && (
                                  <span className="winner-badge">
                                    <CheckCircle size={16} weight="fill" />
                                    YOUR VOTE
                                  </span>
                                )}
                              </div>

                              <div className="option-actions">
                                <button
                                    onClick={() => handleVote(poll._id, app._id)}
                                    disabled={userVoted || votingPollId === poll._id}
                                    className={`btn-vote ${userVoted ? 'disabled' : ''}`}
                                >
                                    {votingPollId === poll._id ? "Voting..." : userVoted ? (isUserVote ? "Selected" : "Locked") : "Vote"}
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {poll.closesAt && (
                        <div className="poll-footer">
                          <Clock size={16} weight="duotone" />
                          <strong>Closes:</strong> {new Date(poll.closesAt).toLocaleString()}
                        </div>
                      )}
                    </div>
                    
                    {message && (
                      <div className={`poll-toast toast-${message.type}`}>
                        <div className="toast-content">
                          {message.type === 'success' ? (
                            <CheckCircle size={24} weight="fill" className="toast-icon" />
                          ) : (
                            <WarningCircle size={24} weight="fill" className="toast-icon" />
                          )}
                          <span>{message.msg}</span>
                        </div>
                        <button 
                          className="toast-close"
                          onClick={() => clearPollMessage(poll._id)}
                        >
                          <X size={14} weight="bold" />
                        </button>
                        <div className="toast-arrow"></div>
                      </div>
                    )}

                  </div>
                );
              })}
            </div>
          )}
        </div>
      </main>

      {/* Wallet Modal */}
      {canHaveWallet && (
          <WalletModal
              isOpen={isWalletModalOpen}
              onClose={() => setIsWalletModalOpen(false)}
              onWalletUpdate={() => fetchBalance()}
          />
      )}
    </div>
  );
};

export default PollView;