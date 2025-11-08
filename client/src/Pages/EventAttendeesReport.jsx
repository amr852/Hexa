import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import './EventAttendeesReport.css';

export default function AttendeesReport() {
  const navigate = useNavigate();
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  // Filter states
  const [filters, setFilters] = useState({
    title: '',
    type: '',
    startDate: '',
    endDate: ''
  });
  
  // Filter options
  const [filterOptions, setFilterOptions] = useState({
    titles: [],
    types: ['booth', 'bazaar', 'trip', 'workshop', 'conference']
  });

  // Fetch filter options on mount
  useEffect(() => {
    fetchFilterOptions();
  }, []);

  // Fetch report when filters change
  useEffect(() => {
    fetchReport();
  }, [filters]);

  const fetchFilterOptions = async () => {
    try {
      // Get token from localStorage (adjust key name if different)
      const token = localStorage.getItem('token');
      
      const res = await fetch('/api/reports/filter-options', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      const data = await res.json();
      if (data.success) {
        setFilterOptions({
          titles: data.titles,
          types: data.types
        });
      }
    } catch (err) {
      console.error('Error fetching filter options:', err);
    }
  };

  const fetchReport = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const params = new URLSearchParams();
      if (filters.title) params.append('title', filters.title);
      if (filters.type) params.append('type', filters.type);
      if (filters.startDate) params.append('startDate', filters.startDate);
      if (filters.endDate) params.append('endDate', filters.endDate);
      
      // Get token from localStorage (adjust key name if different)
      const token = localStorage.getItem('token');
      
      const res = await fetch(`/api/reports/attendees?${params}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      const data = await res.json();
      
      if (data.success) {
        setReport(data);
      } else {
        setError(data.message);
      }
    } catch (err) {
      setError('Failed to fetch report');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (field, value) => {
    setFilters(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const clearFilters = () => {
    setFilters({
      title: '',
      type: '',
      startDate: '',
      endDate: ''
    });
  };

  return (
    <div className="report-container">
      <div className="report-wrapper">
        <div className="report-header">
          <button onClick={() => navigate(-1)} className="back-button">
            ← Back
          </button>
          <h1 className="report-title">Event Attendees Report</h1>
        </div>

        {/* Filters */}
        <div className="filters-card">
          <h2 className="filters-title">Filters</h2>
          
          <div className="filters-grid">
            {/* Title Filter */}
            <div className="filter-group">
              <label className="filter-label">Event Title</label>
              <select
                value={filters.title}
                onChange={(e) => handleFilterChange('title', e.target.value)}
                className="filter-select"
              >
                <option value="">All Titles</option>
                {filterOptions.titles.map(title => (
                  <option key={title} value={title}>{title}</option>
                ))}
              </select>
            </div>

            {/* Type Filter */}
            <div className="filter-group">
              <label className="filter-label">Event Type</label>
              <select
                value={filters.type}
                onChange={(e) => handleFilterChange('type', e.target.value)}
                className="filter-select"
              >
                <option value="">All Types</option>
                {filterOptions.types.map(type => (
                  <option key={type} value={type}>
                    {type.charAt(0).toUpperCase() + type.slice(1)}
                  </option>
                ))}
              </select>
            </div>

            {/* Start Date Filter */}
            <div className="filter-group">
              <label className="filter-label">Start Date (From)</label>
              <input
                type="date"
                value={filters.startDate}
                onChange={(e) => handleFilterChange('startDate', e.target.value)}
                className="filter-input"
              />
            </div>

            {/* End Date Filter */}
            <div className="filter-group">
              <label className="filter-label">End Date (To)</label>
              <input
                type="date"
                value={filters.endDate}
                onChange={(e) => handleFilterChange('endDate', e.target.value)}
                className="filter-input"
              />
            </div>
          </div>

          <button onClick={clearFilters} className="clear-button">
            Clear Filters
          </button>
        </div>

        {/* Loading State */}
        {loading && (
          <div className="loading-container">
            <div className="loading-text">Loading report...</div>
          </div>
        )}

        {/* Error State */}
        {error && (
          <div className="error-card">
            <p className="error-text">{error}</p>
          </div>
        )}

        {/* Report Summary */}
        {!loading && report && (
          <>
            <div className="summary-grid">
              <div className="summary-card summary-card-blue">
                <div className="summary-label">Total Attendees</div>
                <div className="summary-value">{report.totalAttendees}</div>
              </div>
              
              <div className="summary-card summary-card-green">
                <div className="summary-label">Total Events</div>
                <div className="summary-value">{report.eventsCount}</div>
              </div>
            </div>

            {/* Events Table */}
            <div className="table-card">
              <table className="events-table">
                <thead>
                  <tr>
                    <th>Event Title</th>
                    <th>Type</th>
                    <th>Date</th>
                    <th>Attendees</th>
                  </tr>
                </thead>
                <tbody>
                  {report.events.length === 0 ? (
                    <tr>
                      <td colSpan="4" className="empty-state">
                        No events found matching the selected filters
                      </td>
                    </tr>
                  ) : (
                    report.events.map(event => (
                      <tr key={event.eventId}>
                        <td className="event-title">{event.title}</td>
                        <td className="event-type">
                          {event.type.charAt(0).toUpperCase() + event.type.slice(1)}
                        </td>
                        <td className="event-date">
                          {event.startDate 
                            ? new Date(event.startDate).toLocaleDateString()
                            : 'N/A'
                          }
                        </td>
                        <td className="event-attendees">{event.attendeesCount}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
