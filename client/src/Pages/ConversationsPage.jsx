import React, { useState, useEffect, useCallback, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { toast } from "react-toastify";
import { ChatCircleDots, Users, ArrowLeft, Ticket } from "phosphor-react"; 
import Header from "../components/Header";
import "./ConversationsPage.css";
import { useSocket } from "../SocketContext";

const ConversationsPage = () => {
  const navigate = useNavigate();
  const token = localStorage.getItem("token");
  const { socket } = useSocket();

  // ✅ FIX 1: Use useMemo so 'currentUser' object stays stable across renders
  // This prevents the infinite loop that was crashing your browser.
  const currentUser = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem("user"));
    } catch (e) {
      return null;
    }
  }, []);

  const [activeTab, setActiveTab] = useState('conversations'); 
  const [conversations, setConversations] = useState([]);
  const [tickets, setTickets] = useState([]); 
  const [loading, setLoading] = useState(true);
  // eslint-disable-next-line no-unused-vars
  const [error, setError] = useState(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);

  // --- Fetch Conversations ---
  const fetchConversations = useCallback(async () => {
    if (!currentUser) return;
    setLoading(true);
    try {
      const { data } = await axios.get(
        "http://localhost:3000/api/chat/conversations",
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      let convos = data || [];
      
      // Add Huksha Bot logic
      const hasHuksha = convos.some((c) =>
        (c.participants || []).some(
          (p) => p && (p.email === 'huksha@system' || p.firstName === 'Huksha')
        )
      );

      if (!hasHuksha) {
        const hukshaParticipant = { _id: 'huksha-bot', firstName: 'Huksha', lastName: '', email: 'huksha@system' };
        const meParticipant = { 
          _id: currentUser._id, 
          firstName: currentUser.firstName || '', 
          lastName: currentUser.lastName || '', 
          email: currentUser.email || '' 
        };
        const welcomeText = 'Welcome to Hexa! I\'m Huksha — your assistant.';
        const hukshaConvo = {
          _id: 'huksha-convo',
          participants: [hukshaParticipant, meParticipant],
          lastMessage: { content: welcomeText, createdAt: new Date().toISOString(), messageType: 'text' },
          unreadCount: 0,
        };
        convos = [hukshaConvo, ...convos];
      }
      setConversations(convos);
    } catch (err) {
      console.error("Failed to fetch conversations", err);
      setError("Could not load conversations.");
    } finally {
      setLoading(false);
    }
  // ✅ FIX 2: Depend only on specific ID string, not the whole object
  }, [token, currentUser?._id, currentUser?.firstName, currentUser?.lastName, currentUser?.email]);

  // --- Fetch Tickets ---
  const fetchTickets = useCallback(async () => {
    if (!currentUser) return;
    setLoading(true);
    try {
      const isAdminOrOffice = ['admin', 'events_office'].includes(currentUser.role);
      const endpoint = isAdminOrOffice ? '/all' : '/my-tickets';

      const { data } = await axios.get(
        `http://localhost:3000/api/tickets${endpoint}`,
        { 
          headers: { Authorization: `Bearer ${token}` },
          timeout: 10000 
        }
      );
      setTickets(data);
    } catch (err) {
      console.error("Failed to fetch tickets", err);
      // Only show toast if it's NOT an abort error (to avoid spamming during fast switches)
      if (err.code !== 'ECONNABORTED' && err.message !== "canceled") {
         toast.error("Failed to fetch support tickets.");
      }
    } finally {
      setLoading(false);
    }
  // ✅ FIX 3: Depend only on the role string
  }, [token, currentUser?.role]);

  // --- Initial Load Effect ---
  useEffect(() => {
    if (!token) {
      navigate("/login");
      return;
    }

    // AbortController is good practice to cancel old requests if user switches tabs fast
    const controller = new AbortController();

    if (activeTab === 'conversations') {
      fetchConversations();
    } else {
      fetchTickets();
    }

    return () => controller.abort();
  }, [token, navigate, activeTab, fetchConversations, fetchTickets]);

  // --- Socket Listener ---
  useEffect(() => {
    if (socket && activeTab === 'conversations') {
      const handleRefetch = () => fetchConversations();
      socket.on("refetchMessages", handleRefetch);
      return () => socket.off("refetchMessages", handleRefetch);
    }
  }, [socket, activeTab, fetchConversations]);

  // --- Search Logic ---
  useEffect(() => {
    if (activeTab !== 'conversations' || searchQuery.trim() === "") {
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
      }
    };

    const debounceTimer = setTimeout(() => searchUsers(), 300);
    return () => clearTimeout(debounceTimer);
  }, [searchQuery, token, activeTab]);

  const getOtherParticipant = (participants) => {
    if (!currentUser || !participants) return null;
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
    navigate(-1);
  };

  if (!currentUser) return null; // Prevent rendering if user isn't loaded

  return (
    <>
      <Header />
      <div className="conversations-page-container">
        
        <div className="conversations-header">
          <button className="conversations-back-btn" onClick={handleBackToDashboard}>
            <ArrowLeft size={18} weight="bold" />
            <span>Back</span>
          </button>
          
          {/* --- TABS --- */}
          <div className="convo-tabs">
            <button 
              className={`convo-tab-btn ${activeTab === 'conversations' ? 'active' : ''}`}
              onClick={() => setActiveTab('conversations')}
            >
              <ChatCircleDots size={20} />
              Chats
            </button>
            <button 
              className={`convo-tab-btn ${activeTab === 'tickets' ? 'active' : ''}`}
              onClick={() => setActiveTab('tickets')}
            >
              <Ticket size={20} />
              Tickets
            </button>
          </div>

          {/* Search only shows on Chat tab */}
          {activeTab === 'conversations' && (
            <div className="user-search-container">
              <input
                type="text"
                placeholder="Find a user..."
                className="user-search-input"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              {/* Search Results Rendering */}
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
            </div>
          )}
        </div>

        <div className="conversations-list">
          {loading && <p className="loading-text">Loading...</p>}
          
          {/* --- CONVERSATIONS LIST --- */}
          {!loading && activeTab === 'conversations' && (
            <>
              {conversations.length === 0 && (
                <div className="empty-state">
                  <ChatCircleDots size={64} weight="thin" />
                  <h3>No conversations yet</h3>
                  <p>Start chatting to see messages here.</p>
                </div>
              )}
              {conversations.map((convo) => {
                const otherUser = getOtherParticipant(convo.participants);
                if (!otherUser) return null;
                const isHuksha = otherUser.email === 'huksha@system' || otherUser._id === 'huksha-bot';
                const chatLink = isHuksha ? '/chat/huksha-bot' : `/chat/${otherUser._id}`;

                return (
                  <div key={convo._id} className="conversation-item" onClick={() => navigate(chatLink)}>
                    <div className="conversation-avatar">
                      <Users size={24} weight="duotone" />
                    </div>
                    <div className="conversation-details">
                      <h4 className="conversation-user-name">
                        {isHuksha ? "Huksha Bot" : `${otherUser.firstName} ${otherUser.lastName}`}
                      </h4>
                      <p className="conversation-last-message">
                        {renderLastMessage(convo.lastMessage)}
                      </p>
                    </div>
                    {convo.unreadCount > 0 && (
                      <div className="conversation-unread-badge">{convo.unreadCount}</div>
                    )}
                    <div className="conversation-timestamp">
                      {convo.lastMessage?.createdAt && new Date(convo.lastMessage.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </div>
                  </div>
                );
              })}
            </>
          )}

          {/* --- TICKETS LIST --- */}
          {!loading && activeTab === 'tickets' && (
            <>
               {tickets.length === 0 && (
                <div className="empty-state">
                  <Ticket size={64} weight="thin" />
                  <h3>No tickets found</h3>
                  <p>You haven't opened any support tickets yet.</p>
                </div>
              )}
              {tickets.map((ticket) => (
                <div 
  key={ticket._id} 
  className="conversation-item ticket-item"
  onClick={() => navigate(`/ticket-chat/${ticket._id}`)} 
  style={{ cursor: 'pointer' }}
>
                   <div className={`ticket-icon-wrapper priority-${ticket.priority}`}>
                      <Ticket size={24} weight="fill" />
                   </div>
                   <div className="conversation-details">
                      <div className="ticket-top-row">
                        <h4 className="conversation-user-name">
                          {ticket.subject || "Support Ticket"}
                        </h4>
                        <span className={`ticket-status status-${ticket.status}`}>
                          {ticket.status.toUpperCase()}
                        </span>
                      </div>
                      
                      <p className="conversation-last-message">
                          {['admin', 'events_office'].includes(currentUser.role) && ticket.user ? (
                            <span className="ticket-owner">From: {ticket.user.firstName} {ticket.user.lastName} • </span>
                          ) : null}
                          {ticket.description}
                      </p>
                   </div>
                   <div className="conversation-timestamp">
                      {new Date(ticket.createdAt).toLocaleDateString()}
                   </div>
                </div>
              ))}
            </>
          )}
        </div>
      </div>
    </>
  );
};

export default ConversationsPage;