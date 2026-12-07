import { Router } from "express";
import { PODCAST_COVER_B64 } from "../assets/podcastCoverAsset.js";

// MALAC podcast RSS feed (GET /podcast.xml) + its cover art
// (GET /podcast-cover.jpg).
//
// The show "Online Shopping in Pakistan with MALAC" is produced as
// audio episodes hosted on Muse's podcast media URLs; this feed is
// the store-owned RSS that podcast directories (Spotify, Apple)
// actually require: it carries the itunes author + owner email
// fields that Muse's own generated feed omits (Spotify for Creators
// rejected that feed on 2026-12-01 for exactly those two fields).
// Mounted OUTSIDE the /api database-readiness gate in app.js (same
// as the sitemap and the Merchant feed): directory fetchers must
// always get a 200, and this handler never touches the DB.
// New episodes are added to EPISODES below when they are published.
const SITE_URL = "https://www.malac.pp.ua";
const FEED_URL = `${SITE_URL}/podcast.xml`;
const COVER_URL = `${SITE_URL}/podcast-cover.jpg`;

const SHOW = {
  title: "Online Shopping in Pakistan with MALAC",
  author: "Muhammad Abdullah",
  ownerName: "Muhammad Abdullah",
  ownerEmail: "developersbiuro@gmail.com",
  description:
    "Practical guides to shopping online in Pakistan: trusted stores, cash on delivery, fashion, watches, eyewear, bags and mobile accessories. From MALAC (M.A Luxury Apparel Collection), Faisalabad — malac.pp.ua",
  language: "en",
  category: "Business",
  subCategory: "Marketing",
};

const EPISODES = [
  {
    title: "How to Choose a Watch Online in Pakistan",
    description:
      "How to choose a watch online in Pakistan: start with who wears it, then chain or leather strap, then dial size — with MALAC picks for men, women and couples at every budget, from the Rs 1,050 digital gold crystal watch to the Rs 24,999 MALAC Signature watch, plus the bundle maths that crosses the free-delivery threshold and the delivery-note warning for the two watches with no promised delivery time. Featuring MALAC (M.A Luxury Apparel Collection), Faisalabad — malac.pp.ua",
    audioUrl:
      "https://muse.ai/podcasts/media/1460519560458552/6c4598a3-a7f9-4f2f-b37d-50e89ec91134/ep-96461fe4-d16e-4122-921f-db8a38df5914.mp3",
    audioBytes: 3482622,
    duration: "7:12",
    pubDate: "Mon, 07 Dec 2026 08:56:00 GMT",
    guid: "malac-podcast-ep6-2026-12-07",
    episode: 6,
  },
  {
    title: "Best Buys Under Rs 2,000 in Pakistan",
    description:
      "MALAC's best products under Rs 2,000, one strong pick per category: a 3-in-1 fast charging cable and metal phone holder for the desk, budget TWS earbuds with a step-up option, leather winter gloves and a pashmina shawl, watches that look expensive, and everyday carry — plus the bundle maths that crosses the free-delivery threshold and the delivery-note warning for imported items. Featuring MALAC (M.A Luxury Apparel Collection), Faisalabad — malac.pp.ua",
    audioUrl:
      "https://muse.ai/podcasts/media/1460519560458552/6c4598a3-a7f9-4f2f-b37d-50e89ec91134/ep-a5ebb87e-7b02-4dea-b546-5829415a5c96.mp3",
    audioBytes: 2873982,
    duration: "5:56",
    pubDate: "Sun, 06 Dec 2026 09:47:00 GMT",
    guid: "malac-podcast-ep5-2026-12-06",
    episode: 5,
  },
  {
    title: "5 Online Shopping Mistakes Pakistanis Make",
    description:
      "The five mistakes almost everyone in Pakistan makes when shopping online — buying on price alone, ignoring the delivery note, ordering the wrong size, paying delivery on small orders instead of bundling past Rs 3,000, and forgetting WELCOME10 and the seven-day returns window — each with a real MALAC example and a live price. Featuring MALAC (M.A Luxury Apparel Collection), Faisalabad — malac.pp.ua",
    audioUrl:
      "https://muse.ai/podcasts/media/1460519560458552/6c4598a3-a7f9-4f2f-b37d-50e89ec91134/ep-1116c875-e83e-4d9b-b8c8-bbb19646ec64.mp3",
    audioBytes: 2724030,
    duration: "5:38",
    pubDate: "Sat, 05 Dec 2026 08:36:00 GMT",
    guid: "malac-podcast-ep4-2026-12-05",
    episode: 4,
  },
  {
    title: "Gifts That Actually Get Used",
    description:
      "A December gift guide for Pakistan: gifts that get used every day, organised by budget — under Rs 1,500, under Rs 3,000 and under Rs 5,000 — with live MALAC prices, a bundling tip that crosses the free-delivery threshold, and the one timing warning for imported gifts. Featuring MALAC (M.A Luxury Apparel Collection), Faisalabad — malac.pp.ua",
    audioUrl:
      "https://muse.ai/podcasts/media/1460519560458552/6c4598a3-a7f9-4f2f-b37d-50e89ec91134/ep-908f36eb-23b6-4ae4-919c-15ff11b60a84.mp3",
    audioBytes: 2818494,
    duration: "5:49",
    pubDate: "Fri, 04 Dec 2026 11:45:00 GMT",
    guid: "malac-podcast-ep3-2026-12-04",
    episode: 3,
  },
  {
    title: "Winter Shopping in Pakistan: What to Buy First This December",
    description:
      "Winter shopping in Pakistan in December, in the right order: the everyday fleece layer first, one puffer jacket for real cold second, thermals and gloves as the quiet heroes, and a pashmina shawl as an over-layer — with live MALAC prices, cash on delivery and free delivery over Rs 3,000. Featuring MALAC (M.A Luxury Apparel Collection), Faisalabad — malac.pp.ua",
    audioUrl:
      "https://muse.ai/podcasts/media/1460519560458552/6c4598a3-a7f9-4f2f-b37d-50e89ec91134/ep-7eb72c0c-9192-40f9-ba34-22670f099ddb.mp3",
    audioBytes: 2748606,
    duration: "5:41",
    pubDate: "Thu, 03 Dec 2026 08:20:00 GMT",
    guid: "malac-podcast-ep2-2026-12-03",
    episode: 2,
  },
  {
    title: "Online Shopping in Pakistan: A Smart Shopper's Guide",
    description:
      "A practical guide to shopping online in Pakistan with confidence: how to spot a trustworthy store, cash on delivery, delivery charges and free-delivery thresholds, flash sales, order tracking, and how to choose watches, sunglasses and mobile accessories. Featuring MALAC (M.A Luxury Apparel Collection), Faisalabad — malac.pp.ua",
    audioUrl:
      "https://muse.ai/podcasts/media/1460519560458552/6c4598a3-a7f9-4f2f-b37d-50e89ec91134/ep-30011d25-3ea0-4dd8-a0fa-1bdf38227c55.mp3",
    audioBytes: 2968446,
    duration: "6:08",
    pubDate: "Tue, 01 Dec 2026 15:25:00 GMT",
    guid: "malac-podcast-ep1-2026-12-01",
    episode: 1,
  },
];

const router = Router();

const esc = (s) =>
  String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

function itemXml(e) {
  return [
    `    <item>`,
    `      <title>${esc(e.title)}</title>`,
    `      <description>${esc(e.description)}</description>`,
    `      <link>${SITE_URL}/</link>`,
    `      <guid isPermaLink="false">${esc(e.guid)}</guid>`,
    `      <pubDate>${e.pubDate}</pubDate>`,
    `      <enclosure url="${esc(e.audioUrl)}" length="${e.audioBytes}" type="audio/mpeg"/>`,
    `      <itunes:title>${esc(e.title)}</itunes:title>`,
    `      <itunes:summary>${esc(e.description)}</itunes:summary>`,
    `      <itunes:duration>${e.duration}</itunes:duration>`,
    `      <itunes:episode>${e.episode}</itunes:episode>`,
    `      <itunes:explicit>false</itunes:explicit>`,
    `    </item>`,
  ].join("\n");
}

router.get("/podcast.xml", (req, res) => {
  const xml =
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<rss version="2.0" xmlns:itunes="http://www.itunes.com/dtds/podcast-1.0.dtd" xmlns:atom="http://www.w3.org/2005/Atom">\n` +
    `  <channel>\n` +
    `    <title>${esc(SHOW.title)}</title>\n` +
    `    <link>${SITE_URL}/</link>\n` +
    `    <atom:link href="${FEED_URL}" rel="self" type="application/rss+xml"/>\n` +
    `    <language>${SHOW.language}</language>\n` +
    `    <copyright>Copyright ${new Date().getFullYear()} MALAC — M.A Luxury Apparel Collection</copyright>\n` +
    `    <description>${esc(SHOW.description)}</description>\n` +
    `    <itunes:author>${esc(SHOW.author)}</itunes:author>\n` +
    `    <itunes:summary>${esc(SHOW.description)}</itunes:summary>\n` +
    `    <itunes:owner>\n` +
    `      <itunes:name>${esc(SHOW.ownerName)}</itunes:name>\n` +
    `      <itunes:email>${esc(SHOW.ownerEmail)}</itunes:email>\n` +
    `    </itunes:owner>\n` +
    `    <itunes:image href="${COVER_URL}"/>\n` +
    `    <itunes:category text="${SHOW.category}">\n` +
    `      <itunes:category text="${SHOW.subCategory}"/>\n` +
    `    </itunes:category>\n` +
    `    <itunes:explicit>false</itunes:explicit>\n` +
    EPISODES.map(itemXml).join("\n") +
    `\n  </channel>\n</rss>\n`;

  res.set({
    "Content-Type": "application/rss+xml; charset=utf-8",
    "Cache-Control": "public, max-age=3600",
  });
  res.send(xml);
});

router.get("/podcast-cover.jpg", (req, res) => {
  try {
    const buf = Buffer.from(PODCAST_COVER_B64, "base64");
    res.set({
      "Content-Type": "image/jpeg",
      "Cache-Control": "public, immutable, max-age=31536000",
    });
    res.send(buf);
  } catch {
    // A bad asset must 503 its own route only, never take the API down.
    res.status(503).send("cover unavailable");
  }
});

export default router;
