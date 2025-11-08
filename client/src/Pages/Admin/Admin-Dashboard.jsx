import React from "react";
import { useNavigate } from "react-router-dom";
import {
  CalendarCheck,
  Storefront,
  Buildings,
  UsersThree, // 👈 new icon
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
    {
      title: "All System Users",
      desc: "View and manage every user registered on the platform.",
      icon: <UsersThree size={40} weight="duotone" />, // 👈 new card icon
      actionText: "View All Users",
      onClick: () => navigate("/admin/users"), // 👈 new route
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
