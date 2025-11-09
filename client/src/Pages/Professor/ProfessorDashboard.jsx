import React, { useEffect, useState, useCallback } from "react";
import { createPortal } from "react-dom"; // <-- IMPORT PORTAL
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { List, X, CalendarCheck, Users } from "phosphor-react";
import "./ProfessorDashboard.css"; // We keep the CSS file for styling

// --- HELPER FUNCTION (from EventCard) ---
const capitalize = (str) => (str ? str.charAt(0).toUpperCase() + str.slice(1) : "");

function ProfessorDashboard() {
  const navigate = useNavigate();
  const [showSidebar, setShowSidebar] = useState(false);

  // --- MODAL STATE ---
  const [selectedEvent, setSelectedEvent] = useState(null); // <-- ADDED FOR MODAL

  const [allEvents, setAllEvents] = useState([]);
  const [registrations, setRegistrations] = useState([]);
  const [loadingEvents, setLoadingEvents] = useState(true);
  const [loadingRegs, setLoadingRegs] = useState(true);
  const [errorEvents, setErrorEvents] = useState(null);
  const [errorRegs, setErrorRegs] = useState(null);

  const token = localStorage.getItem("token");

  // --- Data Fetching Callbacks (No Changes) ---
  const fetchAllEvents = useCallback(async () => {
    setLoadingEvents(true);
    setErrorEvents(null);
    try {
      const headers = { Authorization: `Bearer ${token}` };
      const [trips, bazaars, conferences, workshops, booths] = await Promise.all([
        axios.get("http://localhost:3000/api/trips", { headers }),
        axios.get("http://localhost:3000/api/bazaar", { headers }),
        axios.get("http://localhost:3000/api/events-office/conference", { headers }),
        axios.get("http://localhost:3000/api/events-office/workshops", { headers }),
        axios.get("http://localhost:3000/api/events-office/booths", { headers }),
      ]);
      const all = [
        ...(trips.data.data || []).map((e) => ({ ...e, type: "trip" })),
        ...(bazaars.data || []).map((e) => ({ ...e, type: "bazaar" })),
        ...(conferences.data?.Conference || []).map((e) => ({ ...e, type: "conference" })),
        ...(workshops.data.data || [])
          .filter((e) => e.status === "approved")
          .map((e) => ({ ...e, type: "workshop" })),
        ...(booths.data.data || []).map((e) => ({ ...e, type: "booth" })),
      ].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      setAllEvents(all);
    } catch (err) {
      console.error("fetchAllEvents:", err);
      setErrorEvents("Failed to load campus events.");
      setAllEvents([]);
    } finally {
      setLoadingEvents(false);
    }
  }, [token]);

  const fetchRegistrations = useCallback(async () => {
    setLoadingRegs(true);
    setErrorRegs(null);
    try {
      const res = await axios.get("http://localhost:3000/api/users/events/my-registrations", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const regs = res.data.registrations || res.data.data || [];
      setRegistrations(regs);
    } catch (err) {
      console.error("fetchRegistrations:", err);
      setErrorRegs("Failed to load your registrations.");
      setRegistrations([]);
    } finally {
      setLoadingRegs(false);
    }
  }, [token]);

  useEffect(() => {
    if (!token) {
      navigate("/login");
      return;
    }
    fetchAllEvents();
    fetchRegistrations();
  }, [fetchAllEvents, fetchRegistrations, token, navigate]);

  // --- MODAL SCROLL LOCK ---
  useEffect(() => {
    if (selectedEvent) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "auto";
    }
    return () => {
      document.body.style.overflow = "auto";
    };
  }, [selectedEvent]); // Runs when the modal opens/closes

  // --- Derived Stats (No Changes) ---
  const upcomingRegistered = registrations.filter((r) => {
    const start = r.event?.startDate ? new Date(r.event.startDate) : null;
    return start ? start > new Date() : false;
  }).length;

  const newestEvents = allEvents.slice(0, 6);
  const myRegisteredPreview = registrations.slice(0, 4);

  function formatDate(dateStr) {
    if (!dateStr) return "TBA";
    try {
      return new Date(dateStr).toLocaleString();
    } catch {
      return dateStr;
    }
  }

  // --- MODAL DETAILS LOGIC (from EventCard) ---
  // This builds the list of details to show in the modal
  const getModalDetails = () => {
    if (!selectedEvent) return [];
    
    const event = selectedEvent;
    const type = event.type === "court_reservation" ? "booth" : event.type;
    
    return [
      { label: "Title", value: event.title },
      { label: "Type", value: capitalize(type) },
      { label: "Category", value: event.category },
      { label: "Start", value: event.startDate && new Date(event.startDate).toLocaleString() },
      { label: "End", value: event.endDate && new Date(event.endDate).toLocaleString() },
      { label: "Location", value: event.location?.campus || event.location?.city },
      { label: "Capacity", value: event.capacity },
      { label: "Spots Remaining", value: event.spotsRemaining },
      { label: "Price", value: event.price ? `${event.price} ${event.currency || "EGP"}` : "Free" },
      {
        label: "Organizer",
        value:
          type === "workshop" && event.organizer
            ? `${event.organizer.firstName} ${event.organizer.lastName}`
            : event.organizerType,
      },
      { label: "Status", value: capitalize(event.status) },
      {
        label: "Registration Deadline",
        value:
          event.meta?.registrationDeadline &&
          new Date(event.meta.registrationDeadline).toLocaleString(),
      },
    ].filter((d) => d.value); // Filter out empty details
  };

  const modalDetails = getModalDetails(); // Call the function

  return (
    <div className="pd-root">
      {/* Sidebar (No Changes) */}
      <div
        className={`pd-sidebar-overlay ${showSidebar ? "open" : ""}`}
        onClick={() => setShowSidebar(false)}
      />
      <aside className={`pd-sidebar ${showSidebar ? "open" : ""}`} aria-hidden={!showSidebar}>
        <div className="pd-sidebar-header">
          <div className="pd-sidebar-title">
            <Users size={20} weight="duotone" />
            <span>Professor</span>
          </div>
          <button className="pd-iconbtn" onClick={() => setShowSidebar(false)} aria-label="Close menu">
            <X size={22} weight="bold" />
          </button>
        </div>
        <nav className="pd-sidebar-nav">
          <button
            className="pd-sideitem"
            onClick={() => { navigate("/professor/workshops"); setShowSidebar(false); }}
          >
            <CalendarCheck size={18} /> Manage Workshops
          </button>
          <button
            className="pd-sideitem"
            onClick={() => { navigate("/gymsessions"); setShowSidebar(false); }}
          >
            <List size={18} /> Gym Schedule
          </button>
        </nav>
      </aside>

      {/* Topbar (No Changes) */}
      <header className="pd-topbar">
        <button className="pd-iconbtn" onClick={() => setShowSidebar(true)} aria-label="Open menu">
          <List size={22} weight="bold" />
        </button>
        <div className="pd-topbar-right">
          <div className="pd-avatar" aria-hidden="true">P</div>
        </div>
      </header>

      {/* Main Content (No Changes) */}
      <main className="pd-main">
        {/* Hero Banner (No Changes) */}
        <section className="pd-hero">
          <div className="pd-hero-bg"></div>
          <div className="pd-hero-content">
            <div className="pd-hero-left">
              <h1 className="pd-hero-title" style={{ fontSize: '2.8rem' }}>
                Professor Dashboard
              </h1>
              <p className="pd-hero-sub">
                Manage your events, view campus activity and stay on top of registrations.
              </p>
            </div>
            <div 
              className="pd-hero-stats" 
              style={{ flexDirection: 'column', alignItems: 'flex-start', gap: '1rem' }}
            >
              <div className="pd-stat">
                <div className="pd-stat-value">{registrations.length}</div>
                <div className="pd-stat-label">Total Registrations</div>
              </div>
              <div className="pd-stat">
                <div className="pd-stat-value">{upcomingRegistered}</div>
                <div className="pd-stat-label">Upcoming Events</div>
              </div>
              <div className="pd-stat">
                <div className="pd-stat-value">{allEvents.length}</div>
                <div className="pd-stat-label">Total Campus Events</div>
              </div>
            </div>
          </div>
        </section>

        {/* Content Columns (MODIFIED) */}
        <section className="pd-columns">
          {/* Registered Events */}
          <div className="pd-column">
            <div className="pd-section-header">
              <h3>My Registered Events</h3>
              <div className="pd-section-actions">
                <button className="pd-linkbtn" onClick={() => navigate("/my-registrations")}>View All</button>
              </div>
            </div>
            <div className="pd-list">
              {loadingRegs ? (
                <div className="pd-placeholder">Loading your registrations…</div>
              ) : errorRegs ? (
                <div className="pd-error">{errorRegs}</div>
              ) : myRegisteredPreview.length === 0 ? (
                <div className="pd-placeholder">You have no registrations yet.</div>
              ) : (
                myRegisteredPreview.map((reg) => (
                  <article className="pd-event-card" key={reg._id || (reg.event && reg.event._id) || Math.random()}>
                    <div className="pd-event-left">
                      <div className="pd-event-title">{reg.event?.title || "Untitled Event"}</div>
                      <div className="pd-event-meta">
                        <span className="pd-type">{reg.event?.type || "Event"}</span>
                        <span>•</span>
                        <span className="pd-date">{formatDate(reg.event?.startDate)}</span>
                      </div>
                    </div>
                    <div className="pd-event-actions">
                      {/* --- THIS IS THE FIX --- */}
                      <button onClick={() => setSelectedEvent(reg.event)}>Open</button>
                    </div>
                  </article>
                ))
              )}
            </div>
          </div>

          {/* All Campus Events */}
          <div className="pd-column">
            <div className="pd-section-header">
              <h3>New Campus Events</h3>
              <div className="pd-section-actions">
                <button className="pd-linkbtn" onClick={() => navigate("/events")}>View All</button>
              </div>
            </div>
            <div className="pd-list">
              {loadingEvents ? (
                <div className="pd-placeholder">Loading campus events…</div>
              ) : errorEvents ? (
                <div className="pd-error">{errorEvents}</div>
              ) : newestEvents.length === 0 ? (
                <div className="pd-placeholder">No campus events available.</div>
              ) : (
                newestEvents.map((ev) => (
                  <article className="pd-event-card" key={ev._id || Math.random()}>
                    <div className="pd-event-left">
                      <div className="pd-event-title">{ev.title || ev.name || "Untitled Event"}</div>
                      <div className="pd-event-meta">
                        <span className="pd-type">{ev.type}</span>
                        <span>•</span>
                        <span className="pd-date">{formatDate(ev.startDate || ev.createdAt)}</span>
                      </div>
                    </div>
                    <div className="pd-event-actions">
                      {/* --- THIS IS THE FIX --- */}
                      <button onClick={() => setSelectedEvent(ev)}>Open</button>
                    </div>
                  </article>
                ))
              )}
            </div>
          </div>
        </section>
      </main>

      {/* --- ADDED MODAL --- */}
      {/* This uses createPortal to render the modal on top of everything */}
      {selectedEvent && createPortal(
        <div className="event-modal-overlay" onClick={() => setSelectedEvent(null)}>
          <div className="event-modal" onClick={(e) => e.stopPropagation()}>
            <div className="event-modal-header">
              <h3 className="event-modal-title">{selectedEvent.title}</h3>
              <button
                className="event-modal-close-btn"
                onClick={() => setSelectedEvent(null)}
                aria-label="Close details"
              >
                &times;
              </button>
            </div>

            <div className="event-modal-body">
              {/* Render the details we built */}
              {modalDetails.map((d) => (
                <div key={d.label} className="event-detail">
                  <span className="event-detail-label">{d.label}:</span>
                  <span className="event-detail-value">{d.value}</span>
                </div>
              ))}

              {/* Show the full description */}
              {selectedEvent.description && (
                <div className="event-description" style={{ marginTop: '1rem' }}>
                  <span className="event-detail-label">Description:</span>
                  <span className="event-detail-value" style={{ display: 'block', whiteSpace: 'pre-wrap' }}>
                    {selectedEvent.description}
                  </span>
                </div>
              )}
              
              {/* You can add the Vendor logic back here if you need it */}
              
            </div>

            <div className="event-modal-footer">
              <button className="event-cancel-btn" onClick={() => setSelectedEvent(null)}>
                Close
              </button>
            </div>
          </div>
        </div>,
        document.body // This is the portal destination
      )}
    </div>
  );
}

export default ProfessorDashboard;