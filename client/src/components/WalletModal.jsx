import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { toast } from 'react-toastify';
import { useStripe, useElements, CardElement } from '@stripe/react-stripe-js';
import { createPortal } from "react-dom";

import './WalletModal.css';

const WalletModal = ({ isOpen, onClose, onWalletUpdate }) => {
  const [balance, setBalance] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [filteredTransactions, setFilteredTransactions] = useState([]);
  const [filterType, setFilterType] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [topUpAmount, setTopUpAmount] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [isProcessing, setIsProcessing] = useState(false); // New state for cooldown
  const itemsPerPage = 5;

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
      const [walletRes, transactionsRes] = await Promise.all([
        axios.get('http://localhost:3000/api/wallet', config),
        axios.get('http://localhost:3000/api/transactions', config),
      ]);

      setBalance(walletRes.data.balance);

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
    setCurrentPage(1);
  }, [filterType, transactions]);

  const handleTopUp = async (e) => {
    e.preventDefault();
    const amount = parseFloat(topUpAmount);

    if (isNaN(amount) || amount <= 0) {
      toast.error('Please enter a valid positive amount.');
      return;
    }

    if (isProcessing) return; // Prevent multiple clicks
    setIsProcessing(true);

    const token = localStorage.getItem('token');

    try {
      const { data } = await axios.post(
        'http://localhost:3000/api/wallet/create-payment-intent',
        { amount },
        { headers: { Authorization: `Bearer ${token}` } }
      );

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
        await axios.post(
          'http://localhost:3000/api/wallet/confirm-top-up',
          { amount, paymentIntentId: paymentIntent.id },
          { headers: { Authorization: `Bearer ${token}` } }
        );

        toast.success('Wallet topped up successfully!');
        setTopUpAmount('');
        fetchWalletData();
        if (onWalletUpdate) onWalletUpdate();
      }
    } catch (err) {
      const errorMessage = err.response?.data?.message || 'Payment failed.';
      toast.error(errorMessage);
    } finally {
      setIsProcessing(false); // End cooldown
    }
  };

  if (!isOpen) return null;

  // Pagination
  const totalPages = Math.ceil(filteredTransactions.length / itemsPerPage);
  const startIdx = (currentPage - 1) * itemsPerPage;
  const currentTransactions = filteredTransactions.slice(startIdx, startIdx + itemsPerPage);

  const cardElementOptions = {
    style: {
      base: {
        iconColor: '#64ffda',
        fontSize: '16px',
        color: '#FFFFFF', // Set text color to white for valid input
        '::placeholder': {
          color: '#a8b2d1', // Placeholder text color
        },
      },
      invalid: {
        color: '#eb1c26', // Red text color for invalid input
      },
    },
  };

  return createPortal(
    <div className="wallet-modal-overlay" onClick={onClose}>
      <div className="wallet-modal-content wide" onClick={(e) => e.stopPropagation()}>

        <div className="wallet-modal-header">
          <h2>My Wallet</h2>
          <button onClick={onClose} className="wallet-modal-close-btn">&times;</button>
        </div>

        {loading ? (
          <p className="pd-placeholder">Loading wallet...</p>
        ) : error ? (
          <p className="wallet-error">Error: {error}</p>
        ) : (

          <div className="wallet-modal-body grid-layout">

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
                    <div className="card-element-box">
                      <CardElement options={cardElementOptions} />
                    </div>
                  </div>

                  <button type="submit" disabled={!stripe || isProcessing}>
                    {isProcessing ? 'Processing...' : 'Add Funds'}
                  </button>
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
                    className="wallet-filter-select"
                  >
                    <option value="all">All</option>
                    <option value="deposit">Top-ups</option>
                    <option value="transfer">Transfers</option>
                    <option value="refund">Refunds</option>
                  </select>
                </div>

                {currentTransactions.length > 0 ? (
                  <>
                    <div className="wallet-transactions-list">
                      {currentTransactions.map((tx) => (
                        <div key={tx._id} className={`wallet-transaction-item ${tx.type}`}>
                          <div>
                            <span className="wallet-transaction-desc">
                              {tx.description || tx.type}
                            </span>
                            <span className="wallet-transaction-date">
                              {new Date(tx.createdAt).toLocaleString()}
                            </span>
                          </div>

                          <span className={`wallet-transaction-amount ${tx.type}`}>
                            {tx.type === 'deposit' || tx.type === 'refund' ? '+' : '-'}
                            EGP {tx.amount.toFixed(2)}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="pagination-controls">
                      <button disabled={currentPage === 1} onClick={() => setCurrentPage(p => p - 1)}>Previous</button>
                      <span>Page {currentPage} of {totalPages}</span>
                      <button disabled={currentPage === totalPages} onClick={() => setCurrentPage(p => p + 1)}>Next</button>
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
    document.body
  );
};

export default WalletModal;
