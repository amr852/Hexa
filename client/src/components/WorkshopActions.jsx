import React, { useState } from 'react';
import ConfirmModal from '../../components/ConfirmModal';
import axios from 'axios';
import { toast } from 'react-toastify';
import './EventCard.css'; // Import the CSS for the modal

const WorkshopActions = ({ workshop, onAction }) => {
  const [isApproveModalOpen, setIsApproveModalOpen] = useState(false);
  const [price, setPrice] = useState('');
  const [comment, setComment] = useState('');
  // Local confirm modal state for rejecting action
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [confirmTitle, setConfirmTitle] = useState('');
  const [confirmMessage, setConfirmMessage] = useState('');
  const [confirmCallback, setConfirmCallback] = useState(null);
  const [confirmType, setConfirmType] = useState('danger');
  const [confirmText, setConfirmText] = useState('Confirm');
  const [cancelText, setCancelText] = useState('Cancel');

  const openConfirmModal = (title, message, callback, type = 'danger', confirmText = 'Confirm', cancelText = 'Cancel') => {
    setConfirmTitle(title);
    setConfirmMessage(message);
    setConfirmCallback(() => callback);
    setConfirmType(type);
    setConfirmText(confirmText);
    setCancelText(cancelText);
    setShowConfirmModal(true);
  };

  const closeConfirmModal = () => {
    setShowConfirmModal(false);
    setConfirmCallback(null);
  };

  const handleConfirmModal = async () => {
    try {
      if (confirmCallback) await confirmCallback();
    } catch (err) {
      console.error('Error executing confirmation callback:', err);
      toast.error(err.response?.data?.message || 'Action failed.');
    } finally {
      closeConfirmModal();
    }
  };

  const handleApproveClick = () => {
    setIsApproveModalOpen(true);
  };

  const handleConfirmApproval = async () => {
    if (!price || isNaN(price) || Number(price) < 0) {
      toast.error('Please enter a valid, non-negative price.');
      return;
    }

    try {
      const token = localStorage.getItem("token");
      const response = await axios.put(
        `http://localhost:3000/api/events-office/workshops/${workshop._id}/accept`,
        {
          price: Number(price), // This was the missing piece
          comment: 'Workshop approved and price set.',
        },
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      toast.success(response.data.message || 'Workshop approved successfully!');
      onAction(response.data.workshop); // Pass updated workshop back to parent
      setIsApproveModalOpen(false);
    } catch (error) {
      const errorMessage = error.response?.data?.message || 'Failed to approve workshop.';
      toast.error(errorMessage);
      console.error('Approval failed:', error);
    }
  };

  const handleReject = async () => {
    const doReject = async () => {
      try {
        const token = localStorage.getItem("token");
        const response = await axios.put(
          `http://localhost:3000/api/events-office/workshops/${workshop._id}/reject`,
          { comment: 'Workshop rejected.' },
          { headers: { Authorization: `Bearer ${token}` } }
        );

        toast.success(response.data.message || 'Workshop rejected.');
        onAction(response.data.workshop);
      } catch (error) {
        const errorMessage = error.response?.data?.message || 'Failed to reject workshop.';
        toast.error(errorMessage);
        console.error('Rejection failed:', error);
      }
    };

    openConfirmModal('Reject Workshop', 'Are you sure you want to reject this workshop?', doReject, 'danger', 'Reject', 'Cancel');
  };

  if (workshop.status !== 'pending') {
    return null; // Only show actions for pending workshops
  }

  return (
    <>
      <div className="workshop-actions" style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
        <button onClick={handleApproveClick} style={{ backgroundColor: '#28a745', color: 'white', border: 'none', padding: '8px 12px', borderRadius: '4px', cursor: 'pointer' }}>
          Approve
        </button>
        <button onClick={handleReject} style={{ backgroundColor: '#dc3545', color: 'white', border: 'none', padding: '8px 12px', borderRadius: '4px', cursor: 'pointer' }}>
          Reject
        </button>
      </div>

      {isApproveModalOpen && (
        <div className="event-modal-overlay active" onClick={() => setIsApproveModalOpen(false)}>
          <div className="event-modal" onClick={(e) => e.stopPropagation()}>
            <div className="event-modal-header">
              <h3 className="event-modal-title">Set Price for "{workshop.title}"</h3>
              <button className="event-modal-close-btn" onClick={() => setIsApproveModalOpen(false)}>&times;</button>
            </div>
            <div className="event-modal-body">
              <div style={{ marginBottom: '1rem' }}>
                <label htmlFor="workshop-price" style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold' }}>
                  Workshop Price (EGP)
                </label>
                <input
                  id="workshop-price"
                  type="number"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="e.g., 150"
                  min="0"
                  style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ccc' }}
                />
              </div>
            </div>
            <div className="event-modal-footer">
              <button className="event-cancel-btn" onClick={() => setIsApproveModalOpen(false)}>
                Cancel
              </button>
              <button onClick={handleConfirmApproval} style={{ backgroundColor: '#007bff', color: 'white', border: 'none', padding: '10px 15px', borderRadius: '4px', cursor: 'pointer' }}>
                Confirm Approval
              </button>
            </div>
          </div>
        </div>
      )}
      <ConfirmModal
        isOpen={showConfirmModal}
        onClose={closeConfirmModal}
        onConfirm={handleConfirmModal}
        title={confirmTitle}
        message={confirmMessage}
        confirmText={confirmText}
        cancelText={cancelText}
        type={confirmType}
      />
    </>
  );
};

export default WorkshopActions;
