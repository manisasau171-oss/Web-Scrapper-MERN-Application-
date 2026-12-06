import axios from "axios";
import * as cheerio from "cheerio";
import dns from "node:dns/promises";
import ipaddr from "ipaddr.js";
import http from "node:http";
import https from "node:https";
import { extractProducts } from "./productExtractor.js";

const cleanText = (value) =>
  String(value ?? "").replace(/\s+/g, " ").trim().slice(0, 1000);

export class ScrapeError extends Error {
  constructor(message, status = 502) {
    super(message);
    this.status = status;
  }
}
const secureLookup = (hostname, options, callback) => {
  dns.lookup(hostname, { ...options, all: true })
    .then((addresses) => {
      if (
        !addresses.length ||
        addresses.some(
          (item) =>
            ipaddr.process(item.address).range() !== "unicast"
        )
      ) {
        throw new Error(
          "Private or restricted addresses are not allowed."
        );
      }

      if (options.all) {
        callback(null, addresses);
      } else {
        callback(
          null,
          addresses[0].address,
          addresses[0].family
        );
      }
    })
    .catch((error) => callback(error));
};

const httpAgent = new http.Agent({
  lookup: secureLookup
});

const httpsAgent = new https.Agent({
  lookup: secureLookup
});

const validatePublicUrl = async (inputUrl) => {
  let parsedUrl;

  try {
    parsedUrl = new URL(inputUrl);
  } catch {
    throw new ScrapeError("Please enter a complete website URL.", 400);
  }

  if (!["http:", "https:"].includes(parsedUrl.protocol) || parsedUrl.port) {
    throw new ScrapeError("Use an HTTP or HTTPS website URL on its default port.", 400);
  }

  if (parsedUrl.username || parsedUrl.password) {
    throw new ScrapeError("URLs containing login credentials are not allowed.", 400);
  }

  const hostname = parsedUrl.hostname.toLowerCase().replace(/^\[|\]$/g, "").replace(/\.$/, "");

  if (
    hostname === "localhost" ||
    hostname.endsWith(".localhost") ||
    hostname.endsWith(".local")
  ) {
    throw new ScrapeError("Local and private website addresses are not allowed.", 400);
  }

  let addresses;

  try {
    addresses = await dns.lookup(hostname, { all: true });
  } catch {
    throw new ScrapeError("Could not resolve the website address.");
  }

  if (!addresses.length) {
    throw new Error("The website address could not be found.");
  }

  for (const item of addresses) {
    try {
      const address = ipaddr.process(item.address);

      if (address.range() !== "unicast") {
        throw new Error("Private or restricted addresses are not allowed.");
      }
    } catch {
      throw new ScrapeError("Private or restricted addresses are not allowed.", 400);
    }
  }

  parsedUrl.hash = "";
  if (parsedUrl.href.length > 2048) throw new ScrapeError("The website URL is too long.", 400);
  return parsedUrl.toString();
};

const scrapePage = async (inputUrl) => {
  const url = await validatePublicUrl(inputUrl);

  let response;

  try {
    response = await axios.get(url, {
      httpAgent,
      httpsAgent,
      proxy: false,
      timeout: 15000,
      signal: AbortSignal.timeout(15000),
      maxContentLength: 5 * 1024 * 1024,
      maxBodyLength: 5 * 1024 * 1024,
      maxRedirects: 0,
      responseType: "arraybuffer",
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; WebScraperProject/1.0)",
        Accept: "text/html,application/xhtml+xml"
      }
    });
  } catch (error) {
    if (error.response?.status >= 300 && error.response?.status < 400) {
      throw new ScrapeError(
        "This website redirected the request. Try its final HTTPS URL."
      );
    }

    if (["ECONNABORTED", "ERR_CANCELED"].includes(error.code)) {
      throw new ScrapeError("The website took too long to respond.");
    }

    throw new ScrapeError(
      error.response
        ? `Website returned status ${error.response.status}.`
        : "Unable to access this website."
    );
  }

  const contentType = response.headers["content-type"] || "";

  if (!contentType.includes("text/html") &&
      !contentType.includes("application/xhtml+xml")) {
    throw new ScrapeError("The supplied URL does not return an HTML webpage.");
  }

  return extractPage(cheerio.loadBuffer(response.data), url);
};

export function extractPage($, url) {

  const products = extractProducts($, url);

  // Remove elements that usually do not contain useful page content.
  $("script, style, noscript, iframe, svg").remove();

  const title = cleanText($("title").first().text()) || "Untitled Page";

  const headings = [];

  $("h1, h2, h3, h4, h5, h6").each((index, element) => {
    if (headings.length >= 100) return false;

    const text = cleanText($(element).text());

    if (text) {
      headings.push({
        tag: element.tagName.toLowerCase(),
        text
      });
    }
  });

  const links = [];
  const seenLinks = new Set();

  $("a[href]").each((index, element) => {
    if (links.length >= 100) return false;

    const text = cleanText($(element).text());
    const href = $(element).attr("href");

    if (!href) return;

    try {
      const target = new URL(href, url);
      const absoluteUrl = target.href;

      if (
        !["http:", "https:"].includes(target.protocol) ||
        target.username || target.password ||
        absoluteUrl.length > 2048 ||
        seenLinks.has(absoluteUrl)
      ) {
        return;
      }

      seenLinks.add(absoluteUrl);

      links.push({
        text: text || "No link text",
        url: absoluteUrl
      });
    } catch {
      // Ignore invalid links.
    }
  });

  if (title === "Untitled Page" && !headings.length && !links.length && !products.length) {
    throw new ScrapeError(
      "No page data was returned. Try a public product listing or a product detail URL."
    );
  }

  return {
    url,
    title,
    headings,
    links,
    products,
    scrapedAt: new Date()
  };
}

const storefronts = {
  "amazon.in": { name: "Amazon India", listing: "https://www.amazon.in/s?k=" },
  "flipkart.com": { name: "Flipkart", listing: "https://www.flipkart.com/search?q=" }
};
const categories = [
  { name: "Headphones", query: "headphones" },
  { name: "Books", query: "books" },
  { name: "Backpacks", query: "backpacks" }
];

export default async function scrapeWebsite(inputUrl) {
  const page = URL.parse(inputUrl);
  const host = page?.hostname.replace(/^www\./, "");
  if (page?.pathname !== "/" || page.search || !Object.hasOwn(storefronts, host)) {
    return scrapePage(inputUrl);
  }

  const url = await validatePublicUrl(inputUrl);
  const store = storefronts[host];
  const [homepage, ...listings] = await Promise.allSettled([
    scrapePage(url),
    ...categories.map(({ query }) => scrapePage(store.listing + encodeURIComponent(query)))
  ]);
  const products = new Map();
  const productCategories = [];
  for (const [index, listing] of listings.entries()) {
    if (listing.status !== "fulfilled") continue;
    const category = categories[index].name;
    // Prefer products with an actual price when choosing the category sample.
    const items = listing.value.products;
    const selected = [...items.filter((item) => item.price), ...items.filter((item) => !item.price)];
    let added = 0;
    for (const item of selected) {
      const key = item.name.toLowerCase();
      if (products.has(key)) continue;
      products.set(key, { ...item, category });
      added += 1;
      if (added === 10) break;
    }
    if (added) productCategories.push(category);
  }

  if (!products.size) {
    if (homepage.status === "fulfilled") return homepage.value;
    throw homepage.reason;
  }

  return {
    ...(homepage.status === "fulfilled" ? homepage.value : {
      url, title: store.name, headings: [], links: [], scrapedAt: new Date()
    }),
    products: [...products.values()],
    productCategories
  };
}
