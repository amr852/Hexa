import React from "react";
import { Routes, Route, Navigate } from "react-router-dom";

import Signup from "./pages/Signup.jsx";
import AdminDashboard from "./Pages/Admin/AdminDashboard.jsx";
import Header from "./components/Header.jsx";
import AdminRoute from "./components/AdminRoute.jsx";
import AccessDenied from "./components/AccessDenied.jsx"; 

import Login from "./Pages/Login.jsx";
import VerifyEmail from "./pages/VerifyEmail.jsx";
import AccountNotVerified from "./pages/AccountNotVerified.jsx";
import ForgotPassword from "./Pages/ForgotPassword.jsx";
import ResetPassword from "./Pages/ResetPassword.jsx";

function App() {
  return (
    <Routes>
      {/* Default redirect */}
      <Route path="/" element={<Navigate to="/login" />} />

      {/* Auth-related routes */}
      <Route path="/signup" element={<Signup />} />
      <Route path="/login" element={<Login />} />
      <Route path="/verify-email/:token" element={<VerifyEmail />} />
      <Route path="/account-not-verified" element={<AccountNotVerified />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password/:token" element={<ResetPassword />} />

      {/* Admin-only route */}
      <Route
        path="/admin"
        element={
          <AdminRoute>
            <>
              <Header />
              <AdminDashboard />
            </>
          </AdminRoute>
        }
      />

      {/* Access Denied Page */}
      <Route path="/access-denied" element={<AccessDenied />} />
    </Routes>
  );
}

export default App;
