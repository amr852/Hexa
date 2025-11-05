import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { toast } from 'react-toastify';
import './WalletModal.css';

const WalletModal = ({ isOpen, onClose, onWalletUpdate }) => {
  const [balance, setBalance] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [topUpAmount, setTopUpAmount] = useState('');

  const fetchWalletData = useCallback(async () => {
    const token = localStorage.getItem('token');
    if (!token) {
      setError('Authentication required.');
      setLoading(false);
      return;
    }

    const config = {
      headers: { Authorization: `Bearer ${token}` },
    };

    setLoading(true);
    try {
      // Fetch wallet and transactions in parallel
      const [walletRes, transactionsRes] = await Promise.all([
        axios.get('/api/wallet', config),
        axios.get('/api/transactions', config),
      ]);

      setBalance(walletRes.data.balance);
      setTransactions(transactionsRes.data);
      setError(null);
    } catch (err) {
      const errorMessage = err.response?.data?.message || err.message || 'Could not fetch wallet data';
      setError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  }, []); // Dependencies are stable

  useEffect(() => {
    if (isOpen) {
      fetchWalletData();
    }
  }, [isOpen, fetchWalletData]);

  const handleTopUp = async (e) => {
    e.preventDefault();
    const amount = parseFloat(topUpAmount);
    if (isNaN(amount) || amount <= 0) {
      toast.error('Please enter a valid positive amount.');
      return;
    }

    const token = localStorage.getItem('token');
    try {
      const res = await axios.post('/api/wallet/top-up', { amount }, {
        headers: { Authorization: `Bearer ${token}` },
      });
      toast.success(res.data.message);
      setTopUpAmount('');
      fetchWalletData(); // Refresh data after top-up
      if (onWalletUpdate) {
        onWalletUpdate(); // Notify header to refresh balance
      }
    } catch (err) {
      const errorMessage = err.response?.data?.message || 'Top-up failed.';
      toast.error(errorMessage);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="wallet-modal-overlay" onClick={onClose}>
      <div className="wallet-modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="wallet-modal-header">
          <h2>My Wallet</h2>
          <button onClick={onClose} className="wallet-modal-close-btn">&times;</button>
        </div>
        <div className="wallet-modal-body">
          {loading ? (
            <p>Loading wallet...</p>
          ) : error ? (
            <p className="wallet-error">Error: {error}</p>
          ) : (
            <>
              <div className="wallet-balance-section">
                <h4>Current Balance</h4>
                <p className="wallet-balance">
                  {balance !== null ? `EGP ${balance.toFixed(2)}` : 'N/A'}
                </p>
              </div>

              <div className="wallet-top-up-section">
                <h4>Top-up Wallet</h4>
                <form onSubmit={handleTopUp} className="wallet-top-up-form">
                  <input
                    type="number"
                    value={topUpAmount}
                    onChange={(e) => setTopUpAmount(e.target.value)}
                    placeholder="Enter amount"
                    min="1"
                    step="any"
                    required
                  />
                  <button type="submit">Add Funds</button>
                </form>
              </div>

              <div className="wallet-transactions-section">
                <h4>Recent Transactions</h4>
                <div className="wallet-transactions-list">
                  {transactions.length > 0 ? (
                    transactions.map((tx) => (
                      <div key={tx._id} className={`wallet-transaction-item ${tx.type}`}>
                        <div className="wallet-transaction-details">
                          <span className="wallet-transaction-desc">{tx.description || tx.type}</span>
                          <span className="wallet-transaction-date">
                            {new Date(tx.createdAt).toLocaleString()}
                          </span>
                        </div>
                        <span className={`wallet-transaction-amount ${tx.type}`}>
                          {tx.type === 'deposit' || tx.type === 'refund' ? '+' : '-'}
                          EGP {tx.amount.toFixed(2)}
                        </span>
                      </div>
                    ))
                  ) : (
                    <p>No transactions found.</p>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default WalletModal;