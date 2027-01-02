/*
 * Opens every built page that has a technical diagram and checks the diagrams as
 * drawn, on desktop, tablet and phone. Run after `npm run build`; the deploy runs
 * it too, and a fault stops the site from going out.
 *
 * The measuring is in diagram-check.mjs, a copy of patternbook's
 * tools/diagram-check.mjs. Change it there and copy it here.
 *
 *   npm run check:diagrams
 */
import { createServer } from "node:http";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { check, chromium } from "./diagram-check.mjs";

const BASE = "/open-concept-lab/";
const build = path.join(path.dirname(fileURLToPath(import.meta.url)), "../build");
const VIEWS = [
  { width: 1440, scheme: "light" },
  { width: 1440, scheme: "dark" },
  { width: 820, scheme: "light" },
  { width: 390, scheme: "light" },
];
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".webp": "image/webp", ".png": "image/png", ".woff2": "font/woff2" };

const pages = readdirSync(build, { recursive: true })
  .filter((f) => f.endsWith(".html") && /class="?ocl-dg[" >]/.test(readFileSync(path.join(build, f), "utf8")))
  .map((f) => f.split(path.sep).join("/").replace(/index\.html$/, ""));
if (!pages.length) {
  console.error("check-diagrams: found no page with a diagram in build/. Was the site built?");
  process.exit(1);
}

const server = createServer((req, res) => {
  const wanted = decodeURIComponent(new URL(req.url, "http://x").pathname);
  const rel = wanted.startsWith(BASE) ? wanted.slice(BASE.length) : "";
  const file = path.join(build, rel === "" || rel.endsWith("/") ? `${rel}index.html` : rel);
  try {
    if (!file.startsWith(build)) throw new Error("outside build/");
    const body = readFileSync(file);
    res.writeHead(200, { "content-type": TYPES[path.extname(file)] ?? "application/octet-stream" }).end(body);
  } catch {
    res.writeHead(404).end();
  }
});
await new Promise((done) => server.listen(0, "127.0.0.1", done));

let faults = 0;
const browser = await chromium.launch();
try {
  for (const page of pages) {
    const url = `http://127.0.0.1:${server.address().port}${BASE}${page}`;
    for (const r of await check(browser, url, { select: ".ocl-dg svg", views: VIEWS })) {
      if (!r.count) r.found.push("no diagram was drawn");
      faults += r.found.length;
      console.log(`check-diagrams: /${page} at ${r.view}: ${r.count} diagrams, ${r.found.length} faults`);
      r.found.forEach((f) => console.error(`  ${f}`));
    }
  }
} finally {
  await browser.close();
  server.close();
}
process.exit(faults ? 1 : 0);
