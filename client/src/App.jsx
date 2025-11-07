import React from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

import AdminRoute from "./components/AdminRoute.jsx";
import ProfessorRoute from "./components/ProfessorRoute.jsx";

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
import ViewCourts from "./Pages/Student/ViewCourts.jsx"; 
import VendorDashboard from "./Pages/Vendor/vendor-dashboard";
import Events from "./Pages/Event/Events.jsx";
import EventsOfficeDashboard from "./Pages/Event/EventsOfficeDashboard.jsx";

import ConfDetails from "./Pages/Conferences/ConfDetails";
import Conferences from "./Pages/Conferences/Conferences";
import SearchEvents from "./Pages/Conferences/SearchEvents.jsx";
import GymSession from "./Pages/GymSession/GymSession.jsx";
import GymSessionView from "./Pages/GymSession/GymSessionView.jsx";
import CreateEventPage from './Pages/Event/CreateEventPage.jsx';

import ManageVendorApplications from "./Pages/Event/ManageVendorApplications.jsx";
import ManageWorkshops from "./Pages/Event/ManageWorkshops.jsx";
import VisitorRegistration from "./Pages/Event/VisitorRegistration.jsx";
import ArchivedEvents from "./Pages/Event/ArchivedEvents.jsx";
import PrfessorDashBoard from "./Pages/Professor/ProfessorDashboard.jsx";
import StudentDashboard from "./Pages/Student/StudentDashboard.jsx";
import AdminDashboard2 from "./Pages/Admin/Admin-Dashboard.jsx";
import MyRegistrations from "./Pages/Event/MyRegistrations.jsx";
import MyFavorites from "./Pages/Event/MyFavorites.jsx"; // Import the new page
import TADashboard from "./Pages/TA/TA-Dashboard.jsx";
import StaffDashboard from "./Pages/Staff/Staff-Dashboard.jsx";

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

//Protected Route for Events Office
const EventsOfficeRoute = ({ children }) => {
  const user = JSON.parse(localStorage.getItem("user"));
  if (!user || (user.role !== "events_office" && user.role !== "admin")) {
    return <Navigate to="/access-denied" replace />;
  }
  return children;
}

// Protected Route for GUC Members (Student, Staff, TA, Professor)
const GucMemberRoute = ({ children }) => {
  const user = JSON.parse(localStorage.getItem("user"));
  const allowedRoles = ['student', 'staff', 'ta', 'professor', 'admin','events_office'];
  if (!user || !allowedRoles.includes(user.role)) {
    return <Navigate to="/access-denied" replace />;
  }
  return children;
};

// Protected Route for TAs
const TARoute = ({ children }) => {
  const user = JSON.parse(localStorage.getItem("user"));
  if (!user || user.role !== "ta") {
    return <Navigate to="/access-denied" replace />;
  }
  return children;
};

// Protected Route for Staff
const StaffRoute = ({ children }) => {
  const user = JSON.parse(localStorage.getItem("user"));
  if (!user || user.role !== "staff") {
    return <Navigate to="/access-denied" replace />;
  }
  return children;
};  

function App() {
  return (
    <>
      {/* ✅ Toastify container (available globally for all routes) */}
      <ToastContainer
        position="top-right"
        autoClose={3000}
        hideProgressBar={false}
        newestOnTop={true}
        closeOnClick
        pauseOnHover
        draggable
        theme="colored" // or "light" if you prefer
      />

      {/* --------------------- ROUTES --------------------- */}
      <Routes>
        {/* --------------------- PUBLIC ROUTES --------------------- */}
        <Route path="/" element={<Navigate to="/login" />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/login" element={<Login />} />
        <Route path="/verify-email/:token" element={<VerifyEmail />} />
        <Route path="/account-not-verified" element={<AccountNotVerified />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password/:token" element={<ResetPassword />} />
        <Route path="/visitor/register/:eventId" element={<VisitorRegistration />} />

        {/* --------------------- ADMIN ROUTES --------------------- */}
        <Route
          path="/admin"
          element={
            <AdminRoute>
              <>
                <Header />
                <AdminDashboard2 />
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
        <Route
          path="/admindashboard"
          element={
            <AdminRoute>
              <>
                <Header />
                <AdminDashboard />
              </>
            </AdminRoute>
          }
        />

        {/* --------------------- PROFESSOR ROUTES --------------------- */}
        <Route path="/professor-dashboard" element={<PrfessorDashBoard />} />
        <Route
          path="/professor/workshops"
          element={
            <ProfessorRoute>
              <Header />
              <MyWorkshops />
            </ProfessorRoute>
          }
        />
        <Route
          path="/professor/workshops/new"
          element={
            <ProfessorRoute>
              <Header />
              <CreateWorkshop />
            </ProfessorRoute>
          }
        />
        <Route
          path="/professor/workshops/edit/:id"
          element={
            <ProfessorRoute>
              <Header />
              <EditWorkshop />
            </ProfessorRoute>
          }
        />

        {/* --------------------- STUDENT ROUTES --------------------- */}
        <Route
          path="/student-dashboard"
          element={
            <StudentRoute>
                <StudentDashboard />
            </StudentRoute>
          }
        />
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

        {/* --------------------- VENDOR ROUTES --------------------- */}
        <Route
          path="/vendor-dashboard"
          element={
            <VendorRoute>
              <VendorDashboard />
            </VendorRoute>
          }
        />

        {/* --------------------- TAs ROUTES --------------------- */}
        <Route
          path="/ta-dashboard"
          element={
            <TARoute>
                <TADashboard />
            </TARoute>
          }
        />

        {/* --------------------- STAFF ROUTES --------------------- */}
        <Route
          path="/staff-dashboard"
          element={
            <StaffRoute>
                <StaffDashboard />
            </StaffRoute>
          }
        />

        {/* --------------------- ACCESS DENIED --------------------- */}
        <Route path="/access-denied" element={<AccessDenied />} />

        {/* --------------------- Events Office Routes --------------------- */}
        
        <Route 
          path="/eventsofficedashboard" 
          element={
            <EventsOfficeRoute> 
              <EventsOfficeDashboard /> 
            </EventsOfficeRoute>
          } 
        />
        <Route 
          path="/create-event" 
          element={
            <EventsOfficeRoute> 
              <CreateEventPage /> 
            </EventsOfficeRoute>
          } 
        />
        <Route 
          path="/events-office/workshops" 
          element={
            <EventsOfficeRoute> 
              <Header />
              <ManageWorkshops /> 
            </EventsOfficeRoute>
          } 
        />
        <Route 
          path="/events-office/vendor-applications" 
          element={
            <EventsOfficeRoute> 
              <Header />
              <ManageVendorApplications /> 
            </EventsOfficeRoute>
          } 
        />
        <Route 
          path="/events-office/archived-events" 
          element={
            <EventsOfficeRoute> 
              <ArchivedEvents /> 
            </EventsOfficeRoute>
          } 
        />
        <Route path="/events" element={<GucMemberRoute><Events /></GucMemberRoute>} />

        <Route
          path="/my-registrations"
          element={
            <GucMemberRoute>
              <MyRegistrations />
            </GucMemberRoute>
          }
        />
        <Route
          path="/my-favorites"
          element={
            <GucMemberRoute>
              <MyFavorites />
            </GucMemberRoute>
          }
        />
        {/* --------------------- CONFERENCES ROUTES --------------------- */}
        <Route path="/conferences" element={ <GucMemberRoute> <ConfDetails /> </GucMemberRoute>} />
        <Route path="/conference/:id" element={<GucMemberRoute> <Conferences /> </GucMemberRoute>} />
        
        {/* --------------------- GYMSESSION ROUTES --------------------- */}
        <Route path="/gymsessions" element={<GucMemberRoute> <GymSession/> </GucMemberRoute>} />
        <Route path="/gymsessionsview" element={<GucMemberRoute> <GymSessionView/> </GucMemberRoute>}/>
        
      </Routes>
    </>
  );
}

export default App;
