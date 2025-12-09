import React, { useState, useEffect, useRef, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import { toast } from "react-toastify";
import { PaperPlaneRight, ArrowLeft, DotsThree, Pencil, Trash, Money, CheckCircle, Smiley, Paperclip } from "phosphor-react";
import "./ChatPage.css";
import Header from "./components/Header";
import { useSocket } from "./SocketContext";
import { Link } from "react-router-dom";

const capitalize = (str) => str ? str.charAt(0).toUpperCase() + str.slice(1) : "";

// --- Mini Event Card for Chat (Moved outside ChatPage component) ---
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
        setEvent(null); // Ensure no stale data is shown on error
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

const ChatPage = () => {
  const { userId: otherUserId } = useParams();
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
  // --- New state for the confirmation modal ---
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [amountToConfirm, setAmountToConfirm] = useState(0);

  // --- New state for the delete confirmation modal ---
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const [messageToDelete, setMessageToDelete] = useState(null);

  const [fileToSend, setFileToSend] = useState(null);
  const [isOtherUserTyping, setIsOtherUserTyping] = useState(false);
  const [isUploading, setIsUploading] = useState(false); // State for upload in progress
  const messagesEndRef = useRef(null);
  const chatContainerRef = useRef(null); // Ref for the scrollable container
  const scrollPositionRef = useRef(null); // Ref to store scroll position
  const isInitialLoad = useRef(true); // Flag for initial message load



  const scrollToBottom = (behavior = "smooth") => {
    messagesEndRef.current?.scrollIntoView({ behavior });
  };

  const fetchOtherUserDetails = useCallback(async () => {
    try {
      const { data } = await axios.get(
        `http://localhost:3000/api/users/${otherUserId}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setOtherUser(data);
    } catch (err) {
      console.error("Failed to fetch user details", err);
      toast.error("Failed to fetch user details.");
      setError("Could not load user details.");
    }
  }, [otherUserId, token]);

  const fetchMessages = useCallback(async () => {
    // Before fetching, store the current scroll position if the user is not at the bottom
    const chatContainer = chatContainerRef.current;
    if (chatContainer) {
      const { scrollTop, scrollHeight, clientHeight } = chatContainer;
      // A small buffer (e.g., 20px) helps account for variations
      const isAtBottom = scrollHeight - scrollTop - clientHeight < 20;
      scrollPositionRef.current = isAtBottom ? null : { scrollTop, scrollHeight };
    }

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
  }, [otherUserId, token]);

  useEffect(() => {
    if (!token) {
      navigate("/login");
      return;
    }
    fetchOtherUserDetails();
    fetchMessages();
  }, [token, navigate, fetchMessages, fetchOtherUserDetails]);

  // This is the core scrolling logic that decides whether to scroll to bottom or preserve position.
  const handleScrollOnUpdate = useCallback(() => {
    const chatContainer = chatContainerRef.current;
    if (!chatContainer) return;

    // On the very first load, scroll to bottom instantly.
    if (isInitialLoad.current && messages.length > 0) {
      scrollToBottom("auto");
      isInitialLoad.current = false;
      return; // Exit after initial scroll
    }

    const { scrollTop, scrollHeight } = scrollPositionRef.current || {};
    if (scrollTop !== undefined && scrollHeight !== undefined) {
      // If a position was stored, restore it relative to the new height.
      const scrollHeightDifference = chatContainer.scrollHeight - scrollHeight;
      chatContainer.scrollTop = scrollTop + scrollHeightDifference;
      scrollPositionRef.current = null; // Reset after restoring
    } else {
      // Otherwise (if user was at the bottom), scroll to the new bottom.
      scrollToBottom("smooth");
    }
  }, [messages.length]); // Dependency on messages.length to re-evaluate isInitialLoad

  useEffect(() => {
    handleScrollOnUpdate();
  }, [messages]);

  useEffect(() => {
    if (socket) {
      const handleRefetch = () => {
        fetchMessages();
      };
      socket.on("refetchMessages", handleRefetch);
      return () => socket.off("refetchMessages", handleRefetch);
    }
  }, [socket, fetchMessages]);

  // NEW: ResizeObserver to handle layout shifts from images, event cards, etc.
  useEffect(() => {
    const chatContainer = chatContainerRef.current;
    if (!chatContainer) return;

    const resizeObserver = new ResizeObserver(() => {
      // If scrollPositionRef is null, it means the user was at the bottom
      // when the last message came in. We should force scroll to bottom on any resize
      // to keep them anchored there as content (like event cards) loads.
      if (scrollPositionRef.current === null) {
        scrollToBottom("auto"); // Use "auto" for an instant jump.
      }
      // If they had scrolled up, we don't do anything, preserving their position.
    });

    resizeObserver.observe(chatContainer);

    return () => resizeObserver.disconnect(); // Cleanup on unmount
  }, [handleScrollOnUpdate]);

  // Listen for typing indicator from socket
  useEffect(() => {
    if (socket) {
      const handleTyping = ({ isTyping }) => {
        setIsOtherUserTyping(isTyping);
      };

      socket.on('typing-indicator', handleTyping);

      // Clean up the listener when the component unmounts or socket changes
      return () => socket.off('typing-indicator', handleTyping);
    }
  }, [socket]);

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (newMessage.trim() === "" && !fileToSend) return;
    if (isUploading) return; // Prevent sending while an upload is in progress

    if (fileToSend) setIsUploading(true); // Set uploading state to true

    const formData = new FormData();
    formData.append('content', newMessage);
    if (fileToSend) {
      formData.append('chatFile', fileToSend);
    }

    try {
      await axios.post(`http://localhost:3000/api/chat/send/${otherUserId}`, formData, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'multipart/form-data',
        },
      });

      setNewMessage("");
      setFileToSend(null); // Clear the file after sending

      // Notify that typing has stopped after sending
      if (socket) {
        socket.emit('stop-typing', { receiverId: otherUserId });
      }
    } catch (err) {
      console.error("Failed to send message", err);
      toast.error("Failed to send message.");
    } finally {
      if (fileToSend) setIsUploading(false); // Reset uploading state
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 10 * 1024 * 1024) { // 10MB limit
        toast.error("File is too large. Maximum size is 10MB.");
        return;
      }
      setFileToSend(file);
      // Optionally set the input text to the filename
      if (!newMessage) {
        setNewMessage(file.name);
      }
    }
  };

  const handleInitiateDelete = (messageId) => {
    setMessageToDelete(messageId);
    setIsDeleteConfirmOpen(true);
    setActiveMenu(null); // Close the three-dots menu
  };

  const executeDelete = async () => {
    if (!messageToDelete) return;
    try {
      await axios.delete(`http://localhost:3000/api/chat/${messageToDelete}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      toast.success("Message deleted.");
      // The socket event will trigger a refetch, no need to call fetchMessages()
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
      toast.success("Message updated.");
      setEditingMessage(null);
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
    
    // Position menu above the button, slightly to the right
    let top = rect.top - 8; // 8px above the button
    let left = rect.left - 100; // Align to the left of the button
    
    // Check if menu would go off-screen vertically
    const menuHeight = 100; // Approximate menu height
    if (top - menuHeight < 0) {
      // Position below instead
      top = rect.bottom + 8;
    }
    
    // Check if menu would go off-screen horizontally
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
    
    // Close the first modal and open the confirmation modal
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
      
      // Close all modals and reset state
      setIsConfirmModalOpen(false);
      setTransferAmount("");
      setAmountToConfirm(0);

    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to send money.");
      // If it fails, close the confirm modal so the user can try again.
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
      // The socket event "refetchMessages" will handle the UI update
    } catch (err) {
      console.error("Failed to add reaction", err);
      toast.error("Could not add reaction.");
    }
  };


  // Improved Helper: Checks for 'system-payment' OR strict regex match for "EGP"
  const isPaymentMessage = (msg) => {
    if (msg.messageType === 'system-payment') return true;
    // Regex looks for "EGP" followed by any whitespace and a digit (e.g., "EGP 50", "EGP50")
    // The 'i' flag makes it case insensitive
    const moneyRegex = /EGP\s*\d/i; 
    return moneyRegex.test(msg.content);
  };

  // Helper to extract amount number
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

  return (
    <>
      <Header />
      <div className="chat-page-container">
        <div className="chat-header">
          <button onClick={() => navigate(-1)} className="back-button">
            <ArrowLeft size={20} />
          </button>
          <h3>
            Chat with{" "}
            {otherUser
              ? `${otherUser.firstName || ""} ${otherUser.lastName || ""}`.trim() || "User"
              : "Loading..."}
          </h3>
        </div>
        <div className="chat-messages" ref={chatContainerRef}>
          {loading && <p>Loading messages...</p>}
          {error && <p className="chat-error">{error}</p>}
          {!loading &&
            messages.map((msg) => {
              const isPayment = isPaymentMessage(msg);
              const isMe = msg.sender === currentUser._id;
              const isEventShare = msg.messageType === 'event-share';
              const isImage = msg.messageType === 'image';
              const isFile = msg.messageType === 'file';
              const groupedReactions = groupReactions(msg.reactions);

              // Check for event share FIRST
              if (isEventShare) {
                const eventId = msg.content;
                return (
                  <div key={msg._id} className={`message-container ${isMe ? "sent" : "received"}`}><ChatEventCard eventId={eventId} token={token} /></div>
                )
              }

              if (isPayment) {
                return (
                  <div 
                    key={msg._id} 
                    className={`payment-wrapper ${isMe ? "right" : "left"}`}
                  >
                    <div className="hexa-pay-card">
                      <div className="hexa-pay-brand">
                        <Money size={20} weight="fill" style={{ marginRight: '6px' }} />
                        HEXA PAY
                      </div>
                      <div className="hexa-pay-content">
                        <span className="pay-label">
                          {isMe ? 'Transfer Sent' : 'Funds Received'}
                        </span>
                        <span className="pay-amount">
                          {getAmount(msg.content)}
                        </span>
                      </div>
                      <div className="hexa-pay-footer">
                        <CheckCircle size={16} weight="fill" />
                        <span>Transaction Verified • {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      </div>
                    </div>
                  </div>
                );
              }

              // --- RENDER STANDARD MESSAGE ---
              return (
                <div
                  key={msg._id}
                  className={`message-container ${isMe ? "sent" : "received"}`}
                >
                  {editingMessage?._id === msg._id ? (
                    <form className="edit-message-form" onSubmit={handleEditMessage} onClick={(e) => e.stopPropagation()}>
                      <div className="message-bubble">
                        {/* This part is now technically unreachable for images but kept for safety */}
                        {isImage && (
                          <img src={msg.file.url} alt={msg.file.originalName} className="chat-image" />
                        )}
                        <div className="edit-input-wrapper">
                          <input
                            type="text"
                            value={editingMessage.content}
                            onChange={(e) =>
                              setEditingMessage({ ...editingMessage, content: e.target.value })
                            }
                            autoFocus
                            onKeyDown={(e) => {
                              if (e.key === 'Escape') setEditingMessage(null);
                            }}
                          />
                          <div className="edit-actions">
                            <button type="button" onClick={() => setEditingMessage(null)}>Cancel</button>
                            <button type="submit">Save</button>
                          </div>
                        </div>
                      </div>
                    </form>
                  ) : (
                    <div className="message-bubble" onClick={(e) => {
                      if (activeMenu) e.stopPropagation(); }}>
                      {msg.isDeleted ? (
                        <p>{msg.content}</p> // Render only the "deleted" message
                      ) : isImage ? (
                        <>
                          <a href={msg.file.url} target="_blank" rel="noopener noreferrer">
                            <img src={msg.file.url} alt={msg.file.originalName} className="chat-image" />
                          </a>
                          {msg.content !== msg.file.originalName && <p>{msg.content}</p>}
                        </>
                      ) : isFile ? (
                        <>
                          <a 
                            href={msg.file.url} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="file-link"
                          >
                            <div className="file-preview">
                              <span className="file-icon">📄</span>
                              <span className="file-name">{msg.file.originalName}</span>
                            </div>
                          </a>
                          {msg.content !== msg.file.originalName && <p>{msg.content}</p>}
                        </>
                      ) : (
                        <p>{msg.content}</p>
                      )}
                      {msg.isEdited && !msg.isDeleted && (
                        <span className="edited-indicator">(edited)</span>
                      )}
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

                  {/* Menu only for Standard Messages and not deleted */}
                  {isMe && !msg.isDeleted && (
                    <div className="message-actions">
                      <button
                        onClick={(e) => handleMenuClick(msg._id, e)}
                        className="message-menu-button"
                      >
                        <DotsThree size={20} />
                      </button>
                      {activeMenu === msg._id && (
                        <div 
                          className="message-menu"
                          style={{ top: menuPosition.top, left: menuPosition.left }}
                        >
                          {/* --- Conditionally render Edit button --- */}
                          {!isImage && !isFile && (
                            <button onClick={() => handleBeginEdit(msg)} >
                              <Pencil size={16} /> Edit
                            </button>
                          )}
                          <button onClick={() => handleInitiateDelete(msg._id)}>
                            <Trash size={16} /> Delete
                          </button>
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
            <label htmlFor="file-upload" className={`attachment-button ${isUploading ? 'disabled' : ''}`}>
              <Paperclip size={22} />
            </label>
            <input
              id="file-upload"
              disabled={isUploading}
              type="file"
              onChange={handleFileChange}
            />
            <input
              type="text"
              value={newMessage}
              disabled={isUploading}
              onChange={(e) => {
                setNewMessage(e.target.value);
                if (!socket) return;

                // Emit "typing" event
                socket.emit('typing', { receiverId: otherUserId });

                // Set a timeout to emit "stop-typing" after a delay
                const typingTimeout = setTimeout(() => {
                  socket.emit('stop-typing', { receiverId: otherUserId });
                }, 2000); // 2 seconds delay

                return () => clearTimeout(typingTimeout);
              }}
              placeholder="Type a message..."
              className="chat-input"
            />
            <button type="submit" className="send-button" disabled={(!newMessage.trim() && !fileToSend) || isUploading}>
              <PaperPlaneRight size={20} weight="fill" />
            </button>
            <button
              type="button"
              disabled={isUploading}
              className="money-button"
              onClick={() => setIsMoneyModalOpen(true)}
            >
              <Money size={22} />
            </button>
          </form>
        )}
      </div>
      {/* Send Money Modal */}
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

      {/* Confirmation Modal */}
      {isConfirmModalOpen && (
        <div className="money-modal-overlay" onClick={() => setIsConfirmModalOpen(false)}>
          <div className="money-modal-content" onClick={(e) => e.stopPropagation()}>
            <h3>Confirm Transfer</h3>
            <p>
              Are you sure you want to send{" "}
              <strong>EGP {amountToConfirm.toFixed(2)}</strong> to{" "}
              {otherUser?.firstName || "this user"}?
            </p>
            <div className="confirmation-buttons">
              <button className="cancel" onClick={() => setIsConfirmModalOpen(false)}>Cancel</button>
              <button className="confirm" onClick={executeTransfer}>Confirm</button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {isDeleteConfirmOpen && (
        <div className="money-modal-overlay" onClick={() => setIsDeleteConfirmOpen(false)}>
          <div className="money-modal-content" onClick={(e) => e.stopPropagation()}>
            <h3>Delete Message</h3>
            <p>
              Are you sure you want to permanently delete this message? This action cannot be undone.
            </p>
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