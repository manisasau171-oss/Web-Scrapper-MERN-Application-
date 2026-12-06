import { Routes, Route, Navigate, useLocation } from "react-router-dom";
import Navbar from "./components/Navbar.jsx";
import Home from "./pages/Home.jsx";
import History from "./pages/History.jsx";
import Results from "./pages/Results.jsx";
import Help from "./pages/Help.jsx";
import Login from "./pages/Login.jsx";

import { isLoggedIn } from "./services/auth.js";

function RequireLogin({ children }) {
  const { pathname } = useLocation();
  return isLoggedIn()
    ? children
    : <Navigate to={`/login?returnTo=${encodeURIComponent(pathname)}`} replace />;
}

export default function App() {
  return (
    <div className="app">
      <Navbar />

      <main className="main">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/history" element={<RequireLogin><History /></RequireLogin>} />
          <Route path="/results/:id" element={<RequireLogin><Results mode="result" /></RequireLogin>} />
          <Route path="/history/:id" element={<RequireLogin><Results mode="history" /></RequireLogin>} />
          <Route path="/help" element={<Help />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>

      <footer className="footer-note">
        Web Scraper &copy; {new Date().getFullYear()}
      </footer>
    </div>
  );
}
