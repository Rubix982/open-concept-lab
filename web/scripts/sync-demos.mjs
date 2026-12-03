#!/usr/bin/env node
/**
 * Copies standalone HTML pages listed in data/built.yml into static/demos/, so
 * <Embed src="/demos/<name>/index.html"> serves them from this site's own
 * origin. A page deployed elsewhere needs none of this — embed it by URL.
 *
 * A directory source is copied wholesale (for a page with sibling assets),
 * or only the paths listed in `include`, each at its own place inside it;
 * a single .html file is copied to <name>/index.html.
 */
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { load as parseYaml } from "js-yaml";

const siteDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const repoRoot = path.resolve(siteDir, "..");
const outDir = path.join(siteDir, "static", "demos");

const manifestPath = path.join(siteDir, "data", "built.yml");
const { built } = parseYaml(await fs.readFile(manifestPath, "utf8"));
// Entries with a `url` are hosted elsewhere; nothing to copy.
const demos = built.filter((entry) => entry.from);

await fs.rm(outDir, { recursive: true, force: true });
await fs.mkdir(outDir, { recursive: true });

let copied = 0;
const missing = [];

for (const demo of demos) {
  const source = path.resolve(repoRoot, demo.from);
  let stat;
  try {
    stat = await fs.stat(source);
  } catch {
    missing.push(demo.from);
    continue;
  }

  const target = path.join(outDir, demo.name);
  if (stat.isDirectory()) {
    for (const part of demo.include ?? ["."]) {
      try {
        await fs.cp(path.join(source, part), path.join(target, part), { recursive: true });
      } catch {
        missing.push(path.join(demo.from, part));
      }
    }
  } else {
    await fs.mkdir(target, { recursive: true });
    await fs.copyFile(source, path.join(target, "index.html"));
  }
  copied += 1;
  console.log(`  ${demo.from} -> /demos/${demo.name}/index.html`);
}

console.log(`synced ${copied} demo${copied === 1 ? "" : "s"} into static/demos/`);

/*
 * The site bar. Every copied page gets a small script, run as the first thing
 * in its <body>, that puts a header above the page linking back to the site:
 * Open Concept Lab / Built / <topic> / <title>, and "All demos", which returns
 * to the page's topic on /built. The demos' own sources are not touched.
 *
 * The bar sits in a shadow root placed before <body>, so a demo's CSS can't
 * restyle it and a body laid out as a grid or flex box doesn't take it in. A
 * page that fills the screen (scrolling locked, a body exactly a viewport
 * tall, or its own bar pinned to the top) would be pushed down or would cover
 * it, so there the header becomes a small floating tab the reader can close.
 * Inside a frame (the live previews on /built, <Embed>) it does nothing.
 */
const config = await fs.readFile(path.join(siteDir, "docusaurus.config.ts"), "utf8");
const baseUrl = (config.match(/baseUrl:\s*["']([^"']+)["']/) ?? [, "/"])[1];
// the same rule as the topic anchors on /built (src/pages/built.tsx)
const topicSlug = (t) => "topic-" + t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const byName = Object.fromEntries(built.map((entry) => [entry.name, entry]));
const titles = new Map();
for (const entry of built) {
  if (entry.url) continue;
  const owner = entry.in ?? entry.name;
  titles.set(`${owner}/${entry.page ?? "index.html"}`, entry.title);
}

function siteBar(m) {
  try {
    if (window.top !== window.self) return;
  } catch (e) {
    return;
  }
  if (document.getElementById("ocl-bar") || !document.body) return;
  var KEY = "ocl-bar-tab-closed";
  var esc = function (s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  };
  var title = m.title || document.title || "";
  var back = m.base + "built" + (m.slug ? "#" + m.slug : "");
  var host = document.createElement("div");
  host.id = "ocl-bar";
  host.style.cssText = "display:block;position:relative;z-index:2147483000;margin:0;padding:0";
  var root = host.attachShadow({ mode: "open" });
  var css =
    ":host{all:initial}*{box-sizing:border-box}[hidden]{display:none!important}" +
    ".bar{display:flex;align-items:center;gap:10px;min-height:44px;padding:0 max(16px,3vw);background:#f6f5f1;color:#2b2a28;border-bottom:1px solid #ccc8bf;font:500 14px/1.2 'IBM Plex Sans',system-ui,-apple-system,'Segoe UI',sans-serif;white-space:nowrap;overflow:hidden}" +
    "a{color:#4338a8;text-decoration:none}a:hover{text-decoration:underline}" +
    "a:focus-visible,button:focus-visible{outline:2px solid #4338a8;outline-offset:2px;border-radius:3px}" +
    ".home{color:#2b2a28;font-weight:600}.sep{color:#8a867f}" +
    ".title{color:#55534e;overflow:hidden;text-overflow:ellipsis;min-width:0}" +
    ".back{margin-left:auto;flex:none;padding:7px 12px;border:1px solid #ccc8bf;border-radius:6px;background:#fcfbf7}" +
    ".tab{display:flex;align-items:center;gap:2px;background:rgba(246,245,241,.96);border:1px solid #ccc8bf;border-radius:999px;box-shadow:0 2px 12px rgba(0,0,0,.2);font:500 13px/1 'IBM Plex Sans',system-ui,-apple-system,sans-serif;padding:3px 3px 3px 12px}" +
    ".tab a{color:#2b2a28;padding:8px 4px}" +
    ".tab button{all:unset;cursor:pointer;width:30px;height:30px;display:grid;place-items:center;border-radius:50%;color:#55534e;font-size:17px}.tab button:hover{background:#ebe9e3}" +
    "@media (max-width:640px){.topic,.title,.s2,.s3{display:none}}" +
    "@media (prefers-color-scheme:dark){.bar{background:#1f1d27;color:#ecebf3;border-color:#3a3846}.home{color:#ecebf3}a{color:#b8b0ff}.title,.sep{color:#a9a6b8}.back{background:#2f2d3a;border-color:#4a4757}.tab{background:rgba(47,45,58,.96);border-color:#4a4757}.tab a{color:#ecebf3}.tab button{color:#a9a6b8}.tab button:hover{background:#3a3846}}" +
    "@media print{.bar,.tab{display:none}}";
  root.innerHTML =
    "<style>" + css + "</style>" +
    '<nav class="bar" aria-label="Open Concept Lab">' +
    '<a class="home" href="' + m.base + '">Open Concept Lab</a><span class="sep" aria-hidden="true">/</span>' +
    '<a href="' + m.base + 'built">Built</a>' +
    (m.topic ? '<span class="sep s2" aria-hidden="true">/</span><a class="topic" href="' + back + '">' + esc(m.topic) + "</a>" : "") +
    (title ? '<span class="sep s3" aria-hidden="true">/</span><span class="title">' + esc(title) + "</span>" : "") +
    '<a class="back" href="' + back + '">&larr; All demos</a></nav>' +
    '<div class="tab" hidden><a href="' + back + '">&larr; Open Concept Lab</a><button type="button" aria-label="Close">&times;</button></div>';
  document.documentElement.insertBefore(host, document.body);
  var settled = false;
  var settle = function () {
    if (settled || !host.isConnected) return;
    var de = document.documentElement, b = document.body;
    var cs = function (e) { return getComputedStyle(e); };
    var barH = host.getBoundingClientRect().height;
    var locked = /hidden|clip/.test(cs(de).overflowY) || /hidden|clip/.test(cs(b).overflowY);
    var screenTall = Math.abs(b.getBoundingClientRect().height - innerHeight) < 3 && de.scrollHeight - barH <= innerHeight + 2;
    var pinned = false;
    var near = b.querySelectorAll(":scope > *, :scope > * > *");
    for (var i = 0; i < near.length && i < 400; i++) {
      var s = cs(near[i]);
      if (s.position === "fixed" && parseFloat(s.top) < 4) {
        var r = near[i].getBoundingClientRect();
        if (r.width > innerWidth * 0.5 && r.height > 0) { pinned = true; break; }
      }
    }
    if (!(locked || screenTall || pinned)) return;
    settled = true;
    try { if (sessionStorage.getItem(KEY)) { host.remove(); return; } } catch (e) {}
    host.style.cssText = "position:fixed;top:10px;left:10px;z-index:2147483000;margin:0;padding:0";
    root.querySelector(".bar").hidden = true;
    var tab = root.querySelector(".tab");
    tab.hidden = false;
    tab.querySelector("button").onclick = function () {
      host.remove();
      try { sessionStorage.setItem(KEY, "1"); } catch (e) {}
    };
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", settle);
  else settle();
  addEventListener("load", function () { setTimeout(settle, 300); });
}

const barTag = (meta) =>
  `<script data-ocl-bar>(${siteBar.toString()})(${JSON.stringify(meta).replace(/</g, "\\u003c")})</script>`;

let barred = 0;
for (const rel of await fs.readdir(outDir, { recursive: true })) {
  if (!rel.endsWith(".html")) continue;
  const file = path.join(outDir, rel);
  const key = rel.split(path.sep).join("/");
  const owner = byName[key.split("/")[0]];
  const html = await fs.readFile(file, "utf8");
  const body = html.match(/<body\b[^>]*>/i);
  if (!body || html.includes("data-ocl-bar")) continue; // a fragment, or already done
  const at = body.index + body[0].length;
  const meta = {
    base: baseUrl,
    topic: owner?.topic ?? "",
    slug: owner?.topic ? topicSlug(owner.topic) : "",
    title: titles.get(key) ?? "",
  };
  await fs.writeFile(file, html.slice(0, at) + barTag(meta) + html.slice(at));
  barred += 1;
}
console.log(`added the site bar to ${barred} page${barred === 1 ? "" : "s"}`);

if (missing.length > 0) {
  console.warn(
    `not found, skipped: ${missing.join(", ")}\n` +
      `Fix the path in data/built.yml or drop the entry.`,
  );
}
