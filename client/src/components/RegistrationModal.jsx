import React, { useState } from 'react';
import './EventCard.css'; // Reuse the same styles

const RegistrationModal = ({ event, isOpen, onClose, onSubmit }) => {
  const user = JSON.parse(localStorage.getItem("user")) || {};
  
  const [formData, setFormData] = useState({
    firstName: user.firstName || '',
    lastName: user.lastName || '',
    email: user.email || '',
    gucId: user.gucId || ''
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit(formData);
  };

  if (!isOpen) return null;

  return (
    <div className="event-modal-overlay active" onClick={onClose}>
      <div className="event-modal" onClick={(e) => e.stopPropagation()}>
        <div className="event-modal-header">
          <h3 className="event-modal-title">Register for {event.title}</h3>
          <button className="event-modal-close-btn" onClick={onClose}>
            &times;
          </button>
        </div>
        
        <form onSubmit={handleSubmit}>
          <div className="event-modal-body">
            <div className="form-group">
              <label htmlFor="firstName">First Name *</label>
              <input
                type="text"
                id="firstName"
                name="firstName"
                value={formData.firstName}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="lastName">Last Name *</label>
              <input
                type="text"
                id="lastName"
                name="lastName"
                value={formData.lastName}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="email">Email *</label>
              <input
                type="email"
                id="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="gucId">GUC ID *</label>
              <input
                type="text"
                id="gucId"
                name="gucId"
                value={formData.gucId}
                onChange={handleChange}
                required
                placeholder="e.g., 58-24197"
              />
            </div>
          </div>

          <div className="event-modal-footer">
            <button 
              type="button" 
              className="event-delete-btn" 
              onClick={onClose}
              style={{ marginRight: '1rem' }}
            >
              Cancel
            </button>
            <button 
              type="submit" 
              className="event-expand-btn"
            >
              Submit Registration
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default RegistrationModal;
