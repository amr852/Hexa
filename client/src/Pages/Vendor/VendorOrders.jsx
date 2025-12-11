import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Package,
  Clock,
  CheckCircle,
  XCircle,
  Bicycle,
  CookingPot,
  Storefront,
  User
} from 'phosphor-react';
import { toast } from 'react-toastify';
import Sidebar from '../../components/Sidebar';
import './VendorOrders.css';

const VendorOrders = () => {
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [activeTab, setActiveTab] = useState('active'); // 'active' or 'history'
    
    // For filtering by booth if needed, though we can show all for now
    // const [booths, setBooths] = useState([]);
    
    const navigate = useNavigate();
    const token = localStorage.getItem('token');

    useEffect(() => {
        if (!token) {
            navigate('/login');
            return;
        }
        fetchOrders();
        
        // Poll for new orders every 30 seconds
        const interval = setInterval(fetchOrders, 30000);
        return () => clearInterval(interval);
    }, [token, navigate]);

    const fetchOrders = async () => {
        try {
            const response = await axios.get('http://localhost:3000/api/orders/vendor', {
                headers: { Authorization: `Bearer ${token}` }
            });
            setOrders(response.data);
        } catch (error) {
            console.error("Error fetching orders:", error);
            toast.error("Failed to load orders.");
        } finally {
            setLoading(false);
        }
    };

    const handleStatusUpdate = async (orderId, newStatus) => {
        try {
            await axios.put(`http://localhost:3000/api/orders/${orderId}/status`, 
                { status: newStatus },
                { headers: { Authorization: `Bearer ${token}` } }
            );
            
            toast.success(`Order status updated to ${newStatus}`);
            fetchOrders(); // Refresh immediately
        } catch (error) {
            console.error("Error updating status:", error);
            toast.error("Failed to update status.");
        }
    };

    // Filter orders based on active tab
    const filteredOrders = orders.filter(order => {
        const isHistory = ['Delivered', 'Cancelled'].includes(order.status);
        if (activeTab === 'active') return !isHistory;
        return isHistory;
    });

    const getStatusClass = (status) => {
        switch(status) {
            case 'Order Placed': return 'order-placed';
            case 'Preparing': return 'preparing';
            case 'Out For Delivery': return 'out-for-delivery';
            case 'Delivered': return 'delivered';
            case 'Cancelled': return 'cancelled';
            default: return '';
        }
    };

    const renderOrderCard = (order) => (
        <div key={order._id} className={`order-card status-${getStatusClass(order.status)}`}>
            {/* Header: ID, Booth, Status */}
            <div className="order-header">
                <div>
                    <strong>#{order._id.slice(-6)}</strong>
                    <span style={{ margin: '0 8px', opacity: 0.5 }}>|</span>
                    <span>{new Date(order.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                </div>
                <div className={`order-status ${getStatusClass(order.status)}`}>
                    {order.status}
                </div>
            </div>

            {/* Customer Info */}
            <div className="order-customer">
                <p title="Booth Location">
                    <Storefront size={16} weight="duotone" />
                    {order.booth}
                </p>
                <p title="Customer Name">
                    <User size={16} weight="duotone" />
                    {order.user ? `${order.user.firstName} ${order.user.lastName}` : 'Unknown User'}
                </p>
                {order.user?.roomNumber && (
                    <p title="Delivery Location" style={{ color: '#64ffda', fontSize: '0.85rem' }}>
                        Room: {order.user.roomNumber}
                    </p>
                )}
            </div>

            {/* Items List */}
            <div className="order-items">
                {order.items.map((item, idx) => (
                    <div key={idx} className="order-item">
                        <span>
                            <span className="qty">{item.quantity}x</span>
                            {item.name}
                        </span>
                        <span>{(item.price * item.quantity).toFixed(2)}</span>
                    </div>
                ))}
                <div className="order-total">
                    Total: {order.totalAmount.toFixed(2)} EGP
                </div>
            </div>

            {/* Actions */}
            <div className="order-actions">
                {order.status === 'Order Placed' && (
                    <>
                        <button 
                            className="action-btn deny"
                            onClick={() => {
                                if(window.confirm('Are you sure you want to cancel this order?')) {
                                    handleStatusUpdate(order._id, 'Cancelled');
                                }
                            }}
                        >
                            Cancel
                        </button>
                        <button 
                            className="action-btn confirm"
                            onClick={() => handleStatusUpdate(order._id, 'Preparing')}
                        >
                            Accept & Prepare
                        </button>
                    </>
                )}

                {order.status === 'Preparing' && (
                    <button 
                        className="action-btn ready"
                        onClick={() => handleStatusUpdate(order._id, 'Out For Delivery')}
                    >
                        Ready for Delivery <Bicycle size={18} style={{marginLeft: 4}}/>
                    </button>
                )}

                {order.status === 'Out For Delivery' && (
                    <button 
                        className="action-btn complete"
                        onClick={() => handleStatusUpdate(order._id, 'Delivered')}
                    >
                        Mark Delivered <CheckCircle size={18} style={{marginLeft: 4}}/>
                    </button>
                )}

                {order.status === 'Delivered' && (
                    <div className="completed-badge">
                        <CheckCircle size={18} weight="fill"/> Order Complete
                    </div>
                )}
                
                {order.status === 'Cancelled' && (
                    <div className="cancelled-badge">
                        <XCircle size={18} weight="fill"/> Order Cancelled
                    </div>
                )}
            </div>
        </div>
    );

    return (
        <div className="vendor-orders-page">
            <header className="vendor-orders-header">
                <div className="header-left">
                    <button onClick={() => navigate('/vendor-dashboard')} className="back-btn">
                         <ArrowLeft size={20} weight="bold" style={{ marginRight: 8 }} />
                         Dashboard
                    </button>
                    <h1>Incoming Orders</h1>
                </div>
                 
                {/* Optional Status/Stats or just nothing */}
            </header>

            <div className="view-mode-tabs">
                <button 
                    className={`view-tab ${activeTab === 'active' ? 'active' : ''}`}
                    onClick={() => setActiveTab('active')}
                >
                    <CookingPot size={20} style={{ marginRight: 6, verticalAlign: 'middle' }}/>
                    Active Orders
                </button>
                <button 
                    className={`view-tab ${activeTab === 'history' ? 'active' : ''}`}
                    onClick={() => setActiveTab('history')}
                >
                    <Clock size={20} style={{ marginRight: 6, verticalAlign: 'middle' }}/>
                    Order History
                </button>
            </div>

            <div className="orders-container">
                {loading ? (
                    <div className="vendor-orders-loading">Loading orders...</div>
                ) : filteredOrders.length === 0 ? (
                    <div className="no-orders">
                        <Package size={48} weight="duotone" style={{ marginBottom: 16, opacity: 0.5 }}/>
                        <p>No {activeTab} orders found.</p>
                    </div>
                ) : (
                    <div className="orders-masonry-grid">
                        {/* 
                           Simple column distribution for masonry effect. 
                           For a real masonry, we'd distribute nicely, but here we can just map.
                           Since CSS flex-direction is row (default), this isn't masonry.
                           Flex-wrap grid is suitable for now.
                        */}
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '1.5rem', width: '100%' }}>
                            {filteredOrders.map(renderOrderCard)}
                        </div>
                    </div>
                )}
            </div>

            <Sidebar isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} role="vendor" />
        </div>
    );
};

export default VendorOrders;