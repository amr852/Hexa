import React, { useState, useEffect, useCallback } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import ConfirmModal from "../../components/ConfirmModal";
import "./CommentRatingSection.css";

// A simple Star component for display and input
const Star = ({ filled, onClick, onMouseEnter, onMouseLeave }) => (
  <span 
    className={`star ${filled ? "filled" : ""}`} 
    onClick={onClick}
    onMouseEnter={onMouseEnter}
    onMouseLeave={onMouseLeave}
  >
    ★
  </span>
);

const CommentRatingSection = ({ eventId }) => {
  const [submissions, setSubmissions] = useState([]); // merged comments & ratings
  const [loading, setLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [newComment, setNewComment] = useState("");
  const [newRating, setNewRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  
  // Edit state
  const [editingId, setEditingId] = useState(null);
  const [editText, setEditText] = useState("");
  const [editScore, setEditScore] = useState(0);
  const [editHoverRating, setEditHoverRating] = useState(0);
  
  // Confirm modal state
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const user = JSON.parse(localStorage.getItem("user")) || {};
  const currentUserId = user.id || user._id; // Handle both id and _id
  const isAdmin = user.role === "admin";

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!newComment && newRating === 0) {
      toast.warning("Please add a rating or a comment before submitting.");
      return;
    }
    if (!eventId) return toast.error("Event not specified.");

    const token = localStorage.getItem("token");
    if (!token) {
      toast.error("Please login to comment or rate.");
      return;
    }

    setIsSubmitting(true);
    const headers = { headers: { Authorization: `Bearer ${token}` } };

    try {
      // If user gave a rating, submit rating (it can include a text)
      if (newRating > 0) {
        const payload = { eventId, score: newRating, text: newComment };
        const res = await axios.post("http://localhost:3000/api/ratings", payload, headers);
        if (res?.data?.rating) {
          toast.success("Rating submitted.");
          fetchCommentsAndRatings();
        }
      } else {
        // only a comment
        const payload = { eventId, text: newComment };
        const res = await axios.post("http://localhost:3000/api/comments", payload, headers);
        if (res?.data?.comment) {
          toast.success("Comment submitted.");
          fetchCommentsAndRatings();
        }
      }

      // reset inputs
      setNewComment("");
      setNewRating(0);
    } catch (err) {
      console.error("Submit failed:", err);
      const msg = err.response?.data?.message || "Failed to submit. Please try again.";
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEdit = (sub) => {
    setEditingId(sub._id);
    setEditText(sub.text || "");
    setEditScore(sub.score || 0);
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setEditText("");
    setEditScore(0);
    setEditHoverRating(0);
  };

  const handleSaveEdit = async (sub) => {
    const token = localStorage.getItem("token");
    if (!token) return toast.error("Please login to edit.");

    const headers = { headers: { Authorization: `Bearer ${token}` } };

    try {
      if (sub.type === "rating") {
        // Update rating
        await axios.put(
          `http://localhost:3000/api/ratings/${sub._id}`,
          { score: editScore, text: editText },
          headers
        );
        toast.success("Rating updated successfully.");
      } else {
        // Update comment
        await axios.put(
          `http://localhost:3000/api/comments/${sub._id}`,
          { text: editText },
          headers
        );
        toast.success("Comment updated successfully.");
      }
      
      handleCancelEdit();
      fetchCommentsAndRatings();
    } catch (err) {
      console.error("Edit failed:", err);
      toast.error(err.response?.data?.message || "Failed to update.");
    }
  };

  const handleDelete = async (sub) => {
    setDeleteTarget(sub);
    setShowConfirmModal(true);
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;

    const token = localStorage.getItem("token");
    if (!token) return toast.error("Please login to delete.");

    const headers = { headers: { Authorization: `Bearer ${token}` } };

    try {
      if (deleteTarget.type === "rating") {
        await axios.delete(`http://localhost:3000/api/ratings/${deleteTarget._id}`, headers);
        toast.success("Rating deleted successfully.");
      } else {
        await axios.delete(`http://localhost:3000/api/comments/${deleteTarget._id}`, headers);
        toast.success("Comment deleted successfully.");
      }
      
      fetchCommentsAndRatings();
    } catch (err) {
      console.error("Delete failed:", err);
      toast.error(err.response?.data?.message || "Failed to delete.");
    }
  };

  const fetchCommentsAndRatings = useCallback(async () => {
    if (!eventId) return;
    setLoading(true);
    const token = localStorage.getItem("token");
    const headers = token ? { headers: { Authorization: `Bearer ${token}` } } : {};
    try {
      const [commentsRes, ratingsRes] = await Promise.all([
        axios.get(`http://localhost:3000/api/comments/event/${eventId}`, headers),
        axios.get(`http://localhost:3000/api/ratings/event/${eventId}`, headers),
      ]);

      // Merge into a displayable list and sort by createdAt descending
      const commentsList = (commentsRes.data || []).map((c) => ({ ...c, type: 'comment' }));
      const ratingsList = (ratingsRes.data || []).map((r) => ({ ...r, type: 'rating' }));
      const combined = [...commentsList, ...ratingsList];
      combined.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      setSubmissions(combined);
    } catch (err) {
      console.error('Failed to load comments/ratings:', err);
      toast.error('Failed to load comments or ratings.');
    } finally {
      setLoading(false);
    }
  }, [eventId]);

  useEffect(() => {
    fetchCommentsAndRatings();
  }, [fetchCommentsAndRatings]);

  return (
    <div className="comment-rating-section">
      <h2>Ratings & Comments</h2>

      {/* Form for new comment/rating */}
      <form className="comment-form" onSubmit={handleSubmit}>
        <div className="comment-input-area">
          <img
            src={user.profilePicture || "https://static.vecteezy.com/system/resources/thumbnails/009/292/244/small/default-avatar-icon-of-social-media-user-vector.jpg"}
            alt="Your avatar"
            className="user-avatar"
          />
          <div className="input-fields">
            <div className="star-rating-input">
              {[1, 2, 3, 4, 5].map((star) => (
                <Star
                  key={star}
                  filled={star <= (hoverRating || newRating)}
                  onClick={() => setNewRating(star)}
                  onMouseEnter={() => setHoverRating(star)}
                  onMouseLeave={() => setHoverRating(0)}
                />
              ))}
            </div>
            <textarea
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              placeholder="Add a comment..."
            />
          </div>
        </div>
        <div className="form-actions">
          <button
            type="submit"
            className="submit-btn"
            disabled={isSubmitting || (!newComment && newRating === 0)}
          >
            {isSubmitting ? "Submitting..." : "Submit"}
          </button>
        </div>
      </form>

      {/* List of merged comments & ratings */}
      <div className="comments-list">
        {loading && <div className="status">Loading comments & ratings...</div>}
        {!loading && submissions.length === 0 && (
          <div className="status">No comments or ratings yet.</div>
        )}
        {submissions.map((sub) => {
          const isOwner = sub.user?._id?.toString() === currentUserId?.toString();
          const isEditing = editingId === sub._id;

          return (
            <div key={sub._id || sub.id} className="comment-item">
              <img
                src={sub.user?.profilePicture || "https://static.vecteezy.com/system/resources/thumbnails/009/292/244/small/default-avatar-icon-of-social-media-user-vector.jpg"}
                alt={`${sub.user?.firstName || ''}'s avatar`}
                className="user-avatar"
              />
              <div className="comment-body">
                <div className="comment-header">
                  <span className="user-name">{`${sub.user?.firstName || ''} ${sub.user?.lastName || ''}`}</span>
                  <div className="comment-header-right">
                    <span className="comment-date">
                      {new Date(sub.createdAt).toLocaleDateString()}
                    </span>
                    
                    {/* Show Edit button if user is the owner */}
                    {isOwner && !isEditing && (
                      <button
                        className="btn-edit-comment"
                        onClick={() => handleEdit(sub)}
                        title="Edit"
                      >
                        ✏️
                      </button>
                    )}
                    
                    {/* Show Delete button if user is admin */}
                    {isAdmin && !isEditing && (
                      <button
                        className="btn-delete-comment"
                        onClick={() => handleDelete(sub)}
                        title="Delete"
                      >
                        🗑️
                      </button>
                    )}
                  </div>
                </div>
                
                {isEditing ? (
                  // Edit mode
                  <div className="edit-mode">
                    {sub.type === "rating" && (
                      <div className="star-rating-input">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star
                            key={star}
                            filled={star <= (editHoverRating || editScore)}
                            onClick={() => setEditScore(star)}
                            onMouseEnter={() => setEditHoverRating(star)}
                            onMouseLeave={() => setEditHoverRating(0)}
                          />
                        ))}
                      </div>
                    )}
                    <textarea
                      value={editText}
                      onChange={(e) => setEditText(e.target.value)}
                      className="edit-textarea"
                    />
                    <div className="edit-actions">
                      <button
                        className="btn-save"
                        onClick={() => handleSaveEdit(sub)}
                      >
                        Save
                      </button>
                      <button
                        className="btn-cancel"
                        onClick={handleCancelEdit}
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  // Display mode
                  <>
                    {sub.score && (
                      <div className="comment-rating-display">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star key={star} filled={star <= sub.score} />
                        ))}
                      </div>
                    )}
                    {sub.text && <p className="comment-text">{sub.text}</p>}
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Confirm Delete Modal */}
      <ConfirmModal
        isOpen={showConfirmModal}
        onClose={() => {
          setShowConfirmModal(false);
          setDeleteTarget(null);
        }}
        onConfirm={confirmDelete}
        title="Delete Confirmation"
        message={`Are you sure you want to delete this ${deleteTarget?.type}? This action cannot be undone.`}
        confirmText="Delete"
        cancelText="Cancel"
        type="danger"
      />
    </div>
  );
};

export default CommentRatingSection;