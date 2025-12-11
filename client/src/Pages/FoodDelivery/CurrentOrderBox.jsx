import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { CookingPot, CheckCircle, Clock, Car, XCircle } from 'phosphor-react';
import './FoodDelivery.css';

const CurrentOrderBox = () => {
  const [order, setOrder] = useState(null);
  const [hidden, setHidden] = useState(true);

  // Helper to handle order visibility logic
  const handleOrderVisibility = (data, currentOrder) => {
    if (!data) return { shouldShow: false, order: null };

    // Active orders are always shown
    if (data.status !== 'completed' && data.status !== 'cancelled') {
        return { shouldShow: true, order: data };
    }

    // For completed/cancelled orders
    const seenKey = `seen_order_${data._id}`;
    const alreadySeen = localStorage.getItem(seenKey);

    if (alreadySeen) {
        // Only show if we are already viewing it in this session (real-time update)
        if (currentOrder && currentOrder._id === data._id) {
            return { shouldShow: true, order: data };
        }
        return { shouldShow: false, order: data };
    } else {
        // First time seeing completed state -> Show and mark seen
        localStorage.setItem(seenKey, 'true');
        return { shouldShow: true, order: data };
    }
  };

  const fetchOrder = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) return;

      const res = await axios.get('http://localhost:3000/api/orders/latest', {
        headers: { Authorization: `Bearer ${token}` }
      });

      const data = res.data;
      
      // Use functional update to access current state
      setOrder(prevOrder => {
          const { shouldShow, order: newOrder } = handleOrderVisibility(data, prevOrder);
          setHidden(!shouldShow);
          return newOrder;
      });

    } catch (err) {
      console.error("Error fetching status:", err);
    }
  };

  useEffect(() => {
    fetchOrder();
    const interval = setInterval(fetchOrder, 10000);
    return () => clearInterval(interval);
  }, []);

  if (hidden || !order) return null;

  const getStatusIcon = (status) => {
    switch (status) {
      case 'pending': return <Clock size={20} weight="fill" />;
      case 'preparing': return <CookingPot size={20} weight="fill" />;
      case 'ready': return <CheckCircle size={20} weight="fill" />;
      case 'completed': return <Car size={20} weight="fill" />;
      case 'cancelled': return <XCircle size={20} weight="fill" />;
      default: return <Clock size={20} />;
    }
  };

  // Safe navigation for vendor name
  const vendorName = order.vendor?.vendor?.vendorProfile?.companyName || 
                     `${order.vendor?.vendor?.firstName || ''} ${order.vendor?.vendor?.lastName || ''}`.trim() || 
                     'Vendor';

  const itemCount = order.items?.reduce((acc, item) => acc + item.quantity, 0) || 0;

  return (
    <div className={`fd-status-box ${order.status}`}>
      <div className="fd-status-info">
        <span className="fd-status-title">Current Order</span>
        <span className="fd-status-vendor">{vendorName}</span>
        <div className="fd-status-meta">
          <span>{itemCount} items</span>
          <span>•</span>
          <span>{order.totalAmount} EGP</span>
        </div>
      </div>
      <div className="fd-status-badge">
        {getStatusIcon(order.status)}
        <span>{order.status}</span>
      </div>
    </div>
  );
};

export default CurrentOrderBox;
