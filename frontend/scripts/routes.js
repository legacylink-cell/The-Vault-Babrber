// Single source of truth for pre-rendering AND the sitemap, so they can't drift.
const SITE_URL = (
  process.env.REACT_APP_SITE_URL || "https://thevaultbarber.co"
).replace(/\/+$/, "");

const ROUTES = [
  { path: "/", changefreq: "weekly", priority: "1.0" },
  { path: "/argyle", changefreq: "weekly", priority: "0.9" },
  { path: "/lantana", changefreq: "weekly", priority: "0.9" },
  { path: "/book", changefreq: "weekly", priority: "0.7" },
  { path: "/careers", changefreq: "weekly", priority: "0.8" },
  { path: "/terms", changefreq: "yearly", priority: "0.3" },
  { path: "/privacy", changefreq: "yearly", priority: "0.3" },
  { path: "/cookies", changefreq: "yearly", priority: "0.3" },
];

module.exports = { SITE_URL, ROUTES };
