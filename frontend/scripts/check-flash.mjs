#!/usr/bin/env node
/** Confirms the crawler payload never paints: capture frames during boot. */
import fs from "fs";
import http from "http";
import path from "path";
import { fileURLToPath } from "url";
import puppeteer from "puppeteer-core";

const here = path.dirname(fileURLToPath(import.meta.url));
const BUILD = path.resolve(here, "..", "build");
const PORT = 4401;
const TYPES = {
  ".html": "text/html",
  ".js": "application/javascript",
  ".css": "text/css",
  ".webp": "image/webp",
  ".jpg": "image/jpeg",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".json": "application/json",
};

const server = http.createServer((req, res) => {
  const url = decodeURIComponent(req.url.split("?")[0]);
  let file = path.join(BUILD, url);
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) {
    file = path.join(file, "index.html");
  }
  if (!fs.existsSync(file)) file = path.join(BUILD, "index.html");
  const body = fs.readFileSync(file);
  res.writeHead(200, {
    "Content-Type": TYPES[path.extname(file)] || "application/octet-stream",
  });
  res.end(body);
});

await new Promise((r) => server.listen(PORT, "127.0.0.1", r));
const browser = await puppeteer.launch({
  executablePath: "/usr/bin/google-chrome",
  headless: "new",
  args: ["--no-sandbox", "--disable-dev-shm-usage"],
});

for (const route of ["/", "/argyle"]) {
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 860 });
  // Slow network so we see what a real visitor sees during boot.
  const client = await page.target().createCDPSession();
  await client.send("Network.enable");
  await client.send("Network.emulateNetworkConditions", {
    offline: false,
    downloadThroughput: (1.6 * 1024 * 1024) / 8,
    uploadThroughput: (750 * 1024) / 8,
    latency: 150,
  });

  await page.goto(`http://127.0.0.1:${PORT}${route}`, {
    waitUntil: "domcontentloaded",
  });

  const frames = [];
  for (let i = 0; i < 6; i += 1) {
    frames.push(
      await page.evaluate(() => {
        const txt = document.body.innerText.trim();
        return {
          chars: txt.length,
          firstLine: txt.split("\n").filter(Boolean)[0] || "",
          seoShellPainted: !!document.querySelector(
            "#seo-shell:not(noscript)",
          ),
          noscriptCount: document.querySelectorAll("noscript#seo-shell").length,
        };
      }),
    );
    await new Promise((r) => setTimeout(r, 350));
  }
  console.log(route, JSON.stringify(frames, null, 1));
  await page.close();
}

await browser.close();
server.close();
