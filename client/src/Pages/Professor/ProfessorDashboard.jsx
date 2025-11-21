import React from "react";
import { useNavigate } from "react-router-dom";
import Header from "../../components/Header";
import "./ProfessorDashboard.css";
import {
  CalendarCheck,
  Storefront,
  AirplaneTilt,
  ChalkboardTeacher,
  Buildings,
  Activity,
  Handshake,
} from "phosphor-react";

function ProfessorDashboard() {
  const navigate = useNavigate();

  const cards = [
    {
      title: "Workshops",
      desc: "Create and manage my workshops.",
      icon: <CalendarCheck size={28} weight="duotone" />,
      actionText: "Manage Workshops",
      onClick: () => navigate("/professor/workshops"),
    },
    {
      title: "Events",
      desc: "View Events.",
      icon: <CalendarCheck size={28} weight="duotone" />,
      actionText: "View Events",
      onClick: () => navigate("/events"),
    },
    {
      title: "Registered Events",
      desc: "Registered Events.",
      icon: <CalendarCheck size={28} weight="duotone" />,
      actionText: "Registered Events",
      onClick: () => navigate("/my-registrations"),
    },{
          title: "Vendor Polls",
          desc: "Vote for vendor booths.",
          icon: <Storefront size={28} weight="duotone" />,
          actionText: "View Polls",
          onClick: () => navigate("/polls"),
        },
    {
      title: "My Favorites",
      desc: "View your favorite events.",
      icon: <Activity size={28} weight="duotone" />,
      actionText: "View Favorites",
      onClick: () => navigate("/my-favorites"),
    },
    {
      title: "Gym Schedule",
      desc: "Scheduled Gym sessions.",
      icon: <CalendarCheck size={28} weight="duotone" />,
      actionText: "View Schedule",
      onClick: () => navigate("/gymsessions"),
    },
    {
      title: "Loyalty Program Partners",
      desc: "View vendors offering exclusive discounts to GUC members.",
      icon: <Handshake size={28} weight="duotone" />,
      actionText: "View Partners",
      onClick: () => navigate("/loyalty-program/partners"),
    },
  ];

  return (
    <div className="eo-dashboard">
      <Header />
      <main className="eo-content">
        <header className="eo-header">
          <h1>Professor Dashboard</h1>
          <p className="subtitle">Quick access to Professor actions</p>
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

export default ProfessorDashboard;
