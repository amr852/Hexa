import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Ticket, Users, Buildings } from 'phosphor-react';
import './TicketDisplay.css'; // New CSS file

function TicketDisplay() {
  const [offices, setOffices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const API_BASE = 'http://localhost:3000/api/admin/tickets';

  const fetchOverview = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API_BASE}/offices/overview`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setOffices(response.data.offices || []);
      setError('');
    } catch (error) {
      console.error('Error fetching overview:', error);
      if (error.response && error.response.status === 401) {
        setError('Unauthorized. Please log in to view this page.');
      } else {
        setError('Failed to connect to the server. Retrying...');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOverview();
    const interval = setInterval(fetchOverview, 5000); // Refresh every 5 seconds
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="display-root">
      <header className="display-header">
        <Buildings size={48} weight="duotone" />
        <h1>University Office Queues</h1>
      </header>
      
      {loading && <div className="display-loading">Loading...</div>}
      {error && <div className="display-error">{error}</div>}

      <main className="display-grid">
        {offices.map((office) => (
          <div key={office.type} className={`display-card ${!office.isOpen ? 'closed' : ''}`}>
            <div className="display-card-header">
              <Ticket size={32} weight="duotone" />
              <h2>{office.name}</h2>
            </div>
            <div className="display-card-body">
              <div className="serving-label">
                <Users size={28} weight="duotone" />
                <span>Now Serving</span>
              </div>
              <div className="serving-number">
                #{office.currentServingNumber || 0}
              </div>
            </div>
            <div className="display-card-footer">
              <span className={`status-indicator ${office.isOpen ? 'open' : 'closed'}`}>
                {office.isOpen ? '● Open' : '● Closed'}
              </span>
            </div>
          </div>
        ))}
      </main>
      <footer className="display-footer">
        <p>Please proceed to the respective office if your number is called.</p>
      </footer>
    </div>
  );
}

export default TicketDisplay;