import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import axios from "axios";
import { toast } from "react-toastify";
import "./ShareEventModal.css";
import { PaperPlaneRight, X, ArrowClockwise } from "phosphor-react";

const ShareEventModal = ({ isOpen, onClose, event }) => {
  // Rename 'users' to 'searchResults' for clarity, though 'users' works too
  const [searchResults, setSearchResults] = useState([]); 
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedUserId, setSelectedUserId] = useState(null);
  const [isSending, setIsSending] = useState(false);

  const token = localStorage.getItem("token");

  // Reset state when modal opens/closes
  useEffect(() => {
    if (!isOpen) {
      setSearchResults([]);
      setSearchQuery("");
      setSelectedUserId(null);
    }
  }, [isOpen]);

  // Search Logic (Debounced)
  useEffect(() => {
    if (!isOpen) return;
    
    // If search is empty, clear results and don't fetch
    if (!searchQuery.trim()) {
      setSearchResults([]);
      setLoading(false);
      return;
    }

    const searchUsers = async () => {
      setLoading(true);
      try {
        // USE THE WORKING SEARCH ENDPOINT HERE
        const { data } = await axios.get(
          `http://localhost:3000/api/users/search?q=${searchQuery}`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        setSearchResults(data);
      } catch (err) {
        console.error("Failed to search users:", err);
        // Optional: fail silently on search, or show small error
      } finally {
        setLoading(false);
      }
    };

    // Debounce: wait 300ms after typing stops before calling API
    const debounceTimer = setTimeout(() => {
      searchUsers();
    }, 300);

    return () => clearTimeout(debounceTimer);
  }, [searchQuery, token, isOpen]);

  const handleShare = async () => {
    if (!selectedUserId || !event?._id) {
      toast.warn("Please select a user to share with.");
      return;
    }

    setIsSending(true);
    try {
      await axios.post(
        `http://localhost:3000/api/chat/send/${selectedUserId}`,
        {
          content: event._id,
          messageType: "event-share",
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success(`Event shared successfully!`);
      onClose();
    } catch (err) {
      console.error("Failed to share event:", err);
      toast.error(err.response?.data?.message || "Failed to share event.");
    } finally {
      setIsSending(false);
    }
  };

  if (!isOpen) return null;

  return createPortal(
    <div className="share-modal-overlay" onClick={onClose}>
      <div className="share-modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="share-modal-header">
          <h3>Share Event</h3>
          <button onClick={onClose} className="share-modal-close-btn">
            <X size={20} />
          </button>
        </div>

        <div className="share-modal-body">
          <p className="share-modal-event-title">
            You are sharing: <strong>{event.title}</strong>
          </p>

          <input
            type="text"
            placeholder="Type name or email to search..."
            className="share-modal-search-input"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            autoFocus
          />

          <div className="share-modal-user-list">
            {loading && <div className="share-modal-status">Searching...</div>}
            
            {!loading && searchQuery && searchResults.length === 0 && (
              <div className="share-modal-status">No users found.</div>
            )}
            
            {!loading && !searchQuery && (
              <div className="share-modal-status">Type to find a user</div>
            )}

            {searchResults.map((user) => (
              <div
                key={user._id}
                className={`share-modal-user-item ${
                  selectedUserId === user._id ? "selected" : ""
                }`}
                onClick={() => setSelectedUserId(user._id)}
              >
                <div className="user-avatar">
                  {user.firstName?.[0]}
                  {user.lastName?.[0]}
                </div>
                <div className="user-info">
                  <span className="user-name">
                    {user.firstName} {user.lastName}
                  </span>
                  <span className="user-email">{user.email}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="share-modal-footer">
          <button
            className="share-modal-send-btn"
            onClick={handleShare}
            disabled={!selectedUserId || isSending}
          >
            {isSending ? (
              "Sending..."
            ) : (
              <>
                <PaperPlaneRight size={18} weight="fill" /> Send
              </>
            )}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};

export default ShareEventModal;