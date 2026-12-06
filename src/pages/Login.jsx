import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { loginUser, registerUser } from "../services/auth.js";

export default function Login() {
  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();
  const [params] = useSearchParams();
  const returnTo = params.get("returnTo") || "/";
  const destination = /^\/(?:history(?:\/[a-f\d]{24})?|results\/[a-f\d]{24})?$/i.test(returnTo)
    ? returnTo
    : "/";

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      if (isRegister) {
        await registerUser(name, email, password);
      } else {
        await loginUser(email, password);
      }

      navigate(destination, { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="container">
      <div className="card scrape-card" style={{ maxWidth: "480px", margin: "50px auto" }}>
        <h1>{isRegister ? "Create Account" : "Login"}</h1>

        <p className="lead">
          {isRegister
            ? "Create an account to save your scraped website data."
            : "Login to access your Web Scraper account."}
        </p>

        <form onSubmit={handleSubmit}>
          {isRegister && (
            <>
              <label className="field-label" htmlFor="name">Full Name</label>
              <input
                id="name"
                className="input"
                type="text"
                placeholder="Enter your name"
                maxLength={100}
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </>
          )}

          <label className="field-label" htmlFor="email">Email Address</label>
          <input
            id="email"
            className="input"
            type="email"
            placeholder="Enter your email"
            maxLength={254}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <label className="field-label" htmlFor="password">Password</label>
          <input
            id="password"
            className="input"
            type="password"
            placeholder="Enter your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={6}
            maxLength={72}
            required
          />

          {error && (
            <p className="error" role="alert">{error}</p>
          )}

          <div className="btn-row">
            <button
              type="submit"
              className="btn btn-primary grow"
              disabled={loading}
            >
              {loading
                ? "Please wait..."
                : isRegister
                  ? "Create Account"
                  : "Login"}
            </button>
          </div>
        </form>

        <p style={{ textAlign: "center", marginTop: "20px" }}>
          {isRegister
            ? "Already have an account? "
            : "Don't have an account? "}

          <button
            type="button"
            className="back-link"
            onClick={() => {
              setIsRegister(!isRegister);
              setError("");
            }}
          >
            {isRegister ? "Login" : "Register"}
          </button>
        </p>

        <p style={{ textAlign: "center" }}>
          <Link to="/">Back to Home</Link>
        </p>
      </div>
    </section>
  );
}
