import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { scrapeWebsite } from "../services/scraper.js";
import { isLoggedIn } from "../services/auth.js";
import HeroArt from "../components/HeroArt.jsx";

const SAMPLES = [
  { label: "example.com", url: "https://www.example.com" },
  { label: "Amazon headphones", url: "https://www.amazon.in/s?k=headphones" },
  { label: "Flipkart headphones", url: "https://www.flipkart.com/search?q=headphones" },
  { label: "wikipedia.org", url: "https://www.wikipedia.org" },
  { label: "books.toscrape.com", url: "https://books.toscrape.com" },
];

export default function Home() {
  const [url, setUrl] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleScrape = async (e) => {
    e.preventDefault();
    if (!isLoggedIn()) { navigate("/login"); return; }
    setError("");
    setLoading(true);
    try {
      const record = await scrapeWebsite(url);
      navigate(`/results/${record._id}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleClear = () => {
    setUrl("");
    setError("");
  };

  return (
    <section className="container">
      <div className="hero">
        <div className="hero-text">
          <h1>Web Scraper</h1>
          <h2 className="tagline">Extract data from public webpages</h2>
          <p className="lead">
            Enter a website URL, scrape useful information and save it for later.
          </p>
        </div>
        <HeroArt />
      </div>

      <form className="card scrape-card" onSubmit={handleScrape}>
        <label htmlFor="url" className="field-label">Website URL</label>
        <input
          id="url"
          type="text"
          className="input"
          placeholder="https://www.example.com"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          autoComplete="off"
          required
          maxLength={2048}
          inputMode="url"
        />
        <div className="chips" aria-label="Sample websites">
          <span className="chips-label">Try sample URLs:</span>
          {SAMPLES.map((c) => (
            <button
              key={c.label}
              type="button"
              className="chip"
              onClick={() => { setUrl(c.url); setError(""); }}
            >
              {c.label}
            </button>
          ))}
        </div>
        {error && <p className="error" role="alert">{error}</p>}
        <div className="btn-row">
          <button type="submit" className="btn btn-primary grow" disabled={loading}>
            {loading ? "Scraping..." : "Scrape Website"}
          </button>
          <button type="button" className="btn btn-grey" onClick={handleClear}>
            Clear
          </button>
        </div>
      </form>
    </section>
  );
}
