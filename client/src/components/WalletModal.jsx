import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { toast } from 'react-toastify';
import { useStripe, useElements, CardElement } from '@stripe/react-stripe-js';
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
      const [walletRes, transactionsRes] = await Promise.all([
        axios.get('/api/wallet', config),
        axios.get('/api/transactions', config),
      ]);

      setBalance(walletRes.data.balance);
      setTransactions(transactionsRes.data);
      setFilteredTransactions(transactionsRes.data);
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
      const { data } = await axios.post('/api/wallet/create-payment-intent', { amount }, {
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
        await axios.post('/api/wallet/confirm-top-up', {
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

  return (
    <div className="wallet-modal-overlay" onClick={onClose}>
      <div className="wallet-modal-content wide" onClick={(e) => e.stopPropagation()}>
        <div className="wallet-modal-header">
          <h2>My Wallet</h2>
          <button onClick={onClose} className="wallet-modal-close-btn">&times;</button>
        </div>

        {loading ? (
          <p className="wallet-loading">Loading wallet...</p>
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
                      <CardElement
                        options={{
                          style: {
                            base: {
                              fontSize: '16px',
                              color: '#32325d',
                              '::placeholder': { color: '#a0aec0' },
                            },
                            invalid: { color: '#fa755a' },
                          },
                        }}
                      />
                    </div>
                  </div>

                  <button type="submit" disabled={!stripe}>Add Funds</button>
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
                    <option value="refund">Refunds</option>
                  </select>
                </div>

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
                          </span>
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
                  <p>No transactions found.</p>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default WalletModal;
