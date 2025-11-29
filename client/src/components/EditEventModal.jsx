import React, { useState, useEffect, useCallback } from 'react';
import './EditEventModal.css'; // Reuse styles from EventCard

const EditEventModal = ({ event, isOpen, onClose, onSave, onUpdate }) => {
  const [formData, setFormData] = useState({ allowedRoles: [] });
  const [error, setError] = useState('');
  
  useEffect(() => {
    if (event) {
      setFormData({
        title: event.title || '',
        description: event.description || '',
        startDate: event.startDate ? new Date(event.startDate).toISOString().slice(0, 16) : '',
        endDate: event.endDate ? new Date(event.endDate).toISOString().slice(0, 16) : '',
        location: event.location?.campus || event.location?.city || '',
        capacity: event.capacity || '',
        price: event.price ?? '',
        registrationDeadline: event.meta?.registrationDeadline ? new Date(event.meta.registrationDeadline).toISOString().slice(0, 16) : '',
        agenda: event.agenda || '',
        website: event.website || '',
        budget: event.budget || '',
        fundingSource: event.fundingSource || '',
        extraResources: event.extraResources || '',
        allowedRoles: event.allowedRoles || [], // Initialize allowedRoles
      });
    }
  }, [event]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleRoleChange = useCallback((e) => {
    const { value, checked } = e.target;
    setFormData(prev => {
      const currentRoles = prev.allowedRoles || [];
      if (checked) {
        return { ...prev, allowedRoles: [...currentRoles, value] };
      } else {
        return { ...prev, allowedRoles: currentRoles.filter(role => role !== value) };
      }
    });
  }, []);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (new Date(formData.endDate) < new Date(formData.startDate)) {
      setError('End date cannot be before the start date.');
      return;
    }
    setError('');

    // Prepare payload, nesting deadline in meta for trip/bazaar
    const payload = { ...formData };
    if ((event.type === 'trip' || event.type === 'bazaar') && payload.registrationDeadline) {
      payload.meta = {
        ...event.meta, // Preserve other meta fields
        registrationDeadline: payload.registrationDeadline,
      };
      // The top-level field is no longer needed in the payload
      delete payload.registrationDeadline;
    }

    const saver = onSave || onUpdate;
    if (saver) {
      saver(event._id, payload);
    } else {
      console.warn('No onSave/onUpdate handler provided to EditEventModal');
    }
  };

  if (!isOpen || !event) {
    return null;
  }

  const renderRoleCheckboxes = () => (
    <div className="form-group">
      <label>Allowed Roles</label>
      <div className="role-options-edit">
        {['student', 'ta', 'staff', 'professor'].map(role => (
          <div key={role} className="role-option">
            <input
              type="checkbox"
              id={`edit-role-${role}`}
              value={role}
              checked={formData.allowedRoles.includes(role)}
              onChange={handleRoleChange}
            />
            <label htmlFor={`edit-role-${role}`}>
              {role.charAt(0).toUpperCase() + role.slice(1)}
            </label>
          </div>
        ))}
      </div>
      <small>Leave all unchecked to make the event visible to everyone.</small>
    </div>
  );

  const renderFields = () => {
    switch (event.type) {
      case 'trip':
        return (
          <>
            <div className="form-group">
              <label>Trip Name</label>
              <input name="title" value={formData.title} onChange={handleChange} placeholder="Trip Name" required />
            </div>
            <div className="form-group">
              <label>Short Description</label>
              <textarea name="description" value={formData.description} onChange={handleChange} placeholder="Short Description" required></textarea>
            </div>
            <div className="form-group">
              <label>Start Date & Time</label>
              <input name="startDate" type="datetime-local" value={formData.startDate} onChange={handleChange} required />
            </div>
            <div className="form-group">
              <label>End Date & Time</label>
              <input name="endDate" type="datetime-local" value={formData.endDate} onChange={handleChange} required />
            </div>
            <div className="form-group">
              <label>Location</label>
              <input name="location" value={formData.location} onChange={handleChange} placeholder="Location" required />
            </div>
            <div className="form-group">
              <label>Capacity</label>
              <input name="capacity" type="number" value={formData.capacity} onChange={handleChange} placeholder="Capacity" required />
            </div>
            <div className="form-group">
              <label>Price</label>
              <input name="price" type="number" value={formData.price} onChange={handleChange} placeholder="Price" required />
            </div>
            <div className="form-group">
              <label>Registration Deadline</label>
              <input name="registrationDeadline" type="datetime-local" value={formData.registrationDeadline} onChange={handleChange} required />
            </div>
            {renderRoleCheckboxes()}
          </>
        );
      case 'bazaar':
        return (
            <>
              <div className="form-group">
                <label>Bazaar Name</label>
                <input name="title" value={formData.title} onChange={handleChange} placeholder="Bazaar Name" required />
              </div>
              <div className="form-group">
                <label>Short Description</label>
                <textarea name="description" value={formData.description} onChange={handleChange} placeholder="Short Description" required></textarea>
              </div>
              <div className="form-group">
                <label>Start Date & Time</label>
                <input name="startDate" type="datetime-local" value={formData.startDate} onChange={handleChange} required />
              </div>
              <div className="form-group">
                <label>End Date & Time</label>
                <input name="endDate" type="datetime-local" value={formData.endDate} onChange={handleChange} required />
              </div>
              <div className="form-group">
                <label>Location</label>
                <input name="location" value={formData.location} onChange={handleChange} placeholder="Location" required />
              </div>
              <div className="form-group">
                <label>Registration Deadline</label>
                <input name="registrationDeadline" type="datetime-local" value={formData.registrationDeadline} onChange={handleChange} required />
              </div>
              {renderRoleCheckboxes()}
            </>
          );
      case 'conference':
        return (
            <>
              <div className="form-group">
                <label>Conference Name</label>
                <input name="title" value={formData.title} onChange={handleChange} placeholder="Conference Name" required />
              </div>
              <div className="form-group">
                <label>Short Description</label>
                <textarea name="description" value={formData.description} onChange={handleChange} placeholder="Short Description" required></textarea>
              </div>
              <div className="form-group">
                <label>Full Agenda</label>
                <textarea name="agenda" value={formData.agenda} onChange={handleChange} placeholder="Full Agenda" required></textarea>
              </div>
              <div className="form-group">
                <label>Start Date & Time</label>
                <input name="startDate" type="datetime-local" value={formData.startDate} onChange={handleChange} required />
              </div>
              <div className="form-group">
                <label>End Date & Time</label>
                <input name="endDate" type="datetime-local" value={formData.endDate} onChange={handleChange} required />
              </div>
              <div className="form-group">
                <label>Conference Website</label>
                <input name="website" value={formData.website} onChange={handleChange} placeholder="Conference Website" />
              </div>
              <div className="form-group">
                <label>Required Budget</label>
                <input name="budget" type="number" value={formData.budget} onChange={handleChange} placeholder="Required Budget" required />
              </div>
              <div className="form-group">
                <label>Funding Source</label>
                <input name="fundingSource" value={formData.fundingSource} onChange={handleChange} placeholder="Funding Source (External or GUC)" required />
              </div>
              <div className="form-group">
                <label>Extra Resources</label>
                <textarea name="extraResources" value={formData.extraResources} onChange={handleChange} placeholder="Extra Required Resources"></textarea>
              </div>
              {renderRoleCheckboxes()}
            </>
          );
      default:
        return <p>This event type cannot be edited.</p>;
    }
  };

  return (
    <div className="event-modal-overlay active" onClick={onClose}>
      <div className="event-modal" onClick={(e) => e.stopPropagation()}>
        <div className="event-modal-header">
          <h3 className="event-modal-title">Edit {event.title}</h3>
          <button className="event-modal-close-btn" onClick={onClose}>
            &times;
          </button>
        </div>
        <div className="event-modal-body">
          <form onSubmit={handleSubmit}>
            {error && <p style={{ color: 'red' }}>{error}</p>}
            {renderFields()}
          </form>
        </div>
        <div className="event-modal-footer">
          <button type="button" className="event-cancel-btn" onClick={onClose}>
            Cancel
          </button>
          <button type="button" className="event-expand-btn" onClick={handleSubmit}>Save</button>
        </div>
      </div>
    </div>
  );
};

export default EditEventModal;
