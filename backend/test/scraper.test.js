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

test("extracts Amazon listings and skips crossed-out prices and navigation links", () => {
  const page = extractPage(load(`
    <div data-component-type="s-search-result" data-asin="B012345678">
      <h2><a href="/Headphones/dp/B012345678?ref=search">Wireless headphones</a></h2>
      <span class="a-price a-text-price"><span class="a-offscreen">₹1,599</span></span>
      <span class="a-price"><span class="a-offscreen">₹599</span></span>
      <span class="a-icon-alt">4.2 out of 5 stars</span>
      <a href="/Headphones/dp/B012345678?ref=rating">(1K)</a>
    </div>
    <a href="/s?k=electronics">Browse electronics</a>
  `), "https://www.amazon.in/s?k=headphones");
  assert.deepEqual(page.products, [
    { name: "Wireless headphones", price: "₹599", category: "", rating: "4.2" }
  ]);
});

test("combines Flipkart product links with card prices and preserves unpriced entries", () => {
  const page = extractPage(load(`
    <div data-id="HEADPHONES">
      <a href="/headphones/p/itm123?pid=HEADPHONES" title="Studio headphones">Studio...</a>
      <a href="/headphones/p/itm123?pid=HEADPHONES&amp;ref=price">
        <div class="hZ3P6w">₹699</div><div>₹2,999</div>
      </a>
      <div class="XQDdHH">4.1</div>
    </div>
    <a href="/case/p/itm456?pid=CASE">Earbud case</a>
    <a href="/headphones/pr?sid=0pm">All headphones</a>
  `), "https://www.flipkart.com/search?q=headphones");
  assert.deepEqual(page.products, [
    { name: "Studio headphones", price: "₹699", category: "", rating: "4.1" },
    { name: "Earbud case", price: "", category: "", rating: "" }
  ]);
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
