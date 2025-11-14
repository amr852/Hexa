import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { ArrowLeft } from 'lucide-react';
import './SalesReport.css';

const SalesReport = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [salesData, setSalesData] = useState(null);
  const [breakdown, setBreakdown] = useState(null);
  const [showBreakdown, setShowBreakdown] = useState(false);

  // Filter states
  const [filters, setFilters] = useState({
    eventType: '',
    startDate: '',
    endDate: '',
    sortBy: 'desc'
  });

  // Fetch sales report
  const fetchSalesReport = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const queryParams = new URLSearchParams();
      
      if (filters.eventType) queryParams.append('eventType', filters.eventType);
      if (filters.startDate) queryParams.append('startDate', filters.startDate);
      if (filters.endDate) queryParams.append('endDate', filters.endDate);
      queryParams.append('sortBy', filters.sortBy);

      const response = await axios.get(
        `/api/reports/sales?${queryParams.toString()}`,
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem('token')}`
          }
        }
      );

      setSalesData(response.data.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch sales report');
      console.error('Error fetching sales report:', err);
    } finally {
      setLoading(false);
    }
  };

  // Fetch breakdown by type
  const fetchBreakdown = async () => {
    try {
      const queryParams = new URLSearchParams();
      if (filters.startDate) queryParams.append('startDate', filters.startDate);
      if (filters.endDate) queryParams.append('endDate', filters.endDate);

      const response = await axios.get(
        `/api/reports/sales/breakdown?${queryParams.toString()}`,
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem('token')}`
          }
        }
      );

      setBreakdown(response.data.data);
    } catch (err) {
      console.error('Error fetching breakdown:', err);
    }
  };

  // Auto-apply filters whenever they change
  useEffect(() => {
    fetchSalesReport();
    fetchBreakdown();
  }, [filters]);

  // Handle filter changes
  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters(prev => ({
      ...prev,
      [name]: value
    }));
  };

  // Reset filters
  const handleResetFilters = () => {
    setFilters({
      eventType: '',
      startDate: '',
      endDate: '',
      sortBy: 'desc'
    });
  };

  // Back button handler
  const handleBack = () => {
    window.history.back();
    // Alternative: if using React Router, you can use navigate(-1)
  };

  // Export to CSV
  const handleExportCSV = () => {
    if (!salesData || !salesData.events || salesData.events.length === 0) {
      alert('No data to export');
      return;
    }

    const headers = ['Event Title', 'Event Type', 'Start Date', 'Total Revenue', 'Transaction Count', 'Status'];
    const rows = salesData.events.map(event => [
      event.eventTitle,
      event.eventType,
      new Date(event.eventStartDate).toLocaleDateString(),
      event.totalRevenue,
      event.transactionCount,
      event.eventStatus
    ]);

    let csvContent = headers.join(',') + '\n';
    rows.forEach(row => {
      csvContent += row.join(',') + '\n';
    });

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sales_report_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  // Format currency
  const formatCurrency = (amount, currency = 'EGP') => {
    return `${amount.toLocaleString()} ${currency}`;
  };

  // Format date
  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  // Get event type badge class
  const getEventTypeBadge = (type) => {
    const badges = {
      workshop: 'badge-workshop',
      trip: 'badge-trip',
      bazaar: 'badge-bazaar',
      booth: 'badge-booth'
    };
    return badges[type] || 'badge-default';
  };

  return (
    <div className="sales-report-container">
      <div className="sales-report-header">
        <div className="header-content">
          <button onClick={handleBack} className="btn-back">
            <ArrowLeft size={20} />
            Back
          </button>
          <div className="header-text">
            <h1>Sales Report</h1>
          </div>
        </div>
      </div>

      {/* Filters Section */}
      <div className="filters-section">
        <div className="filters-card">
          <div className="filters-horizontal">
            <div className="filter-group">
              <label htmlFor="eventType">Event Type</label>
              <select
                id="eventType"
                name="eventType"
                value={filters.eventType}
                onChange={handleFilterChange}
              >
                <option value="">All Types</option>
                <option value="workshop">Workshop</option>
                <option value="trip">Trip</option>
                <option value="bazaar">Bazaar</option>
                <option value="booth">Booth</option>
              </select>
            </div>

            <div className="filter-group">
              <label htmlFor="startDate">Start Date</label>
              <input
                type="date"
                id="startDate"
                name="startDate"
                value={filters.startDate}
                onChange={handleFilterChange}
              />
            </div>

            <div className="filter-group">
              <label htmlFor="endDate">End Date</label>
              <input
                type="date"
                id="endDate"
                name="endDate"
                value={filters.endDate}
                onChange={handleFilterChange}
              />
            </div>

            <div className="filter-group">
              <label htmlFor="sortBy">Sort By Revenue</label>
              <select
                id="sortBy"
                name="sortBy"
                value={filters.sortBy}
                onChange={handleFilterChange}
              >
                <option value="desc">Highest to Lowest</option>
                <option value="asc">Lowest to Highest</option>
              </select>
            </div>

            <div className="filter-actions-horizontal">
              <button onClick={handleResetFilters} className="btn btn-secondary">
                Reset Filters
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="error-message">
          <span className="error-icon">⚠️</span>
          {error}
        </div>
      )}

      {/* Loading State */}
      {loading && (
        <div className="loading-container">
          <div className="spinner"></div>
          <p>Loading sales report...</p>
        </div>
      )}

      {/* Sales Summary */}
      {!loading && salesData && (
        <>
          <div className="summary-section">
            <div className="summary-card">
              <div className="summary-icon">💰</div>
              <div className="summary-content">
                <h3>Total Revenue</h3>
                <p className="summary-value">
                  {formatCurrency(salesData.summary.totalRevenue, salesData.summary.currency)}
                </p>
              </div>
            </div>

            <div className="summary-card">
              <div className="summary-icon">📊</div>
              <div className="summary-content">
                <h3>Total Events</h3>
                <p className="summary-value">{salesData.summary.totalEvents}</p>
              </div>
            </div>

            <div className="summary-card">
              <div className="summary-icon">💳</div>
              <div className="summary-content">
                <h3>Total Transactions</h3>
                <p className="summary-value">{salesData.summary.totalTransactions}</p>
              </div>
            </div>

            <div className="summary-card">
              <div className="summary-icon">📈</div>
              <div className="summary-content">
                <h3>Average per Event</h3>
                <p className="summary-value">
                  {salesData.summary.totalEvents > 0
                    ? formatCurrency(
                        Math.round(salesData.summary.totalRevenue / salesData.summary.totalEvents),
                        salesData.summary.currency
                      )
                    : '0 EGP'}
                </p>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="action-buttons">
            <button onClick={handleExportCSV} className="btn btn-export">
              📥 Export to CSV
            </button>
            <button
              onClick={() => setShowBreakdown(!showBreakdown)}
              className="btn btn-breakdown"
            >
              {showBreakdown ? '📋 Show Events' : '📊 Show Breakdown by Type'}
            </button>
          </div>

          {/* Breakdown View */}
          {showBreakdown && breakdown && (
            <div className="breakdown-section">
              <h2>Revenue Breakdown by Event Type</h2>
              <div className="breakdown-grid">
                {breakdown.breakdown.map((item, index) => (
                  <div key={index} className="breakdown-card">
                    <div className={`breakdown-header ${getEventTypeBadge(item.eventType)}`}>
                      <h3>{item.eventType.charAt(0).toUpperCase() + item.eventType.slice(1)}</h3>
                    </div>
                    <div className="breakdown-stats">
                      <div className="breakdown-stat">
                        <span className="stat-label">Revenue</span>
                        <span className="stat-value">
                          {formatCurrency(item.totalRevenue, 'EGP')}
                        </span>
                      </div>
                      <div className="breakdown-stat">
                        <span className="stat-label">Events</span>
                        <span className="stat-value">{item.eventCount}</span>
                      </div>
                      <div className="breakdown-stat">
                        <span className="stat-label">Transactions</span>
                        <span className="stat-value">{item.transactionCount}</span>
                      </div>
                      <div className="breakdown-stat">
                        <span className="stat-label">Percentage</span>
                        <span className="stat-value">
                          {((item.totalRevenue / breakdown.grandTotal) * 100).toFixed(1)}%
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Events Table */}
          {!showBreakdown && (
            <div className="events-section">
              <h2>Event Details</h2>
              {salesData.events.length === 0 ? (
                <div className="no-data">
                  <p>No events found matching your criteria</p>
                </div>
              ) : (
                <div className="table-container">
                  <table className="events-table">
                    <thead>
                      <tr>
                        <th>Event Title</th>
                        <th>Type</th>
                        <th>Start Date</th>
                        <th>Location</th>
                        <th>Revenue</th>
                        <th>Transactions</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {salesData.events.map((event, index) => (
                        <tr key={index}>
                          <td className="event-title">{event.eventTitle}</td>
                          <td>
                            <span className={`badge ${getEventTypeBadge(event.eventType)}`}>
                              {event.eventType}
                            </span>
                          </td>
                          <td>{formatDate(event.eventStartDate)}</td>
                          <td className="location-cell">
                            {event.eventLocation?.campus || event.eventLocation?.city || 'N/A'}
                          </td>
                          <td className="revenue-cell">
                            {formatCurrency(event.totalRevenue, event.currency)}
                          </td>
                          <td className="center-cell">{event.transactionCount}</td>
                          <td>
                            <span className={`status-badge status-${event.eventStatus}`}>
                              {event.eventStatus}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default SalesReport;