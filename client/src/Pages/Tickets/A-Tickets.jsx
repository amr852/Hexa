import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { 
  Ticket, 
  Clock, 
  CheckCircle, 
  XCircle, 
  WarningCircle, 
  ArrowLeft, 
  Users, 
  Calendar,
  PlayCircle,
  Power,
  ArrowClockwise,
  ChartBar,
  MonitorPlay
} from 'phosphor-react';
import './A-Tickets.css';

function AdminTickets() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('overview');
  const [selectedOffice, setSelectedOffice] = useState(null);
  const [offices, setOffices] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadingOffices, setLoadingOffices] = useState(true);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [actionLoading, setActionLoading] = useState(null);
  const [showResetModal, setShowResetModal] = useState(false);
  const [officeToReset, setOfficeToReset] = useState(null);

  const token = localStorage.getItem('token');
  const API_BASE = 'http://localhost:3000/api/admin/tickets';

  const OFFICE_NAMES = {
    military: 'Military Affairs',
    financial_affairs: 'Financial Affairs',
    student_affairs: 'Student Affairs',
    transport: 'Transport Office'
  };

  // Fetch overview on mount
  useEffect(() => {
    fetchOverview();
    // Set up auto-refresh every 10 seconds
    const interval = setInterval(fetchOverview, 10000);
    return () => clearInterval(interval);
  }, []);

  // Fetch office tickets when tab changes
  useEffect(() => {
    if (selectedOffice) {
      fetchOfficeTickets(selectedOffice);
      // Set up auto-refresh for selected office
      const interval = setInterval(() => fetchOfficeTickets(selectedOffice), 10000);
      return () => clearInterval(interval);
    }
  }, [selectedOffice]);

  const fetchOverview = async () => {
    setLoadingOffices(true);
    try {
      const response = await axios.get(`${API_BASE}/offices/overview`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      // Ensure all 4 offices are present, create placeholders if missing
      const allOfficeTypes = ['military', 'financial_affairs', 'student_affairs', 'transport'];
      const fetchedOffices = response.data.offices || [];
      
      const completeOffices = allOfficeTypes.map(type => {
        const existing = fetchedOffices.find(o => o.type === type);
        return existing || {
          type: type,
          name: OFFICE_NAMES[type],
          isOpen: true, // FIXED: Changed from false to true
          currentServingNumber: 0,
          todayStats: { total: 0, waiting: 0, serving: 0, served: 0, cancelled: 0 }
        };
      });
      
      setOffices(completeOffices);
    } catch (error) {
      console.error('Error fetching overview:', error);
      showMessage('error', 'Failed to load offices overview');
      
      // Create placeholder offices on error
      const placeholderOffices = ['military', 'financial_affairs', 'student_affairs', 'transport'].map(type => ({
        type: type,
        name: OFFICE_NAMES[type],
        isOpen: true, // FIXED: Changed from false to true
        currentServingNumber: 0,
        todayStats: { total: 0, waiting: 0, serving: 0, served: 0, cancelled: 0 }
      }));
      setOffices(placeholderOffices);
    } finally {
      setLoadingOffices(false);
    }
  };

  const fetchOfficeTickets = async (officeType) => {
    setLoading(true);
    try {
      const response = await axios.get(`${API_BASE}/${officeType}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setTickets(response.data.tickets || []);
      setStats(response.data.stats || null);
    } catch (error) {
      console.error('Error fetching tickets:', error);
      showMessage('error', 'Failed to load tickets');
      setTickets([]);
      setStats(null);
    } finally {
      setLoading(false);
    }
  };

  const callNext = async (officeType) => {
    setActionLoading('call');
    try {
      const response = await axios.post(
        `${API_BASE}/call-next/${officeType}`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      showMessage('success', response.data.message);
      await fetchOfficeTickets(officeType);
      await fetchOverview();
    } catch (error) {
      showMessage('error', error.response?.data?.message || 'Failed to call next ticket');
    } finally {
      setActionLoading(null);
    }
  };

  const toggleOffice = async (officeType) => {
    setActionLoading('toggle');
    try {
      const response = await axios.patch(
        `${API_BASE}/toggle-office/${officeType}`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      showMessage('success', response.data.message);
      await fetchOverview();
      if (selectedOffice === officeType) {
        await fetchOfficeTickets(officeType);
      }
    } catch (error) {
      showMessage('error', error.response?.data?.message || 'Failed to toggle office status');
    } finally {
      setActionLoading(null);
    }
  };

  const handleResetClick = (officeType) => {
    setOfficeToReset(officeType);
    setShowResetModal(true);
  };

  const confirmResetQueue = async () => {
    if (!officeToReset) return;
    
    setActionLoading('reset');
    setShowResetModal(false);
    
    try {
      const response = await axios.post(
        `${API_BASE}/reset-queue/${officeToReset}`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      showMessage('success', response.data.message);
      await fetchOfficeTickets(officeToReset);
      await fetchOverview();
    } catch (error) {
      showMessage('error', error.response?.data?.message || 'Failed to reset queue');
    } finally {
      setActionLoading(null);
      setOfficeToReset(null);
    }
  };

  const showMessage = (type, text) => {
    setMessage({ type, text });
    setTimeout(() => setMessage({ type: '', text: '' }), 4000);
  };

  const getStatusColor = (status) => {
    const colors = {
      waiting: 'status-waiting',
      serving: 'status-serving',
      served: 'status-served',
      cancelled: 'status-cancelled'
    };
    return colors[status] || 'status-default';
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'waiting': return <Clock size={20} weight="duotone" />;
      case 'serving': return <Users size={20} weight="duotone" />;
      case 'served': return <CheckCircle size={20} weight="duotone" />;
      case 'cancelled': return <XCircle size={20} weight="duotone" />;
      default: return <WarningCircle size={20} weight="duotone" />;
    }
  };

  return (
    <div className="tickets-root">
      {/* Header */}
      <header className="tickets-header-container">
        <div className="tickets-header-nav">
          <button className="back-btn" onClick={() => navigate('/admin')}>
            <ArrowLeft size={20} weight="bold" />
            <span>Dashboard</span>
          </button>
          <a href="/tickets/display" target="_blank" rel="noopener noreferrer" className="back-btn secondary-action">
            <MonitorPlay size={20} weight="bold" />
            <span>Live Display</span>
          </a>
        </div>
        <h1 className="tickets-title">
          <Ticket size={32} weight="duotone" />
          Office Tickets Management
        </h1>
      </header>

      {/* Message Alert */}
      {message.text && (
        <div className={`message-alert ${message.type}`}>
          {message.type === 'success' ? (
            <CheckCircle size={20} weight="fill" />
          ) : (
            <WarningCircle size={20} weight="fill" />
          )}
          <span>{message.text}</span>
        </div>
      )}

      {/* Tabs */}
      <div className="tickets-tabs">
        <button
          className={`tab-btn ${activeTab === 'overview' ? 'active' : ''}`}
          onClick={() => {
            setActiveTab('overview');
            setSelectedOffice(null);
          }}
        >
          <ChartBar size={20} weight="duotone" />
          All Offices
        </button>
        {offices.map((office) => (
          <button
            key={office.type}
            className={`tab-btn ${activeTab === office.type ? 'active' : ''}`}
            onClick={() => {
              setActiveTab(office.type);
              setSelectedOffice(office.type);
            }}
          >
            <Ticket size={20} weight="duotone" />
            {office.name}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="tickets-content">
        {activeTab === 'overview' ? (
          /* Overview Section */
          <div className="register-section">
            <h2 className="section-title">All Offices Overview</h2>
            
            {loadingOffices ? (
              <div className="loading-state">Loading offices...</div>
            ) : (
              <div className="offices-grid">
                {offices.map((office) => (
                  <div
                    key={office.type}
                    className={`office-card ${!office.isOpen ? 'closed' : ''}`}
                  >
                    <div className="office-header">
                      <h3>{office.name}</h3>
                      <span className={`office-status ${office.isOpen ? 'open' : 'closed'}`}>
                        {office.isOpen ? '● Open' : '● Closed'}
                      </span>
                    </div>
                    
                    <div className="office-info">
                      <div className="info-item">
                        <Users size={18} weight="duotone" />
                        <span>Now Serving: <strong>#{office.currentServingNumber || 0}</strong></span>
                      </div>
                      <div className="info-item">
                        <Clock size={18} weight="duotone" />
                        <span><strong>{office.todayStats?.waiting || 0}</strong> waiting in queue</span>
                      </div>
                      <div className="info-item">
                        <CheckCircle size={18} weight="duotone" />
                        <span><strong>{office.todayStats?.served || 0}</strong> served today</span>
                      </div>
                      <div className="info-item">
                        <Ticket size={18} weight="duotone" />
                        <span><strong>{office.todayStats?.total || 0}</strong> total tickets today</span>
                      </div>
                    </div>

                    <div className="card-actions">
                      <button
                        className="card-register-btn"
                        onClick={() => {
                          setActiveTab(office.type);
                          setSelectedOffice(office.type);
                        }}
                      >
                        Manage Office
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          /* Office Management Section */
          <div className="office-management">
            {/* Office Controls */}
            <div className="office-controls">
              <div className="control-group">
                <button
                  className="control-btn primary"
                  onClick={() => callNext(selectedOffice)}
                  disabled={actionLoading === 'call' || loading}
                >
                  <PlayCircle size={20} weight="fill" />
                  {actionLoading === 'call' ? 'Calling...' : 'Call Next Ticket'}
                </button>
                
                <button
                  className="control-btn secondary"
                  onClick={() => toggleOffice(selectedOffice)}
                  disabled={actionLoading === 'toggle' || loading}
                >
                  <Power size={20} weight="fill" />
                  {actionLoading === 'toggle' ? 'Toggling...' : 'Toggle Open/Close'}
                </button>
                
                <button
                  className="control-btn danger"
                  onClick={() => handleResetClick(selectedOffice)}
                  disabled={actionLoading === 'reset' || loading}
                >
                  <ArrowClockwise size={20} weight="fill" />
                  {actionLoading === 'reset' ? 'Resetting...' : 'Reset Queue'}
                </button>
              </div>

              {stats && (
                <div className="stats-bar">
                  <div className="stat-item">
                    <span className="stat-label">Total</span>
                    <span className="stat-value">{stats.total}</span>
                  </div>
                  <div className="stat-item waiting">
                    <span className="stat-label">Waiting</span>
                    <span className="stat-value">{stats.waiting}</span>
                  </div>
                  <div className="stat-item serving">
                    <span className="stat-label">Serving</span>
                    <span className="stat-value">{stats.serving}</span>
                  </div>
                  <div className="stat-item served">
                    <span className="stat-label">Served</span>
                    <span className="stat-value">{stats.served}</span>
                  </div>
                  <div className="stat-item cancelled">
                    <span className="stat-label">Cancelled</span>
                    <span className="stat-value">{stats.cancelled}</span>
                  </div>
                </div>
              )}
            </div>

            {/* Tickets List */}
            <h2 className="section-title">Today's Tickets</h2>
            
            {loading ? (
              <div className="loading-state">Loading tickets...</div>
            ) : tickets.length === 0 ? (
              <div className="empty-state">
                <Ticket size={48} weight="duotone" />
                <p>No tickets for today</p>
              </div>
            ) : (
              <div className="tickets-list">
                {tickets.map((ticket) => (
                  <div key={ticket.ticketId} className="ticket-card">
                    <div className="ticket-header">
                      <div className="ticket-number">#{ticket.ticketNumber}</div>
                      <span className={`ticket-status ${getStatusColor(ticket.status)}`}>
                        {getStatusIcon(ticket.status)}
                        {ticket.status}
                      </span>
                    </div>
                    
                    {ticket.student && (
                      <>
                        <h3 className="ticket-office">{ticket.student.name}</h3>
                        
                        <div className="ticket-details">
                          <div className="detail-item">
                            <Users size={16} weight="duotone" />
                            <span>ID: {ticket.student.gucId}</span>
                          </div>
                          <div className="detail-item">
                            <Calendar size={16} weight="duotone" />
                            <span>Registered: {new Date(ticket.registeredAt).toLocaleTimeString()}</span>
                          </div>
                          {ticket.servedAt && (
                            <div className="detail-item">
                              <CheckCircle size={16} weight="duotone" />
                              <span>Served: {new Date(ticket.servedAt).toLocaleTimeString()}</span>
                            </div>
                          )}
                        </div>
                      </>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Custom Reset Confirmation Modal */}
      {showResetModal && (
        <div className="modal-overlay" onClick={() => setShowResetModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <WarningCircle size={32} color="#ef4444" weight="fill" />
              <h3>Reset Queue?</h3>
            </div>
            <div className="modal-body">
              <p>
                Are you sure you want to reset the queue for <strong>{OFFICE_NAMES[officeToReset]}</strong>?
              </p>
              <p>This will <strong>permanently remove all tickets</strong> for today and restart the counter from #1. This action cannot be undone.</p>
            </div>
            <div className="modal-actions">
              <button className="modal-btn cancel" onClick={() => setShowResetModal(false)}>Cancel</button>
              <button className="modal-btn confirm" onClick={confirmResetQueue}>Yes, Reset Queue</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminTickets;