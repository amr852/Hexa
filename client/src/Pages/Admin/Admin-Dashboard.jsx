import React from "react";
import { useNavigate } from "react-router-dom";
import Header from "../../components/Header";
import "./Admin-Dashboard.css";
import AdminDashboard from "./AdminDashboard";
import {
  CalendarCheck,
  Storefront,
  AirplaneTilt,
  ChalkboardTeacher,
  Buildings,
  Activity,
  Gift,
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
      title: "Vendor Applications",
      desc: "Review applications from vendors for bazaars and booths.",
      icon: <Storefront size={28} weight="duotone" />,
      actionText: "Manage Applications",
      onClick: () => navigate("/events-office/vendor-applications"),
    },{
      title: "Admin dashboard",
      desc: "Admin Functionality.",
      icon: <Storefront size={28} weight="duotone" />,
      actionText: "Admin Functionality",
      onClick: () => navigate("/admindashboard"),
    },
    {
      title: "Event Attendees Report",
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
    {
      title: "Loyalty Program Applications",
      desc: "Review and manage loyalty program applications from vendors.",
      icon: <Gift size={28} weight="duotone" />,
      actionText: "Manage Applications",
      onClick: () => navigate("/admin/loyalty-program"),
    },
    {
      title: "Loyalty Program Partners",
      desc: "View all approved vendors offering exclusive discounts to GUC members.",
      icon: <Handshake size={28} weight="duotone" />,
      actionText: "View Partners",
      onClick: () => navigate("/loyalty-program/partners"),
    },
    {
      title: "All Vendors",
      desc: "View and manage all registered vendor profiles and documents.",
      icon: <UsersIcon size={28} weight="duotone" />,
      actionText: "View Vendors",
      onClick: () => navigate("/events-office/all-vendors"),
    },
  ];

  return (
    <div className="eo-dashboard">
      
      <main className="eo-content">
        <header className="eo-header">
          <h1>Admin Dashboard</h1>
          <p className="subtitle">Quick access to Admin actions</p>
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
