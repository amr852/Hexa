import React, { useState, useEffect, useRef, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import { toast } from "react-toastify";
import { PaperPlaneRight, ArrowLeft } from "phosphor-react";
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
      // The user object is nested under 'user' in the response
      setOtherUser(data); // Corrected: getUserById returns the user object directly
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

  // Listen for incoming messages from Socket.IO
  useEffect(() => {
    if (socket) {
      const handleNewMessage = (incomingMessage) => {
        // Check if the incoming message is part of the current conversation
        const isCurrentConversation =
          (incomingMessage.sender === currentUser._id && incomingMessage.receiver === otherUserId) ||
          (incomingMessage.sender === otherUserId && incomingMessage.receiver === currentUser._id);

        if (
          isCurrentConversation
        ) {
          setMessages((prevMessages) => [...prevMessages, incomingMessage]);
        }
      };
      socket.on("newMessage", handleNewMessage);

      return () => socket.off("newMessage", handleNewMessage);
    }
  }, [socket, otherUserId, currentUser._id]); // Add currentUser._id to dependencies
  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (newMessage.trim() === "") return;

    try {
      const { data: sentMessage } = await axios.post(
        `http://localhost:3000/api/chat/send/${otherUserId}`,
        { content: newMessage },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      // The message will be added via the socket listener for both sender and receiver
      // setMessages((prev) => [...prev, sentMessage]); // This line is no longer needed
      setNewMessage("");
    } catch (err) {
      console.error("Failed to send message", err);
      toast.error("Failed to send message.");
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
              messages.map((msg) => (
                <div
                  key={msg._id}
                  className={`message-container ${
                    msg.sender === currentUser._id ? "sent" : "received"
                  }`}
                >
                  <div className="message-bubble">
                    <p>{msg.content}</p>
                  </div>
                </div>
              ))}
            <div ref={messagesEndRef} />
          </div>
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
          </form>
      </div>
    </>
  );
};

export default ChatPage;