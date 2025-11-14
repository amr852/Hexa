import React from 'react';
import './ViewModals.css'; // Reusing or creating a new CSS for modals

const ViewCommentsModal = ({ comments, onClose, isAdmin, onDeleteComment }) => {
  return (
    <div className="view-modal-overlay" onClick={onClose}>
      <div className="view-modal-content" onClick={(e) => e.stopPropagation()}>
        <h2>Comments</h2>
        {comments.length === 0 ? (
          <p>No comments yet.</p>
        ) : (
          <div className="comments-list">
            {comments.map((comment) => (
              <div key={comment._id} className="comment-item">
                <p className="comment-author">
                  <strong>{comment.user ? `${comment.user.firstName} ${comment.user.lastName}` : 'Anonymous'}</strong>:
                </p>
                <p className="comment-text">{comment.text}</p>
                {isAdmin && (
                  <button
                    className="delete-comment-btn"
                    onClick={() => onDeleteComment(comment._id)}
                  >
                    Delete
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
        <button className="view-modal-close-btn" onClick={onClose}>Close</button>
      </div>
    </div>
  );
};

export default ViewCommentsModal;
