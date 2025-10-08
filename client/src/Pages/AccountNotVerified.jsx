import React, { useState, useEffect } from 'react';
import { useLocation, Link } from 'react-router-dom';
import axios from 'axios';
import './AccountNotVerified.css';

const AccountNotVerified = () => {
  const location = useLocation();
  // The email is passed from the login page upon redirection
  const email = location.state?.email;

  const [message, setMessage] = useState({ type: '', text: '' });
  const [loading, setLoading] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    let timer;
    if (cooldown > 0) {
      timer = setInterval(() => {
        setCooldown((prevCooldown) => prevCooldown - 1);
      }, 1000);
    }

    // Cleanup the interval on component unmount or when cooldown reaches 0
    return () => {
      clearInterval(timer);
    };
  }, [cooldown]);

  const handleResend = async () => {
    if (!email) {
      setMessage({ type: 'error', text: 'Could not find your email. Please try logging in again.' });
      return;
    }

    setLoading(true);
    setMessage({ type: '', text: '' });

    try {
      const response = await axios.post('/api/auth/resend-verification', { email });
      setMessage({ type: 'success', text: response.data.message });
      // Start a 60-second cooldown on success
      setCooldown(60);
    } catch (error) {
      setMessage({ type: 'error', text: error.response?.data?.message || 'Failed to resend email.' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="not-verified-container">
      <div className="not-verified-box">
        <h2>Account Not Verified</h2>
        <p>Your account has not been verified yet. Please check your inbox for a verification link.</p>
        
        {message.text && (
          <div className={`message ${message.type}`}>{message.text}</div>
        )}

        <p>Didn't receive an email?</p>
        <button onClick={handleResend} disabled={loading || cooldown > 0} className="resend-btn">
          {loading
            ? 'Sending...'
            : cooldown > 0
            ? `Resend in ${cooldown}s`
            : 'Resend Verification Email'}
        </button>

        <Link to="/login" className="back-to-login">
          Back to Login
        </Link>
      </div>
    </div>
  );
};

export default AccountNotVerified;