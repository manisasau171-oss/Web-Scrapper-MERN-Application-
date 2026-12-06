const steps = [
  { title: "Enter a URL", text: "Sign in, then enter a public HTTP or HTTPS address on the Home page." },
  { title: "Scrape the website", text: "Click Scrape Website and wait a moment." },
  { title: "View the results", text: "Browse headings, links and products in separate tabs." },
];

const info = [
  { title: "Website URL", text: "The address of the page you entered." },
  { title: "Page Title", text: "The title shown for the web page." },
  { title: "Date & Time", text: "When the website was scraped." },
  { title: "Headings", text: "Up to 100 H1 through H6 headings from the page." },
  { title: "Links", text: "Up to 100 unique web links found on the page, opening in a new tab." },
  { title: "Products", text: "Product names with price, category and rating, when available." },
];

export default function Help() {
  return (
    <section className="container">
      <div className="card page-head">
        <h1>About / Help</h1>
        <p className="sub">
          Web Scraper lets you enter a website URL and view its page title,
          headings, links and products. Every result is saved in History so you
          can open it again later. Pages that block automated requests or load their content only through JavaScript may return limited results.
        </p>
      </div>

      <h2 className="section-title">How it works</h2>
      <ol className="grid-3 steps-list">
        {steps.map((s, i) => (
          <li className="card help-card" key={s.title}>
            <span className="step-no">{i + 1}</span>
            <h4>{s.title}</h4>
            <p>{s.text}</p>
          </li>
        ))}
      </ol>

      <h2 className="section-title">Information available</h2>
      <div className="grid-3">
        {info.map((i) => (
          <div className="card help-card" key={i.title}>
            <h4>{i.title}</h4>
            <p>{i.text}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
