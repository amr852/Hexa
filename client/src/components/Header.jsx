import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import './Header.css';
import { Wallet } from 'phosphor-react';
import WalletModal from './WalletModal';
import axios from 'axios';

const Header = () => {  
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem('user'));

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
      <div className="user-info">
        <p>
          Welcome, <strong>{userName}</strong> ({user?.role})
        </p>
      </div>
      <div className="header-actions">
        {canHaveWallet && (
          <button className="wallet-display" onClick={() => setIsWalletModalOpen(true)}>
            <Wallet size={24} weight="duotone" />
            <span>
              {balance !== null ? `EGP ${balance.toFixed(2)}` : 'Loading...'}
            </span>
          </button>
        )}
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
