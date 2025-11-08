import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import './Signup.css';

const Signup = () => {
const [userType, setUserType] = useState('guc');
const [formData, setFormData] = useState({
email: '',
password: '',
firstName: '',
lastName: '',
gucId: '',
role: 'student',
companyName: '',
});
const [files, setFiles] = useState({
taxCard: null,
logo: null,
});
const [previews, setPreviews] = useState({
taxCard: null,
logo: null,
});
const [message, setMessage] = useState({ type: '', text: '' });
const navigate = useNavigate();

const handleChange = (e) => {
const { name, value } = e.target;
setFormData((prev) => ({ ...prev, [name]: value }));
};

const handleFileChange = (e) => {
const { name, files } = e.target;
const file = files[0];
setFiles((prev) => ({ ...prev, [name]: file }));


// For image preview only (logo)
if (file && file.type.startsWith('image/')) {
  setPreviews((prev) => ({ ...prev, [name]: URL.createObjectURL(file) }));
}


};

const handleSubmit = async (e) => {
e.preventDefault();
setMessage({ type: '', text: '' });


try {
  let response;

  if (userType === 'guc') {
    // GUC users use JSON payload
    response = await fetch('/api/auth/signup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: formData.email,
        password: formData.password,
        firstName: formData.firstName,
        lastName: formData.lastName,
        gucId: formData.gucId,
        role: formData.role,
      }),
    });
  } else {
    // Vendors use FormData for file upload
    const vendorData = new FormData();
    vendorData.append('email', formData.email);
    vendorData.append('password', formData.password);
    vendorData.append('companyName', formData.companyName);
    if (files.taxCard) vendorData.append('taxCard', files.taxCard);
    if (files.logo) vendorData.append('logo', files.logo);

    response = await fetch('/api/auth/signup', {
      method: 'POST',
      body: vendorData, // browser sets Content-Type automatically
    });
  }

  const data = await response.json();

  if (!response.ok) throw new Error(data.message || 'Failed to sign up.');

  setMessage({ type: 'success', text: data.message || 'Registration successful!' });

  setTimeout(() => {
    navigate('/login');
  }, 2000);
} catch (error) {
  setMessage({ type: 'error', text: error.message });
}


};

return ( <div className="signup-container"> <form className="signup-form" onSubmit={handleSubmit} encType="multipart/form-data"> <h2>Create Account</h2>


    <div className="role-selector">
      <button
        type="button"
        className={userType === 'guc' ? 'active' : ''}
        onClick={() => setUserType('guc')}
      >
        GUC Member
      </button>
      <button
        type="button"
        className={userType === 'vendor' ? 'active' : ''}
        onClick={() => setUserType('vendor')}
      >
        Vendor
      </button>
    </div>

    <div className="form-group">
      <label>Email Address</label>
      <input
        type="email"
        name="email"
        className="form-input"
        value={formData.email}
        onChange={handleChange}
        required
      />
    </div>

    <div className="form-group">
      <label>Password</label>
      <input
        type="password"
        name="password"
        className="form-input"
        value={formData.password}
        onChange={handleChange}
        required
      />
    </div>

    {userType === 'guc' ? (
      <>
        <div className="form-group">
          <label>First Name</label>
          <input
            type="text"
            name="firstName"
            className="form-input"
            value={formData.firstName}
            onChange={handleChange}
            required
          />
        </div>
        <div className="form-group">
          <label>Last Name</label>
          <input
            type="text"
            name="lastName"
            className="form-input"
            value={formData.lastName}
            onChange={handleChange}
            required
          />
        </div>
        <div className="form-group">
          <label>GUC ID</label>
          <input
            type="text"
            name="gucId"
            className="form-input"
            value={formData.gucId}
            onChange={handleChange}
            required
          />
        </div>
        <div className="form-group">
          <label>Role</label>
          <select
            name="role"
            className="form-select"
            value={formData.role}
            onChange={handleChange}
          >
            <option value="student">Student</option>
            <option value="pending">Staff (request approval)</option>
          </select>
        </div>
      </>
    ) : (
      <>
        <div className="form-group">
          <label>Company Name</label>
          <input
            type="text"
            name="companyName"
            className="form-input"
            value={formData.companyName}
            onChange={handleChange}
            required
          />
        </div>
        <div className="form-group">
          <label>Tax Card ( Image)</label>
          <input
            type="file"
            name="taxCard"
            accept="image/*"
            className="form-input"
            onChange={handleFileChange}
            required
          />
          {previews.taxCard && <img src={previews.taxCard} alt="Logo Preview" className="logo-preview" />}
        </div>
        <div className="form-group">
          <label>Company Logo (Image)</label>
          <input
            type="file"
            name="logo"
            accept="image/*"
            className="form-input"
            onChange={handleFileChange}
            required
          />
          {previews.logo && <img src={previews.logo} alt="Logo Preview" className="logo-preview" />}
        </div>
      </>
    )}

    <button type="submit" className="submit-btn">Sign Up</button>

    {message.text && <div className={`message ${message.type}`}>{message.text}</div>}

    <p className="redirect-link">
      Already have an account? <Link to="/login">Log In</Link>
    </p>
  </form>
</div>


);
};

export default Signup;
