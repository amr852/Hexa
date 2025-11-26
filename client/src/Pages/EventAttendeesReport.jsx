import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import {
  ArrowLeft,
  Download,
  Users,
  Calendar,
  DollarSign,
} from 'lucide-react';
import {
  List,
  Bell,
  Users as UsersIcon,
  CalendarCheck,
  Buildings,
  Activity,
  ChalkboardTeacher,
  Storefront,
  Handshake,
  ArchiveBox,
} from 'phosphor-react';

import Sidebar from '../components/Sidebar.jsx';
import './EventAttendeesReport.css';

export default function AttendeesReport() {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem("user")) || {};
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

  // --- Header & Sidebar State ---
  const [showSidebar, setShowSidebar] = useState(false);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const profileMenuRef = useRef(null);
  const avatarRef = useRef(null);
  const notificationRef = useRef(null);
  const token = localStorage.getItem("token");

  // --- Menu Configuration ---
  const menuConfig = [
    { label: "All Upcoming Events", icon: CalendarCheck, path: "/events" },
    { label: "All Vendors", icon: UsersIcon, path: "/events-office/all-vendors" },
    { label: "Create Events", icon: Buildings, path: "/create-event" },
    { label: "Poll Management", icon: Activity, path: "/events-office/polls" },
    { label: "Gym Sessions", icon: Activity, path: "/gymsessions/manage" },
    { label: "Professor Workshops", icon: ChalkboardTeacher, path: "/events-office/workshops" },
    { label: "Vendor Applications", icon: Storefront, path: "/events-office/vendor-applications" },
    { label: "Loyalty Program", icon: Handshake, path: "/loyalty-program/partners" },
    { label: "Archived Events", icon: ArchiveBox, path: "/events-office/archived-events" },
    { type: "divider" },
    { label: "Attendees Report", icon: Users, path: "/events-attendees-report" },
    { label: "Sales Report", icon: DollarSign, path: "/sales-report" },
    { label: "Vendors List", icon: Users, path: "/vendors-list" },
  ];

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    localStorage.removeItem("userRole");
    navigate("/login");
  };

  // Fetch filter options on mount
  useEffect(() => {
    if (!token) {
      navigate("/login");
      return;
    }
    fetchFilterOptions();
    fetchNotifications();
  }, []);

  // Fetch report when filters change
  useEffect(() => {
    fetchReport();
  }, [filters]);

  // Click away handler
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(event.target) && avatarRef.current && !avatarRef.current.contains(event.target)) setIsProfileMenuOpen(false);
      if (notificationRef.current && !notificationRef.current.contains(event.target)) setIsDropdownOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const fetchFilterOptions = async () => {
    try {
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

  const fetchNotifications = useCallback(async () => {
    if (!token) return;
    try {
      const res = await axios.get("/api/notifications", {
        headers: { Authorization: `Bearer ${token}` },
      });
      setNotifications(res.data.notifications || []);
      setUnreadCount(res.data.unreadCount || 0);
    } catch (error) {
      console.error("Failed to fetch notifications:", error);
    }
  }, [token]);

  const handleNotificationClick = async (notification) => {
    if (notification.data?.link) navigate(notification.data.link);
    if (!notification.read) {
      try {
        await axios.put(
          `/api/notifications/${notification._id}/read`,
          {},
          { headers: { Authorization: `Bearer ${token}` } }
        );
        fetchNotifications();
      } catch (error) {
        console.error("Failed to mark notification read:", error);
      }
    }
    setIsDropdownOpen(false);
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

  // Export to CSV function
  const exportToCSV = () => {
    if (!report || !report.events || report.events.length === 0) {
      alert('No data to export');
      return;
    }

    // CSV Headers
    const headers = ['Event Title', 'Event Type', 'Event Date', 'Attendees Count'];
    
    // CSV Rows
    const rows = report.events.map(event => [
      `"${event.title}"`, // Wrap in quotes to handle commas in titles
      event.type.charAt(0).toUpperCase() + event.type.slice(1),
      event.startDate ? new Date(event.startDate).toLocaleDateString() : 'N/A',
      event.attendeesCount
    ]);

    // Add summary row
    rows.push([]);
    rows.push(['Summary', '', '', '']);
    rows.push(['Total Events', report.eventsCount, '', '']);
    rows.push(['Total Attendees', report.totalAttendees, '', '']);

    // Combine headers and rows
    let csvContent = headers.join(',') + '\n';
    rows.forEach(row => {
      csvContent += row.join(',') + '\n';
    });

    // Create blob and download
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    
    // Generate filename with date
    const date = new Date().toISOString().split('T')[0];
    link.download = `attendees_report_${date}.csv`;
    
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  };

  return (
    <div className="pd-root">
      <Sidebar
        isOpen={showSidebar}
        onClose={() => setShowSidebar(false)}
        role={user.role}
        menuConfig={menuConfig}
      />

      {/* Topbar Header */}
      <header className="pd-topbar">
        <button className="pd-iconbtn" onClick={() => setShowSidebar(true)} aria-label="Open menu">
          <List size={22} weight="bold" />
        </button>
        <div className="pd-topbar-right">
          <div className="notification-container" ref={notificationRef}>
            <button className="notification-bell" aria-label="Notifications" onClick={() => setIsDropdownOpen(s => !s)}>
              <Bell size={20} />
              {unreadCount > 0 && <span className="notification-badge">{unreadCount}</span>}
            </button>
            {isDropdownOpen && (
              <div className="notification-dropdown">
                <div className="dropdown-header"><h3>Notifications</h3></div>
                <div className="dropdown-body">
                  {notifications.length > 0 ? (
                    notifications.map(notif => (
                      <div key={notif._id} className={`notification-item ${notif.read ? "read" : "unread"}`} onClick={() => handleNotificationClick(notif)}>
                        <p className="notification-title">{notif.title}</p>
                        <p className="notification-message">{notif.message}</p>
                        <span className="notification-time">{new Date(notif.createdAt).toLocaleString()}</span>
                      </div>
                    ))
                  ) : (
                    <p className="no-notifications">No notifications yet.</p>
                  )}
                </div>
              </div>
            )}
          </div>
          <div style={{ position: 'relative' }}>
            <button
              className="pd-avatar"
              aria-label="Open profile menu"
              ref={avatarRef}
              onClick={() => setIsProfileMenuOpen((p) => !p)}
            >
              <Users size={20} weight="duotone" />
            </button>
            {isProfileMenuOpen && (
              <div className="pd-profile-menu" ref={profileMenuRef}>
                <button className="pd-logout-btn" onClick={handleLogout}>
                  Log Out
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="pd-main" style={{ paddingTop: '100px' }}>
        {/* Header */}
        <div className="pd-section-header-modern">
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <button onClick={() => navigate(-1)} className="sr-back-button">
              <ArrowLeft size={20} />
            </button>
            <div>
              <h2 style={{ margin: 0, fontSize: '2rem' }}>Event Attendees Report</h2>
              <span className="pd-hero-subtitle-modern" style={{ margin: 0, fontSize: '0.9rem' }}>
                Review attendance and registration data
              </span>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="advanced-filters">
          <div className="events-dark-filter-controls">
            {/* Event Title Filter */}
            <select
              name="title"
              value={filters.title}
              onChange={(e) => handleFilterChange('title', e.target.value)}
              className="events-dark-input"
            >
              <option value="">All Titles</option>
              {filterOptions.titles.map(title => (
                <option key={title} value={title}>{title}</option>
              ))}
            </select>

            {/* Event Type Filter */}
            <select
              name="type"
              value={filters.type}
              onChange={(e) => handleFilterChange('type', e.target.value)}
              className="events-dark-input"
            >
              <option value="">All Types</option>
              {filterOptions.types.map(type => (
                <option key={type} value={type}>
                  {type.charAt(0).toUpperCase() + type.slice(1)}
                </option>
              ))}
            </select>
          </div>
          <div className="events-dark-filter-controls">
            {/* Date Filters */}
            <div className="events-dark-date-filter">
              <label htmlFor="start-date">From</label>
              <input
                id="start-date"
                type="date"
                name="startDate"
                value={filters.startDate}
                onChange={(e) => handleFilterChange('startDate', e.target.value)}
                className="events-dark-input"
              />
            </div>
            <div className="events-dark-date-filter">
              <label htmlFor="end-date">To</label>
              <input
                id="end-date"
                type="date"
                name="endDate"
                value={filters.endDate}
                onChange={(e) => handleFilterChange('endDate', e.target.value)}
                className="events-dark-input"
              />
            </div>
            <button onClick={clearFilters} className="events-dark-button clear-filters-btn">
              <span className="clear-icon">×</span> Reset
            </button>
            {!loading && report && report.events.length > 0 && (
              <button onClick={exportToCSV} className="events-dark-button" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Download size={16} /> Export CSV
              </button>
            )}
          </div>
        </div>

        {/* Loading State */}
        {loading && <div className="pd-loading-state">Loading report...</div>}

        {/* Error State */}
        {error && <div className="pd-error-state">{error}</div>}

        {/* Report Content */}
        {!loading && report && (
          <>
            {/* Stats Grid */}
            <div className="pd-stats-grid" style={{ marginBottom: '2.5rem' }}>
              <div className="pd-stat-card">
                <div className="pd-stat-icon"><Users size={28} /></div>
                <div className="pd-stat-value">{report.totalAttendees}</div>
                <span className="pd-stat-label">Total Attendees</span>
              </div>
              <div className="pd-stat-card">
                <div className="pd-stat-icon"><Calendar size={28} /></div>
                <div className="pd-stat-value">{report.eventsCount}</div>
                <span className="pd-stat-label">Total Events</span>
              </div>
            </div>

            {/* Events Table */}
            <div className="sr-table-container">
              <table className="sr-table">
                <thead>
                  <tr>
                    <th>Event Title</th>
                    <th>Type</th>
                    <th>Date</th>
                    <th className="text-center">Attendees</th>
                  </tr>
                </thead>
                <tbody>
                  {report.events.length === 0 ? (
                    <tr>
                      <td colSpan="4" className="no-data">
                        <p>No events found matching the selected filters.</p>
                      </td>
                    </tr>
                  ) : (
                    report.events.map(event => (
                      <tr key={event.eventId}>
                        <td className="sr-text-highlight">{event.title}</td>
                        <td>
                          <span className="sr-badge">
                            {event.type.charAt(0).toUpperCase() + event.type.slice(1)}
                          </span>
                        </td>
                        <td className="sr-text-muted">
                          {event.startDate
                            ? new Date(event.startDate).toLocaleDateString('en-US', {
                                year: 'numeric', month: 'short', day: 'numeric'
                              })
                            : 'N/A'
                          }
                        </td>
                        <td className="text-center sr-text-highlight">{event.attendeesCount}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
