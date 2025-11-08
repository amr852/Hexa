import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import './EventCard.css';
import { toast } from 'react-toastify';
import EditEventModal from './EditEventModal';
import RegistrationModal from './RegistrationModal';

const EVENT_TYPE_COLORS = {
  workshop: '#e74c3c',
  trip: '#2980b9',
  bazaar: '#27ae60',
  conference: '#8e44ad',
  booth: '#f39c12',
  other: '#7f8c8d'
};

const capitalize = (str) => (str ? str.charAt(0).toUpperCase() + str.slice(1) : '');

const EventCard = ({ event, userRole, onDelete, onUpdate, onUnfavorite, onExport, isInitiallyFavorite = false, isArchivedView = false }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isRegisterModalOpen, setIsRegisterModalOpen] = useState(false);
  const [vendorDetails, setVendorDetails] = useState([]);
  const [loadingVendors, setLoadingVendors] = useState(false);
  const [isFavorite, setIsFavorite] = useState(isInitiallyFavorite);

  const user = JSON.parse(localStorage.getItem("user")) || {};
  const navigate = useNavigate();

  const type = event.type === 'court_reservation' ? 'booth' : event.type;
  const color = EVENT_TYPE_COLORS[type] || EVENT_TYPE_COLORS.other;

  const getEventStatus = (startDate, endDate) => {
    const now = new Date();
    const start = new Date(startDate);
    const end = new Date(endDate);

    if (now > end) {
      return 'passed';
    } else if (now < start) {
      return 'upcoming';
    } else {
      return 'ongoing';
    }
  };

  const eventStatus = getEventStatus(event.startDate, event.endDate);
  const isEditable = (eventStatus === 'upcoming') && !(event.type === 'workshop') && !(event.type === 'booth');

  // Fetch vendor details when modal opens for bazaar or booth
  useEffect(() => {
    const fetchVendors = async () => {
      if (isModalOpen && (type === 'bazaar' || type === 'booth') && event.vendors && event.vendors.length > 0) {
        setLoadingVendors(true);
        try {
          const token = localStorage.getItem("token");
          // Fetch vendor details
          const vendorPromises = event.vendors.map(vendorId =>
            axios.get(`http://localhost:3000/api/users/${vendorId}`, {
              headers: { Authorization: `Bearer ${token}` }
            })
          );
          const vendorResponses = await Promise.all(vendorPromises);
          setVendorDetails(vendorResponses.map(res => res.data));
        } catch (error) {
          console.error('Failed to fetch vendor details', error);
          toast.error('Failed to load vendor information');
        } finally {
          setLoadingVendors(false);
        }
      }
    };

    fetchVendors();
  }, [isModalOpen, type, event.vendors]);

  const getApiUrl = (type, id) => {
    switch (type) {
      case 'trip':
        return `http://localhost:3000/api/trips/${id}`;
      case 'bazaar':
        return `http://localhost:3000/api/bazaar/${id}`;
      case 'conference':
        return `http://localhost:3000/api/events-office/conference/${id}`;
      case 'workshop':
        return `http://localhost:3000/api/professor/workshops/${id}`;
      default:
        return null;
    }
  };

  const handleDelete = async () => {
    if (window.confirm('Are you sure you want to delete this event?')) {
      let deleteUrl = '';

      if (userRole === 'events_office' || userRole === 'admin') {
        deleteUrl = `http://localhost:3000/api/events-office/events/${event._id}`;
      } else {
        deleteUrl = getApiUrl(type, event._id);
      }

      if (!deleteUrl) {
        console.error(`Deletion for event type "${type}" is not configured for your role.`);
        return;
      }

      try {
        const token = localStorage.getItem("token");
        const response = await axios.delete(deleteUrl, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        // ✅ Show success message in toast
        toast.success(response.data?.message || "Event deleted successfully.");

        onDelete(event._id);
        setIsModalOpen(false);

      } catch (error) {
        console.error('Failed to delete event', error);

        // ✅ Show error message in toast
        if (error.response?.data?.message) {
          toast.error(error.response.data.message);
        } else {
          toast.error("Failed to delete event. Please try again.");
        }
      }
    }
  };

  const handleArchive = async () => {
    if (!window.confirm('Are you sure you want to archive this event? This will hide it from the main events view.')) {
      return;
    }
    try {
      const token = localStorage.getItem("token");
      await axios.put(`http://localhost:3000/api/events-office/events/${event._id}/archive`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Event archived successfully!');
      // Use the onDelete prop to immediately remove the card from the UI
      if (onDelete) {
        onDelete(event._id);
      }
    } catch (error) {
      console.error("Failed to archive event:", error);
      toast.error(error.response?.data?.message || "Could not archive the event.");
    }
  };

  const handleToggleFavorite = async () => {
    const token = localStorage.getItem("token");
    if (!token) {
      toast.error("You must be logged in to favorite an event.");
      return;
    }

    // Optimistically update the UI
    setIsFavorite(!isFavorite);

    try {
      if (!isFavorite) {
        // Add to favorites
        await axios.post('http://localhost:3000/api/users/favorites', { eventId: event._id }, {
          headers: { Authorization: `Bearer ${token}` }
        });
        toast.success('Added to favorites!');
      } else {
        // Remove from favorites
        await axios.delete(`http://localhost:3000/api/users/favorites/${event._id}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        toast.info('Removed from favorites.');
        // If onUnfavorite callback is provided, call it to remove the card from the UI
        if (onUnfavorite) {
          onUnfavorite(event._id);
        }
      }
    } catch (error) {
      // Revert UI on error
      setIsFavorite(isFavorite);
      console.error("Failed to update favorites:", error);
      toast.error(error.response?.data?.message || "Could not update favorites.");
    }
  };


  const handleEdit = () => {
    setIsEditModalOpen(true);
  };

  const handleUpdate = async (id, updatedData) => {
    const url = getApiUrl(type, id);
    if (!url) {
      console.error('Invalid event type for update');
      return;
    }

    try {
      const token = localStorage.getItem("token");
      let response;
      if (type === 'bazaar' || type === 'workshop') {
        response = await axios.put(url, updatedData, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
      } else {
        response = await axios.patch(url, updatedData, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
      }
      onUpdate(response.data.data);
      setIsEditModalOpen(false);
    } catch (error) {
      console.error('Failed to update event', error);
    }
  };

  const handleRegisterSubmit = async (formData) => {
    try {
      const token = localStorage.getItem("token");
      const payload = {
        eventId: event._id,
        email: formData.email,
        firstName: formData.firstName,
        lastName: formData.lastName,
        gucId: formData.gucId,
      };

      const res = await axios.post(
        "http://localhost:3000/api/users/events/register",
        payload,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      toast.success(res.data.message || "Registration successful!");
      setIsRegisterModalOpen(false);
    } catch (error) {
      console.error("Registration failed:", error);
      toast.error(error.response?.data?.message || "Registration failed. Please try again.");
    }
  };

  const isUserRoleAllowed = !event.allowedRoles || event.allowedRoles.length === 0 || event.allowedRoles.includes(userRole);

  const canRegister =
    ['student', 'staff', 'ta', 'professor'].includes(userRole) &&
    ['trip', 'workshop'].includes(type) &&
    eventStatus === 'upcoming' &&
    isUserRoleAllowed;

  const details = [
    { label: 'Title', value: event.title },
    { label: 'Type', value: capitalize(type) },
    { label: 'Category', value: event.category },
    { label: 'Start', value: event.startDate && new Date(event.startDate).toLocaleString() },
    { label: 'End', value: event.endDate && new Date(event.endDate).toLocaleString() },
    { label: 'Location', value: event.location?.campus || event.location?.city },
    { label: 'Capacity', value: event.capacity },
    { label: 'Spots Remaining', value: event.spotsRemaining },
    { label: 'Price', value: event.price ? `${event.price} ${event.currency || 'EGP'}` : 'Free' },
    { label: 'Organizer', value: type === 'workshop' && event.organizer ? `${event.organizer.firstName} ${event.organizer.lastName}` : event.organizerType },
    { label: 'Status', value: capitalize(event.status) },
    { label: 'Available For', value: event.allowedRoles && event.allowedRoles.length > 0 ? event.allowedRoles.map(capitalize).join(', ') : 'All GUC Members' },
    { label: 'Registration Deadline', value: event.meta?.registrationDeadline && new Date(event.meta.registrationDeadline).toLocaleString() },
  ].filter(d => d.value);

  const summaryDetails = details.filter(d =>
    ['Start', 'Location', 'Price'].includes(d.label)
  );

  return (
    <>
      <div className="event-card">
        <div className="event-card-border" style={{ backgroundColor: color }}></div>
        <div className="event-header">
          <h3 className="event-title">{event.title}</h3>
        </div>
        <div className="event-type-summary">
          <strong>{capitalize(type)}</strong>
          <span className={`event-status-tag ${eventStatus}`}>{capitalize(eventStatus)}</span>
        </div>
        <p className="event-description-summary">{event.description}</p>
        <div className="event-summary">
          {summaryDetails.map(d => (
            <div key={d.label} className="event-detail">
              <span className="event-detail-label">{d.label}:</span>
              <span className="event-detail-value">{d.value}</span>
            </div>
          ))}
        </div>
        <div className="event-footer">
          <div className="event-actions-left">
            {/* Only Events Office can edit */}
            {userRole === 'events_office' && (
              <button className="event-edit-btn" onClick={handleEdit} disabled={!isEditable}>Edit</button>
            )}
            {/* Both Admin and Events Office can delete */}
            {(userRole === 'admin' || userRole === 'events_office') && (
              <button className="event-delete-btn" onClick={handleDelete}>Delete</button>
            )}
            {/* Archive button for Events Office on passed events */}
            {userRole === 'events_office' && eventStatus === 'passed' && !isArchivedView && (
              <button className="event-archive-btn" onClick={handleArchive}>
                Archive
              </button>
            )}
            {/* Export button for Events Office (not for conferences) */}
            {userRole === 'events_office' && event.type !== 'conference' && onExport && (
              <button className="event-export-btn" onClick={() => onExport(event._id, event.title)}>
                Export
              </button>
            )}
            {canRegister && (
              <button 
                className="event-register-btn" 
                onClick={() => setIsRegisterModalOpen(true)}
              >
                Register
              </button>
            )}
          </div>
          {/* Favorite Button for GUC members */}
          {['student', 'staff', 'ta', 'professor'].includes(userRole) && (
            <button 
              className={`event-favorite-btn ${isFavorite ? 'favorited' : ''}`} 
              onClick={handleToggleFavorite}>
              {isFavorite ? '★ Favorited' : '☆ Favorite'}
            </button>
          )}
          <button
            className="event-expand-btn"
            onClick={() => {
              if (type === 'conference') {
                navigate(`/conference/${event._id}`);
              } else {
                setIsModalOpen(true);
              }
            }}
          >
            More Details
          </button>
        </div>
      </div>

      {isModalOpen && (
        <div className="event-modal-overlay active" onClick={() => setIsModalOpen(false)}>
          <div className="event-modal" onClick={(e) => e.stopPropagation()}>
            <div className="event-modal-header">
              <h3 className="event-modal-title">{event.title}</h3>
              <button className="event-modal-close-btn" onClick={() => setIsModalOpen(false)}>
                &times;
              </button>
            </div>
            <div className="event-modal-body">
              {details.map(d => (
                <div key={d.label} className="event-detail">
                  <span className="event-detail-label">{d.label}:</span>
                  <span className="event-detail-value">{d.value}</span>
                </div>
              ))}
              {event.description && (
                <div className="event-description">
                  <span className="event-detail-label">Description:</span>
                  <span className="event-detail-value">{event.description}</span>
                </div>
              )}

              {/* Vendor Details Section for Bazaar and Booth */}
              {(type === 'bazaar' || type === 'booth') && (
                <div style={{ marginTop: '1.5rem', paddingTop: '1rem', borderTop: '1px solid #e2e8f0' }}>
                  <h4 style={{ fontSize: '1.2rem', fontWeight: '600', color: '#2d3748', marginBottom: '1rem' }}>
                    Participating Vendors
                  </h4>
                  {loadingVendors ? (
                    <p style={{ color: '#4a5568' }}>Loading vendor information...</p>
                  ) : vendorDetails.length > 0 ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                      {vendorDetails.map((vendor, index) => (
                        <div 
                          key={index} 
                          style={{ 
                            padding: '1rem', 
                            backgroundColor: '#f7fafc', 
                            borderRadius: '8px',
                            border: '1px solid #e2e8f0'
                          }}
                        >
                          <div className="event-detail">
                            <span className="event-detail-label">Company:</span>
                            <span className="event-detail-value">{vendor.vendorProfile?.companyName || 'N/A'}</span>
                          </div>
                          <div className="event-detail">
                            <span className="event-detail-label">Contact:</span>
                            <span className="event-detail-value">{vendor.email}</span>
                          </div>
                          {vendor.phone && (
                            <div className="event-detail">
                              <span className="event-detail-label">Phone:</span>
                              <span className="event-detail-value">{vendor.phone}</span>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p style={{ color: '#718096' }}>There are no participating vendors for this event yet.</p>
                  )}
                </div>
              )}
            </div>
            <div className="event-modal-footer">
              <button className="event-cancel-btn" onClick={() => setIsModalOpen(false)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      <EditEventModal
        event={event}
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        onSave={handleUpdate}
      />

      <RegistrationModal
        event={event}
        isOpen={isRegisterModalOpen}
        onClose={() => setIsRegisterModalOpen(false)}
        onSubmit={handleRegisterSubmit}
      />
    </>
  );
};

export default EventCard;
