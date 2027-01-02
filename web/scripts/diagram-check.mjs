// tools/diagram-check.mjs
// Looks at the diagrams on a finished page, as drawn, and reports what a check of their source can't see.
//   node tools/diagram-check.mjs <url or file.html> [--select "svg"] [--out DIR] [--min 11]
//   node tools/diagram-check.mjs --self-test
//
// Every inline SVG that has words in it is measured at desktop (light and dark) and phone width:
//   words over words · words off the drawing, or cut off by something around it · a line or an edge through words · words too small to read ·
//   the page itself scrolling sideways
// Exits 1 if anything is found. With --out it also saves each diagram, because the list above isn't everything:
// open the pictures and look at where the eye starts, empty space, and numbers sitting on other marks.
//
// A shape hidden behind a filled shape that holds the whole label doesn't count, and neither does a line behind a
// label with a halo (paint-order: stroke). Found while drawing the diagrams in docs/field-notes.md, 2027-01-02.
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

// here playwright is installed for service/; in a project that has copied this file, for the project
const pick = (from, name) => { try { return createRequire(from)(name); } catch { return null; } };
export const { chromium } = pick(new URL('../service/package.json', import.meta.url), 'playwright') ?? pick(import.meta.url, 'playwright-core') ?? pick(import.meta.url, 'playwright');
const args = process.argv.slice(2);
const opt = (name, otherwise) => { const i = args.indexOf(name); return i < 0 ? otherwise : args[i + 1]; };
const VIEWS = [{ width: 1440, scheme: 'light' }, { width: 1440, scheme: 'dark' }, { width: 390, scheme: 'light' }];

function measure({ select, min }) {
  const found = [];
  const drawings = [...document.querySelectorAll(select)].filter((s) => s.querySelector('text') && s.getBoundingClientRect().width > 120);
  const visible = (e) => !e.closest('defs, pattern, clipPath, mask, symbol');
  const has = (v) => v && v !== 'none' && v !== 'transparent' && v !== 'rgba(0, 0, 0, 0)';
  drawings.forEach((svg, n) => {
    const name = svg.querySelector('title')?.textContent || svg.getAttribute('aria-label')?.slice(0, 60) || `drawing ${n + 1}`;
    const say = (what, text) => found.push(`"${name}": ${what}: ${text}`);
    const frame = svg.getBoundingClientRect();
    // a box around the drawing that hides or scrolls what doesn't fit, or the window itself
    for (let e = svg.parentElement; e; e = e.parentElement) {
      const o = getComputedStyle(e).overflowX, b = e.getBoundingClientRect();
      if (o !== 'visible' && e !== document.body && e !== document.documentElement && (b.left > frame.left + 3 || b.right < frame.right - 3)) { say('cut off at the sides by', `<${e.tagName.toLowerCase()} class="${e.className}">`); break; }
    }
    if (frame.left < -1 || frame.right > innerWidth + 1) say('runs past the window', `${Math.round(frame.left)} to ${Math.round(frame.right)}`);
    const all = [...svg.querySelectorAll('text, path, line, polyline, polygon, rect, circle, ellipse')].filter(visible);
    // one box per line of text, so a wrapped label isn't treated as a solid block
    const words = all.flatMap((e, order) => {
      if (e.tagName !== 'text') return [];
      const style = getComputedStyle(e);
      const halo = style.paintOrder.startsWith('stroke') && has(style.stroke);
      const spans = e.querySelectorAll('tspan');
      const size = parseFloat(style.fontSize) * (e.getScreenCTM()?.a || 1);
      return (spans.length ? [...spans] : [e]).map((s) => ({ e, order, halo, size, text: s.textContent.trim(), b: s.getBoundingClientRect() })).filter((w) => w.text && w.b.width);
    });
    const shapes = all.flatMap((e, order) => {
      if (e.tagName === 'text') return [];
      const style = getComputedStyle(e);
      return [{ e, order, filled: has(style.fill) && e.tagName !== 'line', stroked: has(style.stroke) && parseFloat(style.strokeWidth) > 0, b: e.getBoundingClientRect() }];
    });
    const outline = (s) => {
      if (s.points) return s.points;
      const m = s.e.getScreenCTM(), length = s.e.getTotalLength?.() || 0, k = Math.min(400, Math.ceil((length * m.a) / 3));
      s.points = Array.from({ length: k + 1 }, (_, i) => { const p = s.e.getPointAtLength((length * i) / Math.max(k, 1)); return [p.x * m.a + p.y * m.c + m.e, p.x * m.b + p.y * m.d + m.f]; });
      return s.points;
    };
    words.forEach((w, i) => {
      if (w.b.left < frame.left - 1 || w.b.right > frame.right + 1 || w.b.top < frame.top - 1 || w.b.bottom > frame.bottom + 1) say('words off the drawing', w.text);
      if (w.size < min) say(`words drawn at ${w.size.toFixed(1)}px, under ${min}`, w.text);
      for (const o of words.slice(i + 1)) if (w.b.left < o.b.right - 1 && o.b.left < w.b.right - 1 && w.b.top < o.b.bottom - 4 && o.b.top < w.b.bottom - 4) say('words over words', `${w.text} / ${o.text}`);
      const holds = (s) => s.filled && s.order < w.order && s.b.left <= w.b.left + 1 && s.b.right >= w.b.right - 1 && s.b.top <= w.b.top + 4 && s.b.bottom >= w.b.bottom - 4;
      const plate = Math.max(-1, ...shapes.filter(holds).map((s) => s.order));
      const box = { l: w.b.left + 2, r: w.b.right - 2, t: w.b.top + w.b.height * 0.28, b: w.b.bottom - w.b.height * 0.28 };
      for (const s of shapes) {
        if (!s.stroked || s.order <= plate || (w.halo && s.order < w.order)) continue;
        if (s.b.left > box.r || s.b.right < box.l || s.b.top > box.b || s.b.bottom < box.t) continue;
        if (outline(s).some(([x, y]) => x > box.l && x < box.r && y > box.t && y < box.b)) { say('a line through words', w.text); break; }
      }
    });
  });
  const wide = document.documentElement.scrollWidth - innerWidth;
  if (wide > 1) found.push(`the page scrolls sideways by ${wide}px`);
  return { count: drawings.length, found: [...new Set(found)] };
}

export async function check(browser, url, { select = 'svg', min = 11, out, views = VIEWS } = {}) {
  return Promise.all(views.map(async ({ width, scheme }) => {
    const page = await browser.newPage({ viewport: { width, height: 900 }, colorScheme: scheme, deviceScaleFactor: out ? 1.5 : 1 });
    await page.addInitScript((s) => { try { localStorage.setItem('theme', s); } catch { /* a file: page has no storage */ } }, scheme);
    await page.goto(url, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    const result = await page.evaluate(measure, { select, min });
    if (out) {
      // bars pinned to the window would be photographed on top of a tall drawing
      await page.evaluate(() => document.querySelectorAll('body *').forEach((e) => { if (['fixed', 'sticky'].includes(getComputedStyle(e).position)) e.style.visibility = 'hidden'; }));
      let n = 0;
      for (const svg of await page.$$(select)) if (await svg.evaluate((s) => !!s.querySelector('text') && s.getBoundingClientRect().width > 120)) await svg.screenshot({ path: resolve(out, `${width}-${scheme}-${String(++n).padStart(2, '0')}.png`) });
    }
    await page.close();
    return { view: `${width}px ${scheme}`, ...result };
  }));
}

const draw = (inside, around = '') => `data:text/html,${encodeURIComponent(`<body style="margin:0"><div style="${around}"><svg viewBox="0 0 390 200" width="390" height="200" font-size="15" font-family="Arial">${inside}</svg></div>`)}`;
const PLANTED = [
  ['a sound drawing', '<rect x="20" y="20" width="160" height="60" fill="#fff" stroke="#000"/><text x="40" y="55">A name</text><path d="M180 50H300" stroke="#000"/><text x="200" y="35">says this</text>', null],
  ['a label on a plate over a line', '<path d="M0 100H390" stroke="#000"/><rect x="90" y="80" width="200" height="40" fill="#fff"/><text x="110" y="105">on a plate</text>', null],
  ['a label with a halo over a line', '<path d="M150 0V200" stroke="#000"/><text x="110" y="105" style="paint-order:stroke;stroke:#fff;stroke-width:6px">with a halo</text>', null],
  ['two labels in one place', '<text x="40" y="60">first label</text><text x="60" y="64">second label</text>', /words over words/],
  ['a label off the edge', '<text x="340" y="60">runs off the edge</text>', /off the drawing/],
  ['a line through a label', '<text x="110" y="105">struck by a line</text><path d="M150 0V200" stroke="#000"/>', /a line through words/],
  ['a name longer than its box', '<rect x="40" y="40" width="80" height="50" fill="#fff" stroke="#000"/><text x="50" y="70">much longer than that</text>', /a line through words/],
  ['a frame that cuts the sides off', '<text x="40" y="60">hello</text>', /cut off at the sides/, 'width:300px;overflow:hidden'],
  ['tiny words', '<text x="40" y="60" font-size="7">too small to read</text>', /under 11/],
];

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
const browser = await chromium.launch();
try {
  if (args.includes('--self-test')) {
    const results = await Promise.all(PLANTED.map(async ([name, inside, expected, around]) => {
      const found = (await check(browser, draw(inside, around)))[0].found;
      const ok = expected ? found.some((f) => expected.test(f)) : !found.length;
      if (!ok) console.error(`${name}: ${found.join('; ') || 'nothing found'}`);
      return ok;
    }));
    console.log(`diagram-check: ${results.filter(Boolean).length} of ${results.length} planted cases as expected.`);
    process.exitCode = results.every(Boolean) ? 0 : 1;
  } else {
    const target = args.find((a, i) => !a.startsWith('--') && !['--select', '--out', '--min'].includes(args[i - 1]));
    if (!target) throw new Error('give a URL or an HTML file, or --self-test');
    const out = opt('--out');
    if (out) mkdirSync(out, { recursive: true });
    const url = /^[a-z]+:/i.test(target) ? target : pathToFileURL(resolve(target)).href;
    const results = await check(browser, url, { select: opt('--select', 'svg'), min: Number(opt('--min', 11)), out });
    for (const r of results) { console.log(`${r.view}: ${r.count} diagrams, ${r.found.length} faults`); r.found.forEach((f) => console.log(`  ${f}`)); }
    if (!results.some((r) => r.count)) { console.log('no diagrams with words in them were found'); process.exitCode = 1; }
    if (results.some((r) => r.found.length)) process.exitCode = 1;
  }
} finally { await browser.close(); }
}
