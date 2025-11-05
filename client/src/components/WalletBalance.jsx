import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Wallet } from 'phosphor-react';
import './Header.css'; 

const WalletBalance = () => {
  const [balance, setBalance] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchWallet = async () => {
      try {
        const token = localStorage.getItem('token');
        const response = await axios.get('http://localhost:3000/api/wallet', {
          headers: { Authorization: `Bearer ${token}` },
        });
        setBalance(response.data.balance);
      } catch (err) {
        // It's okay if it fails, we just won't show the balance.
        console.error('Could not fetch wallet balance:', err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchWallet();
  }, []);

  if (loading || balance === null) {
    return null; // Don't show anything while loading or if there's an error
  }

  return (
    <div className="wallet-balance">
      <Wallet size={24} weight="duotone" />
      <span>{balance.toFixed(2)} EGP</span>
    </div>
  );
};

export default WalletBalance;