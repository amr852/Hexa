import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { toast } from 'react-toastify';
import { User, MapPin, Clock, CheckCircle, XCircle, CookingPot, Package } from 'phosphor-react';
import './VendorOrders.css';
import { useNavigate } from 'react-router-dom';

const VendorOrders = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const token = localStorage.getItem('token');

  const fetchOrders = async () => {
    try {
      const { data } = await axios.get('http://localhost:3000/api/orders/vendor', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setOrders(data);
      setLoading(false);
    } catch (error) {
      console.error("Error fetching orders:", error);
      // Don't toast on every poll failure to avoid spamming user
      if (loading) toast.error("Failed to load orders.");
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!token) {
        navigate('/login');
        return;
    }
    fetchOrders();
    const interval = setInterval(fetchOrders, 10000); // Poll every 10 seconds
    return () => clearInterval(interval);
  }, [token, navigate]);

  const updateStatus = async (orderId, newStatus) => {
    try {
      await axios.put(`http://localhost:3000/api/orders/${orderId}/status`, 
        { status: newStatus },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success(`Order marked as ${newStatus}`);
      fetchOrders(); // Refresh immediately
    } catch (error) {
      console.error("Update Status Error:", error);
      toast.error("Failed to update status.");
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'pending': return 'var(--fd-warning)';
      case 'preparing': return 'var(--fd-info)';
      case 'ready': return 'var(--fd-primary)';
      case 'completed': return 'var(--fd-success)';
      case 'cancelled': return 'var(--fd-error)';
      default: return 'var(--fd-text-secondary)';
    }
  };

  // Helper to format date
  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  if (loading) return <div className="vendor-orders-loading">Loading Orders...</div>;

  return (
    <div className="vendor-orders-page">
      <header className="vendor-orders-header">
        <h1>Live Orders</h1>
        <button onClick={() => navigate('/vendor-dashboard')} className="back-btn">Back to Dashboard</button>
      </header>
      
      <div className="orders-grid">
        {orders.length === 0 ? (
          <div className="no-orders">No orders yet.</div>
        ) : (
          orders.map(order => (
            <div key={order._id} className={`order-card status-${order.status}`}>
              <div className="order-header">
                <span className="order-time"><Clock size={16} /> {formatDate(order.createdAt)}</span>
                <span className="order-status" style={{ background: getStatusColor(order.status) }}>
                  {order.status.toUpperCase()}
                </span>
              </div>
              
              <div className="order-customer">
                <p><User size={16} /> {order.user?.firstName || 'Guest'} {order.user?.lastName}</p>
                <p><MapPin size={16} /> {order.deliveryDetails?.roomNumber || order.user?.roomNumber || 'N/A'}</p>
              </div>

              <div className="order-items">
                {order.items.map((item, idx) => (
                  <div key={idx} className="order-item">
                    <span className="qty">{item.quantity}x</span>
                    <span className="name">{item.name}</span>
                  </div>
                ))}
              </div>
              
              <div className="order-total">
                Total: EGP {order.totalAmount.toFixed(2)}
              </div>

              <div className="order-actions">
                {order.status === 'pending' && (
                  <>
                    <button className="action-btn deny" onClick={() => updateStatus(order._id, 'cancelled')}>Decline</button>
                    <button className="action-btn confirm" onClick={() => updateStatus(order._id, 'preparing')}>Accept & Prepare</button>
                  </>
                )}
                {order.status === 'preparing' && (
                  <button className="action-btn ready" onClick={() => updateStatus(order._id, 'ready')}>Mark Ready</button>
                )}
                {order.status === 'ready' && (
                  <button className="action-btn complete" onClick={() => updateStatus(order._id, 'completed')}>Complete Order</button>
                )}
                 {order.status === 'completed' && (
                  <div className="completed-badge"><CheckCircle size={20} /> Completed</div>
                )}
                {order.status === 'cancelled' && (
                   <div className="cancelled-badge"><XCircle size={20} /> Cancelled</div>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default VendorOrders;
