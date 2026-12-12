// Drives the built page in Chromium and saves screenshots to shots/.
// Start a server first (npm run build && npm run preview), then: npm run shoot
//
// Uses the Chromium that Playwright already installed under ~/Library/Caches/ms-playwright.

import { mkdirSync, readdirSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { chromium } from "playwright-core";

const PAGE = process.env.PAGE ?? "http://localhost:4173/?test";
const OUT = new URL("../shots/", import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });

function findChromium() {
  const root = join(homedir(), "Library/Caches/ms-playwright");
  for (const dir of readdirSync(root).filter((d) => d.startsWith("chromium-")).sort().reverse()) {
    return join(root, dir, "chrome-mac/Chromium.app/Contents/MacOS/Chromium");
  }
  throw new Error("no Playwright Chromium found");
}

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM ?? findChromium(),
  args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"],
});
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const problems = [];
page.on("console", (m) => {
  if (m.type() === "error" || m.type() === "warning") problems.push(`${m.type()}: ${m.text()}`);
});
page.on("pageerror", (e) => problems.push(`pageerror: ${e.message}`));

const wait = (ms) => page.waitForTimeout(ms);
const shot = async (name) => {
  await page.screenshot({ path: join(OUT, `${name}.png`) });
  console.log("saved", name);
};
const state = () => page.evaluate(() => {
  const s = window.__island.useGame.getState();
  return { open: s.dialogueOpen, near: s.near, skills: s.skills, questions: s.questions.length, choices: s.choices.map((c) => `${c.kind}:${c.text}`) };
});
async function walkInto(id) {
  // Set the same walk target a click on the building sets, then wait for the door to open.
  await page.evaluate((id) => {
    const { useGame } = window.__island;
    const [x, z] = window.__doors[id];
    useGame.getState().setWalkTarget({ x, z, open: id });
  }, id);
  for (let i = 0; i < 60; i++) {
    await wait(250);
    if ((await state()).open) return true;
  }
  return false;
}
async function pick(n) {
  await page.keyboard.press(String(n));
  await wait(500);
}

await page.goto(PAGE);
await wait(3500);
await shot("01-intro");
console.log(await state());

await page.keyboard.press("Escape");
await wait(1500);
await shot("02-island");

// Walk with the keyboard for a moment.
await page.keyboard.down("a");
await wait(1200);
await page.keyboard.up("a");
await wait(800);
await shot("03-walked");

const t0 = await page.evaluate(() => new Promise((r) => {
  let n = 0;
  const start = performance.now();
  const tick = () => (performance.now() - start < 2000 ? (n++, requestAnimationFrame(tick)) : r(n / 2));
  requestAnimationFrame(tick);
}));
console.log("frames per second (this headless browser):", t0);

for (const id of ["workshop", "archive", "stones"]) {
  const ok = await walkInto(id);
  console.log(id, "opened:", ok);
  await wait(700);
  await shot(`04-${id}-enter`);
  // Take every open choice that is not leaving, then leave.
  for (let round = 0; round < 8; round++) {
    const s = await state();
    if (!s.open) break;
    const idx = s.choices.findIndex((c) => !c.startsWith("locked") && !/Leave|Step out/.test(c));
    if (idx < 0) break;
    await pick(idx + 1);
  }
  await shot(`05-${id}-read`);
  console.log(await state());
  await page.keyboard.press("Escape");
  await wait(600);
}

await page.keyboard.press("n");
await wait(500);
await shot("06-notebook");
await page.keyboard.press("n");

await page.keyboard.press("p");
await wait(700);
await shot("07-paint-off");
await page.keyboard.press("p");
await wait(700);
await shot("08-paint-on");

console.log(problems.length ? "console problems:\n" + problems.join("\n") : "no console errors or warnings");
await browser.close();
