import React from "react";
import { Routes, Route, Navigate } from "react-router-dom";

import AdminRoute from "./components/AdminRoute.jsx";
import AccessDenied from "./components/AccessDenied.jsx"; 
import ForgotPassword from "./Pages/ForgotPassword.jsx";
import ResetPassword from "./Pages/ResetPassword.jsx";
import Signup from "./Pages/Signup.jsx";
import AdminDashboard from "./Pages/Admin/AdminDashboard.jsx";
import Header from "./components/Header.jsx";
import Login from "./Pages/Login.jsx";
import VerifyEmail from "./pages/VerifyEmail.jsx";
import AccountNotVerified from "./pages/AccountNotVerified.jsx";
import MyWorkshops from "./Pages/Professor/MyWorkshops.jsx";
import CreateWorkshop from "./Pages/Professor/CreateWorkshop.jsx";
import EditWorkshop from "./Pages/Professor/EditWorkshop.jsx";
import AllUsers from "./Pages/Admin/AllUsers.jsx"; 
import ViewCourts from "./pages/Student/ViewCourts.jsx"; 

// Protected Route for Admins
const AdminRoute = ({ children }) => {
  const user = JSON.parse(localStorage.getItem("user")); // saved at login
  if (!user || user.role !== "admin") {
    return <h1 style={{ color: "red", textAlign: "center" }}>❌ Access Denied</h1>;
  }
  return children;
};

// Protected Route for Professors
const ProfessorRoute = ({ children }) => {
  const user = JSON.parse(localStorage.getItem("user"));
  if (!user || user.role !== "professor") {
    return <h1 style={{ color: "red", textAlign: "center" }}>❌ Access Denied</h1>;
  }
  return children;
};

// Protected Route for Students <-- NEW ROUTE WRAPPER ADDED
const StudentRoute = ({ children }) => {
  const user = JSON.parse(localStorage.getItem("user"));
  if (!user || user.role !== "student") {
    return <h1 style={{ color: "red", textAlign: "center" }}>❌ Access Denied: Students Only</h1>;
  }
  return children;
};


function App() {
  return (
    <Routes>
      {/* Default redirect */}
      {/* --------------------- PUBLIC ROUTES --------------------- */}
      <Route path="/" element={<Navigate to="/login" />} />

      {/* Auth-related routes */}
      <Route path="/signup" element={<Signup />} />
      <Route path="/login" element={<Login />} />
      <Route path="/verify-email/:token" element={<VerifyEmail />} />
      <Route path="/account-not-verified" element={<AccountNotVerified />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password/:token" element={<ResetPassword />} />

      {/* Admin-only route */}

      {/* --------------------- ADMIN ROUTES (GROUPED) --------------------- */}
      {/* Admin Dashboard */}
      <Route
        path="/admin"
        element={
          <AdminRoute>
            <>
              <Header />
              <Header /> {/* Page header including logout button and user info */}
              <AdminDashboard />
            </>
          </AdminRoute>
        }
      />

      {/* Access Denied Page */}
      <Route path="/access-denied" element={<AccessDenied />} />
      {/* Admin: View All Users */}
      <Route
        path="/admin/users"
        element={
          <AdminRoute>
            <>
              <Header /> 
              <AllUsers />
            </>
          </AdminRoute>
        }
      />

      {/* --------------------- PROFESSOR ROUTES (GROUPED) --------------------- */}
      {/* Professor: List Workshops */}
      <Route
        path="/professor/workshops"
        element={
          <ProfessorRoute>
            <MyWorkshops />
          </ProfessorRoute>
        }
      />
      {/* Professor: Create Workshop */}
      <Route
        path="/professor/workshops/new"
        element={
          <ProfessorRoute>
            <CreateWorkshop />
          </ProfessorRoute>
        }
      />
      {/* Professor: Edit Workshop (most specific, put last) */}
      <Route
        path="/professor/workshops/edit/:id"
        element={
          <ProfessorRoute>
            <EditWorkshop />
          </ProfessorRoute>
        }
      />

      {/* --------------------- STUDENT ROUTES (NEW) --------------------- */}
      {/* Student: View Court Availability */}
      <Route
        path="/student/courts"
        element={
          <StudentRoute>
            <Header /> 
            <ViewCourts />
          </StudentRoute>
        }
      />
      
    </Routes>
  );
}

export default App;