import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const ROLE_HOME = {
  owner: "/owner",
  tenant: "/tenant",
  admin: "/admin",
};

const ROLE_LABEL = {
  owner: "Owner Workspace",
  tenant: "Tenant Portal",
  admin: "Admin Panel",
};

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <header className="topbar">
      <Link to={user ? ROLE_HOME[user.role] || "/explore" : "/login"} className="brand-logo">
        <span className="brand-badge">R</span>
        <span>RentEase</span>
      </Link>

      <div style={{ display: "flex", gap: 16, alignItems: "center" }}>
        <Link to="/explore" style={{ fontWeight: 600, color: "#475569" }}>
          Explore Properties
        </Link>
        {user && (
          <>
            <Link to={ROLE_HOME[user.role] || "/explore"} className="btn-outline">
              {ROLE_LABEL[user.role] || "Dashboard"}
            </Link>
            <button onClick={handleLogout} className="btn-primary">
              Logout
            </button>
          </>
        )}
      </div>
    </header>
  );
}