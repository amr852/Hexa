import React, { useState, useEffect, useCallback, useRef } from 'react';
import axios from 'axios'; // Added for backend communication
import { useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, 
  Download, 
  RotateCcw, 
  Calendar, 
  Filter, 
  CreditCard, 
  Layers, 
  DollarSign,
  PieChart
} from 'lucide-react';
import {
  List,
  Bell,
  Users,
  // Re-using icons for the menu config
  CalendarCheck, Buildings, Activity, ChalkboardTeacher, Storefront, Handshake, ArchiveBox, Users as UsersIcon
} from 'phosphor-react';

import Sidebar from '../components/Sidebar.jsx';
import './SalesReport.css';

const SalesReport = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [salesData, setSalesData] = useState(null);
  const [breakdownData, setBreakdownData] = useState(null);
  const [showBreakdown, setShowBreakdown] = useState(false);
  const navigate = useNavigate();

  // --- Header & Sidebar State ---
  const [showSidebar, setShowSidebar] = useState(false);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const profileMenuRef = useRef(null);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const notificationRef = useRef(null);
  const avatarRef = useRef(null);
  const user = JSON.parse(localStorage.getItem("user")) || {};

  const [filters, setFilters] = useState({
    eventType: '',
    startDate: '',
    endDate: '',
    sortBy: 'desc'
  });

  // --- Menu Configuration (using Events Office config) ---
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

  // Click away handler for profile menu
  useEffect(() => {
    function handleClickOutside(event) {
      if (profileMenuRef.current && !profileMenuRef.current.contains(event.target) && avatarRef.current && !avatarRef.current.contains(event.target)) setIsProfileMenuOpen(false);
      if (notificationRef.current && !notificationRef.current.contains(event.target)) setIsDropdownOpen(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    fetchNotifications();
  }, []);

  // Fetch main sales report data
  const fetchSalesReport = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const queryParams = new URLSearchParams();
      if (filters.eventType) queryParams.append('eventType', filters.eventType);
      if (filters.startDate) queryParams.append('startDate', filters.startDate);
      if (filters.endDate) queryParams.append('endDate', filters.endDate);
      queryParams.append('sortBy', filters.sortBy);

      const response = await axios.get(
        `http://localhost:3000/api/reports/sales?${queryParams.toString()}`,
        { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }
      );
      setSalesData(response.data.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch sales report');
      console.error('Error fetching sales report:', err);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  // Fetch breakdown data
  const fetchBreakdown = useCallback(async () => {
    try {
      const queryParams = new URLSearchParams();
      if (filters.startDate) queryParams.append('startDate', filters.startDate);
      if (filters.endDate) queryParams.append('endDate', filters.endDate);

      const response = await axios.get(
        `http://localhost:3000/api/reports/sales/breakdown?${queryParams.toString()}`,
        { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }
      );
      setBreakdownData(response.data.data);
    } catch (err) {
      console.error('Error fetching breakdown:', err);
      // Non-critical, so we don't set a page-level error
    }
  }, [filters.startDate, filters.endDate]);

  const fetchNotifications = useCallback(async () => {
    const token = localStorage.getItem('token');
    if (!token) return;
    try {
        const res = await axios.get("http://localhost:3000/api/notifications", {
            headers: { Authorization: `Bearer ${token}` },
        });
        setNotifications(res.data.notifications || []);
        setUnreadCount(res.data.unreadCount || 0);
    } catch (error) {
        console.error("Failed to fetch notifications:", error);
    }
  }, []);

  const handleNotificationClick = async (notification) => {
    if (notification.data?.link) navigate(notification.data.link);
    if (!notification.read) {
      try {
        await axios.put(
          `http://localhost:3000/api/notifications/${notification._id}/read`,
          {},
          { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }
        );
        fetchNotifications();
      } catch (error) {
        console.error("Failed to mark notification read:", error);
      }
    }
    setIsDropdownOpen(false);
  };

  useEffect(() => {
    fetchSalesReport();
    fetchBreakdown();
  }, [fetchSalesReport, fetchBreakdown]);

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters(prev => ({ ...prev, [name]: value }));
  };

  const handleExportCSV = () => {
    if (!salesData || !salesData.events || salesData.events.length === 0) {
      alert('No data to export');
      return;
    }

    const headers = ['Event Title', 'Event Type', 'Start Date', 'Total Revenue', 'Transaction Count', 'Status'];
    const rows = salesData.events.map(event => [
      `"${event.eventTitle.replace(/"/g, '""')}"`, // Handle quotes in title
      event.eventType,
      new Date(event.eventStartDate).toLocaleDateString(),
      event.totalRevenue,
      event.transactionCount,
      event.eventStatus
    ]);

    let csvContent = headers.join(',') + '\n' + rows.map(r => r.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `sales_report_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleResetFilters = () => {
    setFilters({ eventType: '', startDate: '', endDate: '', sortBy: 'desc' });
  };

  const formatCurrency = (amount) => {
    return `${amount?.toLocaleString() ?? 0} EGP`;
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric', month: 'short', day: 'numeric'
    });
  };

  // Helper for colors
  const getTypeColor = (type) => {
    const map = { trip: '#f472b6', workshop: '#64ffda', bazaar: '#fbbf24', booth: '#a78bfa' };
    return map[type] || '#a8b2d1';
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

      <main className="pd-main">
        
        {/* Header */}
        <div className="pd-section-header-modern">
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <button onClick={() => window.history.back()} className="sr-back-button">
              <ArrowLeft size={20} />
            </button>
            <div>
              <h2 style={{ margin: 0, fontSize: '2rem' }}>Sales Overview</h2>
              <span className="pd-hero-subtitle-modern" style={{ margin: 0, fontSize: '0.9rem' }}>
                Financial performance and transaction history
              </span>
            </div>
          </div>
        </div>

        {/* Advanced Filters */}
        <div className="advanced-filters">
          <div className="events-dark-filter-controls">
            <select
              name="eventType"
              value={filters.eventType}
              onChange={handleFilterChange}
              className="events-dark-input"
            >
                <option value="">All Types</option>
                <option value="workshop">Workshop</option>
                <option value="trip">Trip</option>
                <option value="bazaar">Bazaar</option>
                <option value="booth">Booth</option>
                <option value="conference">Conference</option>
            </select>
          </div>
          <div className="events-dark-filter-controls">
            <div className="events-dark-date-filter">
              <label htmlFor="start-date">From</label>
              <input
                id="start-date"
                type="date"
                name="startDate"
                value={filters.startDate}
                onChange={handleFilterChange}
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
                onChange={handleFilterChange}
                className="events-dark-input"
              />
            </div>
            {/* New Sort By Dropdown */}
            <div className="events-dark-filter-controls">
              <select
                name="sortBy"
                value={filters.sortBy}
                onChange={handleFilterChange}
                className="events-dark-input"
              >
                <option value="desc">Sort: Highest Revenue</option>
                <option value="asc">Sort: Lowest Revenue</option>
              </select>
            </div>
            <button onClick={handleResetFilters} className="events-dark-button clear-filters-btn">
              <span className="clear-icon">×</span> Reset
            </button>
            <button onClick={handleExportCSV} className="events-dark-button">
              <Download size={16} /> Export CSV
            </button>
          </div>
        </div>

        {/* Top Stats */}
        {!loading && salesData && (
          <div className="pd-stats-grid" style={{ maxWidth: '100%', marginBottom: '2.5rem' }}>
            <div className="pd-stat-card">
              <div className="pd-stat-icon"><DollarSign size={28} /></div>
              <div className="pd-stat-value">{formatCurrency(salesData.summary?.totalRevenue)}</div>
              <span className="pd-stat-label">Total Revenue</span>
            </div>
            <div className="pd-stat-card">
              <div className="pd-stat-icon"><Layers size={28} /></div>
              <div className="pd-stat-value">{salesData.summary?.totalEvents}</div>
              <span className="pd-stat-label">Total Events</span>
            </div>
            <div className="pd-stat-card">
              <div className="pd-stat-icon"><CreditCard size={28} /></div>
              <div className="pd-stat-value">{salesData.summary?.totalTransactions}</div>
              <span className="pd-stat-label">Transactions</span>
            </div>
            <div className="pd-stat-card">
              <div className="pd-stat-icon"><PieChart size={28} /></div>
              <div className="pd-stat-value">
                {salesData.summary?.totalEvents > 0
                  ? formatCurrency(
                      Math.round(salesData.summary.totalRevenue / salesData.summary.totalEvents)
                    )
                  : '0 EGP'}
              </div>
              <span className="pd-stat-label">Average Per Event</span>
            </div>
          </div>
        )}

        {/* Toggle View */}
        <div className="sr-section-toggle">
          <button 
            className={`sr-toggle-btn ${!showBreakdown ? 'active' : ''}`}
            onClick={() => setShowBreakdown(false)}
          >
            All Events
          </button>
          <button 
            className={`sr-toggle-btn ${showBreakdown ? 'active' : ''}`}
            onClick={() => setShowBreakdown(true)}
          >
            Breakdown by Type
          </button>
        </div>

        {/* Content Area */}
        <div className="sr-content-area">
          {loading && !salesData ? ( // Show loading only on initial load
             <div className="pd-loading-state">Loading data...</div>
          ) : showBreakdown && breakdownData ? (
            
            /* === THIS IS THE MISSING BREAKDOWN LOGIC === */
            <div className="pd-cards-grid">
              {breakdownData.breakdown.map((item, index) => {
                const percentage = ((item.totalRevenue / breakdownData.grandTotal) * 100).toFixed(1);
                return (
                  <div key={index} className="pd-event-card-modern" style={{ minHeight: 'auto' }}>
                    {/* Colored Top Bar */}
                    <div className="pd-capacity-bar">
                      <div 
                        className="pd-capacity-fill" 
                        style={{ width: `${percentage}%`, background: getTypeColor(item.eventType) }}
                      ></div>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '1rem' }}>
                       <div>
                          <h3 className="pd-event-card-title" style={{ paddingRight: 0, marginBottom: '0.2rem', textTransform: 'capitalize' }}>
                            {item.eventType}
                          </h3>
                          <span className="sr-text-muted">
                            {percentage}% of Total Revenue
                          </span>
                       </div>
                       <div className="pd-iconbtn" style={{ color: getTypeColor(item.eventType), cursor: 'default' }}>
                          <PieChart size={20} />
                       </div>
                    </div>

                    <div className="sr-breakdown-stats-row">
                      <div className="sr-mini-stat">
                         <span className="sr-label">Revenue</span>
                         <span className="sr-value">{formatCurrency(item.totalRevenue)}</span>
                      </div>
                      <div className="sr-mini-stat">
                         <span className="sr-label">Events</span>
                         <span className="sr-value">{item.eventCount}</span>
                      </div>
                      <div className="sr-mini-stat">
                         <span className="sr-label">Sales</span>
                         <span className="sr-value">{item.transactionCount}</span>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
            /* === END BREAKDOWN LOGIC === */

          ) : (
            <div className="sr-table-container">
              <table className="sr-table">
                <thead>
                  <tr>
                    <th>Event Title</th>
                    <th>Type</th>
                    <th>Date</th>
                    <th>Location</th>
                    <th className="text-center">Transactions</th>
                    <th className="text-right">Revenue</th>
                    <th className="text-center">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {salesData?.events && salesData.events.length > 0 ? (
                    salesData.events.map((event, idx) => (
                    <tr key={idx}>
                      <td className="sr-text-highlight">{event.eventTitle}</td>
                      <td><span className="sr-badge">{event.eventType}</span></td>
                      <td className="sr-text-muted">{formatDate(event.eventStartDate)}</td>
                      <td className="sr-text-muted">{event.eventLocation?.campus || event.eventLocation?.city || 'N/A'}</td>
                      <td className="text-center sr-text-highlight">{event.transactionCount}</td>
                      <td className="text-right sr-text-highlight">{formatCurrency(event.totalRevenue)}</td>
                      <td className="text-center">
                         <span className={`sr-status-dot ${event.eventStatus}`}></span>
                         {event.eventStatus}
                      </td>
                    </tr>
                  ))
                  ) : (
                    <tr><td colSpan="7" className="no-data"><p>No events found for the selected criteria.</p></td></tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default SalesReport;