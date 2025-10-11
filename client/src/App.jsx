import React from "react";
import { Routes, Route, Navigate } from "react-router-dom";

import AdminRoute from "./components/AdminRoute.jsx"; // ✅ already defined elsewhere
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
import VendorDashboard from "./Pages/Vendor/vendor-dashboard";


// Protected Route for Professors
const ProfessorRoute = ({ children }) => {
  const user = JSON.parse(localStorage.getItem("user"));
  if (!user || user.role !== "professor") {
    return <Navigate to="/access-denied" replace />;
  }
  return children;
};

// Protected Route for Students
const StudentRoute = ({ children }) => {
  const user = JSON.parse(localStorage.getItem("user"));
  if (!user || user.role !== "student") {
    return <Navigate to="/access-denied" replace />;
  }
  return children;
};

// Protected Route for Vendors
const VendorRoute = ({ children }) => {
  const user = JSON.parse(localStorage.getItem("user"));
  if (!user || user.role !== "vendor") {
    return <Navigate to="/access-denied" replace />;
  }
  return children;
};

function App() {
  return (
    <Routes>
      {/* --------------------- PUBLIC ROUTES --------------------- */}
      <Route path="/" element={<Navigate to="/login" />} />

      <Route path="/signup" element={<Signup />} />
      <Route path="/login" element={<Login />} />
      <Route path="/verify-email/:token" element={<VerifyEmail />} />
      <Route path="/account-not-verified" element={<AccountNotVerified />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password/:token" element={<ResetPassword />} />
     


      {/* --------------------- ADMIN ROUTES --------------------- */}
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

      {/* Access Denied Page */}
      <Route path="/access-denied" element={<AccessDenied />} />

      {/* --------------------- PROFESSOR ROUTES --------------------- */}
      <Route
        path="/professor/workshops"
        element={
          <ProfessorRoute>
            <MyWorkshops />
          </ProfessorRoute>
        }
      />
      <Route
        path="/professor/workshops/new"
        element={
          <ProfessorRoute>
            <CreateWorkshop />
          </ProfessorRoute>
        }
      />
      <Route
        path="/professor/workshops/edit/:id"
        element={
          <ProfessorRoute>
            <EditWorkshop />
          </ProfessorRoute>
        }
      />

      {/* --------------------- VENDOR ROUTES --------------------- */}
      <Route
        path="/vendor-dashboard"
        element={
          <VendorRoute>
            <VendorDashboard />
          </VendorRoute>
        }
      />

      {/* --------------------- STUDENT ROUTES --------------------- */}
      <Route
        path="/student/courts"
        element={
          <StudentRoute>
            <>
              <Header />
              <ViewCourts />
            </>
          </StudentRoute>
        }
      />
    </Routes>
  );
}

export default App;
