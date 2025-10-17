import React from 'react';
import { useNavigate } from 'react-router-dom';
import './Header.css';

const Header = () => {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem('user'));

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  // 🟢 Determine display name:
  // 1. If vendor -> use vendorProfile.companyName
  // 2. Else if has first/last name -> show them
  // 3. Else fallback to email (optional)
  const userName =
    user?.role === 'vendor'
      ? user?.vendorProfile?.companyName || 'Vendor'
      : user?.firstName
      ? `${user.firstName} ${user.lastName || ''}`.trim()
      : user?.email || 'User';

  return (
    <header className="app-header">
      <div className="user-info">
        <p>
          Welcome, <strong>{userName}</strong> ({user?.role})
        </p>
      </div>
      <button onClick={handleLogout} className="logout-button">
        Logout
      </button>
    </header>
  );
};

export default Header;
