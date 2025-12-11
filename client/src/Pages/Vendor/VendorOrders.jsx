import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  TrendUp,
  Receipt,
  Calendar,
  Wallet,
  CheckCircle,
  ArrowDown,
  CurrencyDollar,
  Storefront
} from 'phosphor-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { format, parseISO } from 'date-fns';
import './VendorIncome.css';
import Sidebar from '../../components/Sidebar';

const VendorIncome = () => {
  const [allTransactions, setAllTransactions] = useState([]);
  const [filteredTransactions, setFilteredTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Stats
  const [totalIncome, setTotalIncome] = useState(0);
  const [totalRefunds, setTotalRefunds] = useState(0);
  const [netIncome, setNetIncome] = useState(0);
  
  // Data & UI State
  const [chartData, setChartData] = useState([]);
  const [booths, setBooths] = useState([]); // Stores { id, location }
  const [activeBoothId, setActiveBoothId] = useState('all'); // We filter by ID, not Name
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  
  const navigate = useNavigate();
  const token = localStorage.getItem('token');

  // --- HELPER 1: Identify Refund ---
  const checkIsRefund = (txn) => {
    return (
      txn.type === 'refund' ||
      txn.type === 'withdrawal' ||
      txn.amount < 0 ||
      (txn.description && txn.description.toLowerCase().includes('refund')) ||
      (txn.description && txn.description.toLowerCase().includes('cancel'))
    );
  };

  // --- HELPER 2: Get Booth Name from ID ---
  const getBoothNameById = (vendorId) => {
    const booth = booths.find(b => b.id === vendorId);
    return booth ? booth.location : 'Unknown Booth';
  };

  useEffect(() => {
    if (!token) {
      navigate('/login');
      return;
    }
    const fetchInitialData = async () => {
      setLoading(true);
      await Promise.all([
        fetchBooths(),
        fetchIncome()
      ]);
      setLoading(false);
    };
    fetchInitialData();
  }, [token, navigate]);

  // Re-process when active tab or data changes
  useEffect(() => {
    if (allTransactions.length > 0 || booths.length > 0) {
      processTransactions();
    }
  }, [activeBoothId, allTransactions, booths]);

  // 1. Fetch Booths (Food Delivery Applications)
  const fetchBooths = async () => {
    try {
      const response = await axios.get('http://localhost:3000/api/food-delivery/status', {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      const rawApps = response.data || [];

      // Map to ID and Location
      const formattedBooths = rawApps.map(app => ({
        id: app._id, // This matches the 'vendor' field in the Order model
        location: app.booth?.location || `Booth ${app._id.substr(-4)}`
      }));

      setBooths(formattedBooths);
    } catch (error) {
      console.error("Error fetching vendor booths:", error);
    }
  };

  // 2. Fetch Transactions
  const fetchIncome = async () => {
    try {
      const response = await axios.get('http://localhost:3000/api/transactions', {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      // Filter for valid Order transactions
      const orderTransactions = response.data.filter(txn =>
        txn.referenceModel === 'Order' &&
        ['deposit', 'transfer', 'payment', 'refund', 'withdrawal'].includes(txn.type)
      );

      orderTransactions.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      setAllTransactions(orderTransactions);
    } catch (error) {
      console.error("Error fetching income:", error);
    }
  };

  const processTransactions = () => {
    let transactionsForBooth;

    if (activeBoothId === 'all') {
      transactionsForBooth = allTransactions;
    } else {
      // --- FILTER BY ID LOGIC ---
      transactionsForBooth = allTransactions.filter(txn => {
        // 1. Check if txn has a reference (Order)
        if (!txn.reference) return false;

        // 2. Extract the Vendor ID from the Order reference
        // Note: reference.vendor might be an object (populated) or string (ID)
        const orderVendorId = typeof txn.reference.vendor === 'object' 
          ? txn.reference.vendor._id 
          : txn.reference.vendor;

        // 3. Compare IDs
        return String(orderVendorId) === String(activeBoothId);
      });
    }

    // Separate Income vs Refunds
    const incomeTxns = transactionsForBooth.filter(txn => !checkIsRefund(txn));
    const refundTxns = transactionsForBooth.filter(txn => checkIsRefund(txn));

    // Calculate Totals
    const totalIncomeCalc = incomeTxns.reduce((sum, txn) => sum + txn.amount, 0);
    const totalRefundsCalc = refundTxns.reduce((sum, txn) => sum + Math.abs(txn.amount), 0);
    
    setTotalIncome(totalIncomeCalc);
    setTotalRefunds(totalRefundsCalc);
    setNetIncome(totalIncomeCalc - totalRefundsCalc);
    setFilteredTransactions(transactionsForBooth);

    // Prepare Chart Data
    const groupedByDay = transactionsForBooth.reduce((acc, txn) => {
      const date = format(parseISO(txn.createdAt), 'yyyy-MM-dd');
      if (!acc[date]) {
        acc[date] = { date, income: 0, refunds: 0 };
      }
      
      const isRefund = checkIsRefund(txn);
      if (!isRefund) {
        acc[date].income += txn.amount;
      } else {
        acc[date].refunds += Math.abs(txn.amount);
      }
      return acc;
    }, {});

    const chartDataFormatted = Object.values(groupedByDay).sort((a, b) => new Date(a.date) - new Date(b.date));
    setChartData(chartDataFormatted);
  };

  const renderTransactionCard = (txn) => {
    const isRefund = checkIsRefund(txn);
    
    // Get Vendor ID from the transaction reference to find the name
    const vendorId = txn.reference && (typeof txn.reference.vendor === 'object' ? txn.reference.vendor._id : txn.reference.vendor);
    const boothName = getBoothNameById(vendorId);

    return (
      <div key={txn._id} className={`transaction-card ${!isRefund ? 'income' : 'refund'}`}>
        <div className="txn-icon">
          {!isRefund ? <Wallet size={24} weight="duotone" /> : <ArrowLeft size={24} weight="duotone" />}
        </div>
        <div className="txn-details">
          <div className="txn-description">
            {txn.description || (!isRefund ? 'Order Payment' : 'Order Cancelled / Refund')}
          </div>
          <div className="txn-meta">
            {/* Display Booth Name only if "All Booths" is selected */}
            {activeBoothId === 'all' && (
              <span className="txn-booth-tag">
                <Storefront size={12} weight="bold" style={{ marginRight: 4 }}/>
                {boothName}
              </span>
            )}
            <span className="txn-date">
              <Calendar size={14} />
              {new Date(txn.createdAt).toLocaleDateString()}
            </span>
            <span className="txn-status">
              <CheckCircle size={14} weight="fill" />
              {txn.status}
            </span>
          </div>
        </div>
        <div className={`txn-amount ${!isRefund ? 'positive' : 'negative'}`}>
          {!isRefund ? '+' : '-'}{Math.abs(txn.amount).toFixed(2)} EGP
        </div>
      </div>
    );
  };

  return (
    <div className="vendor-income-page">
      <header className="vendor-income-header">
        <div className="header-left">
          <button onClick={() => navigate('/vendor-dashboard')} className="back-btn">
            <ArrowLeft size={20} weight="bold" />
            <span>Dashboard</span>
          </button>
          <h1>Delivery Income</h1>
        </div>
      </header>

      {/* BOOTH TABS (Filtering by ID) */}
      {booths.length > 0 && (
        <div className="booth-selector">
          <button
            className={`booth-tab ${activeBoothId === 'all' ? 'active' : ''}`}
            onClick={() => setActiveBoothId('all')}
          >
            <Storefront size={16} />
            <span>All Booths</span>
          </button>
          
          {booths.map(booth => (
            <button
              key={booth.id}
              className={`booth-tab ${activeBoothId === booth.id ? 'active' : ''}`}
              onClick={() => setActiveBoothId(booth.id)}
            >
              <span>{booth.location}</span>
            </button>
          ))}
        </div>
      )}

      {/* STATS */}
      <div className="stats-row">
        <div className="total-income-card">
          <div className="income-label">Total Earnings</div>
          <div className="income-amount">
            <TrendUp size={24} weight="fill" />
            {totalIncome.toFixed(2)} EGP
          </div>
        </div>
        <div className="total-income-card refund">
          <div className="income-label">Total Refunds</div>
          <div className="income-amount">
            <ArrowDown size={24} weight="fill" />
            {totalRefunds.toFixed(2)} EGP
          </div>
        </div>
        <div className="total-income-card net">
          <div className="income-label">Net Income</div>
          <div className="income-amount">
            <CurrencyDollar size={24} weight="fill" />
            {netIncome.toFixed(2)} EGP
          </div>
        </div>
      </div>

      <div className="income-content">
        {loading ? (
          <div className="loading-state">Loading transactions...</div>
        ) : (
          <>
            <div className="income-chart-container">
              <h3>
                {activeBoothId === 'all' 
                  ? 'All Booths' 
                  : (booths.find(b => b.id === activeBoothId)?.location || 'Booth')
                } Performance
              </h3>
              {chartData.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={chartData} margin={{ top: 5, right: 20, left: -10, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(100, 255, 218, 0.1)" />
                    <XAxis dataKey="date" tick={{ fill: '#a8b2d1' }} />
                    <YAxis tick={{ fill: '#a8b2d1' }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0a192f',
                        borderColor: 'rgba(100, 255, 218, 0.2)',
                      }}
                    />
                    <Legend wrapperStyle={{ color: '#e6f1ff' }} />
                    <Bar dataKey="income" fill="#64ffda" name="Income" />
                    <Bar dataKey="refunds" fill="#ef4444" name="Refunds" />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="empty-chart">No data available for this booth.</div>
              )}
            </div>

            <div className="transactions-section">
              <h3>History ({filteredTransactions.length})</h3>
              {filteredTransactions.length === 0 ? (
                <div className="empty-state">
                  <Receipt size={48} weight="duotone" />
                  <p>No transactions found.</p>
                </div>
              ) : (
                <div className="transactions-list">
                  {filteredTransactions.map(renderTransactionCard)}
                </div>
              )}
            </div>
          </>
        )}
      </div>
      <Sidebar isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} role="vendor" />
    </div>
  );
};

export default VendorIncome;