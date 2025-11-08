import React from 'react';
import './ViewModals.css'; // Reusing or creating a new CSS for modals

const StarRating = ({ score }) => {
  const stars = [];
  for (let i = 1; i <= 5; i++) {
    stars.push(
      <span key={i} className={`star ${i <= score ? "filled" : ""}`}>
        &#9733;
      </span>
    );
  }
  return <div className="star-rating">{stars}</div>;
};

const ViewRatingsModal = ({ ratings, onClose }) => {
  return (
    <div className="view-modal-overlay" onClick={onClose}>
      <div className="view-modal-content" onClick={(e) => e.stopPropagation()}>
        <h2>Ratings</h2>
        {ratings.length === 0 ? (
          <p>No ratings yet.</p>
        ) : (
          <div className="ratings-list">
            {ratings.map((rating) => (
              <div key={rating._id} className="rating-item">
                <p className="rating-author">
                  <strong>{rating.user ? `${rating.user.firstName} ${rating.user.lastName}` : 'Anonymous'}</strong>:
                </p>
                <StarRating score={rating.score} />
                {rating.text && <p className="rating-text">{rating.text}</p>}
              </div>
            ))}
          </div>
        )}
        <button className="view-modal-close-btn" onClick={onClose}>Close</button>
      </div>
    </div>
  );
};

export default ViewRatingsModal;
