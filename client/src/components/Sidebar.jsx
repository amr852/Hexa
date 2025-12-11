import React from "react";
import { useNavigate } from "react-router-dom";
import { 
  X, Users, House, User, Gear, SignOut, ChartBar, FileText, CalendarBlank, Bell,
  Activity, CalendarCheck, Storefront, Buildings, UsersThree, Gift, Handshake,
  Users as UsersIcon, ChalkboardTeacher, ArchiveBox, PaperPlaneTilt,List,  CheckSquare,
  Upload,
  ListChecks,
  IdentificationCard,
  Wallet,
  DownloadSimple,
  Info,
  ForkKnife,
  Receipt,
} from "phosphor-react";
import "./Sidebar.css";

// Default menu configurations for different roles
const DEFAULT_MENU_CONFIGS = {
  admin: [
    {label: "Dashboard", icon: Activity, path: "/admin" },
    {type: "divider"},
    { label: "All Campus Events", icon: CalendarCheck, path: "/events" },
    { label: "Vendor Applications", icon: Storefront, path: "/events-office/vendor-applications" },
    { label: "Food Delivery Requests", icon: ForkKnife, path: "/events-office/food-delivery-requests" },
    { label: "Admin Tools", icon: Buildings, path: "/admindashboard" },
    { label: "All System Users", icon: UsersThree, path: "/admin/users" },
    {type: "divider"},
    { label: "Event Attendees Report", icon: Activity, path: "/events-attendees-report" },
    { label: "Sales Report", icon: Activity, path: "/sales-report" },
    { label: "Loyalty Program Partners", icon: Handshake, path: "/loyalty-program/partners" },
    { label: "All Vendors", icon: Users, path: "/events-office/all-vendors" },
  ],
  events_office: [
    { label: "Dashboard", icon: CalendarCheck, path: "/eventsofficedashboard" },
    { type: "divider" },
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
      label: "Food Delivery Requests",
      icon: ForkKnife,
      path: "/events-office/food-delivery-requests",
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
  ],
  ta: [
    { label: "Dashboard", icon: CalendarCheck, path: "/ta-dashboard" },
    { type: "divider" },
    { label: "View Events", icon: CalendarCheck, path: "/events" },
    { label: "Registered Events", icon: CalendarCheck, path: "/my-registrations" },
    { label: "Gym Schedule", icon: Activity, path: "/gymsessions" },
    { label: "Order Food", icon: ForkKnife, path: "/food-delivery" },
    { label: "My Orders", icon: Receipt, path: "/my-orders" },
    { type: "divider" },
    { label: "My Favorites", icon: Activity, path: "/my-favorites", muted: true },
    { label: "Vendor Polls", icon: Storefront, path: "/polls", muted: true },
    { label: "Loyalty Partners", icon: Handshake, path: "/loyalty-program/partners", muted: true },
  ],
  staff: [
    { label: "Dashboard", icon: CalendarCheck, path: "/staff-dashboard" },
    { type: "divider" },
    { label: "View Events", icon: CalendarCheck, path: "/events" },
    { label: "Registered Events", icon: CalendarCheck, path: "/my-registrations" },
    { label: "Gym Schedule", icon: Activity, path: "/gymsessions" },
    { label: "Order Food", icon: ForkKnife, path: "/food-delivery" },
    { label: "My Orders", icon: Receipt, path: "/my-orders" },
    { type: "divider" },
    { label: "My Favorites", icon: Activity, path: "/my-favorites", muted: true },
    { label: "Vendor Polls", icon: Storefront, path: "/polls", muted: true },
    { label: "Loyalty Partners", icon: Handshake, path: "/loyalty-program/partners", muted: true },
  ],
  student: [
    { label: "Dashboard", icon: CalendarCheck, path: "/student-dashboard" },
    { type: "divider" },
    { label: "View Events", icon: CalendarCheck, path: "/events" },
    { label: "Registered Events", icon: CalendarCheck, path: "/my-registrations" },
    { label: "Gym Schedule", icon: Activity, path: "/gymsessions" },
    { label: "Order Food", icon: ForkKnife, path: "/food-delivery" },
    { label: "My Orders", icon: Receipt, path: "/my-orders" },
    { label: "Courts", icon: Activity, path: "/student/courts", muted: true },
    { type: "divider" },
    { label: "My Favorites", icon: Activity, path: "/my-favorites", muted: true },
    { label: "Vendor Polls", icon: Storefront, path: "/polls", muted: true },
    { label: "Loyalty Partners", icon: Handshake, path: "/loyalty-program/partners", muted: true },
  ],
  professor: [
    { label: "Dashboard", icon: CalendarCheck, path: "/professor/dashboard" },
    { type: "divider" },
    { label: "Manage Workshops", icon: CalendarCheck, path: "/professor/workshops" },
    { label: "View Events", icon: CalendarCheck, path: "/events" },
    { label: "Registered Events", icon: CalendarCheck, path: "/my-registrations" },
    { label: "Gym Schedule", icon: Activity, path: "/gymsessions" },
    { label: "Order Food", icon: ForkKnife, path: "/food-delivery" },
    { label: "My Orders", icon: Receipt, path: "/my-orders" },
    { type: "divider" },
    { label: "Vendor Polls", icon: Storefront, path: "/polls", muted: true },
    { label: "Loyalty Partners", icon: Handshake, path: "/loyalty-program/partners", muted: true },
  ],
  vendor:[
      { label: "Dashboard", icon: Storefront, viewId: "dashboard", path:"/vendor-dashboard" },
      { type: "divider" },
      { label: "Apply to Bazaar", icon: PaperPlaneTilt, viewId: "applyBazaar", path:"/vendor-dashboard" },
      { label: "Apply for Booth", icon: PaperPlaneTilt, viewId: "applyBooth" },
      { type: "divider" },
      { label: "Upcoming Bazaars", icon: List, viewId: "viewUpcomingBazaars" },
      { label: "Upcoming Participations", icon: CheckSquare, viewId: "viewAccepted" },
      { label: "My Requests", icon: ListChecks, viewId: "viewRequests" },
      { label: "Loyalty Program", icon: Handshake, viewId: "loyaltyProgram" },
    ]
};

const Sidebar = ({ 
  isOpen, 
  onClose, 
  role = "student",
  menuConfig = null
}) => {
  const navigate = useNavigate();

  // Normalize role to handle both "events-office" and "events_office"
  const normalizedRole = role.toLowerCase().replace(/-/g, '_');
  
  // Use provided menuConfig, or fall back to default based on role
  const finalMenuConfig = menuConfig || 
                         DEFAULT_MENU_CONFIGS[normalizedRole] || 
                         DEFAULT_MENU_CONFIGS["student"];

  const handleNavigation = (path) => {
    if (path) {
      navigate(path);
      onClose(); // ← ADDED: Close sidebar after navigation
    }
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
          {finalMenuConfig.map((item, index) => {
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
                onClick={
                  item.onClick
                    ? () => {
                        item.onClick();
                        onClose(); // ← ADDED: Close sidebar for custom onClick too
                      }
                    : () => handleNavigation(item.path)
                }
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