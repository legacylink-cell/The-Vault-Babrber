#!/usr/bin/env node
/** Sitemap is generated from the same route list used for pre-rendering. */
const fs = require("fs");
const path = require("path");
const { SITE_URL, ROUTES } = require("./routes");

const today = new Date().toISOString().slice(0, 10);
const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${ROUTES.map(
  ({ path: route, changefreq, priority }) => `  <url>
    <loc>${SITE_URL}${route === "/" ? "/" : route}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>${changefreq}</changefreq>
    <priority>${priority}</priority>
  </url>`,
).join("\n")}
</urlset>
`;

const robots = `User-agent: *
Allow: /
Disallow: /admin

Sitemap: ${SITE_URL}/sitemap.xml
`;

for (const dir of ["public", "build"]) {
  const base = path.resolve(__dirname, "..", dir);
  if (!fs.existsSync(base)) continue;
  fs.writeFileSync(path.join(base, "sitemap.xml"), xml);
  fs.writeFileSync(path.join(base, "robots.txt"), robots);
  console.log(`sitemap: ${dir}/sitemap.xml + robots.txt (${ROUTES.length} urls)`);
}
