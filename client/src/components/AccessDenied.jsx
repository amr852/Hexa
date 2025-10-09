// src/pages/AccessDenied.jsx
import React from "react";
import { Link } from "react-router-dom";
import "./AccessDenied.css";

const AccessDenied = () => {
  return (
    <div className="access-denied-container">
      <div className="access-denied-box">
        <div className="access-denied-icon">❌</div>
        <h1>Access Denied</h1>
        <p>You do not have permission to access this page.</p>
        <Link to="/login" className="access-denied-btn">
          Return to Login
        </Link>
      </div>
    </div>
  );
};

export default AccessDenied;
