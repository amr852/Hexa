import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { toast } from "react-toastify";
import { ChatCircleDots, Users, ArrowLeft } from "phosphor-react";
import Header from "../components/Header";
import "./ConversationsPage.css";
import { useSocket } from "../SocketContext"; // Import useSocket

const ConversationsPage = () => {
  const navigate = useNavigate();
  const token = localStorage.getItem("token");
  const currentUser = JSON.parse(localStorage.getItem("user"));
  const { socket } = useSocket(); // Get socket from context

  const [conversations, setConversations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);

  const fetchConversations = useCallback(async () => {
    try {
      const { data } = await axios.get(
        "http://localhost:3000/api/chat/conversations",
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setConversations(data);
    } catch (err) {
      console.error("Failed to fetch conversations", err);
      toast.error("Failed to fetch conversations.");
      setError("Could not load conversations.");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (!token) {
      navigate("/login");
      return;
    }
    fetchConversations();
  }, [token, navigate, fetchConversations]);

  // Add a socket listener to refetch conversations on new messages
  useEffect(() => {
    if (socket) {
      const handleRefetch = () => {
        fetchConversations();
      };
      socket.on("refetchMessages", handleRefetch); // Re-use the existing event
      return () => socket.off("refetchMessages", handleRefetch);
    }
  }, [socket, fetchConversations]);

  useEffect(() => {
    if (searchQuery.trim() === "") {
      setSearchResults([]);
      return;
    }

    const searchUsers = async () => {
      try {
        const { data } = await axios.get(
          `http://localhost:3000/api/users/search?q=${searchQuery}`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        setSearchResults(data);
      } catch (err) {
        console.error("Failed to search users", err);
        toast.error("Failed to search for users.");
      }
    };

    const debounceTimer = setTimeout(() => searchUsers(), 300); // Debounce to avoid excessive requests
    return () => clearTimeout(debounceTimer);
  }, [searchQuery, token]);

  const getOtherParticipant = (participants) => {
    return participants.find((p) => p._id !== currentUser._id);
  };

  const renderLastMessage = (lastMessage) => {
    if (!lastMessage) return "...";

    if (lastMessage.messageType === 'event-share') {
      return <span className="conversation-last-message event-share">Event Shared</span>;
    }

    return lastMessage.content;
  };

  const handleBackToDashboard = () => {
    if (!currentUser) {
      navigate('/login');
      return;
    }
    switch (currentUser.role) {
      case 'admin':
        navigate('/admin');
        break;
      case 'events_office':
        navigate('/eventsofficedashboard');
        break;
      case 'professor':
        navigate('/professor/dashboard');
        break;
      case 'student':
        navigate('/student-dashboard');
        break;
      case 'vendor':
        navigate('/vendor-dashboard');
        break;
      case 'ta':
        navigate('/ta-dashboard');
        break;
      case 'staff':
        navigate('/staff-dashboard');
        break;
      default:
        navigate(-1); // Fallback to previous page
    }
  };

  return (
    <>
      <Header />
      <div className="conversations-page-container">
        <div className="conversations-header">
          <button className="conversations-back-btn" onClick={handleBackToDashboard}>
            <ArrowLeft size={18} weight="bold" />
            <span>Back to Dashboard</span>
          </button>
          <h1>My Conversations</h1>
          <div className="user-search-container">
            <input
              type="text"
              placeholder="Find a user to start a chat..."
              className="user-search-input"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            {searchQuery.trim() !== "" && searchResults.length === 0 && (
              <p className="search-no-results">No users found. Try a different name or email.</p>
            )}
            {searchResults.length > 0 && (
              <div className="user-search-results">
                {searchResults.map((user) => (
                  <div
                    key={user._id}
                    className="search-result-item"
                    onClick={() => {
                      navigate(`/chat/${user._id}`);
                      setSearchQuery("");
                      setSearchResults([]);
                    }}
                  >
                    <div className="conversation-avatar">
                      <Users size={20} />
                    </div>
                    <div className="conversation-details">
                      <h4 className="conversation-user-name">
                        {`${user.firstName} ${user.lastName}`}
                      </h4>
                    </div>
                  </div>
                ))}
              </div>
            )}
            {searchQuery.trim() === "" && conversations.length === 0 && (
              <p className="search-instruction">Type a name or email above to find users and start a new chat.</p>
            )}
          </div>
        </div>
        <div className="conversations-list">
          {loading && <p>Loading conversations...</p>}
          {error && <p className="error-message">{error}</p>}
          {!loading && conversations.length === 0 && (
            <div className="empty-state">
              <ChatCircleDots size={64} weight="thin" />
              <h3>No conversations yet</h3>
              <p>Find a user and start a chat to see it here.</p>
            </div>
          )}
          {!loading &&
            conversations.map((convo) => {
              const otherUser = getOtherParticipant(convo.participants);
              if (!otherUser) return null; // Should not happen in a 2-person chat

              return (
                <div
                  key={convo._id}
                  className="conversation-item"
                  onClick={() => navigate(`/chat/${otherUser._id}`)}
                >
                  <div className="conversation-avatar">
                    <Users size={24} weight="duotone" />
                  </div>
                  <div className="conversation-details">
                    <h4 className="conversation-user-name">
                      {`${otherUser.firstName || ""} ${
                        otherUser.lastName || ""
                      }`.trim() || "User"}
                    </h4>
                    <p className="conversation-last-message">
                      {renderLastMessage(convo.lastMessage)}
                    </p>
                  </div>
                  {convo.unreadCount > 0 && (
                    <div className="conversation-unread-badge">
                      {convo.unreadCount}
                    </div>
                  )}
                  <div className="conversation-timestamp">
                    {convo.lastMessage?.createdAt &&
                      new Date(
                        convo.lastMessage.createdAt
                      ).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                  </div>
                </div>
              );
            })}
        </div>
      </div>
    </>
  );
};

export default ConversationsPage;