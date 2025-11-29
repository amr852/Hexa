import React, { useEffect, useState, useCallback, useRef } from "react";
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { 
  ArchiveBox, 
  ArrowLeft, 
  List,
  Users,
  Bell,
  CalendarCheck,
  Buildings,
  Activity,
  ChalkboardTeacher,
  Storefront,
  Handshake,
  Users as UsersIcon,
} from 'phosphor-react';

// Component Imports
// import Header from '../../components/Header'; // We will integrate the header directly
import EventCard from '../../components/EventCard';
import Sidebar from '../../components/Sidebar';

// Style Imports
import '../Professor/ProfessorDashboard.css'; // Re-use the modern dashboard styles

const ArchivedEvents = () => {
  const navigate = useNavigate();
  const [archivedEvents, setArchivedEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showSidebar, setShowSidebar] = useState(false);
  const user = JSON.parse(localStorage.getItem("user")) || {};

  // --- Header State ---
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const profileMenuRef = useRef(null);
  const avatarRef = useRef(null);

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    localStorage.removeItem("userRole");
    navigate("/login");
  };


  // A simple config for the sidebar, can be expanded based on user role
  const menuConfig = [
    { label: "All Upcoming Events", icon: CalendarCheck, path: "/events" },
    {
      label: "All Vendors",
      icon: UsersIcon,
      path: "/events-office/all-vendors",
    },
    { label: "Create Events", icon: Buildings, path: "/create-event" },
    { label: "Poll Management", icon: Activity, path: "/events-office/polls" },
    { label: "Gym Sessions", icon: Activity, path: "/gymsessions/manage" },
    {
      label: "Professor Workshops Requests",
      icon: ChalkboardTeacher,
      path: "/events-office/workshops",
    },
    {
      label: "Vendor Applications",
      icon: Storefront,
      path: "/events-office/vendor-applications",
    },
    {
      label: "Loyalty Program",
      icon: Handshake,
      path: "/loyalty-program/partners",
    },
    {
      label: "Archived Events",
      icon: ArchiveBox,
      path: "/events-office/archived-events",
    },
    { type: "divider" },
    {
      label: "Attendees Report",
      icon: Users,
      path: "/events-attendees-report",
    },
    { label: "Sales Report", icon: Storefront, path: "/sales-report" },
    { label: "Vendors List", icon: Users, path: "/vendors-list" },
  ];

  const fetchArchivedEvents = useCallback(async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem("token");
      const res = await axios.get(
        'http://localhost:3000/api/events-office/events/archived',
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      setArchivedEvents(res.data.events || []);
    } catch (err) {
      // Prefer descriptive server messages when available
      console.error('Fetch archived events error:', err);
      const serverMsg = err?.response?.data?.message || err?.message || 'Failed to fetch archived events.';
      setError(serverMsg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!localStorage.getItem("token")) {
      navigate("/login");
      return;
    }
    fetchArchivedEvents();
  }, [fetchArchivedEvents, navigate]);

  // Click away handler for profile menu
  useEffect(() => {
    function handleClickOutside(event) {
      if (
        profileMenuRef.current &&
        !profileMenuRef.current.contains(event.target) &&
        avatarRef.current &&
        !avatarRef.current.contains(event.target)
      ) {
        setIsProfileMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);
  return (
    <div className="pd-root">
      <Sidebar
        isOpen={showSidebar}
        onClose={() => setShowSidebar(false)}
        role={user.role}
      />
      {/* Integrated Topbar for reliable sidebar toggle */}
      <header className="pd-topbar">
        <button className="pd-iconbtn" onClick={() => setShowSidebar(true)} aria-label="Open menu">
          <List size={22} weight="bold" />
        </button>
        <div className="pd-topbar-right">
          {/* You can add Notifications or Wallet here if needed */}
          <div style={{ position: 'relative' }}>
            <button
              className="pd-avatar"
              aria-label="Open profile menu"
              ref={avatarRef}
              onClick={() => setIsProfileMenuOpen((p) => !p)}
            >
              <Users size={20} weight="duotone" />
            </button>
            {isProfileMenuOpen && (
              <div className="pd-profile-menu" ref={profileMenuRef}>
                <button className="pd-logout-btn" onClick={handleLogout}>
                  Log Out
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="pd-main">
        <section className="pd-events-section" style={{ position: 'relative' }}>
          {/* Back button positioned at the top-left of the section */}
          <div style={{ position: 'absolute', top: '1.5rem', left: '0', zIndex: 2 }}>
            <button className="pd-view-all-btn" onClick={() => navigate("/eventsofficedashboard")} style={{ background: 'rgba(100, 255, 218, 0.05)' }}>
              <ArrowLeft size={18} /> 
              </button>
          </div>

          {/* Centered Page Title */}
          <div style={{ textAlign: 'center', marginBottom: '2rem', paddingTop: '2rem' }}> {/* Added paddingTop to account for absolute positioned back button */}
            <h2 className="pd-section-header-modern" style={{ justifyContent: 'center', marginBottom: '0.5rem' }}>
              <ArchiveBox size={32} weight="duotone" />
              Archived Events
            </h2>
            <p className="pd-hero-subtitle-modern" style={{ margin: '0 auto', maxWidth: '600px', textAlign: 'center' }}>Review past events and their attendance records.</p>
          </div>

          {loading ? (
            <div className="pd-loading-state">Loading archived events...</div>
          ) : error ? (
            <div className="pd-error-state">{error}</div>
          ) : (
            <div className="pd-cards-grid">
              {archivedEvents.length === 0 ? (
                <div className="pd-empty-state">No archived events found.</div>
              ) : (
                archivedEvents.map((event) => (
                  <EventCard
                    key={event._id}
                    event={event}
                    userRole={user.role}
                    isArchivedView={true}
                    useModernStyle={true} // Prop to toggle modern card style
                  />
                ))
              )}
            </div>
          )}
        </section>
      </main>
    </div>
  );
};

export default ArchivedEvents;