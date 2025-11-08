import React from "react";
import { useNavigate } from "react-router-dom";
import "./ProfessorDashboard.css";
import { CalendarCheck } from "phosphor-react";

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
      desc: "View all campus events.",
      icon: <CalendarCheck size={28} weight="duotone" />,
      actionText: "View Events",
      onClick: () => navigate("/events"),
    },
    {
      title: "Registered Events",
      desc: "Check my registered events.",
      icon: <CalendarCheck size={28} weight="duotone" />,
      actionText: "My Registrations",
      onClick: () => navigate("/my-registrations"),
    },
    {
      title: "Gym Schedule",
      desc: "View and manage gym sessions.",
      icon: <CalendarCheck size={28} weight="duotone" />,
      actionText: "View Schedule",
      onClick: () => navigate("/gymsessions"),
    },
  ];

  return (
    <div className="professordash-container">
      <main className="professordash-content">
        <header className="professordash-header">
          <h1 className="professordash-title">Professor Dashboard</h1>
          <p className="professordash-subtitle">Quick access to your teaching tools</p>
        </header>

        {/* Cards Grid */}
        <section className="professordash-grid" aria-label="Professor actions">
          {cards.map((c) => (
            <article className="professordash-card" key={c.title}>
              <div className="professordash-icon" aria-hidden="true">
                {c.icon}
              </div>
              <h2 className="professordash-card-title">{c.title}</h2>
              <p className="professordash-card-desc">{c.desc}</p>
              <button className="professordash-action" onClick={c.onClick}>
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
