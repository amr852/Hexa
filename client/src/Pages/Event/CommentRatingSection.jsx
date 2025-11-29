import React, { useState } from "react";
import "./CommentRatingSection.css";

// Mock data for initial comments and ratings
const mockComments = [
  {
    id: 1,
    user: {
      firstName: "John",
      lastName: "Doe",
      profilePicture: "https://via.placeholder.com/40",
    },
    score: 5,
    text: "This was an amazing workshop! Learned so much.",
    createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(), // 2 hours ago
  },
  {
    id: 2,
    user: {
      firstName: "Jane",
      lastName: "Smith",
      profilePicture: "https://via.placeholder.com/40",
    },
    score: 4,
    text: "Great event, well organized. The location was a bit crowded though.",
    createdAt: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(), // 1 day ago
  },
  {
    id: 3,
    user: {
      firstName: "Sam",
      lastName: "Wilson",
      profilePicture: "https://via.placeholder.com/40",
    },
    score: null, // User only left a comment
    text: "When is the next one?",
    createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(), // 2 days ago
  },
];

// A simple Star component for display and input
const Star = ({ filled, onClick }) => (
  <span className={`star ${filled ? "filled" : ""}`} onClick={onClick}>
    ★
  </span>
);

const CommentRatingSection = ({ eventId }) => {
  const [comments, setComments] = useState(mockComments);
  const [newComment, setNewComment] = useState("");
  const [newRating, setNewRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!newComment && newRating === 0) {
      alert("Please add a rating or a comment before submitting.");
      return;
    }

    // This is where you'll later call the backend API
    const newSubmission = {
      id: Date.now(),
      user: {
        firstName: "Current",
        lastName: "User",
        profilePicture:
          "https://static.vecteezy.com/system/resources/thumbnails/009/292/244/small/default-avatar-icon-of-social-media-user-vector.jpg",
      },
      score: newRating > 0 ? newRating : null,
      text: newComment,
      createdAt: new Date().toISOString(),
    };

    setComments([newSubmission, ...comments]);
    setNewComment("");
    setNewRating(0);
  };

  return (
    <div className="comment-rating-section">
      <h2>Ratings & Comments</h2>

      {/* Form for new comment/rating */}
      <form className="comment-form" onSubmit={handleSubmit}>
        <div className="comment-input-area">
          <img
            src="https://static.vecteezy.com/system/resources/thumbnails/009/292/244/small/default-avatar-icon-of-social-media-user-vector.jpg"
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
            disabled={!newComment && newRating === 0}
          >
            Submit
          </button>
        </div>
      </form>

      {/* List of existing comments */}
      <div className="comments-list">
        {comments.map((comment) => (
          <div key={comment.id} className="comment-item">
            <img
              src={comment.user.profilePicture}
              alt={`${comment.user.firstName}'s avatar`}
              className="user-avatar"
            />
            <div className="comment-body">
              <div className="comment-header">
                <span className="user-name">{`${comment.user.firstName} ${comment.user.lastName}`}</span>
                <span className="comment-date">
                  {new Date(comment.createdAt).toLocaleDateString()}
                </span>
              </div>
              {comment.score && (
                <div className="comment-rating-display">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star key={star} filled={star <= comment.score} />
                  ))}
                </div>
              )}
              <p className="comment-text">{comment.text}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default CommentRatingSection;
