import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import './VerifyEmail.css'; // We'll create this for styling

const VerifyEmail = () => {
  const { token } = useParams();
  const navigate = useNavigate();

  const [status, setStatus] = useState('verifying'); // 'verifying', 'success', 'error'
  const [message, setMessage] = useState('Verifying your email, please wait...');

  useEffect(() => {
    if (!token) {
      setStatus('error');
      setMessage('Verification token not found. The link may be incomplete.');
      return;
    }

    const verifyToken = async () => {
      try {
        const response = await axios.get(`/api/auth/verify-email/${token}`);
        setStatus('success');
        setMessage(response.data.message || 'Email verified successfully! Redirecting to login...');

        // Redirect to login page after a 3-second delay
        setTimeout(() => {
          navigate('/login');
        }, 3000);

      } catch (error) {
        setStatus('error');
        setMessage(error.response?.data?.message || 'Verification failed. The link may be invalid or expired.');
      }
    };

    verifyToken();
  }, [token, navigate]);

  return (
    <div className="verify-email-container">
      <div className="verify-email-box">
        <h2>Account Verification</h2>
        <p className={`status-message ${status}`}>
          {message}
        </p>
        {status === 'success' && <p>You will be redirected shortly...</p>}
        {status === 'error' && (
          <Link to="/login" className="login-link-btn">
            Go to Login
          </Link>
        )}
      </div>
    </div>
  );
};

export default VerifyEmail;