import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Navbar() {
  const { user, logout } = useAuth();

  return (
    <nav className="navbar" aria-label="Main">
      <Link to={user ? "/dashboard" : "/"} className="navbar-brand">
        <img src="/shield.svg" alt="" />
        <span>KEV Watch</span>
      </Link>

      <div className="navbar-links">
        {!user ? (
          <>
            <Link to="/">Login</Link>
            <Link to="/register">Register</Link>
          </>
        ) : (
          <>
            <span className="navbar-user">{user.username}</span>
            <Link to="/dashboard">Dashboard</Link>
            <button type="button" className="btn btn-ghost" onClick={logout}>
              Logout
            </button>
          </>
        )}
      </div>
    </nav>
  );
}
