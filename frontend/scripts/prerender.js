#!/usr/bin/env node
/**
 * Build-time pre-render: serve build/, open each route in headless Chrome,
 * wait for the app to paint, then write the painted HTML to build/<route>/index.html.
 * Crawlers that never run JS still get the full page.
 */
const fs = require("fs");
const http = require("http");
const path = require("path");
const { ROUTES } = require("./routes");

const BUILD = path.resolve(__dirname, "..", "build");
const PORT = 4321;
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
  ".svg": "image/svg+xml",
  ".txt": "text/plain",
  ".xml": "application/xml",
};

const serve = () =>
  new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const url = decodeURIComponent(req.url.split("?")[0]);
      let file = path.join(BUILD, url);
      if (!path.extname(file) || !fs.existsSync(file)) {
        file = path.join(BUILD, "index.html");
      }
      fs.readFile(file, (err, body) => {
        if (err) {
          res.writeHead(404);
          res.end("not found");
          return;
        }
        res.writeHead(200, {
          "Content-Type": TYPES[path.extname(file)] || "application/octet-stream",
        });
        res.end(body);
      });
    });
    server.listen(PORT, "127.0.0.1", () => resolve(server));
  });

const findChrome = () => {
  const fromEnv = process.env.PUPPETEER_EXECUTABLE_PATH;
  if (fromEnv) return fs.existsSync(fromEnv) ? fromEnv : undefined;
  const candidates = [
    "/usr/bin/google-chrome",
    "/usr/bin/google-chrome-stable",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
    "/root/bin/chromium",
  ];
  return candidates.find((p) => fs.existsSync(p));
};

const main = async () => {
  if (!fs.existsSync(path.join(BUILD, "index.html"))) {
    console.error("prerender: no build/index.html — run the build first");
    process.exit(1);
  }

  const executablePath = findChrome();
  if (!executablePath) {
    console.warn("prerender: no Chrome binary found, SKIPPING (build kept)");
    return;
  }

  let puppeteer;
  try {
    puppeteer = require("puppeteer-core");
  } catch {
    console.warn("prerender: puppeteer-core missing, SKIPPING (build kept)");
    return;
  }

  const server = await serve();
  const browser = await puppeteer.launch({
    executablePath,
    headless: "new",
    args: ["--no-sandbox", "--disable-dev-shm-usage", "--disable-gpu"],
  });

  let failed = 0;
  for (const { path: route } of ROUTES) {
    const page = await browser.newPage();
    await page.setViewport({ width: 1280, height: 900 });
    try {
      await page.goto(`http://127.0.0.1:${PORT}${route}`, {
        waitUntil: "networkidle2",
        timeout: 45000,
      });
      await page.waitForFunction(
        () => {
          const root = document.getElementById("root");
          return root && root.innerText.trim().length > 400;
        },
        { timeout: 30000 },
      );
      // Freeze every reveal/animation in its finished state before capture.
      await page.evaluate(() => {
        document.documentElement.classList.add("prerender");
        document.documentElement.classList.remove("rv");
        document
          .querySelectorAll("[data-rv]")
          .forEach((el) => el.classList.add("rv-in"));
        window.scrollTo(0, 0);
      });
      await new Promise((r) => setTimeout(r, 400));

      const html = await page.evaluate(
        () => `<!doctype html>\n${document.documentElement.outerHTML}`,
      );
      const words = html
        .replace(/<script[\s\S]*?<\/script>/g, " ")
        .replace(/<style[\s\S]*?<\/style>/g, " ")
        .replace(/<[^>]+>/g, " ")
        .split(/\s+/)
        .filter(Boolean).length;

      const out =
        route === "/"
          ? path.join(BUILD, "index.html")
          : path.join(BUILD, route, "index.html");
      fs.mkdirSync(path.dirname(out), { recursive: true });
      fs.writeFileSync(out, html);
      console.log(`prerender: ${route} -> ${path.relative(BUILD, out)} (${words} words)`);
      if (words < 300) {
        failed += 1;
        console.warn(`prerender: ${route} only produced ${words} words`);
      }
    } catch (e) {
      failed += 1;
      console.error(`prerender: ${route} FAILED — ${e.message}`);
    } finally {
      await page.close();
    }
  }

  await browser.close();
  server.close();
  if (failed) {
    console.warn(
      `prerender: ${failed} route(s) were thin or failed — seo-shell will fill them`,
    );
    return;
  }
  console.log(`prerender: ${ROUTES.length} routes written`);
};

main().catch((e) => {
  console.warn("prerender: skipped —", e.message);
});
