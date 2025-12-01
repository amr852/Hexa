import React, { useState, Children, cloneElement } from 'react';
import './RegistrationModal.css'; // Import the new dedicated stylesheet

const RegistrationModal = ({ event, isOpen, onClose, onSubmit, children }) => {
  const user = JSON.parse(localStorage.getItem("user")) || {};

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    paymentMethod: 'wallet', // Default payment method
    firstName: user.firstName || '',
    lastName: user.lastName || '',
    email: user.email || '',
    gucId: user.gucId || ''
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handlePaymentMethodChange = (method) => {
    setFormData(prev => ({ ...prev, paymentMethod: method }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    setIsSubmitting(true);
    try {
      await onSubmit(formData); // The parent's submit logic
    } finally {
      setIsSubmitting(false); // Re-enable the button on success or failure
    }
  };

  // if (!isOpen) return null; // <-- THIS LINE WAS THE BUG. REMOVED.

  return (
    <div className="registration-modal-overlay active" onClick={onClose}>
      <div className="registration-modal" onClick={(e) => e.stopPropagation()}>
        <div className="registration-modal-header">
          <h3 className="registration-modal-title">Register for {event.title}</h3>
          <button className="registration-modal-close-btn" onClick={onClose}>
            &times;
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="registration-modal-body">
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

            {/* Render children (EventRegistration) and pass the handler */}
            {Children.toArray(children)
              .filter(child => React.isValidElement(child))
              .map(child =>
                cloneElement(child, {
                  onPaymentMethodChange: handlePaymentMethodChange,
                  paymentMethod: formData.paymentMethod
                })
              )
            }
          </div>

          <div className="registration-modal-footer">
            <button
              type="button"
              className="registration-modal-cancel-btn"
              onClick={onClose}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="registration-modal-submit-btn" // This class is in RegistrationModal.css
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Processing...' : 'Submit Registration'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default RegistrationModal;