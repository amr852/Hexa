import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { toast } from 'react-toastify';
import { useNavigate } from 'react-router-dom';
import { 
    Clock, 
    User, 
    MapPin, 
    CheckCircle, 
    XCircle, 
    CookingPot, 
    List, 
    Storefront, 
    PaperPlaneTilt, 
    CheckSquare, 
    ListChecks, 
    Handshake, 
    ForkKnife,
    Wallet 
} from 'phosphor-react';
import './VendorOrders.css';
import Sidebar from '../../components/Sidebar';

const VendorOrders = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [apps, setApps] = useState([]);
  const [activeAppId, setActiveAppId] = useState(null);
  const [viewMode, setViewMode] = useState('active'); // 'active' or 'completed'
  const [balance, setBalance] = useState(0);
  const [balanceAnimation, setBalanceAnimation] = useState('none'); // 'none', 'increase', 'decrease'
  const prevBalanceRef = useRef(null);
  
  // Masonry Layout State
  const [columnCount, setColumnCount] = useState(3);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  
  const navigate = useNavigate();
  const token = localStorage.getItem('token');

  // Fetch active booths (food delivery apps)
  const fetchApps = async () => {
    try {
      const response = await axios.get('http://localhost:3000/api/food-delivery/status', {
        headers: { Authorization: `Bearer ${token}` }
      });
      // Filter for approved/active apps if needed? Or just show all with potential orders.
      // Usually we only care about apps that CAN have orders (approved/active).
      // But let's show all that are returned (the API filters non-cancelled).
      const validApps = response.data || [];
      setApps(validApps);
      
      // Default to the first app if none selected
      if (validApps.length > 0 && !activeAppId) {
        setActiveAppId(validApps[0]._id);
      }
    } catch (error) {
      console.error("Error fetching apps:", error);
      toast.error("Failed to load booth information.");
    }
  };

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

  const fetchBalance = async () => {
    try {
      const { data } = await axios.get('http://localhost:3000/api/wallet', {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      // Initialize if first load
      if (prevBalanceRef.current === null) {
         prevBalanceRef.current = data.balance;
      } 
      // Check for changes only after initialization
      else if (data.balance !== prevBalanceRef.current) {
          if (data.balance > prevBalanceRef.current) {
             setBalanceAnimation('increase');
          } else if (data.balance < prevBalanceRef.current) {
             setBalanceAnimation('decrease');
          }
          
          setTimeout(() => setBalanceAnimation('none'), 2000); 
          prevBalanceRef.current = data.balance;
      }
      setBalance(data.balance);
    } catch (error) {
      console.error("Failed to fetch wallet balance:", error);
    }
  };

  useEffect(() => {
    if (!token) {
        navigate('/login');
        return;
    }
    fetchApps();
    fetchOrders();
    fetchBalance();
    const interval = setInterval(() => {
        fetchOrders();
        fetchBalance(); // Poll balance too
    }, 10000); 
    return () => clearInterval(interval);
  }, [token, navigate]);

  // Handle Resize for Masonry
  useEffect(() => {
    const handleResize = () => {
      const width = window.innerWidth;
      if (width >= 1200) setColumnCount(4);
      else if (width >= 900) setColumnCount(3);
      else if (width >= 600) setColumnCount(2);
      else setColumnCount(1);
    };

    handleResize(); // Init
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);


  const updateStatus = async (orderId, newStatus) => {
    try {
      await axios.put(`http://localhost:3000/api/orders/${orderId}/status`, 
        { status: newStatus },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      // Update local state immediately for better UX
      setOrders(prev => prev.map(o => o._id === orderId ? { ...o, status: newStatus } : o));
      
      toast.success(`Order marked as ${newStatus}`);
      fetchOrders(); // Refresh orders
      setTimeout(fetchBalance, 500); // Slight delay then refresh balance to show update
    } catch (error) {
      console.error("Update Status Error:", error);
      toast.error("Failed to update status.");
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'Order Placed': return 'var(--fd-warning)';
      case 'Preparing': return 'var(--fd-info)';
      case 'Out For Delivery': return 'var(--fd-primary)';
      case 'Delivered': return 'var(--fd-success)';
      case 'Cancelled': return 'var(--fd-error)';
      default: return 'var(--fd-text-secondary)';
    }
  };

  // Helper to format date
  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  if (loading) return <div className="vendor-orders-loading">Loading Orders...</div>;

  // Filter orders by active app
  let activeAppOrders = activeAppId 
    ? orders.filter(order => order.vendor === activeAppId) 
    : [];
  
  // Further filter by view mode (Active vs Completed)
  const displayOrders = activeAppOrders.filter(order => {
      const isCompleted = ['Delivered', 'Cancelled'].includes(order.status);
      return viewMode === 'active' ? !isCompleted : isCompleted;
  });

  // Distribute orders into columns for Masonry
  const columns = Array.from({ length: columnCount }, () => []);
  displayOrders.forEach((order, index) => {
    columns[index % columnCount].push(order);
  });


  return (
    <div className="vendor-orders-page">
      <header className="vendor-orders-header">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', flex: 1 }}>
             <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem'}}>
                    <h1>Orders</h1>
                    {apps.length > 1 && (
                        <div className="booth-selector">
                            {apps.map(app => (
                                <button 
                                    key={app._id}
                                    className={`booth-tab ${activeAppId === app._id ? 'active' : ''}`}
                                    onClick={() => setActiveAppId(app._id)}
                                >
                                    {app.booth?.location || `Booth ${app._id.substr(-4)}`}
                                </button>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            {/* View Mode Tabs */}
            <div className="view-mode-tabs">
                <button 
                    className={`view-tab ${viewMode === 'active' ? 'active' : ''}`}
                    onClick={() => setViewMode('active')}
                >
                    Active Orders
                </button>
                <button 
                    className={`view-tab ${viewMode === 'completed' ? 'active' : ''}`}
                    onClick={() => setViewMode('completed')}
                >
                    Completed Orders
                </button>
            </div>
        </div>
        
        {/* Right Header Actions: Wallet + Back Button */}
        <div className="header-right">
            <div className={`orders-wallet-display ${balanceAnimation !== 'none' ? `updated-${balanceAnimation}` : ''}`}>
                <Wallet size={24} weight="fill" />
                <span>{balance.toFixed(2)} EGP</span>
            </div>
            
            <button onClick={() => navigate('/vendor-dashboard')} className="back-btn">Back to Dashboard</button>
        </div>
      </header>
      
      <div className="orders-container">
        {/* Show current booth name if multiple */}
        {apps.length > 0 && activeAppId && (
            <div className="current-booth-label" style={{ marginBottom: '1rem', color: '#94a3b8' }}>
                Showing <strong>{viewMode === 'active' ? 'Active' : 'Completed'}</strong> orders for: <strong style={{ color: '#64ffda' }}>
                    {apps.find(a => a._id === activeAppId)?.booth?.location || 'Unknown Booth'}
                </strong>
            </div>
        )}

        {apps.length === 0 || apps.find(a => a._id === activeAppId)?.payment?.status !== 'paid' ? (
             <div className="fd-lock-screen" style={{ 
                display: 'flex', 
                flexDirection: 'column', 
                alignItems: 'center', 
                justifyContent: 'center', 
                height: '60vh', 
                textAlign: 'center',
                color: '#8892b0',
                gap: '1.5rem',
                background: 'rgba(17, 34, 64, 0.4)',
                borderRadius: '16px',
                border: '1px solid rgba(100, 255, 218, 0.1)'
            }}>
                <div style={{ 
                    background: 'rgba(239, 68, 68, 0.1)', 
                    padding: '1.5rem', 
                    borderRadius: '50%',
                    color: '#ef4444'
                }}>
                        <XCircle size={48} weight="duotone" />
                </div>
                <h2 style={{ color: '#e6f1ff', fontSize: '1.5rem', margin: 0 }}>Access Restricted</h2>
                <p style={{ maxWidth: '400px', margin: 0, lineHeight: 1.6 }}>
                    {apps.length === 0 
                        ? "You currently have no active food delivery service application. Please apply to start receiving orders." 
                        : "You need to complete the payment for your booth's delivery service application to view incoming orders."}
                </p>
                <button 
                    onClick={() => navigate('/vendor-dashboard', { state: { initialView: 'foodDelivery' } })}
                    className="action-btn" 
                    style={{ 
                        padding: '0.6rem 1.2rem', 
                        fontSize: '0.9rem', 
                        width: 'auto',
                        height: 'auto',
                        minHeight: 'unset',
                        flex: 'none',
                        backgroundColor: '#64ffda',
                        color: '#0a192f',
                        border: 'none'
                    }}
                >
                    Apply Now!
                </button>
            </div>
        ) : (
            <>
                    <div className={`orders-masonry-grid`}>
                        {displayOrders.length === 0 ? (
                        <div className="no-orders">
                            {viewMode === 'active' ? 'No active orders.' : 'No completed orders.'}
                        </div>
                        ) : (
                            columns.map((colOrders, colIndex) => (
                                <div key={colIndex} className="masonry-column">
                                    {colOrders.map(order => (
                                        <div key={order._id} className={`order-card status-${order.status.toLowerCase().replace(/\s+/g, '-')}`}>
                                            <div className="order-header">
                                                <span className="order-time"><Clock size={16} /> {formatDate(order.createdAt)}</span>
                                                <span className={`order-status ${order.status.toLowerCase().replace(/\s+/g, '-')}`}>
                                                {order.status === 'Order Placed' ? 'ORDER RECEIVED' : order.status.toUpperCase()}
                                                </span>
                                            </div>
                                            
                                            <div className="order-customer">
                                                <p><User size={16} /> {order.deliveryDetails?.name || 'Guest'}</p>
                                                <p><MapPin size={16} /> {order.deliveryDetails?.roomNumber || 'N/A'}</p>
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
                                                {order.status === 'Order Placed' && (
                                                <>
                                                    <button className="action-btn deny" onClick={() => updateStatus(order._id, 'Cancelled')}>Decline</button>
                                                    <button className="action-btn confirm" onClick={() => updateStatus(order._id, 'Preparing')}>Accept</button>
                                                </>
                                                )}
                                                {order.status === 'Preparing' && (
                                                <button className="action-btn ready" onClick={() => updateStatus(order._id, 'Out For Delivery')}>Mark Out For Delivery</button>
                                                )}
                                                {order.status === 'Out For Delivery' && (
                                                <button className="action-btn complete" onClick={() => updateStatus(order._id, 'Delivered')}>Mark Delivered</button>
                                                )}
                                                {order.status === 'Delivered' && (
                                                <div className="completed-badge"><CheckCircle size={20} /> Delivered</div>
                                                )}
                                                {order.status === 'Cancelled' && (
                                                <div className="cancelled-badge"><XCircle size={20} /> Cancelled</div>
                                                )}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ))
                        )}
                    </div>
            </>
        )}
      </div>
      <Sidebar isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} role="vendor" />
    </div>
  );
};
export default VendorOrders;
