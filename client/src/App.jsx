import React from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

// Route Guards (from Main)
import AdminRoute from "./components/AdminRoute.jsx";
import ProfessorRoute from "./components/ProfessorRoute.jsx";
import ViewParticipants from "./Pages/Professor/ViewParticipants.jsx";
import AccessDenied from "./components/AccessDenied.jsx";

// Auth Pages (from Main)
import Signup from "./Pages/Signup.jsx";
import Login from "./Pages/Login.jsx";
import ForgotPassword from "./Pages/ForgotPassword.jsx";
import ResetPassword from "./Pages/ResetPassword.jsx";
import VerifyEmail from "./pages/VerifyEmail.jsx";
import AccountNotVerified from "./pages/AccountNotVerified.jsx";

// Dashboards (from Main)
import AdminDashboard from "./Pages/Admin/AdminDashboard.jsx";
import AdminDashboard2 from "./Pages/Admin/Admin-Dashboard.jsx";
// Old ProfessorDashboard (ProfessorDashBoard) is no longer directly used
import StudentDashboard from "./Pages/Student/StudentDashboard.jsx";
import TADashboard from "./Pages/TA/TA-Dashboard.jsx";
import StaffDashboard from "./Pages/Staff/Staff-Dashboard.jsx";
import VendorDashboard from "./Pages/Vendor/vendor-dashboard";
import EventsOfficeDashboard from "./Pages/Event/EventsOfficeDashboard.jsx";

// --- NEW PROFESSOR IMPORTS (FROM YOUR BRANCH) ---
import ProfessorLayout from "./Pages/Professor/ProfessorLayout.jsx";
import ProfessorDashboard from "./Pages/Professor/ProfessorDashboard.jsx"; // This is your new dashboard
// --- END NEW IMPORTS ---

// Professor (Workshop pages)
import MyWorkshops from "./Pages/Professor/MyWorkshops.jsx";
import CreateWorkshop from "./Pages/Professor/CreateWorkshop.jsx";
import EditWorkshop from "./Pages/Professor/EditWorkshop.jsx";

// Student
import ViewCourts from "./Pages/Student/ViewCourts.jsx";

// Admin
import AllUsers from "./Pages/Admin/AllUsers.jsx";

// Events (from Main)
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

import EventAttendeesReport from "./Pages/EventAttendeesReport.jsx";
import SalesReport from "./Pages/SalesReport.jsx";

// Gym Pages (from Main)
import GymSession from "./Pages/GymSession/GymSession.jsx";
import GymSessionView from "./Pages/GymSession/GymSessionView.jsx";

// Poll Pages (from Main)
import PollView from "./Pages/Poll/PollView.jsx"; // Members only
import PollManagement from "./Pages/Poll/PollManagement.jsx"; // Events Office only

// Components
import Header from "./components/Header.jsx";

// ------------------ Role Guards (from Main) ------------------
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
const GucMemberRoute = ({ children }) =>
  ProtectedRole(["student","staff","ta","professor","admin","events_office","vendor"], children);

// ------------------ App Component ------------------
function App() {
  return (
    <>
      <ToastContainer position="top-right" autoClose={3000} theme="colored" />
      <Routes>
        {/* Public Routes */}
        <Route path="/" element={<Navigate to="/login" />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/login" element={<Login />} />
        <Route path="/verify-email/:token" element={<VerifyEmail />} />
        <Route path="/account-not-verified" element={<AccountNotVerified />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password/:token" element={<ResetPassword />} />

        {/* Admin Routes */}
        <Route path="/admin" element={<AdminRoute><Header /><AdminDashboard2 /></AdminRoute>} />
        <Route path="/admin/users" element={<AdminRoute><Header /><AllUsers /></AdminRoute>} />
        <Route path="/admindashboard" element={<AdminRoute><Header /><AdminDashboard /></AdminRoute>} />

        
        {/* === NEW PROFESSOR LAYOUT (REPLACES OLD ROUTES) === */}
        <Route 
          path="/professor" 
          element={
            <ProfessorRoute>
              <ProfessorLayout />
            </ProfessorRoute>
          }
        >
          {/* This makes /professor redirect to /professor/dashboard */}
          <Route index element={<Navigate to="dashboard" replace />} /> 
          <Route path="dashboard" element={<ProfessorDashboard />} />
          
          {/* Other pages linked from the sidebar */}
          <Route path="workshops" element={<MyWorkshops />} />
          <Route path="workshops/new" element={<CreateWorkshop />} />
          <Route path="workshops/edit/:id" element={<EditWorkshop />} />
          {/* This route was in 'main' - we'll keep it inside the layout */}
          <Route path="workshops/:workshopId/participants" element={<ViewParticipants/>} /> 
        </Route>
        {/* This redirects the OLD link from 'main' to the NEW one */}
        <Route path="/professor-dashboard" element={<Navigate to="/professor/dashboard" replace />} />
        {/* --- End of New Professor Layout --- */}


        {/* Student Routes */}
        <Route path="/student-dashboard" element={<StudentRoute><StudentDashboard /></StudentRoute>} />
        <Route path="/student/courts" element={<StudentRoute><Header /><ViewCourts /></StudentRoute>} />

        {/* Vendor Routes */}
        <Route path="/vendor-dashboard" element={<VendorRoute><VendorDashboard /></VendorRoute>} />

        {/* TA Routes */}
        <Route path="/ta-dashboard" element={<TARoute><TADashboard /></TARoute>} />

        {/* Staff Routes */}
        <Route path="/staff-dashboard" element={<StaffRoute><StaffDashboard /></StaffRoute>} />

        {/* Events Office Routes */}
        <Route path="/eventsofficedashboard" element={<EventsOfficeRoute><EventsOfficeDashboard /></EventsOfficeRoute>} />
        <Route path="/create-event" element={<EventsOfficeRoute><CreateEventPage /></EventsOfficeRoute>} />
        <Route path="/events-office/workshops" element={<EventsOfficeRoute><Header /><ManageWorkshops /></EventsOfficeRoute>} />
        <Route path="/events-office/vendor-applications" element={<EventsOfficeRoute><Header /><ManageVendorApplications /></EventsOfficeRoute>} />
        <Route path="/events-office/archived-events" element={<EventsOfficeRoute><ArchivedEvents /></EventsOfficeRoute>} />
        
        {/* Poll Management */}
        <Route 
          path="/events-office/polls" 
          element={
            <EventsOfficeRoute>
              <PollManagement />
            </EventsOfficeRoute>
          } 
        />
        
        {/* Reports */}
        <Route path="/events-attendees-report" element={<EventsOfficeRoute><EventAttendeesReport /></EventsOfficeRoute>} />
        <Route path="/sales-report" element={<EventsOfficeRoute><SalesReport /></EventsOfficeRoute>} />

        {/* Gym Management */}
        <Route path="/gymsessions/manage" element={<EventsOfficeRoute><GymSession /></EventsOfficeRoute>} />


        {/* --- SHARED GUC MEMBER ROUTES --- */}
        {/* (Links from Professor Sidebar will point here) */}
        <Route path="/events" element={<GucMemberRoute><Events /></GucMemberRoute>} />
        <Route path="/my-registrations" element={<GucMemberRoute><MyRegistrations /></GucMemberRoute>} />
        <Route path="/my-favorites" element={<GucMemberRoute><MyFavorites /></GucMemberRoute>} />
        
        {/* Conference Routes */}
        <Route path="/conferences" element={<GucMemberRoute><ConfDetails /></GucMemberRoute>} />
        <Route path="/conference/:id" element={<GucMemberRoute><Conferences /></GucMemberRoute>} />

        {/* Gym Routes */}
        <Route path="/gymsessions" element={<GucMemberRoute><GymSessionView /></GucMemberRoute>} />
        {/* <Route path="/gymsessionsview" ... /> This was a duplicate in main */ }

        {/* Poll Routes */}
        <Route path="/polls/event/:eventId" element={<GucMemberRoute><PollView /></GucMemberRoute>} />
        <Route path="/polls/:pollId" element={<GucMemberRoute><PollView /></GucMemberRoute>} />
        <Route path="/polls" element={<GucMemberRoute><PollView /></GucMemberRoute>} />
        

        {/* Access Denied */}
        <Route path="/access-denied" element={<AccessDenied />} />
   
      </Routes>
    </>
  );
}

export default App;