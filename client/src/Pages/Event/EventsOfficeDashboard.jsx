import React from "react";
import { useNavigate } from "react-router-dom";
import Header from "../../components/Header";
import "./EventsOfficeDashboard.css";
import {
  CalendarCheck,
  Storefront,
  AirplaneTilt,
  ChalkboardTeacher,
  Buildings,
  Activity,
  ArchiveBox,
  Handshake,
   Users as UsersIcon,

} from "phosphor-react";

function EventsOfficeDashboard() {
  const navigate = useNavigate();

  const cards = [
    {
      title: "All Upcoming Events",
      desc: "Browse and manage all scheduled events.",
      icon: <CalendarCheck size={28} weight="duotone" />,
      actionText: "View Events",
      onClick: () => navigate("/events"),
    },
    {
      title: "All Vendors",
      desc: "Browse profiles and documents of all registered vendors.",
      icon: <UsersIcon size={28} weight="duotone" />,
      actionText: "View Vendors",
      onClick: () => navigate("/events-office/all-vendors"),
    },
    {
      title: "Create Events",
      desc: "Create a new event and configure details.",
      icon: <Buildings size={28} weight="duotone" />,
      actionText: "Create Event",
      onClick: () => navigate("/create-event"),
    },
    {
      title: "Poll Management",
      desc: "Manage vendor polls for events and bazaars.",
      icon: <Activity size={28} weight="duotone" />,
      actionText: "Manage Polls",
      onClick: () => navigate("/events-office/polls"),
    },
      {
        title: "Gym Sessions",
        desc: "Create or View gym sessions",
        icon: <Activity size={28} weight="duotone" />,
        actionText: "Manage Gym Sessions",
        onClick: () => navigate("/gymsessions/manage"), 
    },
    {
      title: "Professor Workshops Requests",
      desc: "Review professor submissions: accept, reject, or request edits.",
      icon: <ChalkboardTeacher size={28} weight="duotone" />,
      actionText: "Review Workshops",
      onClick: () => navigate("/events-office/workshops"),
    },
    {
      title: "Vendor Applications",
      desc: "Review applications from vendors for bazaars and booths.",
      icon: <Storefront size={28} weight="duotone" />,
      actionText: "Manage Applications",
      onClick: () => navigate("/events-office/vendor-applications"),
    },
    {
      title: "Loyalty Program",
      desc: "Approve or reject GUC loyalty program partners.",
      icon: <Handshake size={28} weight="duotone" />,
      actionText: "Manage Partners",
      onClick: () => navigate("/events-office/loyalty-program"),
    },
    {
      title: "Loyalty Program Partners",
      desc: "View all approved vendors offering exclusive discounts to GUC members.",
      icon: <Handshake size={28} weight="duotone" />,
      actionText: "View Partners",
      onClick: () => navigate("/loyalty-program/partners"),
    },
    {
      title: "View Archived Events",
      desc: "Browse a history of all past events that have been archived.",
      icon: <ArchiveBox size={28} weight="duotone" />,
      actionText: "View Archives",
      onClick: () => navigate("/events-office/archived-events"),
    },
    
    {
      title: "Events Attendees Report",
      desc: "View Attendees Report.",
      icon: <Storefront size={28} weight="duotone" />,
      actionText: "Attendees Report",
      onClick: () => navigate("/events-attendees-report"),
    },
    {
      title: "Sales Report",
      desc: "View Sales Report.",
      icon: <Storefront size={28} weight="duotone" />,
      actionText: "Sales Report",
      onClick: () => navigate("/sales-report"),
    },
  ];

  return (
    <div className="eo-dashboard">
      <Header />
      <main className="eo-content">
        <header className="eo-header">
          <h1>Events Office Dashboard</h1>
          <p className="subtitle">Quick access to events, bazaars, trips, workshops, conferences, and gym sessions</p>
        </header>

        {/* Cards Grid */}
        <section className="eo-grid" aria-label="Quick actions">
          {cards.map((c) => (
            <article className="eo-card" key={c.title}>
              <div className="eo-card-icon" aria-hidden="true">{c.icon}</div>
              <h2 className="eo-card-title">{c.title}</h2>
              <p className="eo-card-desc">{c.desc}</p>
              <button className="eo-card-action" onClick={c.onClick}>
                {c.actionText}
              </button>
            </article>
          ))}
        </section>
      </main>
    </div>
  );
}

export default EventsOfficeDashboard;
