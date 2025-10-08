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

  // The user's name could be composed of first/last name or be a company name
  const userName = user.firstName ? `${user.firstName} ${user.lastName}` : user.companyName;

  return (
    <header className="app-header">
      <div className="user-info">
        <p>Welcome, <strong>{userName}</strong> ({user.role})</p>
      </div>
      <button onClick={handleLogout} className="logout-button">
        Logout
      </button>
    </header>
  );
};

export default Header;