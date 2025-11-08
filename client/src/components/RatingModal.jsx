import React, { useState } from "react";
import axios from "axios";
import "./RatingModal.css";

const RatingModal = ({ eventId, token, onClose, onRatingSuccess }) => {
  const [score, setScore] = useState(0);
  const [error, setError] = useState(null);

  const handleRating = async (e) => {
    e.preventDefault();
    if (score === 0) {
      setError("Please select a rating.");
      return;
    }
    setError(null);
    try {
      const response = await axios.post(
        `http://localhost:3000/api/users/events/${eventId}/rate`,
        { score },
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      onRatingSuccess(response.data);
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to submit rating.");
    }
  };

  return (
    <div className="rating-modal-overlay">
      <div className="rating-modal-content">
        <h2>Rate this Event</h2>
        <form onSubmit={handleRating}>
          <div className="star-rating">
            {[...Array(5)].map((_, index) => {
              const ratingValue = index + 1;
              return (
                <label key={ratingValue}>
                  <input
                    type="radio"
                    name="rating"
                    value={ratingValue}
                    onClick={() => setScore(ratingValue)}
                  />
                  <span className={ratingValue <= score ? "star-filled" : "star-empty"}>&#9733;</span>
                </label>
              );
            })}
          </div>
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

export default RatingModal;
