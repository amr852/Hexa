// src/components/ProfessorRoute.jsx
import React from "react";
import { Navigate } from "react-router-dom";

const ProfessorRoute = ({ children }) => {
  const user = JSON.parse(localStorage.getItem("user"));

  if (!user || user.role !== "professor") {
    // Redirect unauthorized users
    return <Navigate to="/access-denied" replace />;
  }

  return children;
};

export default ProfessorRoute;
