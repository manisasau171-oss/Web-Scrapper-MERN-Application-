import { apiRequest } from "./api.js";

export async function scrapeWebsite(url) {
  const result = await apiRequest("/scraper/scrape", {
    method: "POST",
    body: { url },
    authenticated: true
  });
  return result.data;
}

export function getScrapingHistory(page = 1, limit = 10) {
  return apiRequest(`/scraper/history?page=${page}&limit=${limit}`, { authenticated: true });
}

export function deleteScrapingRecord(id) {
  return apiRequest(`/scraper/${encodeURIComponent(id)}`, {
    method: "DELETE",
    authenticated: true
  });
}

export async function getScrapedDataById(id) {
  const result = await apiRequest(`/scraper/${encodeURIComponent(id)}`, { authenticated: true });
  return result.data;
}
