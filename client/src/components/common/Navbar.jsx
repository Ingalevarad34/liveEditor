import { Link, useNavigate } from "react-router-dom";
import { useAuthStore } from "../../store/authStore";

export default function Navbar() {
  const { user, token, logout } = useAuthStore();
  const navigate = useNavigate();

  const onLogout = () => {
    logout();
    navigate("/");
  };

  return (
    <header className="navbar glass-panel">
      <Link className="brand-link" to="/">
        <span className="brand-glow">CodeOrbit</span> Live
      </Link>

      <nav className="nav-links">
        <Link to="/">Home</Link>
        <a href="/#features">Features</a>
        <a href="/#use-cases">Use Cases</a>
        {token && <Link to="/dashboard">Dashboard</Link>}
        {token && <Link to="/profile">Profile</Link>}
        {!token && <Link to="/auth">Login</Link>}
        {user && <span className="user-pill">Hi, {user.name}</span>}
        {token && (
          <button className="neon-button small" onClick={onLogout}>
            Logout
          </button>
        )}
      </nav>
    </header>
  );
}
