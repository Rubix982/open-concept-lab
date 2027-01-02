#!/usr/bin/env node
/**
 * Which pieces of writing are about the same things.
 *
 *   npm run related          work out each piece's neighbours -> data/related.json
 *   npm run related:themes   print groups that could become themes; changes nothing
 *   --needs-model            print true if a published piece has no vector yet (CI)
 *
 * The first runs before every build and every `npm start`, so it must never stop
 * one. It has two halves. Reading a piece needs the model, bge-m3 in a local
 * Ollama, and happens once per version of a piece: the result goes in
 * data/related-vectors.json, which is committed. Comparing the vectors needs
 * nothing and takes milliseconds, so its output is not committed. A piece nobody
 * has read yet builds without a Related list, and the log says so.
 *
 * Drafts never leave the machine: their vectors stay in node_modules/.cache.
 *
 * bge-m3 is multilingual because some entries are partly Roman Urdu. Only the
 * author's prose is read: the <Claude> and <Gloss> notes were written by a model
 * and would pull pieces together by its voice.
 */
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { load as parseYaml } from "js-yaml";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const BLOG = join(ROOT, "blog");
const OUT = join(ROOT, "data", "related.json");
const VECTORS = join(ROOT, "data", "related-vectors.json");
const DRAFTS = join(ROOT, "node_modules", ".cache", "related-drafts.json");
const THEMES = join(ROOT, "data", "themes.yml");
const MODEL = "bge-m3";
const OLLAMA = process.env.OLLAMA_URL ?? "http://127.0.0.1:11434";
const KEEP = 8; // more than a page shows, so a draft can be skipped at build time
const CHUNK_WORDS = 220;

const field = (fm, key) =>
  fm.match(new RegExp(`^${key}:\\s*(.+)$`, "m"))?.[1].trim().replace(/^["']|["']$/g, "");

function prose(body) {
  return body
    .replace(/^(import|export) .*$/gm, " ")
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<(Claude|Aside|References|svg|style)\b[\s\S]*?<\/\1>/g, " ")
    .replace(/<Gloss\b[^>]*?on="([^"]*)"[^>]*>[\s\S]*?<\/Gloss>/g, "$1")
    .replace(/<[^>]+>/g, " ")
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/^\s*\|?[-:| ]+\|\s*$/gm, " ")
    .replace(/[*_`#>|]/g, " ")
    .replace(/[ \t]+/g, " ")
    .trim();
}

function load() {
  return readdirSync(BLOG)
    .filter((f) => /^\d{4}-\d\d-\d\d-.+\.mdx?$/.test(f))
    .sort()
    .map((file) => {
      const [, fm, body] = readFileSync(join(BLOG, file), "utf8").match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
      const title = field(fm, "title") ?? file;
      const text = prose(body);
      return {
        file,
        title,
        slug: (field(fm, "slug") ?? file.replace(/^\d{4}-\d\d-\d\d-|\.mdx?$/g, "")).replace(/^\//, ""),
        draft: field(fm, "draft") === "true",
        journal: /\bjournal\b/.test(field(fm, "tags") ?? ""),
        text,
        hash: createHash("sha256").update(`${title}\n${text}`).digest("hex").slice(0, 12),
      };
    });
}

function chunks(text) {
  const out = [];
  let now = [];
  for (const para of text.split(/\n\s*\n/)) {
    const words = para.split(/\s+/).filter(Boolean);
    for (let i = 0; i < words.length; i += CHUNK_WORDS) {
      const part = words.slice(i, i + CHUNK_WORDS);
      if (now.length && now.length + part.length > CHUNK_WORDS) {
        out.push(now.join(" "));
        now = [];
      }
      now.push(...part);
    }
  }
  if (now.length) out.push(now.join(" "));
  return out;
}

const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
const unit = (v) => {
  const n = Math.sqrt(dot(v, v)) || 1;
  return v.map((x) => x / n);
};
const mean = (vs) => vs[0].map((_, i) => vs.reduce((s, v) => s + v[i], 0) / vs.length);

const readJson = (file) => {
  try {
    return JSON.parse(readFileSync(file, "utf8"));
  } catch {
    return {};
  }
};

// One byte a number: small enough to commit, and the order of neighbours holds.
const pack = (v) => {
  const top = Math.max(...v.map(Math.abs));
  return Buffer.from(Int8Array.from(v, (x) => Math.round((x / top) * 127)).buffer).toString("base64");
};
const unpack = (s) => unit([...new Int8Array(Uint8Array.from(Buffer.from(s, "base64")).buffer)]);

const recipe = `${MODEL}/${CHUNK_WORDS}`;
const stored = (file) => {
  const d = readJson(file);
  return d.recipe === recipe ? d.pieces : {};
};

/** One vector a piece: the mean of its parts, so a long piece isn't judged by its opening. */
async function read(post) {
  const res = await fetch(`${OLLAMA}/api/embed`, {
    method: "POST",
    body: JSON.stringify({ model: MODEL, input: [post.title, ...chunks(post.text)] }),
    signal: AbortSignal.timeout(180_000),
  });
  if (!res.ok) throw new Error(`${res.status} ${await res.text()}`);
  return pack(mean((await res.json()).embeddings.map(unit)));
}

/** Every vector there is, reading what is new or changed if the model is there to do it. */
async function vectors(posts) {
  const known = { ...stored(DRAFTS), ...stored(VECTORS) };
  const waiting = posts.filter((p) => known[p.slug]?.hash !== p.hash);
  const failed = [];
  for (const p of waiting) {
    if (failed.length) {
      failed.push(p);
      continue;
    }
    try {
      known[p.slug] = { hash: p.hash, vector: await read(p) };
      console.log(`related: read ${p.file}`);
    } catch {
      failed.push(p);
    }
  }
  const save = (file, which) => {
    const pieces = Object.fromEntries(
      which.filter((p) => known[p.slug]).map((p) => [p.slug, known[p.slug]]).sort(([a], [b]) => (a < b ? -1 : 1)),
    );
    const next = `${JSON.stringify({ recipe, pieces }, null, 1)}\n`;
    let now = "";
    try {
      now = readFileSync(file, "utf8");
    } catch {}
    if (next !== now) {
      mkdirSync(dirname(file), { recursive: true });
      writeFileSync(file, next);
    }
  };
  save(VECTORS, posts.filter((p) => !p.draft));
  save(DRAFTS, posts.filter((p) => p.draft));

  for (const p of failed) {
    const how = known[p.slug] ? "uses an older reading of it" : "has no Related list";
    if (!p.draft) warn(`${p.file} could not be read by ${MODEL}, so it ${how}. Start Ollama (ollama pull ${MODEL}) and run: npm run related`);
  }
  const have = posts.filter((p) => known[p.slug]);
  return { have, vs: have.map((p) => unpack(known[p.slug].vector)) };
}

const warn = (text) => console.warn(process.env.GITHUB_ACTIONS ? `::warning::related: ${text}` : `related: ${text}`);

/**
 * Everything here shares one author, so raw similarities all sit close together.
 * Taking away the average piece leaves what each one is about.
 */
function similarities(vs) {
  const m = mean(vs);
  const c = vs.map((v) => unit(v.map((x, i) => x - m[i])));
  return c.map((a) => c.map((b) => dot(a, b)));
}

/** Average-linkage agglomerative clustering. Returns the merges, closest first. */
function agglomerate(sim) {
  let groups = sim.map((_, i) => [i]);
  const merges = [];
  while (groups.length > 1) {
    let best = [-Infinity, 0, 1];
    for (let a = 0; a < groups.length; a++)
      for (let b = a + 1; b < groups.length; b++) {
        let s = 0;
        for (const i of groups[a]) for (const j of groups[b]) s += sim[i][j];
        s /= groups[a].length * groups[b].length;
        if (s > best[0]) best = [s, a, b];
      }
    const [s, a, b] = best;
    const joined = [...groups[a], ...groups[b]];
    groups = [...groups.filter((_, k) => k !== a && k !== b), joined];
    merges.push({ s, groups: groups.map((g) => [...g]) });
  }
  return merges;
}

/** Mean silhouette: near 1 is well separated, near 0 means the groups overlap. */
function silhouette(sim, groups) {
  let total = 0;
  for (const g of groups)
    for (const i of g) {
      if (g.length === 1) continue;
      const to = (h) => h.filter((j) => j !== i).reduce((s, j) => s + 1 - sim[i][j], 0) / h.filter((j) => j !== i).length;
      const a = to(g);
      const b = Math.min(...groups.filter((h) => h !== g).map(to));
      total += (b - a) / Math.max(a, b);
    }
  return total / sim.length;
}

function themes(posts, sim, label) {
  const merges = agglomerate(sim);
  const cuts = merges.filter((m) => m.groups.length >= 3 && m.groups.length <= 10);
  console.log(`\n== ${label}: ${posts.length} pieces`);
  for (const c of cuts) console.log(`  ${String(c.groups.length).padStart(2)} groups  separation ${silhouette(sim, c.groups).toFixed(3)}`);
  const best = cuts.reduce((x, y) => (silhouette(sim, y.groups) > silhouette(sim, x.groups) ? y : x));
  for (const g of [...best.groups].sort((a, b) => b.length - a.length)) {
    console.log(`\n  -- ${g.length}`);
    for (const i of g) console.log(`     ${posts[i].title}${posts[i].journal ? "" : "   [essay or lab note]"}`);
  }
}

/** A piece in no theme, or a theme naming a piece that doesn't exist, is easy to miss by eye. */
function checkThemes(posts, have, sim) {
  const all = parseYaml(readFileSync(THEMES, "utf8"));
  const slugs = new Set(posts.map((p) => p.slug));
  const themed = new Set();
  for (const t of all)
    for (const slug of t.pieces) {
      if (!slugs.has(slug)) warn(`data/themes.yml lists "${slug}" under ${t.label}, and no piece has that slug`);
      if (themed.has(slug)) warn(`data/themes.yml lists "${slug}" twice`);
      themed.add(slug);
    }
  for (const p of posts.filter((q) => !q.draft && !themed.has(q.slug))) {
    const i = have.indexOf(p);
    const near = all
      .map((t) => {
        const to = t.pieces.map((s) => have.findIndex((h) => h.slug === s)).filter((j) => j >= 0);
        return [i < 0 || !to.length ? -1 : to.reduce((s, j) => s + sim[i][j], 0) / to.length, t.label];
      })
      .sort((a, b) => b[0] - a[0])[0];
    warn(`${p.file} has no theme. Add "${p.slug}" to data/themes.yml${near?.[0] > 0 ? `; the closest is ${near[1]}` : ""}`);
  }
}

const mode = process.argv[2];
const posts = load();

if (mode === "--needs-model") {
  const known = stored(VECTORS);
  console.log(posts.some((p) => !p.draft && known[p.slug]?.hash !== p.hash));
  process.exit(0);
}

const { have, vs } = await vectors(posts);
if (mode === "--themes") {
  themes(have, similarities(vs), "everything");
  const only = have.map((_, i) => i).filter((i) => have[i].journal);
  themes(only.map((i) => have[i]), similarities(only.map((i) => vs[i])), "journal only");
} else {
  const sim = have.length ? similarities(vs) : [];
  const pieces = {};
  have.forEach((p, i) => {
    const near = have
      .map((q, j) => ({ slug: q.slug, score: +sim[i][j].toFixed(3) }))
      .filter((_, j) => j !== i)
      .sort((a, b) => b.score - a.score)
      .slice(0, KEEP);
    pieces[p.slug] = { near };
  });
  writeFileSync(OUT, `${JSON.stringify({ pieces }, null, 1)}\n`);
  checkThemes(posts, have, sim);
  console.log(`related: ${have.length} of ${posts.length} pieces compared`);
}
