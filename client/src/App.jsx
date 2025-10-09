import React from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import Signup from "./pages/Signup.jsx";
import AdminDashboard from "./Pages/Admin/AdminDashboard.jsx";
import Header from "./components/Header.jsx";
import Login from "./Pages/Login.jsx";
import VerifyEmail from "./pages/VerifyEmail.jsx";
import AccountNotVerified from "./pages/AccountNotVerified.jsx";
import ForgotPassword from "./Pages/ForgotPassword.jsx";
import ResetPassword from "./Pages/ResetPassword.jsx";

// Protected Route for Admins
const AdminRoute = ({ children }) => {
  const user = JSON.parse(localStorage.getItem("user")); // saved at login
  if (!user || user.role !== "admin") {
    return <h1 style={{ color: "red", textAlign: "center" }}>❌ Access Denied</h1>;
  }
  return children;
};

function App() {
  return (
    <Routes>
      {/* Redirect base URL to the signup page for now */}
      <Route path="/" element={<Navigate to="/login" />} />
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
               <Header /> {/*Page header including logout button and user info */}
              <AdminDashboard />
            </>
          </AdminRoute>
        }
      />
    </Routes>
  );
}

export default App;
