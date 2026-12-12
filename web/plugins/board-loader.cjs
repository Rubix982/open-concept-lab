/**
 * Webpack loader for the North Star board's record, `ai/agent-recorder/board.yml`.
 *
 * The notebook page imports the YAML file itself, so there is no generated copy beside it to go
 * stale (the fault `check-ledger.mjs` exists to catch for the evidence ledger). The loader parses
 * it, checks the board's rules, and stops the build with a message naming every broken one.
 *
 * Registered for that one file in `lab-data.ts` (`configureWebpack`).
 */
const fs = require("node:fs");
const path = require("node:path");
const yaml = require("js-yaml");

const STATUSES = ["done", "now", "next", "planned", "question"];

module.exports = function boardLoader(source) {
  const { repoRoot } = this.getOptions();
  const rel = path.relative(repoRoot, this.resourcePath);
  let d;
  try {
    d = yaml.load(source);
  } catch (e) {
    throw new Error(`${rel} is not valid YAML: ${e.message}`);
  }

  const errs = [];
  const lanes = Array.isArray(d?.lanes) ? d.lanes : [];
  const items = Array.isArray(d?.items) ? d.items : [];
  if (!d?.meta) errs.push("no meta block");
  if (!lanes.length) errs.push("no lanes");
  const ids = lanes.map((l) => l.id);
  if (new Set(ids).size !== ids.length) errs.push("two lanes share an id");
  const exists = (p) => typeof p === "string" && fs.existsSync(path.join(repoRoot, p));

  for (const l of lanes) {
    if (!exists(l.note)) errs.push(`lane ${l.id}: note ${l.note} is not a file in the repo`);
  }
  items.forEach((it, n) => {
    const at = `item ${n + 1} (${JSON.stringify(it.title ?? "?")})`;
    for (const k of ["lane", "status", "title", "link"]) if (!(k in it)) errs.push(`${at}: missing ${k}`);
    if (!ids.includes(it.lane)) errs.push(`${at}: unknown lane ${JSON.stringify(it.lane)}`);
    if (!STATUSES.includes(it.status)) errs.push(`${at}: status must be one of ${STATUSES.join(", ")}`);
    if (it.yours && it.status !== "question") errs.push(`${at}: only an open question can be the owner's call`);
    if ("date" in it && !/^\d{4}-\d{2}-\d{2}$/.test(String(it.date)))
      errs.push(`${at}: date must be a quoted "YYYY-MM-DD"`);
    if ("link" in it && !exists(it.link)) errs.push(`${at}: link ${it.link} is not a file in the repo`);
  });

  const now = items.filter((it) => it.status === "now");
  if (now.length > 1) errs.push(`one card at a time, but ${now.length} items are "now"`);
  for (const id of ids) {
    const next = items.filter((it) => it.lane === id && it.status === "next");
    if (next.length > 1) errs.push(`lane ${id}: ${next.length} items are "next"; keep one and mark the rest "planned"`);
  }

  if (errs.length) throw new Error(`${rel} breaks the board's rules:\n  ${errs.join("\n  ")}`);
  return `export default ${JSON.stringify(d)};`;
};
