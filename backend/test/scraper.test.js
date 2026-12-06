import assert from "node:assert/strict";
import { test } from "node:test";
import { load } from "cheerio";
import ScrapedData from "../models/ScrapedData.js";
import User from "../models/User.js";
import scrapeWebsite, { extractPage } from "../services/scraperService.js";

test("extracts metadata, headings, web links and product details", () => {
  const page = extractPage(load(`
    <title> Demo shop </title>
    <h1>Featured books</h1>
    <a href="/catalogue">Browse</a>
    <a href="/catalogue">Duplicate</a>
    <a href="mailto:sales@example.com">Email</a>
    <script type="application/ld+json">
      {"@graph":[{"@type":"Product","name":"Structured book","category":"Fiction",
      "offers":{"priceCurrency":"GBP","price":12.5},"aggregateRating":{"ratingValue":4}}]}
    </script>
    <article class="product_pod">
      <h3><a title="Complete book title" href="/book">Short title</a></h3>
      <p class="price_color">&pound;9.50</p><p class="star-rating Three"></p>
    </article>
  `), "https://example.com/shop");

  assert.equal(page.title, "Demo shop");
  assert.deepEqual(page.headings[0], { tag: "h1", text: "Featured books" });
  assert.deepEqual(page.links, [
    { text: "Browse", url: "https://example.com/catalogue" },
    { text: "Short title", url: "https://example.com/book" }
  ]);
  assert.deepEqual(page.products, [
    { name: "Structured book", price: "GBP 12.5", category: "Fiction", rating: "4" },
    { name: "Complete book title", price: "£9.50", category: "", rating: "3" }
  ]);
});

test("rejects unsupported and private scrape destinations", async () => {
  for (const url of ["file:///example", "http://127.0.0.1", "http://[::1]", "https://localhost"]) {
    await assert.rejects(scrapeWebsite(url), { status: 400 });
  }
});

test("validates user and scrape records before storage", async () => {
  const user = new User({ name: "  ", email: "invalid", password: "short" });
  await assert.rejects(user.validate(), (error) => {
    assert.deepEqual(Object.keys(error.errors).sort(), ["email", "name", "password"]);
    return true;
  });
  const data = new ScrapedData({ url: "invalid" });
  await assert.rejects(data.validate(), (error) => {
    assert.deepEqual(Object.keys(error.errors).sort(), ["url", "user"]);
    return true;
  });
});
