import React, { useState, useEffect, useRef, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import { toast } from "react-toastify";
import { PaperPlaneRight, ArrowLeft, DotsThree, Pencil, Trash, Money, CheckCircle, Smiley, Paperclip,Ticket } from "phosphor-react";
import "./ChatPage.css";
import Header from "./components/Header";
import { useSocket } from "./SocketContext";
import { Link } from "react-router-dom";

const capitalize = (str) => str ? str.charAt(0).toUpperCase() + str.slice(1) : "";

// --- Mini Event Card for Chat ---
const ChatEventCard = React.memo(({ eventId, token }) => {
  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchEvent = async () => {
      if (!eventId || !token) return;
      setLoading(true);
      try {
        const { data } = await axios.get(`http://localhost:3000/api/events-office/events/${eventId}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setEvent(data.data);
      } catch (error) {
        console.error("Failed to fetch event for chat", error);
        setEvent(null);
      } finally {
        setLoading(false);
      }
    };
    fetchEvent();
  }, [eventId, token]);

  if (loading) {
    return <div className="chat-event-card-loader">Loading Event...</div>;
  }

  if (!event) {
    return <div className="chat-event-card-error">Event not found or has been removed.</div>;
  }

  const type = event.type === "court_reservation" ? "booth" : event.type;

  return (
    <Link to={`/events/${type}/${event._id}`} className="chat-event-card-link">
      <div className="chat-event-card">
        <div className="chat-event-card-header">
          <span className="chat-event-card-tag">{capitalize(type)}</span>
          <h4 className="chat-event-card-title">{event.title}</h4>
        </div>
        <div className="chat-event-card-body">
          <p className="chat-event-card-detail">
            <strong>Starts:</strong> {new Date(event.startDate).toLocaleString()}
          </p>
          {event.location && (
            <p className="chat-event-card-detail">
              <strong>Location:</strong> {event.location.campus || event.location.city}
            </p>
          )}
        </div>
        <div className="chat-event-card-footer">
          Click to view details
        </div>
      </div>
    </Link>
  );
});

/**
 * A simple parser to render text with **bold** markdown.
 * It splits the text by the bold pattern and wraps the bolded parts in <strong> tags.
 */
const renderWithMarkdown = (text) => {
  const parts = text.split(/(\*\*.*?\*\*)/g);
  return parts.map((part, index) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={index}>{part.slice(2, -2)}</strong>;
    }
    return part;
  });
};

const ChatPage = () => {
  // ✅ MODE DETECTION
  const { userId: routeUserId, ticketId } = useParams();
  const isTicketMode = !!ticketId;
  const otherUserId = isTicketMode ? ticketId : routeUserId; // "otherUserId" now acts as "Target ID"
  const navigate = useNavigate();
  const token = localStorage.getItem("token");
  const currentUser = JSON.parse(localStorage.getItem("user"));

  const { socket } = useSocket();
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState("");
  const [otherUser, setOtherUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [editingMessage, setEditingMessage] = useState(null);
  const [activeMenu, setActiveMenu] = useState(null);
  const [menuPosition, setMenuPosition] = useState({ top: 0, left: 0 });

  const [isMoneyModalOpen, setIsMoneyModalOpen] = useState(false);
  const [transferAmount, setTransferAmount] = useState("");
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [amountToConfirm, setAmountToConfirm] = useState(0);

  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const [messageToDelete, setMessageToDelete] = useState(null);

  const [fileToSend, setFileToSend] = useState(null);
  const [isOtherUserTyping, setIsOtherUserTyping] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const messagesEndRef = useRef(null);
  const chatContainerRef = useRef(null);
  const scrollPositionRef = useRef(null);
  const isInitialLoad = useRef(true);

  // ✅ NEW: Helper variable to detect if the current chat is with Huksha Bot
  const isHukshaChat = otherUserId === 'huksha-bot' || otherUser?.email === 'huksha@system';

  const scrollToBottom = (behavior = "smooth") => {
    // The ref might not be ready on the first render, so we check for its existence.
    messagesEndRef.current?.scrollIntoView({ behavior });
  };

  const fetchOtherUserDetails = useCallback(async () => {
  try {
    if (isTicketMode) {
      // ✅ FETCH TICKET DETAILS
      const { data } = await axios.get(`http://localhost:3000/api/tickets/${ticketId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      // Mock a "user" object for the header and add ticket-specific data
      setOtherUser({ 
        firstName: data.subject, 
        lastName: `(ID: ${data._id.slice(-6)})`, // Show a short ID
        _id: data._id,
        isTicket: true,
        status: data.status // ✅ Store current status
      });

      // ✅ FIX: Prepend the initial ticket description as the first message.
      // This makes the original issue appear as the start of the conversation.
      const initialMessage = {
        _id: `ticket-desc-${data._id}`, // A unique, stable ID for the description
        sender: data.user, // The user who created the ticket
        content: data.description,
        createdAt: data.createdAt, // Use the ticket's creation date
        isTicketDescription: true, // Custom flag to identify this virtual message
      };

      // Combine the virtual initial message with the actual chat messages
      const allMessages = [initialMessage, ...(data.messages || [])];
      // Also add any system messages from status changes
      const systemMessages = data.messages.filter(m => m.messageType === 'system');

      // Set all messages for rendering
      setMessages([...allMessages, ...systemMessages]);
    } else {
      // ✅ EXISTING USER FETCH
      const { data } = await axios.get(`http://localhost:3000/api/users/${otherUserId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setOtherUser(data);
    }
  } catch (err) {
    console.error("Failed to fetch details", err);
  }
}, [otherUserId, token, isTicketMode, ticketId]); // Dependencies are correct

  const fetchMessages = useCallback(async () => {
    const chatContainer = chatContainerRef.current;
    if (chatContainer) {
      const { scrollTop, scrollHeight, clientHeight } = chatContainer;
      const isAtBottom = scrollHeight - scrollTop - clientHeight < 20;
      scrollPositionRef.current = isAtBottom ? null : { scrollTop, scrollHeight };
    }

    // In ticket mode, messages are fetched with user details, so we only need to fetch for regular chats.
    if (!isTicketMode) {
      try {
        const { data } = await axios.get(
          `http://localhost:3000/api/chat/messages/${otherUserId}`,
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );
        setMessages(data);
      } catch (err) {
        console.error("Failed to fetch messages", err);
        setError("Could not load messages.");
      } finally {
        setLoading(false);
      }
    }
  }, [otherUserId, token, isTicketMode]);

  useEffect(() => {
    if (!token) {
      navigate("/login");
      return;
    }
    fetchOtherUserDetails();
    fetchMessages();
    // Set loading to false here since ticket mode fetches messages inside fetchOtherUserDetails
    if (isTicketMode) {
      setLoading(false);
    }
  }, [token, navigate, fetchMessages, fetchOtherUserDetails, isTicketMode]);

  const handleScrollOnUpdate = useCallback(() => {
    const chatContainer = chatContainerRef.current;
    if (!chatContainer) return;

    if (isInitialLoad.current && messages.length > 0) {
      scrollToBottom("auto");
      isInitialLoad.current = false;
      return;
    }

    const { scrollTop, scrollHeight } = scrollPositionRef.current || {};
    if (scrollTop !== undefined && scrollHeight !== undefined) {
      const scrollHeightDifference = chatContainer.scrollHeight - scrollHeight;
      chatContainer.scrollTop = scrollTop + scrollHeightDifference;
      scrollPositionRef.current = null;
    } else {
      scrollToBottom("smooth");
    }
  }, [messages.length]);

  useEffect(() => {
    handleScrollOnUpdate();
  }, [messages]);

  // ✅ UNIFIED REAL-TIME LOGIC
  useEffect(() => {
    if (!socket) return;

    // --- Listener for NEW messages (Regular Chat) ---
    if (!isTicketMode) {
      const handleNewMessage = (newMessage) => {
        // Only add the message if it belongs to the current conversation
        if (newMessage.sender?._id === otherUserId || newMessage.receiver === otherUserId) {
          setMessages((prevMessages) => [...prevMessages, newMessage]);
        }
      };
      socket.on("newMessage", handleNewMessage);
      // Cleanup on unmount
      return () => socket.off("newMessage", handleNewMessage);
    }

    // --- Listener for EDITED/DELETED messages (Regular Chat) ---
    if (!isTicketMode) {
      const handleMessageUpdate = (updatedMessage) => {
        setMessages((prev) => prev.map(m => m._id === updatedMessage._id ? updatedMessage : m));
      };
      socket.on("message-updated", handleMessageUpdate);
      // Cleanup on unmount
      return () => socket.off("message-updated", handleMessageUpdate);
    }

    // --- Listeners for TICKET updates ---
    if (socket && isTicketMode) {
      // Handles new messages in a ticket
      const handleTicketUpdate = (data) => {
        if (data.ticketId === ticketId && data.newMessage) {
          if (data.newMessage.sender._id !== currentUser._id) {
            setMessages((prev) => [...prev, data.newMessage]);
          }
        }
      };

      socket.on('ticket-updated', handleTicketUpdate);

      // Handles status changes
      const handleStatusChange = (data) => {
        if (data.ticketId === ticketId) {
          fetchOtherUserDetails(); // Refetch all details to update header and get system message
        }
      };
      socket.on('ticket-status-changed', handleStatusChange);

      // Cleanup on unmount
      return () => {
        socket.off('ticket-updated', handleTicketUpdate);
        socket.off('ticket-status-changed', handleStatusChange);
      };
    }
  }, [socket, isTicketMode, otherUserId, ticketId, currentUser._id, fetchOtherUserDetails]);

  useEffect(() => {
    const chatContainer = chatContainerRef.current;
    if (!chatContainer) return;

    const resizeObserver = new ResizeObserver(() => {
      if (scrollPositionRef.current === null) {
        scrollToBottom("auto");
      }
    });

    resizeObserver.observe(chatContainer);
    return () => resizeObserver.disconnect();
  }, [handleScrollOnUpdate]);

  // ✅ REAL-TIME FIX: Handle refetch for both Chat and Tickets
  useEffect(() => {
    if (socket) {
      const handleRefetch = () => {
        if (isTicketMode) {
            // Re-fetch the whole ticket to get new messages and status updates
            fetchOtherUserDetails(); 
        } else {
            // Re-fetch normal chat messages
            fetchMessages();
        }
      };
      socket.on("refetchMessages", handleRefetch);
      return () => socket.off("refetchMessages", handleRefetch);
    }
  }, [socket, fetchMessages, fetchOtherUserDetails, isTicketMode]);

  // ------------------------------------------------------------
  // ✅ UPDATED SEND MESSAGE LOGIC (With Bot Support)
  // ------------------------------------------------------------
  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (newMessage.trim() === "" && !fileToSend) return;

    if (isTicketMode) {
      const tempId = `temp-${Date.now()}`;
      const optimisticMessage = {
        _id: tempId,
        sender: { ...currentUser }, // Send full user object for display
        content: newMessage,
        createdAt: new Date().toISOString(),
      };

      setMessages((prev) => [...prev, optimisticMessage]);
      setNewMessage("");

      try {
        const { data: sentMessage } = await axios.post(
          `http://localhost:3000/api/tickets/${ticketId}/message`,
          { content: optimisticMessage.content },
          { headers: { Authorization: `Bearer ${token}` } }
        );
        // Replace optimistic message with the real one from the server
        setMessages((prev) => prev.map(m => m._id === tempId ? sentMessage : m));
      } catch (err) {
        toast.error("Failed to send reply");
        // Remove optimistic message on failure
        setMessages((prev) => prev.filter(m => m._id !== tempId));
      }
      return; // Stop here for ticket mode
    }

    if (isUploading) return;

    // --- ROBOT LOGIC START ---
    if (otherUserId === 'huksha-bot' || otherUser?.email === 'huksha@system') {
      // 1. Optimistically add user message to UI
      const tempId = Date.now().toString();
      const questionText = newMessage;
      
      const myMessage = {
        _id: tempId,
        sender: currentUser._id,
        content: questionText,
        createdAt: new Date().toISOString(),
        reactions: [],
        isDeleted: false,
        messageType: 'text'
      };

      setMessages((prev) => [...prev, myMessage]);
      setNewMessage(""); // Clear input

      try {
        // 2. Call the dedicated Huksha endpoint
        // Note: Sending as JSON, not FormData
        const { data } = await axios.post(
          'http://localhost:3000/api/chat/huksha',
          { question: questionText },
          { headers: { Authorization: `Bearer ${token}` } }
        );

        // 3. Add Bot response to UI
        const botMessage = {
          _id: (Date.now() + 1).toString(),
          sender: otherUserId, // 'huksha-bot'
          content: data.answer,
          createdAt: new Date().toISOString(),
          // ✅ NEW: Attach the path to the message object for rendering
          path: data.path || null, 
          reactions: [],
          isDeleted: false,
          messageType: 'text'
        };

        setMessages((prev) => [...prev, botMessage]);
        // ✅ REMOVED: The automatic navigation logic is no longer needed.
        // The button will handle navigation now.

      } catch (err) {
        console.error("Bot failed to respond", err);
        toast.error("Huksha is sleeping right now.");
        // Optional: remove the optimistic message if failed
        setMessages((prev) => prev.filter(m => m._id !== tempId));
      }
      return; // Stop execution here for bot
    }
    // --- ROBOT LOGIC END ---

    // --- STANDARD HUMAN LOGIC START ---
    if (fileToSend) setIsUploading(true);

    const formData = new FormData();
    formData.append('content', newMessage);
    if (fileToSend) {
      formData.append('chatFile', fileToSend);
    }

    // ✅ REAL-TIME FIX: Optimistically update the sender's UI
    const tempId = `temp-${Date.now()}`;
    const optimisticMessage = {
      _id: tempId,
      sender: currentUser._id,
      receiver: otherUserId,
      content: newMessage,
      createdAt: new Date().toISOString(),
      messageType: fileToSend ? (fileToSend.type.startsWith('image/') ? 'image' : 'file') : 'text',
      file: fileToSend ? { url: URL.createObjectURL(fileToSend), originalName: fileToSend.name } : undefined,
    };

    setMessages((prev) => [...prev, optimisticMessage]);
    setNewMessage("");
    setFileToSend(null);

    try {
      const { data: sentMessage } = await axios.post(`http://localhost:3000/api/chat/send/${otherUserId}`, formData, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'multipart/form-data',
        },
      });

      // Replace the temporary message with the real one from the server
      setMessages((prev) => prev.map(m => m._id === tempId ? sentMessage : m));
    } catch (err) {
      toast.error("Failed to send message.");
      // If sending fails, remove the optimistic message
      setMessages((prev) => prev.filter(m => m._id !== tempId));
    } finally {
      if (fileToSend) setIsUploading(false);
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const isImage = file.type.startsWith('image/');
      const isPdf = file.type === 'application/pdf';

      if (!isImage && !isPdf) {
        toast.error("Only images and PDF files are allowed.");
        return;
      }

      if (file.size > 10 * 1024 * 1024) {
        toast.error("File is too large. Maximum size is 10MB.");
        return;
      }
      setFileToSend(file);
      if (!newMessage) {
        setNewMessage(file.name);
      }
    }
  };

  const handleInitiateDelete = (messageId) => {
    setMessageToDelete(messageId);
    setIsDeleteConfirmOpen(true);
    setActiveMenu(null);
  };

  const executeDelete = async () => {
    if (!messageToDelete) return;
    try {
      await axios.delete(`http://localhost:3000/api/chat/${messageToDelete}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success("Message deleted.");
      if (isTicketMode) {
        fetchOtherUserDetails();
      } else {
        fetchMessages();
      }
    } catch (err) {
      console.error("Failed to delete message", err);
      toast.error(err.response?.data?.message || "Failed to delete message.");
    } finally {
      setIsDeleteConfirmOpen(false);
      setMessageToDelete(null);
    }
  };

  const handleEditMessage = async (e) => {
    e.preventDefault();
    if (!editingMessage || editingMessage.content.trim() === "") return;

    try {
      await axios.put(
        `http://localhost:3000/api/chat/${editingMessage._id}`,
        { content: editingMessage.content },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      // The UI will be updated by the socket event, so no toast is needed here
      // to avoid duplication for the sender.
      // toast.success("Message updated.");
      setEditingMessage(null);
      if (isTicketMode) {
        fetchOtherUserDetails();
      } else {
        fetchMessages();
      }
    } catch (err) {
      console.error("Failed to edit message", err);
      toast.error(err.response?.data?.message || "Failed to edit message.");
    }
  };

  const handleBeginEdit = (message) => {
    setEditingMessage({ ...message });
    setActiveMenu(null);
  };

  const handleMenuClick = (messageId, event) => {
    event.stopPropagation();
    if (activeMenu === messageId) {
      setActiveMenu(null);
      return;
    }

    const button = event.currentTarget;
    const rect = button.getBoundingClientRect();
    let top = rect.top - 8;
    let left = rect.left - 100;

    const menuHeight = 100;
    if (top - menuHeight < 0) {
      top = rect.bottom + 8;
    }

    const menuWidth = 120;
    const viewportWidth = window.innerWidth;
    if (left + menuWidth > viewportWidth) {
      left = viewportWidth - menuWidth - 8;
    }
    if (left < 8) {
      left = 8;
    }

    setMenuPosition({ top, left });
    setActiveMenu(messageId);
  };

  useEffect(() => {
    const handleClickOutside = () => setActiveMenu(null);
    if (activeMenu) {
      document.addEventListener("click", handleClickOutside);
    }
    return () => document.removeEventListener("click", handleClickOutside);
  }, [activeMenu]);

  const handleInitiateSendMoney = (e) => {
    e.preventDefault();
    const amount = parseFloat(transferAmount);
    if (isNaN(amount) || amount <= 0) {
      toast.error("Please enter a valid positive amount.");
      return;
    }
    setAmountToConfirm(amount);
    setIsMoneyModalOpen(false);
    setIsConfirmModalOpen(true);
  };

  const executeTransfer = async () => {
    try {
      await axios.post(
        `http://localhost:3000/api/chat/send-money/${otherUserId}`,
        { amount: amountToConfirm },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success(`Successfully sent EGP ${amountToConfirm.toFixed(2)}`);
      setIsConfirmModalOpen(false);
      setTransferAmount("");
      setAmountToConfirm(0);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to send money.");
      setIsConfirmModalOpen(false);
    }
  };

  const handleReaction = async (messageId, emoji) => {
    try {
      await axios.post(
        `http://localhost:3000/api/chat/${messageId}/react`,
        { emoji },
        { headers: { Authorization: `Bearer ${token}` } }
      );
    } catch (err) {
      console.error("Failed to add reaction", err);
      toast.error("Could not add reaction.");
    }
  };

  const isPaymentMessage = (msg) => {
    if (msg.messageType === 'system-payment') return true;
    const moneyRegex = /EGP\s*\d/i;
    return moneyRegex.test(msg.content);
  };

  const getAmount = (content) => {
    const match = content.match(/EGP\s*(\d+(\.\d{1,2})?)/i);
    return match ? match[0].toUpperCase() : content;
  };

  const ReactionPicker = ({ onSelect, messageId }) => (
    <div className="reaction-picker">
      {['❤️', '😂', '👍', '😢', '😮'].map(emoji => (
        <button key={emoji} onClick={() => onSelect(messageId, emoji)}>
          {emoji}
        </button>
      ))}
    </div>
  );

  const groupReactions = (reactions = []) => {
    return reactions.reduce((acc, reaction) => {
      acc[reaction.emoji] = (acc[reaction.emoji] || 0) + 1;
      return acc;
    }, {});
  };

  // ✅ NEW: Handler for changing ticket status
  const handleStatusChange = async (e) => {
    const newStatus = e.target.value;
    if (!isTicketMode || !ticketId || !newStatus) return;

    try {
      await axios.put(
        `http://localhost:3000/api/tickets/${ticketId}/status`,
        { status: newStatus },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success(`Ticket status updated to "${newStatus}"`);
      // Refetch details to update the header and get the new system message
      fetchOtherUserDetails();
    } catch (err) {
      console.error("Failed to update status", err);
      toast.error(err.response?.data?.message || "Failed to update status.");
    }
  };

  return (
    <>
      <Header />
      
      <div className="chat-page-container">
        <div className="chat-header">
          <button onClick={() => navigate(-1)} className="back-button">
            <ArrowLeft size={20} />
          </button>
          
          {/* Ticket Icon */}
          {isTicketMode && (
             <div style={{ marginRight: '10px', display: 'flex', alignItems: 'center' }}>
                <Ticket size={24} weight="fill" color="#eab308" />
             </div>
          )}

          <h3>
            {isTicketMode ? "Ticket: " : "Chat with "}
            {otherUser
              ? `${otherUser.firstName || ""} ${otherUser.lastName || ""}`.trim() || "User"
              : "Loading..."
            }
          </h3>

          {/* ✅ NEW: Status Dropdown for Staff in Ticket Mode */}
          {isTicketMode && ['admin', 'events_office'].includes(currentUser.role) && otherUser && (
            <div className="ticket-status-changer">
              <select
                value={otherUser.status}
                onChange={handleStatusChange}
                className={`status-select status-${otherUser.status}`}
              >
                <option value="open">Open</option>
                <option value="in-progress">In Progress</option>
                <option value="resolved">Resolved</option>
                <option value="closed">Closed</option>
              </select>
            </div>
          )}
        </div>

        <div className="chat-messages" ref={chatContainerRef}>
          
          {loading && <p>Loading messages...</p>}
          {error && <p className="chat-error">{error}</p>}
          
          
          {!loading &&
            messages.map((msg) => {
              // ✅ UPDATED: Handle both Object (Ticket) and String (Chat) sender formats
              const senderId = msg.sender?._id || msg.sender;
              const isMe = senderId === currentUser._id;
              
              const isPayment = isPaymentMessage(msg);
              const isEventShare = msg.messageType === 'event-share';
              const isImage = msg.messageType === 'image';
              const isSystemMessage = msg.messageType === 'system';
              const isFile = msg.messageType === 'file';
              const groupedReactions = groupReactions(msg.reactions);

              if (isEventShare) {
                const eventId = msg.content;
                return (
                  <div key={msg._id} className={`message-container ${isMe ? "sent" : "received"}`}>
                    <ChatEventCard eventId={eventId} token={token} />
                  </div>
                );
              }

              if (isPayment) {
                return (
                  <div key={msg._id} className={`payment-wrapper ${isMe ? "right" : "left"}`}>
                    <div className="hexa-pay-card">
                      <div className="hexa-pay-brand">
                        <Money size={20} weight="fill" style={{ marginRight: '6px' }} />
                        HEXA PAY
                      </div>
                      <div className="hexa-pay-content">
                        <span className="pay-label">{isMe ? 'Transfer Sent' : 'Funds Received'}</span>
                        <span className="pay-amount">{getAmount(msg.content)}</span>
                      </div>
                      <div className="hexa-pay-footer">
                        <CheckCircle size={16} weight="fill" />
                        <span>Transaction Verified • {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      </div>
                    </div>
                  </div>
                );
              }

              // --- SYSTEM MESSAGE ---
              if (isSystemMessage) {
                return (
                  <div key={msg._id} className="system-message-container">
                    <div className="system-message-bubble">
                      <p>{msg.content}</p>
                    </div>
                  </div>
                );
              }
              // --- STANDARD MESSAGE ---
              return (
                <div key={msg._id} className={`message-container ${isMe ? "sent" : "received"}`}>
                  
                  {/* Show Sender Name in Tickets (if not me) */}
                  {!isMe && isTicketMode && msg.sender?.firstName && (
                     <small style={{display:'block', fontSize:'0.7rem', opacity:0.7, marginBottom:'2px', marginLeft:'4px'}}>
                        {msg.sender.firstName} ({msg.sender.role})
                     </small>
                  )}

                  {editingMessage?._id === msg._id ? (
                    <form className="edit-message-form" onSubmit={handleEditMessage} onClick={(e) => e.stopPropagation()}>
                      <div className="message-bubble">
                        <div className="edit-input-wrapper">
                          <input
                            type="text"
                            value={editingMessage.content}
                            onChange={(e) => setEditingMessage({ ...editingMessage, content: e.target.value })}
                            autoFocus
                            onKeyDown={(e) => { if (e.key === 'Escape') setEditingMessage(null); }}
                          />
                          <div className="edit-actions">
                            <button type="button" onClick={() => setEditingMessage(null)}>Cancel</button>
                            <button type="submit">Save</button>
                          </div>
                        </div>
                      </div>
                    </form>
                  ) : (
                    <div className="message-bubble" onClick={(e) => { if (activeMenu) e.stopPropagation(); }}>
                      {msg.isDeleted ? (
                        <p style={{fontStyle: 'italic', opacity: 0.6}}>{msg.content}</p>
                      ) : isImage ? (
                        <>
                          <a href={msg.file.url} target="_blank" rel="noopener noreferrer">
                            <img src={msg.file.url} alt={msg.file.originalName} className="chat-image" />
                          </a>
                          {msg.content !== msg.file.originalName && <p>{msg.content}</p>}
                        </>
                      ) : isFile ? (
                        <>
                          <a href={msg.file.url} target="_blank" rel="noopener noreferrer" className="file-link">
                            <div className="file-preview">
                              <span className="file-icon">📄</span>
                              <span className="file-name">{msg.file.originalName}</span>
                            </div>
                          </a>
                          {msg.content !== msg.file.originalName && <p>{msg.content}</p>}
                        </>
                      ) : (
                        <>
                          <p>{renderWithMarkdown(msg.content)}</p>
                          {/* ✅ NEW: Render navigation button for Huksha Bot messages */}
                          {msg.path && (
                            <button 
                              className="huksha-nav-button"
                              onClick={() => msg.path === '/conversations/tickets' ? navigate('/conversations', { state: { defaultTab: 'tickets' } }) : navigate(msg.path)}
                            >
                              Go to Page →
                            </button>
                          )}
                        </>
                      )}
                      
                      {msg.isEdited && !msg.isDeleted && <span className="edited-indicator">(edited)</span>}
                    </div>
                  )}

                  {/* --- REACTIONS --- */}
                  {Object.keys(groupedReactions).length > 0 && (
                    <div className="reactions-display">
                      {Object.entries(groupedReactions).map(([emoji, count]) => (
                        <div key={emoji} className="reaction-badge">
                          {emoji} {count > 1 && <span className="reaction-count">{count}</span>}
                        </div>
                      ))}
                    </div>
                  )}

                  {!msg.isDeleted && (
                    <div className="reaction-button-container">
                      <ReactionPicker onSelect={handleReaction} messageId={msg._id} />
                    </div>
                  )}

                  {/* Menu: Only for Me, Standard Messages, Not Deleted, and NOT Ticket Mode (Optional) */}
                  {isMe && !msg.isDeleted && !isTicketMode && (
                    <div className="message-actions">
                      <button onClick={(e) => handleMenuClick(msg._id, e)} className="message-menu-button">
                        <DotsThree size={20} />
                      </button>
                      {activeMenu === msg._id && (
                        <div className="message-menu" style={{ top: menuPosition.top, left: menuPosition.left }}>
                          {!isImage && !isFile && (
                            <button onClick={() => handleBeginEdit(msg)}><Pencil size={16} /> Edit</button>
                          )}
                          <button onClick={() => handleInitiateDelete(msg._id)}><Trash size={16} /> Delete</button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          
          {isOtherUserTyping && (
            <div className="typing-indicator-container">
              <div className="typing-indicator"></div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {!editingMessage && (
          <form className={`chat-input-form ${isUploading ? 'uploading' : ''}`} onSubmit={handleSendMessage}>
            {isUploading && <div className="upload-spinner"></div>}
            
            {/* File Upload - HIDDEN IN TICKET MODE */}
            {!isTicketMode && !isHukshaChat && (
                <>
                    <label htmlFor="file-upload" className={`attachment-button ${isUploading ? 'disabled' : ''}`}>
                      <Paperclip size={22} />
                    </label>
                    <input
                      id="file-upload"
                      disabled={isUploading}
                      type="file"
                      accept="image/*,application/pdf"
                      onChange={handleFileChange}
                    />
                </>
            )}

            <input
              type="text"
              value={newMessage}
              disabled={isUploading}
              onChange={(e) => {
                setNewMessage(e.target.value);
                if (!socket || isTicketMode) return;
                socket.emit('typing', { receiverId: otherUserId });
                const typingTimeout = setTimeout(() => {
                  socket.emit('stop-typing', { receiverId: otherUserId });
                }, 2000);
                return () => clearTimeout(typingTimeout);
              }}
              placeholder={isTicketMode ? "Reply to ticket..." : "Type a message..."}
              className="chat-input"
            />
            
            <button type="submit" className="send-button" disabled={(!newMessage.trim() && !fileToSend) || isUploading}>
              <PaperPlaneRight size={20} weight="fill" />
            </button>
            
            {/* Money Button - HIDDEN IN TICKET MODE */}
            {!isTicketMode && !isHukshaChat && (
                <button
                  type="button"
                  disabled={isUploading}
                  className="money-button"
                  onClick={() => setIsMoneyModalOpen(true)}
                >
                  <Money size={22} />
                </button>
            )}
          </form>
        )}
      </div>

      {/* --- MODALS (Keep existing logic) --- */}
      {isMoneyModalOpen && (
        <div className="money-modal-overlay" onClick={() => setIsMoneyModalOpen(false)}>
          <div className="money-modal-content" onClick={(e) => e.stopPropagation()}>
            <h3>Send Money</h3>
            <p>Transfer funds to {otherUser?.firstName || "this user"}.</p>
            <form onSubmit={handleInitiateSendMoney}>
              <input
                type="number"
                placeholder="EGP 0.00"
                value={transferAmount}
                onChange={(e) => setTransferAmount(e.target.value)}
                autoFocus
                step="0.01"
                min="0.01"
              />
              <button type="submit">Send</button>
            </form>
          </div>
        </div>
      )}

      {isConfirmModalOpen && (
        <div className="money-modal-overlay" onClick={() => setIsConfirmModalOpen(false)}>
          <div className="money-modal-content" onClick={(e) => e.stopPropagation()}>
            <h3>Confirm Transfer</h3>
            <p>Are you sure you want to send <strong>EGP {amountToConfirm.toFixed(2)}</strong>?</p>
            <div className="confirmation-buttons">
              <button className="cancel" onClick={() => setIsConfirmModalOpen(false)}>Cancel</button>
              <button className="confirm" onClick={executeTransfer}>Confirm</button>
            </div>
          </div>
        </div>
      )}

      {isDeleteConfirmOpen && (
        <div className="money-modal-overlay" onClick={() => setIsDeleteConfirmOpen(false)}>
          <div className="money-modal-content" onClick={(e) => e.stopPropagation()}>
            <h3>Delete Message</h3>
            <p>Permanently delete this message?</p>
            <div className="confirmation-buttons">
              <button className="cancel" onClick={() => setIsDeleteConfirmOpen(false)}>Cancel</button>
              <button className="confirm" onClick={executeDelete}>Confirm Delete</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default ChatPage;