#!/usr/bin/env node
/**
 * Browser-free SEO shell generator.
 *
 * The Chrome pre-renderer gives the best fidelity, but deploy builders don't
 * always have a Chrome binary. This fills the gap: for every route that is
 * missing or thin, it writes build/<route>/index.html with route-specific
 * meta/canonical/OG/JSON-LD plus a real, readable content block inside #root
 * (React replaces it on hydration, exactly like the original static shell).
 *
 * Content is read from src/data/*.js — the same source the app renders — so it
 * cannot drift into a separate copy of the marketing text.
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const here = path.dirname(fileURLToPath(import.meta.url));
const BUILD = path.resolve(here, "..", "build");
const MIN_WORDS = 300;

const { ROUTES, SITE_URL } = await import("./routes.js").then((m) => m.default || m);
const site = await import("../src/data/site.js");
const { LEGAL_PAGES } = await import("../src/data/legal.js");
const { CAREERS: careers } = await import("../src/data/careers.js");

const {
  BRAND,
  LOCATIONS,
  LOCATION_PAGES,
  SERVICES,
  CHAPTERS,
  REVIEWS,
  CELEBS,
  BARBERS,
  barbersFor,
} = site;

const esc = (s = "") =>
  String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const words = (html) =>
  html
    .replace(/<(script|style)[\s\S]*?<\/\1>/g, " ")
    .replace(/<[^>]+>/g, " ")
    .split(/\s+/)
    .filter(Boolean).length;

const serviceList = () => `
      <h2>Our services &amp; prices</h2>
      <ul>
${SERVICES.map(
  (s) =>
    `        <li><strong>${esc(s.name)}</strong> — ${esc(s.price)}, ${esc(
      s.time,
    )}. ${esc(s.desc)}</li>`,
).join("\n")}
      </ul>`;

const shopList = () => `
      <h2>Two shops in Denton County</h2>
${LOCATIONS.map(
  (l) => `      <section>
        <h3>The Vault Barber Co. · ${esc(l.label)}</h3>
        <p>${esc(l.address)} · <a href="tel:${esc(l.tel)}">${esc(
          l.phone,
        )}</a> · open every day 8AM to 7PM. ${esc(l.note)}. Serving ${esc(
          l.serves,
        )}.</p>
      </section>`,
).join("\n")}`;

const barberList = (locationId) => {
  const roster = locationId ? barbersFor(locationId) : BARBERS;
  return `
      <h2>Meet the barbers</h2>
      <ul>
${roster
  .map(
    (b) =>
      `        <li><strong>${esc(b.name)}</strong> — ${esc(b.tagline)}. ${esc(
        b.bio,
      )}</li>`,
  )
  .join("\n")}
      </ul>`;
};

const reviewList = (n = 4) => `
      <h2>What our clients say</h2>
${REVIEWS.slice(0, n)
  .map(
    (r) =>
      `      <blockquote><p>${esc(r.quote)}</p><cite>${esc(r.name)} · ${esc(
        r.src,
      )}</cite></blockquote>`,
  )
  .join("\n")}`;

const BODIES = {
  "/": () => `
      <h1>${esc(BRAND.name)} — barber shop in Argyle &amp; Lantana, Texas</h1>
      <p>Precision fades, beard sculpting and hot towel straight razor shaves in
      Argyle and Lantana, Texas. Rated 4.9 stars from more than 403 Google
      reviews, open every day from 8AM to 7PM, walk-ins welcome at both shops.</p>
${CHAPTERS.map(
  (c) => `      <h2>${esc(c.title)}</h2>\n      <p>${esc(c.body)}</p>`,
).join("\n")}
      <p>Our chairs have hosted local celebrities and professional athletes
      including ${CELEBS.map((c) => esc(c.name)).join(", ")} — and the same
      standard applies when it is your turn.</p>
${serviceList()}
${shopList()}
${barberList()}
${reviewList()}
      <h2>Rather not call?</h2>
      <p>Leave your name, mobile number and which shop you want on our enquiry
      form and a barber from that chair will call you back to lock in a time.
      You can also book online or simply walk in — free parking out front at
      both locations.</p>`,

  "/book": () => `
      <h1>Book a chair at ${esc(BRAND.name)}</h1>
      <p>Reserve a barber in Argyle or Lantana, Texas. Pick your shop, your
      service, your barber and a real open time — our chairs run 8AM to 7PM
      every day, and your slot is held the moment you confirm.</p>
${serviceList()}
${barberList()}
${shopList()}
      <p>Prefer to talk to someone? Call the shop direct, or leave your number
      on the home page and a barber will ring you back.</p>`,

  "/argyle": () => locationBody("argyle"),
  "/lantana": () => locationBody("lantana"),

  "/careers": () => `
      <h1>${esc(careers.h1.join(" "))}</h1>
      <p>${esc(careers.intro)}</p>
      <p>${esc(careers.pay)}</p>
${careers.points
  .map((p) => `      <h2>${esc(p.title)}</h2>\n      <p>${esc(p.body)}</p>`)
  .join("\n")}
      <h2>Who we're looking for</h2>
      <ul>
${careers.looking.map((l) => `        <li>${esc(l)}</li>`).join("\n")}
      </ul>
      <h2>Apply in sixty seconds</h2>
      <p>No résumé and no cover letter — send your name, number, Instagram,
      years behind the chair, license status and availability, and the owner
      will call you. Chairs are open in both shops today.</p>
${shopList()}
${reviewList(2)}`,
};

function locationBody(id) {
  const page = LOCATION_PAGES[id];
  const loc = LOCATIONS.find((l) => l.id === page.locationId);
  return `
      <h1>${esc(page.h1.join(" "))}</h1>
      <p>${esc(page.intro)}</p>
      <h2>Finding us</h2>
      <p>${esc(loc.address)} · <a href="tel:${esc(loc.tel)}">${esc(
        loc.phone,
      )}</a> · open every day 8AM to 7PM.</p>
      <ul>
${page.landmarks.map((l) => `        <li>${esc(l)}</li>`).join("\n")}
      </ul>
      <h2>Neighborhoods we cut for</h2>
      <p>${page.neighborhoods.map(esc).join(" · ")}</p>
${serviceList()}
${barberList(page.locationId)}
${reviewList(3)}
      <h2>Questions we get asked</h2>
${page.faqs
  .map((f) => `      <h3>${esc(f.q)}</h3>\n      <p>${esc(f.a)}</p>`)
  .join("\n")}`;
}

function legalBody(slug) {
  const page = LEGAL_PAGES[slug];
  return `
      <h1>${esc(page.title)}</h1>
      <p>${esc(page.intro)}</p>
${page.sections
  .map(
    (s) =>
      `      <h2>${esc(s.h)}</h2>\n${(Array.isArray(s.p) ? s.p : [s.p])
        .map((p) => `      <p>${esc(p)}</p>`)
        .join("\n")}`,
  )
  .join("\n")}
      <h2>Contact ${esc(BRAND.name)}</h2>
${LOCATIONS.map(
  (l) =>
    `      <p>${esc(l.label)} · ${esc(l.address)} · <a href="tel:${esc(
      l.tel,
    )}">${esc(l.phone)}</a></p>`,
).join("\n")}
      <p>Both shops are open every day from 8AM to 7PM. Questions about this
      policy can be raised with any barber in the chair or over the phone.</p>`;
}

const META = {
  "/": {
    title: `${BRAND.name} | #1 Barber Shop in Argyle & Lantana, TX`,
    description:
      "Top-rated barbers in Argyle & Lantana, TX · 4.9★ from 403+ reviews. Skin fades, beard sculpting, hot towel shaves. Open daily 8AM-7PM — walk in today.",
  },
  "/book": {
    title: `Book a Chair | ${BRAND.name} · Argyle & Lantana, TX`,
    description:
      "Reserve a barber in Argyle or Lantana, TX. Pick your shop, service, barber and time. Open daily 8AM-7PM — book your chair in under a minute.",
  },
  "/careers": {
    title: `Barber Jobs in Argyle & Lantana, TX | ${BRAND.name} Is Hiring`,
    description:
      "Hiring licensed barbers in Argyle & Lantana, TX. Top-of-market pay, a book that fills itself, 4.9★ shop. Apply in 60 seconds — chairs open now.",
  },
};

const routeMeta = (route) => {
  if (META[route]) return META[route];
  const id = route.slice(1);
  if (LOCATION_PAGES[id]) {
    return {
      title: LOCATION_PAGES[id].seoTitle,
      description: LOCATION_PAGES[id].seoDescription,
    };
  }
  const legal = LEGAL_PAGES[id];
  return {
    title: `${legal.title} | ${BRAND.name} · Argyle & Lantana, TX`,
    description: `${legal.title} for ${BRAND.name}, the barber shop serving Argyle, Lantana & Bartonville, TX. Open daily 8AM-7PM.`,
  };
};

const bodyFor = (route) => {
  if (BODIES[route]) return BODIES[route]();
  return legalBody(route.slice(1));
};

const template = fs.readFileSync(path.join(BUILD, "index.html"), "utf8");

const replaceTag = (html, pattern, replacement) =>
  pattern.test(html) ? html.replace(pattern, replacement) : html;

let written = 0;
for (const { path: route } of ROUTES) {
  const out =
    route === "/"
      ? path.join(BUILD, "index.html")
      : path.join(BUILD, route, "index.html");

  if (fs.existsSync(out) && route !== "/") {
    const existing = fs.readFileSync(out, "utf8");
    if (words(existing) >= MIN_WORDS) continue;
  }
  if (route === "/" && words(template) >= MIN_WORDS) continue;

  const { title, description } = routeMeta(route);
  const canonical = `${SITE_URL}${route}`;
  let html = template;

  html = replaceTag(html, /<title>[\s\S]*?<\/title>/, `<title>${esc(title)}</title>`);
  html = replaceTag(
    html,
    /(<meta\s+name="description"\s+content=")[\s\S]*?(")/,
    `$1${esc(description)}$2`,
  );
  html = replaceTag(
    html,
    /(<link\s+rel="canonical"\s+href=")[^"]*(")/,
    `$1${canonical}$2`,
  );
  html = replaceTag(
    html,
    /(<meta\s+property="og:title"\s+content=")[\s\S]*?(")/,
    `$1${esc(title)}$2`,
  );
  html = replaceTag(
    html,
    /(<meta\s+property="og:description"\s+content=")[\s\S]*?(")/,
    `$1${esc(description)}$2`,
  );
  html = replaceTag(
    html,
    /(<meta\s+property="og:url"\s+content=")[^"]*(")/,
    `$1${canonical}$2`,
  );

  // Crawler-only payload: <noscript> keeps it in the raw HTML (what link
  // previews and non-JS crawlers read) while browsers never paint it, so the
  // branded paint shell inside #root stays untouched and there is no flash of
  // unstyled text before React mounts.
  const block = `  <noscript id="seo-shell">${bodyFor(route)}\n  </noscript>\n`;
  html = html.replace("</body>", `${block}</body>`);

  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, html);
  written += 1;
  console.log(
    `seo-shell: ${route} -> ${path.relative(BUILD, out)} (${words(html)} words)`,
  );
}

console.log(
  written
    ? `seo-shell: filled ${written} route(s) the pre-renderer did not cover`
    : "seo-shell: nothing to do, every route already pre-rendered",
);

// Hard gate: no route may ship thin.
const thin = [];
for (const { path: route } of ROUTES) {
  const file =
    route === "/"
      ? path.join(BUILD, "index.html")
      : path.join(BUILD, route, "index.html");
  const count = fs.existsSync(file) ? words(fs.readFileSync(file, "utf8")) : 0;
  console.log(`seo-check: ${route} ${count} words`);
  if (count < MIN_WORDS) thin.push(`${route} (${count})`);
}
if (thin.length) {
  console.error(`seo-check: FAILED — thin routes: ${thin.join(", ")}`);
  process.exit(1);
}
console.log(`seo-check: all ${ROUTES.length} routes ship ${MIN_WORDS}+ words`);
