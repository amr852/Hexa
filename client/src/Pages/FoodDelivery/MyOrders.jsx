import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { Clock, MapPin, Package, CheckCircle, XCircle, CookingPot, ArrowLeft, Receipt } from 'phosphor-react';
import './FoodDelivery.css';

const MyOrders = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchOrders = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) return;

      const { data } = await axios.get('http://localhost:3000/api/orders/my-orders', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setOrders(data);
    } catch (error) {
      console.error('Error fetching orders:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
    const interval = setInterval(fetchOrders, 15000); // Poll every 15 seconds
    return () => clearInterval(interval);
  }, []);

  const getStatusColor = (status) => {
    switch (status) {
      case 'pending': return '#f59e0b';
      case 'preparing': return '#3b82f6';
      case 'ready': return '#64ffda';
      case 'completed': return '#22c55e';
      case 'cancelled': return '#ef4444';
      default: return '#a8b2d1';
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'pending': return <Clock size={18} weight="fill" />;
      case 'preparing': return <CookingPot size={18} weight="fill" />;
      case 'ready': return <Package size={18} weight="fill" />;
      case 'completed': return <CheckCircle size={18} weight="fill" />;
      case 'cancelled': return <XCircle size={18} weight="fill" />;
      default: return <Clock size={18} />;
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getVendorName = (order) => {
    return order.vendor?.vendor?.vendorProfile?.companyName ||
      `${order.vendor?.vendor?.firstName || ''} ${order.vendor?.vendor?.lastName || ''}`.trim() ||
      'Vendor';
  };

  if (loading) {
    return (
      <div className="fd-loading-container">
        <div className="fd-spinner"></div>
      </div>
    );
  }

  return (
    <div className="fd-page-container">
      <div className="fd-container">
        <div className="my-orders-header">
          <Link to="/food-delivery" className="my-orders-back">
            <ArrowLeft size={20} />
            <span>Back to Food Delivery</span>
          </Link>
          <div className="my-orders-title">
            <Receipt size={32} weight="duotone" />
            <h1>My Orders</h1>
          </div>
          <p className="my-orders-subtitle">Track all your food delivery orders</p>
        </div>

        {orders.length === 0 ? (
          <div className="fd-empty-state">
            <Receipt size={64} weight="duotone" />
            <h3>No orders yet</h3>
            <p>Your order history will appear here once you place an order.</p>
            <Link to="/food-delivery" className="fd-error-btn">Browse Vendors</Link>
          </div>
        ) : (
          <div className="my-orders-list">
            {orders.map(order => (
              <div key={order._id} className="my-order-card">
                <div className="my-order-header">
                  <div className="my-order-vendor">
                    <h3>{getVendorName(order)}</h3>
                    <span className="my-order-date">
                      <Clock size={14} />
                      {formatDate(order.createdAt)}
                    </span>
                  </div>
                  <div 
                    className="my-order-status"
                    style={{ background: getStatusColor(order.status) }}
                  >
                    {getStatusIcon(order.status)}
                    <span>{order.status}</span>
                  </div>
                </div>

                <div className="my-order-items">
                  {order.items.map((item, idx) => (
                    <div key={idx} className="my-order-item">
                      <span className="my-order-item-qty">{item.quantity}x</span>
                      <span className="my-order-item-name">{item.name}</span>
                      <span className="my-order-item-price">{item.price} EGP</span>
                    </div>
                  ))}
                </div>

                <div className="my-order-footer">
                  <div className="my-order-delivery">
                    <MapPin size={16} />
                    <span>{order.deliveryDetails?.roomNumber || 'N/A'}</span>
                  </div>
                  <div className="my-order-total">
                    Total: <strong>{order.totalAmount} EGP</strong>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default MyOrders;
