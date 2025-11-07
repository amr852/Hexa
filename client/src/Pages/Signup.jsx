import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import './Signup.css';

const Signup = () => {
  const [userType, setUserType] = useState('guc'); // 'guc' or 'vendor'
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    firstName: '',
    lastName: '',
    gucId: '',
    role: 'student',
    companyName: '',
  });
  const [message, setMessage] = useState({ type: '', text: '' });
  const navigate = useNavigate();

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage({ type: '', text: '' });

    let payload;
    if (userType === 'guc') {
      payload = {
        email: formData.email,
        password: formData.password,
        firstName: formData.firstName,
        lastName: formData.lastName,
        gucId: formData.gucId,
        role: formData.role,
      };
    } else {
      payload = {
        email: formData.email,
        password: formData.password,
        companyName: formData.companyName,
      };
    }

    try {
      const response = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to sign up.');
      }

      setMessage({ type: 'success', text: data.message || 'Registration successful!' });

      // Redirect to login page after a 2-second delay
      setTimeout(() => {
        navigate('/login');
      }, 2000);
    } catch (error) {
      setMessage({ type: 'error', text: error.message });
    }
  };

  return (
    <div className="signup-container">
      <form className="signup-form" onSubmit={handleSubmit}>
        <h2>Create Account</h2>

        <div className="role-selector">
          <button type="button" className={userType === 'guc' ? 'active' : ''} onClick={() => setUserType('guc')}>
            GUC Member
          </button>
          <button type="button" className={userType === 'vendor' ? 'active' : ''} onClick={() => setUserType('vendor')}>
            Vendor
          </button>
        </div>

        <div className="form-group">
          <label htmlFor="email">Email Address</label>
          <input type="email" id="email" name="email" className="form-input" value={formData.email} onChange={handleChange} required />
        </div>

        <div className="form-group">
          <label htmlFor="password">Password</label>
          <input type="password" id="password" name="password" className="form-input" value={formData.password} onChange={handleChange} required />
        </div>

        {userType === 'guc' ? (
          <>
            <div className="form-group">
              <label htmlFor="firstName">First Name</label>
              <input type="text" id="firstName" name="firstName" className="form-input" value={formData.firstName} onChange={handleChange} required />
            </div>
            <div className="form-group">
              <label htmlFor="lastName">Last Name</label>
              <input type="text" id="lastName" name="lastName" className="form-input" value={formData.lastName} onChange={handleChange} required />
            </div>
            <div className="form-group">
              <label htmlFor="gucId">GUC ID</label>
              <input type="text" id="gucId" name="gucId" className="form-input" value={formData.gucId} onChange={handleChange} required />
            </div>
            <div className="form-group">
              <label htmlFor="role">Role</label>
              <select id="role" name="role" className="form-select" value={formData.role} onChange={handleChange}>
                <option value="student">Student</option>
                <option value="pending">Staff (request approval)</option>
              </select>
            </div>
          </>
        ) : (
          <div className="form-group">
            <label htmlFor="companyName">Company Name</label>
            <input type="text" id="companyName" name="companyName" className="form-input" value={formData.companyName} onChange={handleChange} required />
          </div>
        )}

        <button type="submit" className="submit-btn">Sign Up</button>

        {message.text && (
          <div className={`message ${message.type}`}>
            {message.text}
          </div>
        )}
        <p className="redirect-link">
          Already have an account? <Link to="/login">Log In</Link>
        </p>
      </form>
    </div>
  );
};


// Comment Test Ya abdo
export default Signup;