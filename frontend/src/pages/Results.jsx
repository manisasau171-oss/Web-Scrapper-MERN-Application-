import { useState, useEffect, useRef } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { getScrapedDataById, scrapeWebsite } from "../services/scraper.js";
import { formatDate } from "../utils/formatDate.js";

// mode="result"  -> shown right after scraping ("Scraped Website Results")
// mode="history" -> opened from History     ("Scraped Website Details")
export default function Results({ mode = "result" }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const repeatRequest = useRef(null);
  const [scrapingAgain, setScrapingAgain] = useState(false);
  const [scrapeError, setScrapeError] = useState("");
const [record, setRecord] = useState(null);
const [loading, setLoading] = useState(true);
const [error, setError] = useState("");
const [tab, setTab] = useState(() => params.get("tab") === "products" ? "products" : "headings");
const [sort, setSort] = useState("default");

useEffect(() => {
  let active = true;
  setScrapingAgain(false);
  setScrapeError("");

  const loadRecord = async () => {
    try {
      setLoading(true);
      setError("");
      setRecord(null);

      const data = await getScrapedDataById(id);

      if (active) {
        setRecord(data);
      }
    } catch (err) {
      if (active) {
        setError(err.message);
      }
    } finally {
      if (active) {
        setLoading(false);
      }
    }
  };

  loadRecord();

  return () => {
    active = false;
    repeatRequest.current = null;
  };
}, [id]);

  async function scrapeAgain() {
    if (repeatRequest.current) return;
    const request = scrapeWebsite(record.url);
    repeatRequest.current = request;
    setScrapingAgain(true);
    setScrapeError("");
    try {
      const fresh = await request;
      if (repeatRequest.current === request) {
        setTab("products");
        navigate(`/results/${fresh._id}?tab=products`);
      }
    } catch (failure) {
      if (repeatRequest.current === request) setScrapeError(failure.message);
    } finally {
      if (repeatRequest.current === request) {
        repeatRequest.current = null;
        setScrapingAgain(false);
      }
    }
  }

  const isHistory = mode === "history";
  const backTo = isHistory ? "/history" : "/";
  const backLabel = isHistory ? "← Back to History" : "← Scrape another website";

  if (loading) {
  return (
    <section className="container">
      <Link to={backTo} className="back-link">
        {backLabel}
      </Link>
      <div className="card empty">
        <p>Loading scraped results...</p>
      </div>
    </section>
  );
}

if (error) {
  return (
    <section className="container">
      <Link to={backTo} className="back-link">
        {backLabel}
      </Link>
      <div className="card empty">
        <p>{error}</p>
      </div>
    </section>
  );
}

  if (!record) {
    return (
      <section className="container">
        <Link to={backTo} className="back-link">{backLabel}</Link>
        <div className="card empty">
          <p>This record could not be found.</p>
        </div>
      </section>
    );
  }

  // Older records stored products as plain strings; normalise them.
  const products = (record.products || []).map((p) => (typeof p === "string" ? { name: p } : p));
  // Numeric value of a price string (null when no price is listed).
  const priceOf = (p) => {
    const amount = String(p.price || "").match(/\d+(?:[,.\s]\d+)*/)?.[0];
    if (!amount) return null;
    const decimal = amount.match(/[,.](\d{1,2})$/);
    return decimal
      ? Number(amount.slice(0, decimal.index).replace(/\D/g, "") + "." + decimal[1])
      : Number(amount.replace(/\D/g, ""));
  };
  const byPrice = (dir) => (a, b) => {
    const x = priceOf(a), y = priceOf(b);
    if (x === null && y === null) return 0;
    if (x === null) return 1;   // items without a price go last
    if (y === null) return -1;
    return dir === "low" ? x - y : y - x;
  };
  const sortedProducts = [...products];
  if (sort === "name") {
    sortedProducts.sort((a, b) => a.name.localeCompare(b.name));
  } else if (sort === "category") {
    sortedProducts.sort((a, b) =>
      (a.category || "").localeCompare(b.category || "") || a.name.localeCompare(b.name)
    );
  } else if (sort !== "default") {
    sortedProducts.sort(byPrice(sort));
  }

  const tabs = [
    { key: "headings", label: "Headings", count: record.headings.length },
    { key: "links", label: "Links", count: record.links.length },
    { key: "products", label: "Products", count: products.length },
  ];

  return (
    <section className="container">
      <Link to={backTo} className="back-link">{backLabel}</Link>
      <h1 className="page-title">
        {isHistory ? "Scraped Website Details" : "Scraped Website Results"}
      </h1>

      <div className="info-grid">
        <div className="card info">
          <small>WEBSITE URL</small>
          <a href={record.url} target="_blank" rel="noopener noreferrer" className="site-link">
            {record.url}
          </a>
        </div>
        <div className="card info">
          <small>PAGE TITLE</small>
          <strong>{record.title}</strong>
        </div>
        <div className="card info">
          <small>DATE &amp; TIME</small>
          <strong>{formatDate(record.scrapedAt)}</strong>
        </div>
      </div>

      {record.source === "sample" && (
        <p className="notice">
          The live page could not be fetched, so sample data is shown instead.
        </p>
      )}

      <div className="tabs" role="tablist">
        {tabs.map((t) => (
          <button
            key={t.key}
            role="tab"
            aria-selected={tab === t.key}
            className={"tab" + (tab === t.key ? " active" : "")}
            onClick={() => setTab(t.key)}
          >
            {t.label} ({t.count})
          </button>
        ))}
      </div>

      <div className="card table-card pad">
        {tab === "headings" && (
          <Table
            head={["Tag", "Heading Text"]}
            empty="No headings were found on this page."
            rows={record.headings.map((h) => [
              <span className="tag">{h.tag}</span>,
              h.text,
            ])}
            narrowFirst
          />
        )}
        {tab === "links" && (
          <Table
            head={["#", "Link Text", "URL"]}
            empty="No links were found on this page."
            rows={record.links.map((l, i) => [
              i + 1,
              l.text,
              <a href={l.url} target="_blank" rel="noopener noreferrer" className="site-link">
                {l.url}
              </a>,
            ])}
            narrowFirst
          />
        )}
        {tab === "products" && (
          products.length === 0 ? (
            <div className="empty">
              <p>This saved result has no products. Scrape the URL again to check for current product listings.</p>
              <button type="button" className="btn btn-primary" onClick={scrapeAgain} disabled={scrapingAgain}>
                {scrapingAgain ? "Scraping again…" : "Scrape again"}
              </button>
              {scrapeError && <p className="error" role="alert">{scrapeError}</p>}
            </div>
          ) : (
            <>
              <div className="products-bar">
                <span className="products-note">
                  {record.productsSample
                    ? "Sample catalog for this site \u2013 prices are illustrative."
                    : `${products.length} product${products.length === 1 ? "" : "s"} found`}
                </span>
                <label className="sort">
                  Sort by
                  <select value={sort} onChange={(e) => setSort(e.target.value)}>
                    <option value="default">Default</option>
                    <option value="low">Price: Low to High</option>
                    <option value="high">Price: High to Low</option>
                    <option value="name">Name: A to Z</option>
                    {products.some((product) => product.category) && (
                      <option value="category">Category: A to Z</option>
                    )}
                  </select>
                </label>
              </div>
              {record.productCategories?.length > 0 && (
                <p className="products-note">
                  From public store listings for {record.productCategories.join(", ")}.
                </p>
              )}
              <div className="product-grid">
                {sortedProducts.map((p, i) => (
                  <article className="product-card" key={p.name + i}>
                    <div className="product-top">
                      {p.category ? <span className="cat">{p.category}</span> : <span />}
                      {p.rating ? <span className="rating">&#9733; {p.rating}</span> : null}
                    </div>
                    <h3 className="product-name">{p.name}</h3>
                    <p className="product-price">{p.price || "Price not listed"}</p>
                  </article>
                ))}
              </div>
            </>
          )
        )}
      </div>
    </section>
  );
}

function Table({ head, rows, empty, narrowFirst }) {
  if (rows.length === 0) return <p className="empty">{empty}</p>;
  return (
    <div className="table-scroll">
      <table className={"data" + (narrowFirst ? " narrow-first" : "")}>
        <thead>
          <tr>{head.map((h) => <th key={h}>{h}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((cells, i) => (
            <tr key={i}>
              {cells.map((c, j) => <td key={j}>{c}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
