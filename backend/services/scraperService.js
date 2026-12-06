import axios from "axios";
import * as cheerio from "cheerio";
import dns from "node:dns/promises";
import ipaddr from "ipaddr.js";
import http from "node:http";
import https from "node:https";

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

const scrapeWebsite = async (inputUrl) => {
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

  const structuredProducts = [];

const extractStructuredProducts = (data) => {
  if (!data || typeof data !== "object") return;

  if (Array.isArray(data)) {
    data.forEach(extractStructuredProducts);
    return;
  }

  const types = Array.isArray(data["@type"])
    ? data["@type"]
    : [data["@type"]];

  if (types.includes("Product") && data.name) {
    const offer = Array.isArray(data.offers)
      ? data.offers[0]
      : data.offers;

    structuredProducts.push({
      name: cleanText(data.name),
      price: cleanText(
        `${offer?.priceCurrency || ""} ${
          offer?.price ?? offer?.lowPrice ?? ""
        }`
      ),
      category: cleanText(data.category),
      rating: cleanText(data.aggregateRating?.ratingValue)
    });
  }

  Object.values(data).forEach(extractStructuredProducts);
};

$('script[type="application/ld+json"]').each((index, element) => {
  try {
    const data = JSON.parse($(element).text());
    extractStructuredProducts(data);
  } catch {
    // Ignore invalid JSON-LD data.
  }
});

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

  const products = [];
const seenProducts = new Set();

for (const product of structuredProducts) {
  if (products.length >= 50) break;

  const uniqueKey = `${product.name}-${product.price}`;

  if (!product.name || seenProducts.has(uniqueKey)) {
    continue;
  }

  seenProducts.add(uniqueKey);
  products.push(product);
}

  const productElements = $(
    ' [data-product], article[class*="product"], ' +
    'li[class*="product"], div[class*="product"]'
  );

  productElements.each((index, element) => {
    if (products.length >= 50) return false;

    const product = $(element);

    const name = cleanText(
  product.find("h3 a[title]").first().attr("title") ||
  product.find('[itemprop="name"]').first().attr("content") ||
  product.find('[itemprop="name"]').first().text() ||
  product.find(
    '[class*="title"], [class*="name"], h2, h3, h4'
  ).first().text()
);

    const price = cleanText(
  product.find('[itemprop="price"]').first().attr("content") ||
  product.attr("data-price") ||
  product.find("[data-price]").first().attr("data-price") ||
  product.find(".price_color").first().text() ||
  product.find('[itemprop="price"]').first().text() ||
  product.find('[class*="price"]').first().text()
);

    const category = cleanText(
      product.attr("data-category") ||
      product.find('[class*="category"]').first().text()
    );

    const ratingElement = product.find(".star-rating").first();

const ratingMap = {
  One: "1",
  Two: "2",
  Three: "3",
  Four: "4",
  Five: "5"
};

const ratingClass = (ratingElement.attr("class") || "")
  .split(/\s+/)
  .find((value) => ratingMap[value]);

const rating = cleanText(
  product.find('[itemprop="ratingValue"]').first().attr("content") ||
  product.find('[itemprop="ratingValue"]').first().text() ||
  product.attr("data-rating") ||
  product.find("[data-rating]").first().attr("data-rating") ||
  ratingMap[ratingClass] ||
  product.find('[class*="rating"]').first().text()
);

    if (!name) return;

    const uniqueKey = `${name}-${price}`;

    if (seenProducts.has(uniqueKey)) return;

    seenProducts.add(uniqueKey);

    products.push({
      name,
      price,
      category,
      rating
    });
  });

// Detect empty or unusable scraped results
if (
  title === "Untitled Page" &&
  headings.length === 0 &&
  links.length === 0 &&
  products.length === 0
) {
  throw new ScrapeError(
    "No useful data could be extracted. The website may block automated scraping or require JavaScript."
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

export default scrapeWebsite;
