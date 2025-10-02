import React from "react";
import { Navigate } from "react-router-dom";

const AdminRoute = ({ children }) => {
  const user = JSON.parse(localStorage.getItem("user"));

  if (!user || user.role !== "admin") {
    return <h1 style={{ color: "red", textAlign: "center" }}>❌ Access Denied</h1>;
  }

  return children;
};

export default AdminRoute;
