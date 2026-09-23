#!/usr/bin/env node
/**
 * Flip the public domain in one shot — run on the day DNS moves.
 *
 *   node frontend/scripts/set-domain.js https://thevaultbarberco.com
 *   node frontend/scripts/set-domain.js --show
 *
 * Rewrites: frontend/.env (REACT_APP_SITE_URL), public/index.html canonical +
 * og/twitter + both HairSalon schema blocks, public/sitemap.xml, public/robots.txt.
 * Everything in src/ reads SITE_URL from the env var, so nothing else to touch.
 */
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const ENV = path.join(ROOT, ".env");
const TARGETS = [
  path.join(ROOT, "public", "index.html"),
  path.join(ROOT, "public", "sitemap.xml"),
  path.join(ROOT, "public", "robots.txt"),
];
const ENV_KEY = "REACT_APP_SITE_URL";
// Booking links live on the GoHighLevel funnel host and must never be rewritten.
const KEEP = "/appointmentbooking";

const currentOrigin = () => {
  const line = fs
    .readFileSync(ENV, "utf8")
    .split("\n")
    .find((l) => l.startsWith(`${ENV_KEY}=`));
  if (!line) throw new Error(`${ENV_KEY} missing from frontend/.env`);
  return line.slice(ENV_KEY.length + 1).trim().replace(/\/+$/, "");
};

const arg = process.argv[2];

if (!arg || arg === "--show") {
  console.log(`current public origin: ${currentOrigin()}`);
  process.exit(0);
}

let next;
try {
  next = new URL(arg).origin;
} catch {
  console.error(`Not a valid URL: ${arg}`);
  process.exit(1);
}

const prev = currentOrigin();
if (prev === next) {
  console.log(`Already set to ${next}. Nothing to do.`);
  process.exit(0);
}

const env = fs
  .readFileSync(ENV, "utf8")
  .replace(new RegExp(`^${ENV_KEY}=.*$`, "m"), `${ENV_KEY}=${next}`);
fs.writeFileSync(ENV, env);
console.log(`.env ${ENV_KEY} -> ${next}`);

const pattern = new RegExp(
  `${prev.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?!${KEEP})`,
  "g",
);

for (const file of TARGETS) {
  const before = fs.readFileSync(file, "utf8");
  const hits = (before.match(pattern) || []).length;
  if (hits) fs.writeFileSync(file, before.replace(pattern, next));
  console.log(`${path.relative(ROOT, file)}: ${hits} replaced`);
}

console.log(`
Done. Next:
  1. sudo supervisorctl restart frontend   (picks up the new env var)
  2. Redeploy so the built bundle ships the new canonicals
  3. Google Search Console: add ${next}, submit ${next}/sitemap.xml,
     and file a Change of Address from the old property
  4. Update the GoHighLevel booking URLs in src/data/site.js once the
     new booking subdomain is live`);
