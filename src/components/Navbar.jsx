import { Link, useLocation, useNavigate } from "react-router-dom";
import { Globe } from "lucide-react";
import { isLoggedIn, logoutUser } from "../services/auth.js";

export default function Navbar() {
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const loggedIn = isLoggedIn();

  const links = [
    {
      to: "/",
      label: "Home",
      active: pathname === "/" || pathname.startsWith("/results")
    },
    {
      to: "/history",
      label: "History",
      active: pathname.startsWith("/history")
    },
    {
      to: "/help",
      label: "About / Help",
      active: pathname === "/help"
    }
  ];

  const handleLogout = () => {
    logoutUser();
    navigate("/login");
  };

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <Link to="/" className="brand">
          <Globe size={32} strokeWidth={1.6} className="brand-icon" />
          Web Scraper
        </Link>

        <nav className="nav-links">
          {links.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              className={"nav-link" + (l.active ? " active" : "")}
            >
              {l.label}
            </Link>
          ))}

          {loggedIn ? (
            <button
              type="button"
              className="nav-link"
              onClick={handleLogout}
            >
              Logout
            </button>
          ) : (
            <Link
              to="/login"
              className={"nav-link" + (pathname === "/login" ? " active" : "")}
            >
              Login
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
