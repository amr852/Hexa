// src/components/AdminRoute.jsx
import React from "react";
import { Navigate } from "react-router-dom";

const AdminRoute = ({ children }) => {
  const user = JSON.parse(localStorage.getItem("user"));

  if (!user || user.role !== "admin") {
    // Redirect to the Access Denied page
    return <Navigate to="/access-denied" replace />;
  }

  return children;
};

export default AdminRoute;
