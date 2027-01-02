/*
 * Breaks each rule of <Plan> and <Exchange> once and checks that the diagram is
 * refused for that reason, and that two sound diagrams are accepted. Then tries
 * every diagram in the articles, so all the refused ones are listed at once; the
 * build alone stops at the first.
 */
import { readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const ts = require("typescript");
const React = require("react");
const { renderToStaticMarkup } = require("react-dom/server");
const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), "../src/components/diagram");

const compile = (source) => ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
}).outputText;
const loaded = {};
function load(name) {
  if (loaded[name]) return loaded[name];
  const outputText = compile(readFileSync(path.join(dir, `${name}.tsx`), "utf8"));
  const exports = (loaded[name] = {});
  const need = (id) => {
    if (id === "./kit") return load("kit");
    if (id.endsWith(".css")) return {};
    if (id.endsWith("/Figure")) return { __esModule: true, default: ({ caption, children }) => React.createElement("figure", null, children, caption) };
    return require(id);
  };
  new Function("require", "exports", outputText)(need, exports);
  return exports;
}
const Plan = load("Plan").default;
const Exchange = load("Exchange").default;

const part = (id, x, y, more) => ({ id, name: id, icon: "servers", owner: "ours", at: [x, y], ...more });
const plan = (more) => [Plan, { title: "T", caption: "C", legend: { ours: "us" }, parts: [part("a", 1, 1), part("b", 2, 1)], arrows: [{ from: "a", to: "b", says: "hello" }], ...more }];
const lanes = ["a", "b"].map((id) => ({ id, name: id, icon: "shop", owner: "ours" }));
const exchange = (more) => [Exchange, { title: "T", caption: "C", legend: { ours: "us" }, lanes, moments: [{ from: "a", to: "b", says: "hello" }, { at: "b", does: "thinks" }, { then: "later" }], ...more }];
const wall = (name, around) => ({ name, around, owner: "ours" });

const cases = [
  ["a sound plan", plan(), null],
  ["a sound exchange", exchange(), null],
  ["no caption", plan({ caption: "" }), /caption/],
  ["no title", exchange({ title: "" }), /title/],
  ["colour not in legend", plan({ legend: {} }), /legend/],
  ["arrow without words", plan({ arrows: [{ from: "a", to: "b", says: "" }] }), /say what passes/],
  ["arrow to nowhere", plan({ arrows: [{ from: "a", to: "z", says: "hi" }] }), /isn't a part/],
  ["part left alone", plan({ parts: [part("a", 1, 1), part("b", 2, 1), part("c", 1, 2)] }), /nothing reaches/],
  ["two parts in one place", plan({ parts: [part("a", 1, 1), part("b", 1, 1)] }), /both at/],
  ["too many parts", plan({ parts: Array.from({ length: 10 }, (_, i) => part(`p${i}`, (i % 5) + 1, Math.floor(i / 5) + 1)) }), /too many/],
  ["arrow through a part", plan({ parts: [part("a", 1, 1), part("b", 3, 1), part("c", 2, 1)], arrows: [{ from: "a", to: "b", says: "hi" }, { from: "a", to: "c", says: "hi" }] }), /runs through/],
  ["two arrows on one line", plan({ parts: [part("a", 1, 1), part("b", 3, 1), part("c", 2, 2)], arrows: [{ from: "a", to: "b", says: "hi" }, { from: "a", to: "c", says: "ho" }] }), /cross or share/],
  ["no way to fit a phone", plan({ parts: [part("a", 1, 1), part("b", 2, 1), part("c", 3, 1), part("d", 1, 2), part("e", 1, 3)], arrows: [["a", "b"], ["b", "c"], ["a", "d"], ["d", "e"]].map(([from, to]) => ({ from, to, says: "hi" })) }), /fit a phone/],
  ["word wider than its arrow", plan({ parts: [1, 2, 3, 4, 5].map((n) => part(`p${n}`, n, 1)), arrows: [1, 2, 3, 4].map((n) => ({ from: `p${n}`, to: `p${n + 1}`, says: "authentication" })) }), /too wide/],
  ["long part name", plan({ parts: [part("a", 1, 1, { name: "a very long name that will never fit on two lines" }), part("b", 2, 1)] }), /two lines/],
  ["long wall name", plan({ walls: [wall("a wall with a name far longer than itself", [1, 1, 1, 1])] }), /longer than the wall/],
  ["note in an arrow's way", plan({ parts: [part("a", 1, 1, { note: "a note" }), part("b", 1, 2)] }), /note where an arrow/],
  ["five lanes", exchange({ lanes: ["a", "b", "c", "d", "e"].map((id) => ({ ...lanes[0], id })) }), /two to four lanes/],
  ["unknown lane", exchange({ moments: [{ from: "a", to: "z", says: "hi" }] }), /isn't a lane/],
  ["message to itself", exchange({ moments: [{ from: "a", to: "a", says: "hi" }] }), /to itself/],
  ["too many moments", exchange({ moments: Array.from({ length: 13 }, () => ({ from: "a", to: "b", says: "hi" })) }), /too many/],
];

let wrong = 0;
for (const [name, [type, props], expected] of cases) {
  let message = null;
  try { renderToStaticMarkup(React.createElement(type, props)); } catch (e) { message = e.message; }
  const ok = expected ? message !== null && expected.test(message) : message === null;
  if (!ok) { wrong++; console.error(`test-diagrams: "${name}" gave ${message ?? "no error"}`); }
}
console.log(`test-diagrams: ${cases.length - wrong} of ${cases.length} as expected.`);

const blog = path.join(dir, "../../../blog");
let count = 0;
for (const file of readdirSync(blog).filter((f) => /\.mdx?$/.test(f))) {
  for (const [source] of readFileSync(path.join(blog, file), "utf8").matchAll(/^<(?:Plan|Exchange)\b[\s\S]*?^\/>/gm)) {
    count++;
    try {
      const made = {};
      new Function("require", "exports", "Plan", "Exchange", compile(`export const it = ${source}`))(require, made, Plan, Exchange);
      renderToStaticMarkup(made.it);
    } catch (e) { wrong++; console.error(`test-diagrams: ${file}: ${e.message}`); }
  }
}
console.log(`test-diagrams: ${count} diagrams in the articles tried.`);
process.exit(wrong ? 1 : 0);
