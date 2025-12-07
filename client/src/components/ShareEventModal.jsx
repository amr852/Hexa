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
  const [recentUsers, setRecentUsers] = useState([]);
  const [loadingRecents, setLoadingRecents] = useState(false);

  const token = localStorage.getItem("token");
  const currentUser = JSON.parse(localStorage.getItem("user"));
  // Create a user-specific key to prevent all users from sharing the same list
  const storageKey = `recentShareIds_${currentUser?._id}`;
  const MAX_RECENTS = 5;

  // Reset state when modal opens/closes
  useEffect(() => {
    if (!isOpen) {
      setSearchResults([]);
      setSearchQuery("");
      setSelectedUserId(null);
      setRecentUsers([]); // Clear recents when closed to refetch next time
    }
  }, [isOpen]);

  // Add a user to the recents list in localStorage
  const addRecentShareId = (userId) => {
    if (!userId || !storageKey) return;
    let recentIds = JSON.parse(localStorage.getItem(storageKey)) || [];
    // Remove user if already present, to move them to the front
    recentIds = recentIds.filter(id => id !== userId);
    recentIds.unshift(userId); // Add to the front
    localStorage.setItem(storageKey, JSON.stringify(recentIds.slice(0, MAX_RECENTS)));
  };

  // Fetch recent users when modal opens
  useEffect(() => {
    if (!isOpen || !storageKey) return;

    const fetchRecentUsers = async () => {
      const recentIds = JSON.parse(localStorage.getItem(storageKey)) || [];
      if (recentIds.length === 0) return;

      setLoadingRecents(true);
      try {
        // Fetch user details for each recent ID
        const userPromises = recentIds.map(id =>
          axios.get(`http://localhost:3000/api/users/${id}`, {
            headers: { Authorization: `Bearer ${token}` },
          })
        );
        const userResponses = await Promise.all(userPromises);
        // Filter out any null responses in case a user was deleted
        setRecentUsers(userResponses.map(res => res.data).filter(Boolean));
      } catch (err) {
        console.error("Failed to fetch recent users:", err);
        // Clear bad data from storage if fetching fails
        localStorage.removeItem(storageKey);
      } finally {
        setLoadingRecents(false);
      }
    };

    fetchRecentUsers();
  }, [isOpen, token, storageKey]);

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
      addRecentShareId(selectedUserId); // Add to recents on success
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

          {/* --- RECENT USERS SECTION --- */}
          {(loadingRecents || recentUsers.length > 0) && (
            <div className="share-modal-recents-container">
              <h4 className="share-modal-section-title">Recent</h4>
              {loadingRecents ? (
                <div className="share-modal-status">Loading recents...</div>
              ) : (
                <div className="share-modal-user-list compact">
                  {recentUsers.map((user) => (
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
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          <input
            type="text"
            placeholder="Type name or email to search..."
            className="share-modal-search-input"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            autoFocus
          />

          {/* --- SEARCH RESULTS SECTION --- */}
          <div className="share-modal-user-list">
            {loading && <div className="share-modal-status">Searching...</div>}
            
            {!loading && searchQuery && searchResults.length === 0 && (
              <div className="share-modal-status">No users found.</div>
            )}
            
            {!loading && !searchQuery && searchResults.length === 0 && (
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