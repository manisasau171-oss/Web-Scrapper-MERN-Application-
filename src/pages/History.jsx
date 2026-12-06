import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  getScrapingHistory,
  deleteScrapingRecord
} from "../services/scraper.js";
import { formatDate } from "../utils/formatDate.js";
import ConfirmModal from "../components/ConfirmModal.jsx";

export default function History() {
  const [records, setRecords] = useState([]);
  const [pendingId, setPendingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deleting, setDeleting] = useState(false);

  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(0);
  const [revision, setRevision] = useState(0);
  const [deleteError, setDeleteError] = useState("");
  const pageSize = 10;

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    getScrapingHistory(page, pageSize)
      .then((result) => {
        if (!active) return;
        const lastPage = Math.max(1, result.pages);
        if (page > lastPage) {
          setPage(lastPage);
          return;
        }
        setRecords(result.data);
        setPages(result.pages);
        setLoading(false);
      })
      .catch((failure) => {
        if (!active) return;
        setError(failure.message);
        setLoading(false);
      });
    return () => { active = false; };
  }, [page, revision]);
  // Delete record from MongoDB
  const confirmDelete = async () => {
    if (!pendingId || deleting) return;

    try {
      setDeleting(true);
      setDeleteError("");
      await deleteScrapingRecord(pendingId);
      setPendingId(null);
      setRevision((value) => value + 1);
    } catch (err) {
      setPendingId(null);
      setDeleteError(err.message);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <section className="container">
      <div className="card page-head">
        <h1>Scraping History</h1>
        <p className="sub">
          View previously scraped websites and their data.
        </p>
      </div>

      <div className="card table-card">

        {loading ? (
          <p className="empty">Loading scraping history...</p>
        ) : error ? (
          <p className="error" role="alert">{error}</p>
        ) : records.length === 0 ? (
          <p className="empty">
            No records yet. <Link to="/">Scrape a website</Link> to see it here.
          </p>
        ) : (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Website URL</th>
                  <th>Page Title</th>
                  <th>Scraped On</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {records.map((r, i) => (
                  <tr key={r._id}>
                    <td>{(page - 1) * pageSize + i + 1}</td>

                    <td className="url-cell">
                      <a
                        href={r.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="site-link"
                      >
                        {r.url}
                      </a>
                    </td>

                    <td className="title-cell">{r.title}</td>

                    <td className="date-cell">
                      {formatDate(r.scrapedAt)}
                    </td>

                    <td>
                      <div className="actions">
                        <Link
                          to={`/history/${r._id}`}
                          className="btn btn-primary btn-sm"
                        >
                          View
                        </Link>

                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => setPendingId(r._id)}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {deleteError && <p className="error" role="alert">{deleteError}</p>}
      {!loading && !error && pages > 1 && (
        <nav className="btn-row" aria-label="History pages">
          <button className="btn btn-grey btn-sm" disabled={page === 1}
            onClick={() => setPage(page - 1)}>Previous</button>
          <span>Page {page} of {pages}</span>
          <button className="btn btn-grey btn-sm" disabled={page === pages}
            onClick={() => setPage(page + 1)}>Next</button>
        </nav>
      )}

      <ConfirmModal
        open={pendingId !== null}
        onCancel={() => { if (!deleting) setPendingId(null); }}
        busy={deleting}
        onConfirm={confirmDelete}
      />
    </section>
  );
}
