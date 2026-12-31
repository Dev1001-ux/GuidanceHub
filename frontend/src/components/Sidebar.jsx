
import {
  GraduationCap,
  LayoutDashboard,
  Search,
  CalendarDays,
  MessageCircle,
  Video,
  Sparkles,
  Bell,
  UserRound,
  LogOut,
} from "lucide-react";

import "./Sidebar.css";

import { useAuth } from "../context/AuthContext";
import { useNavigate, useLocation } from "react-router-dom";

function Sidebar() {
  const { user, logout } = useAuth();

  const navigate = useNavigate();
  const location = useLocation();

  const role = user?.role?.toLowerCase();

  const studentMenu = [
    {
      label: "Dashboard",
      icon: LayoutDashboard,
      path: "/dashboard",
    },
    {
      label: "Find Advisors",
      icon: Search,
      path: "/find-advisors",
    },
    {
      label: "My Appointments",
      icon: CalendarDays,
      path: "/appointments",
    },
    {
      label: "Recommendations",
      icon: Sparkles,
      path: "/recommendations",
    },
    {
      label: "Chat",
      icon: MessageCircle,
      path: "/chat",
    },
    {
      label: "Video Calls",
      icon: Video,
      path: "/video-calls",
    },
    {
      label: "Notifications",
      icon: Bell,
      path: "/notifications",
    },
  ];

  const advisorMenu = [
    {
      label: "Dashboard",
      icon: LayoutDashboard,
      path: "/advisor",
    },
    {
      label: "Chat",
      icon: MessageCircle,
      path: "/chat",
    },
    {
      label: "Video Calls",
      icon: Video,
      path: "/video-calls",
    },
    {
      label: "Notifications",
      icon: Bell,
      path: "/notifications",
    },
  ];

  const menuItems =
    role === "advisor" ? advisorMenu : studentMenu;

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <aside className="sidebar">

      <div className="sidebar-brand">
        <div className="brand-icon">
          <GraduationCap size={32} />
        </div>

        <div>
          <h2>GuidanceHub</h2>
          <p>Learn · Get Guidance · Grow</p>
        </div>
      </div>

      <div className="sidebar-role">
        <span>
          {role === "advisor" ? "Advisor Portal" : "Student Portal"}
        </span>
      </div>

      <nav className="sidebar-menu">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = location.pathname === item.path;

          return (
            <button
              key={item.label}
              className={`sidebar-item ${isActive ? "active" : ""}`}
              onClick={() => navigate(item.path)}
            >
              <Icon size={20} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="sidebar-bottom">

        <button
          className={`sidebar-item ${
            location.pathname === "/profile" ? "active" : ""
          }`}
          onClick={() => navigate("/profile")}
        >
          <UserRound size={20} />
          <span>Profile</span>
        </button>

        <button
          className="sidebar-item"
          onClick={handleLogout}
        >
          <LogOut size={20} />
          <span>Logout</span>
        </button>

      </div>
    </aside>
  );
}

export default Sidebar;
