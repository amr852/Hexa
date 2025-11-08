// ✅ CLEAN REWRITE OF APP ROUTES WITH CORRECT GYM LOGIC
// Rules:
// - All GUC members can access /gymsessions (GymSessionView)
// - ONLY events_office can access /gymsessions/manage (GymSession)
// - Admin CANNOT access gym management

import React from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

// Route Guards
import AdminRoute from "./components/AdminRoute.jsx";
import ProfessorRoute from "./components/ProfessorRoute.jsx";
import AccessDenied from "./components/AccessDenied.jsx";

// Auth Pages
import Signup from "./Pages/Signup.jsx";
import Login from "./Pages/Login.jsx";
import ForgotPassword from "./Pages/ForgotPassword.jsx";
import ResetPassword from "./Pages/ResetPassword.jsx";
import VerifyEmail from "./pages/VerifyEmail.jsx";
import AccountNotVerified from "./pages/AccountNotVerified.jsx";

// Dashboards
import AdminDashboard from "./Pages/Admin/AdminDashboard.jsx";
import AdminDashboard2 from "./Pages/Admin/Admin-Dashboard.jsx";
import ProfessorDashBoard from "./Pages/Professor/ProfessorDashboard.jsx";
import StudentDashboard from "./Pages/Student/StudentDashboard.jsx";
import TADashboard from "./Pages/TA/TA-Dashboard.jsx";
import StaffDashboard from "./Pages/Staff/Staff-Dashboard.jsx";
import VendorDashboard from "./Pages/Vendor/vendor-dashboard";
import EventsOfficeDashboard from "./Pages/Event/EventsOfficeDashboard.jsx";

// Professor
import MyWorkshops from "./Pages/Professor/MyWorkshops.jsx";
import CreateWorkshop from "./Pages/Professor/CreateWorkshop.jsx";
import EditWorkshop from "./Pages/Professor/EditWorkshop.jsx";

// Student
import ViewCourts from "./Pages/Student/ViewCourts.jsx";

// Admin
import AllUsers from "./Pages/Admin/AllUsers.jsx";

// Events
import Events from "./Pages/Event/Events.jsx";
import CreateEventPage from "./Pages/Event/CreateEventPage.jsx";
import ManageVendorApplications from "./Pages/Event/ManageVendorApplications.jsx";
import ManageWorkshops from "./Pages/Event/ManageWorkshops.jsx";
import ArchivedEvents from "./Pages/Event/ArchivedEvents.jsx";
import MyRegistrations from "./Pages/Event/MyRegistrations.jsx";
import MyFavorites from "./Pages/Event/MyFavorites.jsx";
import ConfDetails from "./Pages/Conferences/ConfDetails";
import Conferences from "./Pages/Conferences/Conferences";
import SearchEvents from "./Pages/Conferences/SearchEvents.jsx";

// Gym Pages
import GymSession from "./Pages/GymSession/GymSession.jsx";
import GymSessionView from "./Pages/GymSession/GymSessionView.jsx";

// Components
import Header from "./components/Header.jsx";

// 🔐 Role Wrappers
const userRole = () => JSON.parse(localStorage.getItem("user"))?.role;

const ProtectedRole = (roles, children) => {
  const role = userRole();
  if (!role || !roles.includes(role)) return <Navigate to="/access-denied" replace />;
  return children;
};

const StudentRoute = ({ children }) => ProtectedRole(["student"], children);
const VendorRoute = ({ children }) => ProtectedRole(["vendor"], children);
const TARoute = ({ children }) => ProtectedRole(["ta"], children);
const StaffRoute = ({ children }) => ProtectedRole(["staff"], children);
const EventsOfficeRoute = ({ children }) => ProtectedRole(["events_office"], children);
const GucMemberRoute = ({ children }) => ProtectedRole(["student","staff","ta","professor","admin","events_office","vendor"], children);


// ✅ App Component
function App() {
  return (
    <>
      <ToastContainer position="top-right" autoClose={3000} theme="colored" />

      <Routes>
        {/* Public */}
        <Route path="/" element={<Navigate to="/login" />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/login" element={<Login />} />
        <Route path="/verify-email/:token" element={<VerifyEmail />} />
        <Route path="/account-not-verified" element={<AccountNotVerified />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password/:token" element={<ResetPassword />} />
        

        {/* Admin */}
        <Route path="/admin" element={<AdminRoute><Header /><AdminDashboard2 /></AdminRoute>} />
        <Route path="/admin/users" element={<AdminRoute><Header /><AllUsers /></AdminRoute>} />
        <Route path="/admindashboard" element={<AdminRoute><Header /><AdminDashboard /></AdminRoute>} />

        {/* Professor */}
        <Route path="/professor-dashboard" element={<ProfessorRoute><Header /><ProfessorDashBoard /></ProfessorRoute>} />
        <Route path="/professor/workshops" element={<ProfessorRoute><Header /><MyWorkshops /></ProfessorRoute>} />
        <Route path="/professor/workshops/new" element={<ProfessorRoute><Header /><CreateWorkshop /></ProfessorRoute>} />
        <Route path="/professor/workshops/edit/:id" element={<ProfessorRoute><Header /><EditWorkshop /></ProfessorRoute>} />

        {/* Student */}
        <Route path="/student-dashboard" element={<StudentRoute><StudentDashboard /></StudentRoute>} />
        <Route path="/student/courts" element={<StudentRoute><Header /><ViewCourts /></StudentRoute>} />

        {/* Vendor */}
        <Route path="/vendor-dashboard" element={<VendorRoute><VendorDashboard /></VendorRoute>} />

        {/* TA */}
        <Route path="/ta-dashboard" element={<TARoute><TADashboard /></TARoute>} />

        {/* Staff */}
        <Route path="/staff-dashboard" element={<StaffRoute><StaffDashboard /></StaffRoute>} />

        {/* Events Office */}
        <Route path="/eventsofficedashboard" element={<EventsOfficeRoute><EventsOfficeDashboard /></EventsOfficeRoute>} />
        <Route path="/create-event" element={<EventsOfficeRoute><CreateEventPage /></EventsOfficeRoute>} />
        <Route path="/events-office/workshops" element={<EventsOfficeRoute><Header /><ManageWorkshops /></EventsOfficeRoute>} />
        <Route path="/events-office/vendor-applications" element={<EventsOfficeRoute><Header /><ManageVendorApplications /></EventsOfficeRoute>} />
        <Route path="/events-office/archived-events" element={<EventsOfficeRoute><ArchivedEvents /></EventsOfficeRoute>} />

        {/* Events for members */}
        <Route path="/events" element={<GucMemberRoute><Events /></GucMemberRoute>} />
        <Route path="/my-registrations" element={<GucMemberRoute><MyRegistrations /></GucMemberRoute>} />
        <Route path="/my-favorites" element={<GucMemberRoute><MyFavorites /></GucMemberRoute>} />

        {/* Conferences */}
        <Route path="/conferences" element={<GucMemberRoute><ConfDetails /></GucMemberRoute>} />
        <Route path="/conference/:id" element={<GucMemberRoute><Conferences /></GucMemberRoute>} />

        {/* ✅ Gym */}
        <Route
          path="/gymsessions"
          element={
            <GucMemberRoute>
              <GymSessionView />
            </GucMemberRoute>
          }
        />

        <Route
          path="/gymsessions/manage"
          element={
            <EventsOfficeRoute>
              <GymSession />
            </EventsOfficeRoute>
          }
        />

        {/* Access Denied */}
        <Route path="/access-denied" element={<AccessDenied />} />
      </Routes>
    </>
  );
}

export default App;