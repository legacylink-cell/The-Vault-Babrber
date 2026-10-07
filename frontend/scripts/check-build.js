#!/usr/bin/env node
/** Smoke test the PRE-RENDERED build: crawler HTML + real hydration. */
const fs = require("fs");
const http = require("http");
const path = require("path");
const puppeteer = require("puppeteer-core");

const BUILD = path.resolve(__dirname, "..", "build");
const PORT = 4399;
const TYPES = {
  ".html": "text/html",
  ".js": "application/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".webp": "image/webp",
  ".jpg": "image/jpeg",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".xml": "application/xml",
  ".txt": "text/plain",
};

const server = http.createServer((req, res) => {
  const url = decodeURIComponent(req.url.split("?")[0]);
  let file = path.join(BUILD, url);
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) {
    file = path.join(file, "index.html");
  }
  if (!fs.existsSync(file)) file = path.join(BUILD, "index.html");
  fs.readFile(file, (err, body) => {
    if (err) return res.writeHead(404).end("nope");
    res.writeHead(200, {
      "Content-Type": TYPES[path.extname(file)] || "application/octet-stream",
    });
    res.end(body);
  });
});

const main = async () => {
  await new Promise((r) => server.listen(PORT, "127.0.0.1", r));
  const browser = await puppeteer.launch({
    executablePath: "/usr/bin/google-chrome",
    headless: "new",
    args: ["--no-sandbox", "--disable-dev-shm-usage"],
  });
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));

  await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: "networkidle2" });
  await new Promise((r) => setTimeout(r, 1500));

  const report = await page.evaluate(() => {
    const root = document.getElementById("root");
    const enquiry = document.querySelector("[data-testid='enquiry-section']");
    const hidden = [...document.querySelectorAll("[data-rv]")].filter(
      (el) => parseFloat(getComputedStyle(el).opacity) < 0.05,
    ).length;
    return {
      htmlClass: document.documentElement.className,
      words: root.innerText.trim().split(/\s+/).length,
      enquiryVisible: !!enquiry && enquiry.getBoundingClientRect().height > 100,
      heroLink: !!document.querySelector("[data-testid='hero-enquiry-link']"),
      invisibleReveals: hidden,
    };
  });

  await page.click("[data-testid='hero-enquiry-link']");
  await new Promise((r) => setTimeout(r, 1200));
  await page.type("[data-testid='enquiry-name-input']", "Hydration Check");
  await page.type("[data-testid='enquiry-phone-input']", "9405550000");
  await page.click("[data-testid='enquiry-shop-lantana']");
  const typed = await page.$eval(
    "[data-testid='enquiry-name-input']",
    (el) => el.value,
  );

  console.log(JSON.stringify({ ...report, typed, errors }, null, 2));
  await browser.close();
  server.close();
};

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
