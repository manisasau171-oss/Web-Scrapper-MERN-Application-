import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import dotenv from "dotenv";
import mongoose from "mongoose";
import { fileURLToPath } from "node:url";
import { createApp } from "../app.js";
import connectDB from "../config/db.js";
import User from "../models/User.js";
import ScrapedData from "../models/ScrapedData.js";

dotenv.config({ path: fileURLToPath(new URL("../.env", import.meta.url)) });
assert.ok(process.env.JWT_SECRET, "Set JWT_SECRET for the test.");

const testId = randomUUID();
const password = randomUUID();
const emails = [`demo-${testId}@example.com`, `other-${testId}@example.com`];
let server;

try {
  await connectDB();
  server = createApp().listen(0, "127.0.0.1");
  await once(server, "listening");
  const base = `http://127.0.0.1:${server.address().port}`;

  const request = async (path, expected, { body, token, method = "GET" } = {}) => {
    const response = await fetch(base + path, {
      method,
      headers: {
        ...(token && { Authorization: `Bearer ${token}` }),
        ...(body && { "Content-Type": "application/json" })
      },
      body: body && JSON.stringify(body)
    });
    const json = await response.json();
    assert.equal(response.status, expected, `${method} ${path}: ${json.message}`);
    return json;
  };

  await request("/api/health", 200);
  await request("/api/scraper/history", 401);
  const register = (email) => request("/api/auth/register", 201, {
    method: "POST",
    body: { name: "Smoke Test", email, password }
  });
  const original = await register(emails[0]);
  const other = await register(emails[1]);
  const { token } = await request("/api/auth/login", 200, {
    method: "POST",
    body: { email: emails[0], password }
  });

  const storedUser = await User.findById(original.user.id).select("+password");
  assert.notEqual(storedUser.password, password);
  const { data } = await request("/api/scraper/scrape", 201, {
    method: "POST", token,
    body: { url: process.env.SMOKE_URL || "https://books.toscrape.com/" }
  });
  assert.ok(data.title);
  assert.ok(data.headings.length && data.links.length);
  if (!process.env.SMOKE_URL) assert.ok(data.products.length);
  assert.equal(ScrapedData.collection.collectionName, "scraped_data");
  assert.ok(await ScrapedData.exists({ _id: data._id, user: original.user.id }));

  const history = await request("/api/scraper/history?page=1&limit=1", 200, { token });
  assert.equal(history.total, 1);
  assert.equal(history.data[0]._id, data._id);
  assert.equal((await request("/api/scraper/history", 200, { token: other.token })).total, 0);

  const path = `/api/scraper/${data._id}`;
  const details = await request(path, 200, { token });
  assert.deepEqual(details.data.products, data.products);
  await request(path, 404, { token: other.token });
  await request(path, 404, { token: other.token, method: "DELETE" });
  await request(path, 200, { token, method: "DELETE" });
  await request(path, 404, { token });
  assert.equal(await ScrapedData.exists({ _id: data._id }), null);

  const frontend = await fetch(base + "/history");
  assert.equal(frontend.status, 200, "Build the React frontend before running this test.");
  assert.match(await frontend.text(), /<div id="root"><\/div>/);
  console.log("Passed registration, login, live scraping, MongoDB insert/read/delete, account isolation and React route serving.");
} finally {
  try {
    if (mongoose.connection.readyState === 1) {
      const testUsers = await User.find({ email: { $in: emails } }).select("_id").lean();
      await ScrapedData.deleteMany({ user: { $in: testUsers.map((user) => user._id) } });
      await User.deleteMany({ email: { $in: emails } });
    }
  } finally {
    if (server) await new Promise((resolve) => server.close(resolve));
    await mongoose.disconnect();
  }
}
