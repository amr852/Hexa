import React from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import STickets from './Pages/Tickets/S-Tickets';
import AdminTickets from './Pages/Tickets/A-Tickets'; // ← FIXED: Correct filename
import TicketDisplay from './Pages/Tickets/TicketDisplay';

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
import StudentDashboard from "./Pages/Student/StudentDashboard.jsx";
import TADashboard from "./Pages/TA/TA-Dashboard.jsx";
import StaffDashboard from "./Pages/Staff/Staff-Dashboard.jsx";
import VendorDashboard from "./Pages/Vendor/vendor-dashboard";
import EventsOfficeDashboard from "./Pages/Event/EventsOfficeDashboard.jsx";
import ProfessorDashboard from "./Pages/Professor/ProfessorDashboard.jsx";

// Professor (Workshop pages)
import MyWorkshops from "./Pages/Professor/MyWorkshops.jsx";
import CreateWorkshop from "./Pages/Professor/CreateWorkshop.jsx";
import EditWorkshop from "./Pages/Professor/EditWorkshop.jsx";

// Student
import ViewCourts from "./Pages/Student/ViewCourts.jsx";

// Admin
import AllUsers from "./Pages/Admin/AllUsers.jsx";
import AdminLoyaltyProgramApplications from "./Pages/Admin/AdminLoyaltyProgramApplications.jsx";
import AllVendors from "./Pages/Event/AllVendors.jsx";

// Events (from Main)
import Events from "./Pages/Event/Events.jsx";
import EventDetailPage from "./Pages/Event/EventDetailPage.jsx";
import CreateEventPage from "./Pages/Event/CreateEventPage.jsx";
import ManageVendorApplications from "./Pages/Event/ManageVendorApplications.jsx";
import ManageWorkshops from "./Pages/Event/ManageWorkshops.jsx";
import ArchivedEvents from "./Pages/Event/ArchivedEvents.jsx";
import LoyaltyProgramApplications from "./Pages/Event/LoyaltyProgramApplications.jsx";
import MyRegistrations from "./Pages/Event/MyRegistrations.jsx";
import MyFavorites from "./Pages/Event/MyFavorites.jsx";
import LoyaltyProgramPartners from "./Pages/LoyaltyProgramPartners.jsx";
import ConfDetails from "./Pages/Conferences/ConfDetails";
import Conferences from "./Pages/Conferences/Conferences";
import SearchEvents from "./Pages/Conferences/SearchEvents.jsx";

import EventAttendeesReport from "./Pages/EventAttendeesReport.jsx";
import SalesReport from "./Pages/SalesReport.jsx";

import VendorsList from "./Pages/Event/VendorsList.jsx";
import ManageFoodDeliveryRequests from "./Pages/Event/ManageFoodDeliveryRequests.jsx";

// Gym Pages
import GymSession from "./Pages/GymSession/GymSession.jsx";
import GymSessionView from "./Pages/GymSession/GymSessionView.jsx";

// Poll Pages (from Main)
import PollView from "./Pages/Poll/PollView.jsx";
import PollManagement from "./Pages/Poll/PollManagement.jsx";

// Chat Page
import ChatPage from "./ChatPage.jsx";
import ConversationsPage from "./Pages/ConversationsPage.jsx";
import HukshaButton from "./components/HukshaButton.jsx"; // ✅ Import the new button

// Food Delivery
import FoodDeliveryList from "./Pages/FoodDelivery/FoodDeliveryList.jsx";
import VendorMenu from "./Pages/FoodDelivery/VendorMenu.jsx";
import Checkout from "./Pages/FoodDelivery/Checkout.jsx";
import MyOrders from "./Pages/FoodDelivery/MyOrders.jsx";
import VendorOrders from "./Pages/Vendor/VendorOrders.jsx";
import VendorIncome from "./Pages/Vendor/VendorIncome.jsx";

// Components
import Header from "./components/Header.jsx";
import { SocketProvider } from "./SocketContext.jsx";

// ------------------ Role Guards ------------------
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
const EventsOfficeRoute = ({ children }) => ProtectedRole(["events_office", "admin"], children);
const EventsOfficeOnlyRoute = ({ children }) => ProtectedRole(["events_office"], children);
const GucMemberRoute = ({ children }) =>
  ProtectedRole(["student","staff","ta","professor","admin","events_office","vendor"], children);
const LoyaltyPartnersRoute = ({ children }) =>
  ProtectedRole(["student","staff","ta","professor","admin","events_office"], children);

// ------------------ App Component ------------------
function App() {
  return (
    <>
      <ToastContainer position="top-right" autoClose={3000} theme="colored" />
      <SocketProvider>
      <HukshaButton /> {/* ✅ Add the global button here */}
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
        <Route path="/admin/loyalty-program" element={<AdminRoute><AdminLoyaltyProgramApplications /></AdminRoute>} />
        {/* FIXED: Admin Tickets Route - Now points to AdminTickets component */}
        <Route path="/admin/tickets" element={<AdminRoute><Header /><AdminTickets /></AdminRoute>} />

        {/* Public Ticket Display Route */}
        <Route path="/tickets/display" element={<TicketDisplay />} />
        
        {/* === PROFESSOR ROUTES === */}
        <Route path="/professor" element={<ProfessorRoute><Navigate to="/professor/dashboard" replace /></ProfessorRoute>} />
        <Route path="/professor/dashboard" element={<ProfessorRoute><Header /><ProfessorDashboard /></ProfessorRoute>} />
        <Route path="/professor/workshops" element={<ProfessorRoute><Header /><MyWorkshops /></ProfessorRoute>} />
        <Route path="/professor/workshops/new" element={<ProfessorRoute><Header /><CreateWorkshop /></ProfessorRoute>} />
        <Route path="/professor/workshops/edit/:id" element={<ProfessorRoute><Header /><EditWorkshop /></ProfessorRoute>} />
        <Route path="/professor/workshops/:workshopId/participants" element={<ProfessorRoute><ViewParticipants /></ProfessorRoute>} /> 
        <Route path="/professor-dashboard" element={<Navigate to="/professor/dashboard" replace />} />

        {/* Student Routes */}
        <Route path="/student-dashboard" element={<StudentRoute><Header /><StudentDashboard /></StudentRoute>} />
        <Route path="/student/courts" element={<StudentRoute><Header /><ViewCourts /></StudentRoute>} />
        {/* Student Tickets Route */}
        <Route path="/student/tickets" element={<StudentRoute><Header /><STickets /></StudentRoute>} />

        {/* Vendor Routes */}
        <Route path="/vendor-dashboard" element={<VendorRoute><VendorDashboard /></VendorRoute>} />

        {/* TA Routes */}
        <Route path="/ta-dashboard" element={<TARoute><Header /><TADashboard /></TARoute>} />

        {/* Staff Routes */}
        <Route path="/staff-dashboard" element={<StaffRoute><Header /><StaffDashboard /></StaffRoute>} />

        {/* Events Office Routes */}
        <Route path="/eventsofficedashboard" element={<EventsOfficeRoute><Header /><EventsOfficeDashboard /></EventsOfficeRoute>} />
        <Route path="/create-event" element={<EventsOfficeRoute><Header /><CreateEventPage /></EventsOfficeRoute>} />
        <Route path="/events-office/workshops" element={<EventsOfficeRoute><Header /><ManageWorkshops /></EventsOfficeRoute>} />
        <Route path="/events-office/vendor-applications" element={<EventsOfficeRoute><Header /><ManageVendorApplications /></EventsOfficeRoute>} />
        <Route path="/events-office/loyalty-program" element={<EventsOfficeRoute><Header /><LoyaltyProgramApplications /></EventsOfficeRoute>} />
        <Route path="/events-office/all-vendors" element={<EventsOfficeRoute><Header /><AllVendors /></EventsOfficeRoute>} />
        <Route path="/events-office/food-delivery-requests" element={<EventsOfficeRoute><Header /><ManageFoodDeliveryRequests /></EventsOfficeRoute>} />
        <Route path="/events-office/archived-events" element={<EventsOfficeRoute><Header /><ArchivedEvents /></EventsOfficeRoute>} />
        
        {/* Poll Management */}
        <Route path="/events-office/polls" element={<EventsOfficeRoute><Header /><PollManagement /></EventsOfficeRoute>} />
        
        {/* Reports */}
        <Route path="/events-attendees-report" element={<EventsOfficeRoute><Header /><EventAttendeesReport /></EventsOfficeRoute>} />
        <Route path="/sales-report" element={<EventsOfficeRoute><Header /><SalesReport /></EventsOfficeRoute>} />

        {/* Gym Management */}
        <Route path="/gymsessions/manage" element={<EventsOfficeRoute><Header /><GymSession /></EventsOfficeRoute>} />

        {/* --- SHARED GUC MEMBER ROUTES --- */}
        <Route path="/events" element={<GucMemberRoute><Header /><Events /></GucMemberRoute>} />
        <Route path="/events/:type/:id" element={<GucMemberRoute><Header /><EventDetailPage /></GucMemberRoute>} />
        <Route path="/my-registrations" element={<GucMemberRoute><Header /><MyRegistrations /></GucMemberRoute>} />
        <Route path="/my-favorites" element={<GucMemberRoute><Header /><MyFavorites /></GucMemberRoute>} />
        <Route path="/loyalty-program/partners" element={<LoyaltyPartnersRoute><Header /><LoyaltyProgramPartners /></LoyaltyPartnersRoute>} />

        {/* Gym Routes */}
        <Route path="/gymsessions" element={<GucMemberRoute><Header /><GymSessionView /></GucMemberRoute>} />

        {/* Poll Routes */}
        <Route path="/polls/event/:eventId" element={<GucMemberRoute><Header /><PollView /></GucMemberRoute>} />
        <Route path="/polls/:pollId" element={<GucMemberRoute><Header /><PollView /></GucMemberRoute>} />
        <Route path="/polls" element={<GucMemberRoute><Header /><PollView /></GucMemberRoute>} />

        {/* Access Denied */}
        <Route path="/access-denied" element={<AccessDenied />} />

        {/* Conferences Routes */}
        <Route path="/conferences" element={<GucMemberRoute><ConfDetails /></GucMemberRoute>} />
        <Route path="/conference/:id" element={<GucMemberRoute><Conferences /></GucMemberRoute>} />
 
        {/* QR Code Routes */}
        <Route path="/vendors-list" element={<EventsOfficeOnlyRoute><Header /><VendorsList /></EventsOfficeOnlyRoute>} />

        {/* --------------------- CHAT ROUTE --------------------- */}
        <Route path="/chat/:userId" element={<GucMemberRoute><Header/><ChatPage /></GucMemberRoute>} />
        <Route path="/conversations" element={<GucMemberRoute><Header/><ConversationsPage /></GucMemberRoute>} />
        <Route path="/ticket-chat/:ticketId" element={<ChatPage />} />

        {/* Food Delivery Routes */}
        <Route path="/food-delivery" element={<GucMemberRoute><Header/><FoodDeliveryList /></GucMemberRoute>} />
        <Route path="/food-delivery/vendor/:id" element={<GucMemberRoute><Header/><VendorMenu /></GucMemberRoute>} />
        <Route path="/food-delivery/checkout" element={<GucMemberRoute><Header/><Checkout /></GucMemberRoute>} />
        <Route path="/my-orders" element={<GucMemberRoute><Header/><MyOrders /></GucMemberRoute>} />
        <Route path="/vendor/orders" element={<VendorRoute><VendorOrders /></VendorRoute>} />
        <Route path="/vendor/income" element={<VendorRoute><VendorIncome /></VendorRoute>} />

      </Routes>
      </SocketProvider>
    </>
  );
}

export default App;