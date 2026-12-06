const API_URL = (import.meta.env.VITE_API_URL || "").replace(/\/+$/, "");
export const TOKEN_KEY = "webscraper_token";
export const USER_KEY = "webscraper_user";

export async function apiRequest(path, { method = "GET", body, authenticated = false } = {}) {
  const headers = { Accept: "application/json" };
  if (body) headers["Content-Type"] = "application/json";
  if (authenticated) {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) throw new Error("Please log in first.");
    headers.Authorization = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(`${API_URL}/api${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined
    });
  } catch {
    throw new Error("Cannot reach the Web Scraper API. Check that the server is running.");
  }

  if (authenticated && response.status === 401 &&
      headers.Authorization === `Bearer ${localStorage.getItem(TOKEN_KEY)}`) {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    const returnTo = window.location.pathname + window.location.search;
    window.location.replace(`/login?returnTo=${encodeURIComponent(returnTo)}`);
  }

  const result = await response.json().catch(() => null);
  if (!response.ok || !result?.success) {
    throw new Error(result?.message || `The API request failed (HTTP ${response.status}).`);
  }
  return result;
}
