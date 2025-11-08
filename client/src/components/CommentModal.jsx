
import React, { useState, useEffect } from "react";
import axios from "axios";
import "./RatingModal.css"; // Using the same CSS for simplicity

const CommentModal = ({ eventId, token, existingComment, onClose, onCommentSuccess }) => {
  const [text, setText] = useState("");
  const [error, setError] = useState(null);

  useEffect(() => {
    if (existingComment) {
      setText(existingComment.text);
    }
  }, [existingComment]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!text) {
      setError("Please enter a comment.");
      return;
    }
    setError(null);

    try {
      let response;
      if (existingComment) {
        // Update existing comment
        response = await axios.put(
          `http://localhost:3000/api/comments/${existingComment._id}`,
          { text },
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );
      } else {
        // Add new comment
        response = await axios.post(
          `http://localhost:3000/api/comments`,
          { eventId, text },
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );
      }
      onCommentSuccess(response.data);
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to submit comment.");
    }
  };

  return (
    <div className="rating-modal-overlay">
      <div className="rating-modal-content">
        <h2>{existingComment ? "Edit Comment" : "Add Comment"}</h2>
        <form onSubmit={handleSubmit}>
          <textarea
            className="comment-textarea"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Write your comment here..."
            rows="5"
          ></textarea>
          {error && <div className="rating-error">{error}</div>}
          <div className="rating-modal-actions">
            <button type="submit" className="submit-rating-btn">Submit</button>
            <button type="button" className="cancel-rating-btn" onClick={onClose}>Cancel</button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CommentModal;
