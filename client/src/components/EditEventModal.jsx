
import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './EventCard.css'; // Reuse styles from EventCard

const EditEventModal = ({ event, isOpen, onClose, onSave }) => {
  const [formData, setFormData] = useState({});

  useEffect(() => {
    if (event) {
      setFormData({
        title: event.title || '',
        description: event.description || '',
        startDate: event.startDate ? new Date(event.startDate).toISOString().slice(0, 16) : '',
        endDate: event.endDate ? new Date(event.endDate).toISOString().slice(0, 16) : '',
        location: event.location?.campus || event.location?.city || '',
        capacity: event.capacity || '',
        price: event.price || '',
        // Add other fields as needed
      });
    }
  }, [event]);

  if (!isOpen || !event) {
    return null;
  }

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(event._id, formData);
  };

  const renderFields = () => {
    switch (event.type) {
      case 'trip':
        return (
          <>
            <div className="form-group">
              <label>Title</label>
              <input name="title" value={formData.title} onChange={handleChange} placeholder="Title" required />
            </div>
            <div className="form-group">
              <label>Description</label>
              <textarea name="description" value={formData.description} onChange={handleChange} placeholder="Description" required></textarea>
            </div>
            <div className="form-group">
              <label>Start Date</label>
              <input name="startDate" type="datetime-local" value={formData.startDate} onChange={handleChange} required />
            </div>
            <div className="form-group">
              <label>End Date</label>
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
          </>
        );
      case 'bazaar':
        return (
            <>
              <div className="form-group">
                <label>Title</label>
                <input name="title" value={formData.title} onChange={handleChange} placeholder="Title" required />
              </div>
              <div className="form-group">
                <label>Description</label>
                <textarea name="description" value={formData.description} onChange={handleChange} placeholder="Description" required></textarea>
              </div>
              <div className="form-group">
                <label>Start Date</label>
                <input name="startDate" type="datetime-local" value={formData.startDate} onChange={handleChange} required />
              </div>
              <div className="form-group">
                <label>End Date</label>
                <input name="endDate" type="datetime-local" value={formData.endDate} onChange={handleChange} required />
              </div>
              <div className="form-group">
                <label>Location</label>
                <input name="location" value={formData.location} onChange={handleChange} placeholder="Location" required />
              </div>
            </>
          );
      case 'conference':
        return (
            <>
              <div className="form-group">
                <label>Title</label>
                <input name="title" value={formData.title} onChange={handleChange} placeholder="Title" required />
              </div>
              <div className="form-group">
                <label>Description</label>
                <textarea name="description" value={formData.description} onChange={handleChange} placeholder="Description" required></textarea>
              </div>
              <div className="form-group">
                <label>Start Date</label>
                <input name="startDate" type="datetime-local" value={formData.startDate} onChange={handleChange} required />
              </div>
              <div className="form-group">
                <label>End Date</label>
                <input name="endDate" type="datetime-local" value={formData.endDate} onChange={handleChange} required />
              </div>
              <div className="form-group">
                <label>Location</label>
                <input name="location" value={formData.location} onChange={handleChange} placeholder="Location" required />
              </div>
            </>
          );
      case 'workshop':
        return (
            <>
              <div className="form-group">
                <label>Title</label>
                <input name="title" value={formData.title} onChange={handleChange} placeholder="Title" required />
              </div>
              <div className="form-group">
                <label>Description</label>
                <textarea name="description" value={formData.description} onChange={handleChange} placeholder="Description" required></textarea>
              </div>
              <div className="form-group">
                <label>Start Date</label>
                <input name="startDate" type="datetime-local" value={formData.startDate} onChange={handleChange} required />
              </div>
              <div className="form-group">
                <label>End Date</label>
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
            {renderFields()}
            <div className="event-modal-footer">
              <button type="submit" className="event-expand-btn">Save</button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default EditEventModal;
