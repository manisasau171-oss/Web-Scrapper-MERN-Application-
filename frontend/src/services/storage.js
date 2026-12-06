// Data access layer: browser localStorage acts as the database (no backend).
const KEY = "web_scraper_history_v2";

const read = () => {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || [];
  } catch {
    return [];
  }
};

const write = (records) => localStorage.setItem(KEY, JSON.stringify(records));

export const getAllRecords = () =>
  read().sort((a, b) => new Date(b.scrapedAt) - new Date(a.scrapedAt));

export const getRecordById = (id) =>
  read().find((record) => record.id === id) || null;

export const saveRecord = (data) => {
  const record = {
    id: crypto.randomUUID(),
    scrapedAt: new Date().toISOString(),
    ...data,
  };
  write([record, ...read()]);
  return record;
};

export const deleteRecord = (id) =>
  write(read().filter((record) => record.id !== id));
