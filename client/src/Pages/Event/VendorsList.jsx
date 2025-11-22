import React, { useState, useEffect } from 'react';
import './VendorsList.css';

const VendorsList = () => {
  const [vendors, setVendors] = useState([]);
  const [loading, setLoading] = useState({});
  const [fetchingVendors, setFetchingVendors] = useState(true);
  const [filter, setFilter] = useState('all');
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchVendors();
  }, []);

  const fetchVendors = async () => {
    setFetchingVendors(true);
    setError(null);
    try {
      const response = await fetch('/api/events-office/vendor-applications', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      
      if (!response.ok) {
        throw new Error('Failed to fetch vendors');
      }
      
      const data = await response.json();
      
      if (data.applications && Array.isArray(data.applications)) {
        setVendors(data.applications);
      } else if (Array.isArray(data)) {
        setVendors(data);
      } else {
        console.error('Unexpected data format:', data);
        setVendors([]);
        setError('Unexpected data format received from server');
      }
    } catch (error) {
      console.error('Error fetching vendors:', error);
      setError(error.message);
      setVendors([]);
    } finally {
      setFetchingVendors(false);
    }
  };

  const handleSendQRCode = async (applicationId, vendorName) => {
    const confirmSend = window.confirm(
      `Send QR code to ${vendorName}?`
    );
    
    if (!confirmSend) return;

    setLoading(prev => ({ ...prev, [applicationId]: true }));
    
    try {
      const response = await fetch(
        `/api/events-office/vendor-applications/${applicationId}/send-qr`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${localStorage.getItem('token')}`
          }
        }
      );

      const data = await response.json();
      
      if (data.success) {
        alert('✓ ' + data.message);
      } else {
        alert('✗ Error: ' + data.error);
      }
    } catch (error) {
      alert('✗ Error sending QR code: ' + error.message);
    } finally {
      setLoading(prev => ({ ...prev, [applicationId]: false }));
    }
  };

  // Helper function to get vendor name
  const getVendorName = (vendor) => {
    if (!vendor) return 'N/A';
    return vendor.name || vendor.vendorProfile?.companyName || 'N/A';
  };

  // Helper function to get vendor email
  const getVendorEmail = (vendor) => {
    if (!vendor) return 'N/A';
    return vendor.email || 'N/A';
  };

  const filteredVendors = vendors.filter(vendor => {
    if (filter === 'all') return ['confirmed', 'accepted'].includes(vendor.status);
    return vendor.status === filter;
  });

  const getStatusBadge = (status) => {
    const badges = {
      confirmed: 'status-badge confirmed',
      accepted: 'status-badge accepted'
    };
    return badges[status] || 'status-badge';
  };

  const formatDate = (date) => {
    if (!date) return 'TBA';
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  if (fetchingVendors) {
    return (
      <div className="vendors-container">
        <div className="loading-spinner">
          <div className="spinner"></div>
          <p>Loading vendors...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="vendors-container">
        <div className="error-state">
          <div className="error-icon">⚠️</div>
          <h3>Error Loading Vendors</h3>
          <p>{error}</p>
          <button className="refresh-btn" onClick={fetchVendors}>
            Try Again
          </button>
        </div>
      </div>
    );
  }

  const confirmedCount = vendors.filter(v => v.status === 'confirmed').length;
  const acceptedCount = vendors.filter(v => v.status === 'accepted').length;
  const totalCount = vendors.filter(v => ['confirmed', 'accepted'].includes(v.status)).length;

  return (
    <div className="vendors-container">
      <div className="vendors-header">
        <h1>Vendor Applications</h1>
        <p className="subtitle">
          Send QR codes to confirmed and accepted vendors
        </p>
      </div>

      <div className="vendors-controls">
        <div className="filter-buttons">
          <button
            className={`filter-btn ${filter === 'all' ? 'active' : ''}`}
            onClick={() => setFilter('all')}
          >
            All ({totalCount})
          </button>
          <button
            className={`filter-btn ${filter === 'confirmed' ? 'active' : ''}`}
            onClick={() => setFilter('confirmed')}
          >
            Confirmed ({confirmedCount})
          </button>
          <button
            className={`filter-btn ${filter === 'accepted' ? 'active' : ''}`}
            onClick={() => setFilter('accepted')}
          >
            Accepted ({acceptedCount})
          </button>
        </div>
        <button className="refresh-btn" onClick={fetchVendors}>
          ↻ Refresh
        </button>
      </div>

      {filteredVendors.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">📋</div>
          <h3>No vendors found</h3>
          <p>There are no {filter !== 'all' ? filter : 'confirmed or accepted'} vendors at the moment.</p>
        </div>
      ) : (
        <div className="vendors-table-container">
          <table className="vendors-table">
            <thead>
              <tr>
                <th>Vendor Name</th>
                <th>Event/Location</th>
                <th>Type</th>
                <th>Booth Size</th>
                <th>Attendees</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredVendors.map(vendor => (
                <tr key={vendor._id}>
                  <td className="vendor-name">
                    <div className="name-cell">
                      <span className="name">
                        {getVendorName(vendor.vendor)}
                      </span>
                    </div>
                  </td>
                  <td>
                    {vendor.applicationType === 'bazaar' ? (
                      <div className="event-info">
                        <strong>{vendor.bazaar?.title || 'N/A'}</strong>
                        <small>{formatDate(vendor.bazaar?.date)}</small>
                      </div>
                    ) : (
                      <div className="event-info">
                        <strong>{vendor.location || 'N/A'}</strong>
                        <small>{vendor.duration || 'N/A'}</small>
                      </div>
                    )}
                  </td>
                  <td>
                    <span className={`type-badge ${vendor.applicationType}`}>
                      {vendor.applicationType}
                    </span>
                  </td>
                  <td>{vendor.boothSize}</td>
                  <td className="attendees-count">
                    {vendor.attendees?.length || 0}
                  </td>
                  <td>
                    <button
                      className="send-qr-btn"
                      onClick={() => handleSendQRCode(
                        vendor._id, 
                        getVendorName(vendor.vendor)
                      )}
                      disabled={loading[vendor._id]}
                    >
                      {loading[vendor._id] ? (
                        <>
                          <span className="btn-spinner"></span>
                          Sending...
                        </>
                      ) : (
                        <>
                          📧 Send QR Code
                        </>
                      )}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default VendorsList;
