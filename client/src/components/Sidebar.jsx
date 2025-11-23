import React from "react";
import { useNavigate } from "react-router-dom";
import { X, Users } from "phosphor-react";
import "./Sidebar.css";

const Sidebar = ({ 
  isOpen, 
  onClose, 
  role = "User", 
  menuConfig = [] 
}) => {
  const navigate = useNavigate();

  const handleNavigation = (path) => {
    if (path) {
      navigate(path);
    }
    onClose();
  };

  return (
    <>
      {/* Overlay */}
      <div
        className={`sidebar-overlay ${isOpen ? "open" : ""}`}
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Sidebar Content */}
      <aside className={`sidebar-container ${isOpen ? "open" : ""}`} aria-hidden={!isOpen}>
        <div className="sidebar-header">
          <div className="sidebar-title">
            <Users size={20} weight="duotone" />
            <span>{role}</span>
          </div>
          <button 
            className="sidebar-close-btn" 
            onClick={onClose} 
            aria-label="Close menu"
          >
            <X size={22} weight="bold" />
          </button>
        </div>

        <nav className="sidebar-nav">
          {menuConfig.map((item, index) => {
            // Handle Divider
            if (item.type === "divider") {
              return <hr key={`divider-${index}`} className="sidebar-separator" />;
            }

            // Handle Menu Item
            const Icon = item.icon;
            return (
              <button
                key={index}
                className={`sidebar-item ${item.muted ? "muted" : ""}`}
                onClick={() => handleNavigation(item.path)}
              >
                {Icon && <Icon size={18} />}
                {item.label}
              </button>
            );
          })}
        </nav>
      </aside>
    </>
  );
};

export default Sidebar;
