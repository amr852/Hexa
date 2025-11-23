import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { toast } from 'react-toastify';
import { useStripe, useElements, CardElement } from '@stripe/react-stripe-js';
import { createPortal } from "react-dom"; // Import createPortal

// REMOVED: import './WalletModal.css';

const WalletModal = ({ isOpen, onClose, onWalletUpdate }) => {
  const [balance, setBalance] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [filteredTransactions, setFilteredTransactions] = useState([]);
  const [filterType, setFilterType] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [topUpAmount, setTopUpAmount] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5; // show 5 transactions per page

  const stripe = useStripe();
  const elements = useElements();

  const fetchWalletData = useCallback(async () => {
    const token = localStorage.getItem('token');
    if (!token) {
      setError('Authentication required.');
      setLoading(false);
      return;
    }

    const config = { headers: { Authorization: `Bearer ${token}` } };
    setLoading(true);

    try {
      // Use full URLs as in ProfessorDashboard
      const [walletRes, transactionsRes] = await Promise.all([
        axios.get('http://localhost:3000/api/wallet', config),
        axios.get('http://localhost:3000/api/transactions', config),
      ]);

      setBalance(walletRes.data.balance);
      // Ensure transactions data is always an array
      const transData = transactionsRes.data.transactions || transactionsRes.data || [];
      setTransactions(transData);
      setFilteredTransactions(transData);
      setError(null);
    } catch (err) {
      const errorMessage = err.response?.data?.message || err.message || 'Could not fetch wallet data';
      setError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isOpen) fetchWalletData();
  }, [isOpen, fetchWalletData]);

  useEffect(() => {
    if (filterType === 'all') setFilteredTransactions(transactions);
    else setFilteredTransactions(transactions.filter((tx) => tx.type === filterType));
    setCurrentPage(1); // reset page when filter changes
  }, [filterType, transactions]);

  const handleTopUp = async (e) => {
    e.preventDefault();
    const amount = parseFloat(topUpAmount);
    if (isNaN(amount) || amount <= 0) {
      toast.error('Please enter a valid positive amount.');
      return;
    }

    const token = localStorage.getItem('token');
    try {
      // Use full URL
      const { data } = await axios.post('http://localhost:3000/api/wallet/create-payment-intent', { amount }, {
        headers: { Authorization: `Bearer ${token}` },
      });

      const clientSecret = data.clientSecret;
      const cardElement = elements.getElement(CardElement);

      const { paymentIntent, error } = await stripe.confirmCardPayment(clientSecret, {
        payment_method: { card: cardElement },
      });

      if (error) {
        toast.error(error.message);
        return;
      }

      if (paymentIntent.status === 'succeeded') {
        // Use full URL
        await axios.post('http://localhost:3000/api/wallet/confirm-top-up', {
          amount,
          paymentIntentId: paymentIntent.id,
        }, { headers: { Authorization: `Bearer ${token}` } });

        toast.success('Wallet topped up successfully!');
        setTopUpAmount('');
        fetchWalletData();
        if (onWalletUpdate) onWalletUpdate();
      }
    } catch (err) {
      const errorMessage = err.response?.data?.message || 'Payment failed.';
      toast.error(errorMessage);
    }
  };

  if (!isOpen) return null;

  // Pagination logic
  const totalPages = Math.ceil(filteredTransactions.length / itemsPerPage);
  const startIdx = (currentPage - 1) * itemsPerPage;
  const currentTransactions = filteredTransactions.slice(startIdx, startIdx + itemsPerPage);

  const handleNextPage = () => {
    if (currentPage < totalPages) setCurrentPage((p) => p + 1);
  };

  const handlePrevPage = () => {
    if (currentPage > 1) setCurrentPage((p) => p - 1);
  };

  // NEW: Dark theme styles for Stripe CardElement
  const cardElementOptions = {
    style: {
      base: {
        fontSize: '16px',
        color: '#e6f1ff', // Dashboard text color
        '::placeholder': {
          color: '#a8b2d1', // Dashboard muted color
        },
      },
      invalid: {
        color: '#ff6b6b', // Dashboard error color
      },
    },
  };

  // Use createPortal to render the modal at the root
  return createPortal(
    <div className="event-modal-overlay" onClick={onClose}>
      <div 
        className="event-modal" 
        style={{ 
          maxWidth: '1000px', 
          maxHeight: '90vh', 
          display: 'flex', 
          flexDirection: 'column' 
        }} 
        onClick={(e) => e.stopPropagation()}
      >
        <div className="event-modal-header">
          <h3 className="event-modal-title">My Wallet</h3>
          <button onClick={onClose} className="event-modal-close-btn">&times;</button>
        </div>

        {loading ? (
          <p className="pd-placeholder">Loading wallet...</p>
        ) : error ? (
          <p className="pd-error">Error: {error}</p>
        ) : (
          // Use event-modal-body but add wallet-grid-layout
          <div className="event-modal-body wallet-grid-layout">
            {/* LEFT SIDE */}
            <div className="wallet-left">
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
                    className="wallet-input" // Add class
                    type="number"
                    value={topUpAmount}
                    onChange={(e) => setTopUpAmount(e.target.value)}
                    placeholder="Enter amount"
                    min="1"
                    step="any"
                    required
                  />

                  <div className="card-details-section">
                    <h5>Enter Card Details</h5>
                    <div className="wallet-card-element"> {/* Add class */}
                      <CardElement
                        options={cardElementOptions} // Use new dark theme options
                      />
                    </div>
                  </div>

                  <button type="submit" className="event-primary-btn" disabled={!stripe}>Add Funds</button>
                </form>
              </div>
            </div>

            {/* RIGHT SIDE */}
            <div className="wallet-right">
              <div className="wallet-transactions-section">
                <div className="wallet-transactions-header">
                  <h4>Recent Transactions</h4>
                  <select
                    value={filterType}
                    onChange={(e) => setFilterType(e.target.value)}
                    className="wallet-filter-select" // Add class
                  >
                    <option value="all">All</option>
                    <option value="deposit">Top-ups</option>
                    <option value="refund">Refunds</option>
                  </select>
            _   </div>

                {currentTransactions.length > 0 ? (
                  <>
                    <div className="wallet-transactions-list">
                      {currentTransactions.map((tx) => (
                        <div key={tx._id} className={`wallet-transaction-item ${tx.type}`}>
                          <div className="wallet-transaction-details">
                            <span className="wallet-transaction-desc">{tx.description || tx.type}</span>
                            <span className="wallet-transaction-date">
                              {new Date(tx.createdAt).toLocaleString()}
                            </span>
                          </div>
                          <span className={`wallet-transaction-amount ${tx.type}`}>
                            {tx.type === 'deposit' || tx.type === 'refund' ? '+' : '-'} EGP {tx.amount.toFixed(2)}
Show                     </span>
                        </div>
                      ))}
                    </div>

                    <div className="pagination-controls">
                      <button onClick={handlePrevPage} disabled={currentPage === 1}>Previous</button>
                      <span>Page {currentPage} of {totalPages}</span>
                      <button onClick={handleNextPage} disabled={currentPage === totalPages}>Next</button>
                    </div>
                  </>
                ) : (
                  <p className="pd-placeholder">No transactions found.</p>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body // Target for the portal
  );
};

export default WalletModal;