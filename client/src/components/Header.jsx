import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Bell } from 'phosphor-react';
import './Header.css';
import { Wallet } from 'phosphor-react';
import WalletModal from './WalletModal';

const Header = () => {  
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem('user'));
  const token = localStorage.getItem('token');

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  const fetchNotifications = useCallback(async () => {
    if (!token) return;
    try {
      const res = await axios.get('http://localhost:3000/api/notifications', {
        headers: { Authorization: `Bearer ${token}` },
      });
      setNotifications(res.data.notifications || []);
      setUnreadCount(res.data.unreadCount || 0);
    } catch (error) {
      console.error("Failed to fetch notifications:", error);
    }
  }, [token]);

  useEffect(() => {
    fetchNotifications();
    // Poll for new notifications every minute
    const interval = setInterval(fetchNotifications, 60000);
    return () => clearInterval(interval);
  }, [fetchNotifications]);

  const handleNotificationClick = async (notification) => {
    // Navigate to the link provided in the notification data
    if (notification.data?.link) {
      navigate(notification.data.link);
    }

    // Mark as read if it's unread
    if (!notification.read) {
      try {
        await axios.put(`http://localhost:3000/api/notifications/${notification._id}/read`, {}, {
          headers: { Authorization: `Bearer ${token}` },
        });
        fetchNotifications(); // Refresh notifications to update UI
      } catch (error) {
        console.error("Failed to mark notification as read:", error);
      }
    }
    setIsDropdownOpen(false);
  };

  const handleMarkAllAsRead = async () => {
    try {
      await axios.put('http://localhost:3000/api/notifications/read-all', {}, {
        headers: { Authorization: `Bearer ${token}` },
      });
      fetchNotifications();
    } catch (error) {
      console.error("Failed to mark all as read:", error);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  // Don't render the header if there's no user
  if (!user) {
    return null;
  }

  // 🟢 Determine display name:
  // 1. If vendor -> use vendorProfile.companyName
  // 2. Else if has first/last name -> show them
  // 3. Else fallback to email (optional)
  const userName =
    user?.role === 'vendor'
      ? user?.vendorProfile?.companyName || 'Vendor'
      : user?.firstName
      ? `${user.firstName} ${user.lastName || ''}`.trim()
      : user?.email || 'User';

  const ALLOWED_ROLES_FOR_WALLET = ['student', 'staff', 'ta', 'professor', 'vendor'];
  const canHaveWallet = user && ALLOWED_ROLES_FOR_WALLET.includes(user.role);

  const [isWalletModalOpen, setIsWalletModalOpen] = useState(false);
  const [balance, setBalance] = useState(null);

  const fetchBalance = useCallback(async () => {
    const token = localStorage.getItem('token');
    if (!token) return;

    try {
      const config = {
        headers: { Authorization: `Bearer ${token}` },
      };
      const { data } = await axios.get('http://localhost:3000/api/wallet', config);
      setBalance(data.balance);
    } catch (error) {
      console.error('Failed to fetch wallet balance:', error);
      // Optionally, show a toast notification on error
    }
  }, []);
  
  useEffect(() => {
    fetchBalance();
  }, [fetchBalance]);

  useEffect(() => {
    // Listen for the custom event to refresh the balance
    const handleWalletUpdateEvent = () => fetchBalance();
    window.addEventListener('walletUpdate', handleWalletUpdateEvent);

    return () => window.removeEventListener('walletUpdate', handleWalletUpdateEvent);
  }, [fetchBalance]);

  const handleWalletUpdate = () => {
    fetchBalance(); // Re-fetch balance when modal signals an update
  };

  return (
    <header className="app-header">
      <div className="header-left">
        <div className="user-info">
          <p>
            Welcome, <strong>{userName}</strong> ({user?.role})
          </p>
        </div>
      </div>
      <div className="header-right">
        {/* Notification Bell */}
        <div className="notification-container">
          <button className="notification-bell" onClick={() => setIsDropdownOpen(!isDropdownOpen)}>
            <Bell size={24} />
            {unreadCount > 0 && <span className="notification-badge">{unreadCount}</span>}
          </button>
          {isDropdownOpen && (
            <div className="notification-dropdown">
              <div className="dropdown-header">
                <h3>Notifications</h3>
                {unreadCount > 0 && (
                  <button className="mark-all-read" onClick={handleMarkAllAsRead}>
                    Mark all as read
                  </button>
                )}
              </div>
              <div className="dropdown-body">
                {notifications.length > 0 ? (
                  notifications.map(notif => (
                    <div
                      key={notif._id}
                      className={`notification-item ${notif.read || notif.isRead ? 'read' : 'unread'}`}
                      onClick={() => handleNotificationClick(notif)}
                    >
                      <p className="notification-title">{notif.title}</p>
                      <p className="notification-message">{notif.message}</p>
                      <span className="notification-time">
                        {new Date(notif.createdAt).toLocaleString()}
                      </span>
                    </div>
                  ))
                ) : (
                  <p className="no-notifications">No notifications yet.</p>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Wallet Button */}
        {canHaveWallet && (
          <button className="wallet-display" onClick={() => setIsWalletModalOpen(true)}>
            <Wallet size={24} weight="duotone" />
            <span>
              {balance !== null ? `EGP ${balance.toFixed(2)}` : 'Loading...'}
            </span>
          </button>
        )}

        {/* Logout Button */}
        <button onClick={handleLogout} className="logout-button">
          Logout
        </button>
      </div>

      {canHaveWallet && (
        <WalletModal
          isOpen={isWalletModalOpen}
          onClose={() => setIsWalletModalOpen(false)}
          onWalletUpdate={handleWalletUpdate}
        />
      )}
    </header>
  );
};

export default Header;