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
  SignIn
} from 'phosphor-react';
import './S-Tickets.css';

function STickets() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('register');
  const [offices, setOffices] = useState([]);
  const [myTickets, setMyTickets] = useState({ todayTickets: [], pastTickets: [] });
  // Track which specific office is currently registering
  const [registeringOffice, setRegisteringOffice] = useState(null);
  const [loadingOffices, setLoadingOffices] = useState(true);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [refreshKey, setRefreshKey] = useState(0);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [ticketToCancel, setTicketToCancel] = useState(null);

  const token = localStorage.getItem('token');
  const API_BASE = 'http://localhost:3000/api/student/tickets';

  const OFFICE_NAMES = {
    military: 'Military Affairs',
    financial_affairs: 'Financial Affairs',
    student_affairs: 'Student Affairs',
    transport: 'Transport Office'
  };

  useEffect(() => {
    fetchOffices();
    fetchMyTickets();
  }, [refreshKey]);

  const fetchOffices = async () => {
    setLoadingOffices(true);
    try {
      const officeTypes = ['military', 'financial_affairs', 'student_affairs', 'transport'];
      const promises = officeTypes.map(async (type) => {
        try {
          const response = await axios.get(`${API_BASE}/current-serving/${type}`, {
            headers: { Authorization: `Bearer ${token}` }
          });
          return response.data.office;
        } catch (error) {
          console.warn(`Office ${type} not found, using placeholder`);
          return {
            type: type,
            name: OFFICE_NAMES[type],
            isOpen: false,
            currentServingNumber: 0,
            waitingInQueue: 0
          };
        }
      });
      
      const results = await Promise.all(promises);
      setOffices(results);
    } catch (error) {
      console.error('Error fetching offices:', error);
      const placeholderOffices = ['military', 'financial_affairs', 'student_affairs', 'transport'].map(type => ({
        type: type,
        name: OFFICE_NAMES[type],
        isOpen: false,
        currentServingNumber: 0,
        waitingInQueue: 0
      }));
      setOffices(placeholderOffices);
    } finally {
      setLoadingOffices(false);
    }
  };

  const fetchMyTickets = async () => {
    try {
      const response = await axios.get(`${API_BASE}/my-tickets`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setMyTickets({
        todayTickets: response.data.todayTickets || [],
        pastTickets: response.data.pastTickets || []
      });
    } catch (error) {
      console.error('Error fetching tickets:', error);
    }
  };

  const registerForTicket = async (officeType) => {
    setRegisteringOffice(officeType);
    setMessage({ type: '', text: '' });

    try {
      const response = await axios.post(
        `${API_BASE}/register`,
        { officeType: officeType },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      setMessage({ type: 'success', text: response.data.message });
      setRefreshKey(prev => prev + 1);
      
      setTimeout(() => {
        setActiveTab('my-tickets');
        setMessage({ type: '', text: '' });
      }, 1500);
    } catch (error) {
      setMessage({
        type: 'error',
        text: error.response?.data?.message || 'Failed to register for ticket'
      });
    } finally {
      setRegisteringOffice(null);
    }
  };

  const handleCancelClick = (ticketId) => {
    setTicketToCancel(ticketId);
    setShowCancelModal(true);
  };

  const confirmCancelTicket = async () => {
    if (!ticketToCancel) return;
    setShowCancelModal(false);
    
    try {
      await axios.delete(`${API_BASE}/cancel/${ticketToCancel}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setMessage({ type: 'success', text: 'Ticket cancelled successfully' });
      setRefreshKey(prev => prev + 1);
    } catch (error) {
      setMessage({
        type: 'error',
        text: error.response?.data?.message || 'Failed to cancel ticket'
      });
    } finally {
      setTicketToCancel(null);
    }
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

  const getPeopleAhead = (ticket) => {
    if (ticket.status !== 'waiting') return 0;
    return Math.max(0, ticket.ticketNumber - ticket.currentServing - 1);
  };

  return (
    <div className="tickets-root">
      {/* Header */}
      <header className="tickets-header">
        <button className="back-btn" onClick={() => navigate('/student-dashboard')}>
          <ArrowLeft size={24} weight="bold" />
          <span>Back to Dashboard</span>
        </button>
        <h1 className="tickets-title">
          <Ticket size={32} weight="duotone" />
          Office Tickets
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
          className={`tab-btn ${activeTab === 'register' ? 'active' : ''}`}
          onClick={() => setActiveTab('register')}
        >
          <Ticket size={20} weight="duotone" />
          Register Ticket
        </button>
        <button
          className={`tab-btn ${activeTab === 'my-tickets' ? 'active' : ''}`}
          onClick={() => setActiveTab('my-tickets')}
        >
          <Calendar size={20} weight="duotone" />
          My Tickets
        </button>
      </div>

      {/* Content */}
      <div className="tickets-content">
        {activeTab === 'register' ? (
          <div className="register-section">
            <h2 className="section-title">Available Offices</h2>
            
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
                        <span>{office.waitingInQueue || 0} in queue</span>
                      </div>
                    </div>

                    <div className="card-actions">
                      <button
                        className="card-register-btn"
                        onClick={() => registerForTicket(office.type)}
                        disabled={!office.isOpen || registeringOffice === office.type}
                      >
                        {registeringOffice === office.type ? (
                          'Registering...'
                        ) : (
                          <>
                            Get Ticket
                            <SignIn size={18} weight="bold" />
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="my-tickets-section">
            {/* Today's Tickets */}
            <div className="tickets-group">
              <h2 className="section-title">Today's Tickets</h2>
              {myTickets.todayTickets.length === 0 ? (
                <div className="empty-state">
                  <Ticket size={48} weight="duotone" />
                  <p>No tickets for today</p>
                </div>
              ) : (
                <div className="tickets-list">
                  {myTickets.todayTickets.map((ticket) => (
                    <div key={ticket.ticketId} className="ticket-card">
                      <div className="ticket-header">
                        <div className="ticket-number">#{ticket.ticketNumber}</div>
                        <span className={`ticket-status ${getStatusColor(ticket.status)}`}>
                          {getStatusIcon(ticket.status)}
                          {ticket.status}
                        </span>
                      </div>
                      
                      <h3 className="ticket-office">{ticket.officeName}</h3>
                      
                      <div className="ticket-details">
                        <div className="detail-item">
                          <Users size={16} weight="duotone" />
                          <span>Now Serving: #{ticket.currentServing}</span>
                        </div>
                        {ticket.status === 'waiting' && (
                          <div className="detail-item">
                            <Clock size={16} weight="duotone" />
                            <span>{getPeopleAhead(ticket)} people ahead</span>
                          </div>
                        )}
                        <div className="detail-item">
                          <Calendar size={16} weight="duotone" />
                          <span>{new Date(ticket.registeredAt).toLocaleTimeString()}</span>
                        </div>
                      </div>

                      {ticket.status === 'waiting' && (
                        <button
                          className="cancel-ticket-btn"
                          onClick={() => handleCancelClick(ticket.ticketId)}
                        >
                          Cancel Ticket
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Past Tickets */}
            {myTickets.pastTickets.length > 0 && (
              <div className="tickets-group">
                <h2 className="section-title">Past Tickets</h2>
                <div className="tickets-list">
                  {myTickets.pastTickets.map((ticket) => (
                    <div key={ticket.ticketId} className="ticket-card past">
                      <div className="ticket-header">
                        <div className="ticket-number">#{ticket.ticketNumber}</div>
                        <span className={`ticket-status ${getStatusColor(ticket.status)}`}>
                          {getStatusIcon(ticket.status)}
                          {ticket.status}
                        </span>
                      </div>
                      
                      <h3 className="ticket-office">{ticket.officeName}</h3>
                      
                      <div className="ticket-details">
                        <div className="detail-item">
                          <Calendar size={16} weight="duotone" />
                          <span>{new Date(ticket.registeredAt).toLocaleDateString()}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Custom Cancel Confirmation Modal */}
      {showCancelModal && (
        <div className="modal-overlay" onClick={() => setShowCancelModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <WarningCircle size={32} color="#ef4444" weight="fill" />
              <h3>Cancel Ticket?</h3>
            </div>
            <div className="modal-body">
              <p>Are you sure you want to cancel this ticket?</p>
              <p>You will lose your spot in the queue and will need to register again if you change your mind.</p>
            </div>
            <div className="modal-actions">
              <button className="modal-btn cancel" onClick={() => setShowCancelModal(false)}>Keep Ticket</button>
              <button className="modal-btn confirm" onClick={confirmCancelTicket}>Yes, Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default STickets;