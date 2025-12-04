import React, { useState, useEffect, useRef, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import { toast } from "react-toastify";
import { PaperPlaneRight, ArrowLeft, DotsThree, Pencil, Trash, Money, CheckCircle } from "phosphor-react";
import "./ChatPage.css";
import Header from "./components/Header";
import { useSocket } from "./SocketContext";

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

  const [isMoneyModalOpen, setIsMoneyModalOpen] = useState(false);
  const [transferAmount, setTransferAmount] = useState("");

  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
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

  useEffect(() => {
    scrollToBottom();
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

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (newMessage.trim() === "") return;

    try {
      await axios.post(
        `http://localhost:3000/api/chat/send/${otherUserId}`,
        { content: newMessage },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setNewMessage("");
    } catch (err) {
      console.error("Failed to send message", err);
      toast.error("Failed to send message.");
    }
  };

  const handleDeleteMessage = async (messageId) => {
    if (!window.confirm("Are you sure you want to delete this message?")) return;

    try {
      await axios.delete(`http://localhost:3000/api/chat/${messageId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      toast.success("Message deleted.");
      setActiveMenu(null);
    } catch (err) {
      console.error("Failed to delete message", err);
      toast.error(err.response?.data?.message || "Failed to delete message.");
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

  useEffect(() => {
    const handleClickOutside = () => setActiveMenu(null);
    if (activeMenu) {
      document.addEventListener("click", handleClickOutside);
    }
    return () => document.removeEventListener("click", handleClickOutside);
  }, [activeMenu]);

  const handleSendMoney = async (e) => {
    e.preventDefault();
    const amount = parseFloat(transferAmount);
    if (isNaN(amount) || amount <= 0) {
      toast.error("Please enter a valid positive amount.");
      return;
    }

    try {
      await axios.post(
        `http://localhost:3000/api/chat/send-money/${otherUserId}`,
        { amount },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success(`Successfully sent EGP ${amount.toFixed(2)}`);
      setIsMoneyModalOpen(false);
      setTransferAmount("");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to send money.");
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
        <div className="chat-messages">
          {loading && <p>Loading messages...</p>}
          {error && <p className="chat-error">{error}</p>}
          {!loading &&
            messages.map((msg) => {
              const isPayment = isPaymentMessage(msg);
              const isMe = msg.sender === currentUser._id;

              if (isPayment) {
                // --- RENDER PAYMENT CARD (Completely Separate HTML Structure) ---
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
                    <form className="edit-message-form" onSubmit={handleEditMessage}>
                      <input
                        type="text"
                        value={editingMessage.content}
                        onChange={(e) =>
                          setEditingMessage({ ...editingMessage, content: e.target.value })
                        }
                        autoFocus
                        onBlur={() => setEditingMessage(null)}
                      />
                      <button type="submit">Save</button>
                    </form>
                  ) : (
                    <div className="message-bubble">
                      <p>{msg.content}</p>
                      {msg.isEdited && !msg.isDeleted && (
                        <span className="edited-indicator">(edited)</span>
                      )}
                    </div>
                  )}

                  {/* Menu only for Standard Messages */}
                  {isMe && !msg.isDeleted && (
                    <div className="message-actions">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveMenu(activeMenu === msg._id ? null : msg._id);
                        }}
                        className="message-menu-button"
                      >
                        <DotsThree size={20} />
                      </button>
                      {activeMenu === msg._id && (
                        <div className="message-menu">
                          <button onClick={() => handleBeginEdit(msg)}>
                            <Pencil size={16} /> Edit
                          </button>
                          <button onClick={() => handleDeleteMessage(msg._id)}>
                            <Trash size={16} /> Delete
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          <div ref={messagesEndRef} />
        </div>
        {!editingMessage && (
          <form className="chat-input-form" onSubmit={handleSendMessage}>
            <input
              type="text"
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              placeholder="Type a message..."
              className="chat-input"
            />
            <button type="submit" className="send-button" disabled={!newMessage.trim()}>
              <PaperPlaneRight size={20} weight="fill" />
            </button>
            <button
              type="button"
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
            <form onSubmit={handleSendMoney}>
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
    </>
  );
};

export default ChatPage;