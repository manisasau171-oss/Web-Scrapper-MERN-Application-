const productLimit = 50;
const stars = { One: "1", Two: "2", Three: "3", Four: "4", Five: "5" };
const productType = /(?:^|\/)Product$/;
const amazonPath = /\/(?:dp|gp\/product)\/([a-z0-9]{10})(?:\/|$)/i;
const flipkartPath = /\/p\/(itm[a-z0-9]+)(?:\/|$)/i;
const rupeePrice = /\u20b9\s*\d[\d,]*(?:\.\d{1,2})?/;

const text = (value) => String(value ?? "").replace(/\s+/g, " ").trim().slice(0, 1000);
const field = (element) => text(element.attr("content") || element.text());

function structuredProducts($, add) {
  $('script[type="application/ld+json"]').each((_, element) => {
    let root;
    try {
      root = JSON.parse($(element).text());
    } catch {
      return;
    }

    const pending = [root];
    while (pending.length) {
      const entry = pending.pop();
      if (!entry || typeof entry !== "object") continue;
      if ([entry["@type"]].flat().some((type) => typeof type === "string" && productType.test(type))) {
        const offer = [entry.offers].flat().find((item) => item?.price != null || item?.lowPrice != null);
        add({
          name: entry.name,
          price: offer ? `${offer.priceCurrency || ""} ${offer.price ?? offer.lowPrice}` : "",
          category: typeof entry.category === "string" ? entry.category : entry.category?.name,
          rating: entry.aggregateRating?.ratingValue
        });
      }
      for (const child of Object.values(entry).reverse()) {
        if (child && typeof child === "object") pending.push(child);
      }
    }
  });
}

function marketplaceProducts($, page, add, marketplace) {
  const amazon = marketplace === "amazon";
  const entries = new Map();
  const path = amazon ? amazonPath : flipkartPath;

  if (path.test(page.pathname)) {
    const name = amazon ? $("#productTitle").first().text()
      : $("h1 .VU-ZEz, h1 .B_NuCI, h1").first().text();
    const price = amazon
      ? field($("#corePrice_feature_div .a-price:not(.a-text-price) .a-offscreen, #corePriceDisplay_desktop_feature_div .a-price:not(.a-text-price) .a-offscreen").first())
      : text($(".Nx9bqj, ._30jeq3").first().text()).match(rupeePrice)?.[0];
    add({ name, price });
  }

  const links = amazon ? 'a[href*="/dp/"], a[href*="/gp/product/"]' : 'a[href*="/p/itm"]';
  $(links).each((_, element) => {
    const link = $(element);
    const href = link.attr("href");

    let target;
    try {
      target = new URL(href, page);
    } catch {
      return;
    }
    if (target.host !== page.host || !["https:", "http:"].includes(target.protocol)) return;
    const id = target.pathname.match(path)?.[1].toLowerCase();
    if (!id) return;

    const card = amazon
      ? link.closest('[data-component-type="s-search-result"], .a-carousel-card')
      : link.closest('[data-id], .RGLWAk');
    const productCard = amazon && !card.length ? link.closest('[data-asin]:not([data-asin=""])') : card;
    const heading = amazon ? card.find("h2").first().text()
      : link.find(".KzDlHZ, .wjcEIp, .syl9yP").first().text();
    const imageName = link.find("img[alt]").first().attr("alt");
    const linkText = link.children().length ? "" : link.text();
    const name = text(heading || link.attr("title") ||
      (imageName && !/^(image|product image)$/i.test(imageName) ? imageName : linkText));
    const validName = name.length > 2 && /\p{L}/u.test(name) &&
      !/^(?:image|product image|see details|view product|shop now|sponsored|see all|learn more)$/i.test(name) &&
      !/^(?:\(?[\d,.]+[km]?\)?|(?:[\d.]+\s*%\s*off))$/i.test(name) && !rupeePrice.test(name);
    const price = amazon
      ? field(productCard.find(".a-price:not(.a-text-price) .a-offscreen").first())
      : (text(card.find(".Nx9bqj, .hZ3P6w, ._30jeq3").first().text() || link.text()).match(rupeePrice)?.[0] || "");
    const rating = amazon
      ? productCard.find(".a-icon-alt").first().text().match(/\d+(?:\.\d+)?(?= out of 5)/)?.[0]
      : card.find(".XQDdHH, .MKiFS6, ._3LWZlK").first().text().match(/^[0-5](?:\.\d+)?/)?.[0];
    const entry = entries.get(id) || {};
    entries.set(id, {
      name: entry.name || (validName ? name : ""),
      price: entry.price || price,
      rating: entry.rating || rating
    });
  });

  for (const entry of entries.values()) add(entry);
}

export function extractProducts($, url) {
  const products = new Map();
  function add({ name, price, category, rating }) {
    const cleanName = text(name);
    if (!cleanName) return;
    const key = cleanName.toLowerCase();
    const previous = products.get(key);
    if (!previous && products.size >= productLimit) return;
    products.set(key, {
      name: previous?.name || cleanName,
      price: previous?.price || text(price),
      category: previous?.category || text(category),
      rating: previous?.rating || text(rating)
    });
  }

  structuredProducts($, add);
  if ($('meta[property="og:type"]').attr("content") === "product") {
    const amount = $('meta[property="product:price:amount"]').attr("content");
    const currency = $('meta[property="product:price:currency"]').attr("content");
    add({
      name: $('meta[property="og:title"]').attr("content"),
      price: amount ? `${currency || ""} ${amount}` : ""
    });
  }
  const page = new URL(url);
  if (/(^|\.)amazon\.(in|com|co\.uk|ca|de|fr|it|es|com\.au|co\.jp)$/.test(page.hostname)) {
    marketplaceProducts($, page, add, "amazon");
  } else if (/(^|\.)flipkart\.com$/.test(page.hostname)) {
    marketplaceProducts($, page, add, "flipkart");
  }

  $('[itemscope][itemtype$="/Product"], [data-product], [data-product-id], article[class*="product"], li[class*="product"], div[class*="product"]').each((_, element) => {
    const card = $(element);
    const prop = (name) => field(card.find(`[itemprop~="${name}"]`).first());
    const ratingClass = (card.find(".star-rating").first().attr("class") || "").split(/\s+/);
    const price = prop("price") || card.attr("data-price") ||
      card.find("[data-price]").first().attr("data-price") ||
      card.find(".price_color").first().text() || card.find('[class*="price"]').first().text();
    // Broad class matches also pick up category and promotional containers.
    if (!price && !card.is('[itemscope], [data-product], [data-product-id]')) return;
    add({
      name: prop("name") || card.find("h3 a[title]").first().attr("title") ||
        card.find('[class*="title"], [class*="name"], h2, h3, h4').first().text(),
      price: prop("priceCurrency") && price ? `${prop("priceCurrency")} ${price}` : price,
      category: prop("category") || card.attr("data-category") || card.find('[class*="category"]').first().text(),
      rating: prop("ratingValue") || card.attr("data-rating") || card.find("[data-rating]").first().attr("data-rating") ||
        stars[ratingClass.find((name) => Object.hasOwn(stars, name))] || card.find('[class*="rating"]').first().text()
    });
  });
  return [...products.values()];
}
