import React from "react";
import { useNavigate } from "react-router-dom";
import {
  CalendarCheck,
  Storefront,
  Buildings,
  Activity,
  Gift,
  Handshake,
  Users as UsersIcon,
  UsersThree
} from "phosphor-react";
import "./Admin-Dashboard.css";

export default function AdminDashboard() {
  const navigate = useNavigate();

  const cards = [
    {
      title: "All Campus Events",
      desc: "Browse and manage all scheduled events in one place.",
      icon: <CalendarCheck size={40} weight="duotone" />,
      actionText: "View Events",
      onClick: () => navigate("/events"),
    },
    {
      title: "Vendor Applications",
      desc: "Review and approve vendor booth requests for bazaars.",
      icon: <Storefront size={40} weight="duotone" />,
      actionText: "Manage Applications",
      onClick: () => navigate("/events-office/vendor-applications"),
    },
    {
      title: "Admin Dashboard",
      desc: "Access advanced system management tools and staff approvals.",
      icon: <Buildings size={40} weight="duotone" />,
      actionText: "Admin Tools",
      onClick: () => navigate("/admindashboard"),
    },

    // --- From HEAD branch ---
    {
      title: "All System Users",
      desc: "View and manage every user registered on the platform.",
      icon: <UsersThree size={40} weight="duotone" />,
      actionText: "View All Users",
      onClick: () => navigate("/admin/users"),
    },

    // --- From origin/main branch ---
    {
      title: "Event Attendees Report",
      desc: "View Attendees Report.",
      icon: <Storefront size={40} weight="duotone" />,
      actionText: "Attendees Report",
      onClick: () => navigate("/events-attendees-report"),
    },
    {
      title: "Sales Report",
      desc: "View Sales Report.",
      icon: <Storefront size={40} weight="duotone" />,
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
    <div className="night-dashboard">
      <header className="night-header">
        <h1>Admin Dashboard</h1>
        <p>Quick access to event management and admin actions</p>
      </header>

      <main className="night-grid">
        {cards.map((card) => (
          <div className="night-card" key={card.title}>
            <div className="night-icon">{card.icon}</div>
            <h2>{card.title}</h2>
            <p>{card.desc}</p>
            <button onClick={card.onClick}>{card.actionText}</button>
          </div>
        ))}
      </main>
    </div>
  );
}
