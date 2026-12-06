// Converts an ISO date string into e.g. "11 Oct 2026, 02:01 pm".
export function formatDate(iso) {
  return new Date(iso)
    .toLocaleString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    })
    .replace(/\b(am|pm)\b/i, (m) => m.toLowerCase());
}
