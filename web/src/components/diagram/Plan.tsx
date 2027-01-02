import type { ReactNode } from "react";
import { fail, wrap, textWidth, Lines, Tile, Seal, Sheet, arrowHead, type Icon, type Key, type Owner, type View } from "./kit";

export type PlanPart = {
  id: string;
  name: string;
  icon: Icon;
  owner: Owner;
  /** Column and row, from 1. */
  at: [number, number];
  /** What this part protects or does, printed under it. */
  note?: string;
};

export type PlanArrow = { from: string; to: string; says: string; /** An attack or a failure. */ bad?: boolean; /** Stopped before it arrives. */ lost?: boolean };

export type PlanWall = {
  name: string;
  /** The columns and rows it encloses: [first column, first row, last column, last row]. */
  around: [number, number, number, number];
  owner: Owner;
};

type PlanData = { title: string; parts: PlanPart[]; arrows: PlanArrow[]; walls: PlanWall[]; inOrder: boolean };
type Box = { x: number; y: number; w: number; h: number };
const overlap = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

const NAME = 15;
const LABEL = 14;

/*
 * Measurements for the two sheets. The tall one is for phones. It is the same
 * plan turned on its side, so rows become columns and everything stays joined to
 * the same things.
 */
const WIDE = { w: 900, tile: 150, pad: 36, wall: 20, nest: 17, note: 14, nameLines: 2 };
const TALL = { w: 400, tile: 122, pad: 32, wall: 12, nest: 13, note: 13, nameLines: 3 };

/**
 * A building's floor plan for a system: who and what there is, what passes
 * between them, and which walls it has to cross. A wall is a trust boundary,
 * and an arrow through one always gets a gate.
 *
 * With `inOrder`, the parts are steps in a row and the arrows draw themselves.
 */
export default function Plan({ title, caption, legend, parts, arrows = [], walls = [], inOrder = false }: {
  title: string; caption: string; legend: Key;
  parts: PlanPart[]; arrows?: PlanArrow[]; walls?: PlanWall[]; inOrder?: boolean;
}): ReactNode {
  const data: PlanData = { title, parts, arrows, walls, inOrder };
  check(data);
  const name = (id: string) => parts.find((p) => p.id === id)!.name;
  const inside = (w: PlanWall) => parts.filter((p) => p.at[0] >= w.around[0] && p.at[0] <= w.around[2] && p.at[1] >= w.around[1] && p.at[1] <= w.around[3]);
  const words = [
    ...(inOrder ? parts.map((p, i) => `Step ${i + 1}, ${p.name}${p.note ? `: ${p.note}` : ""}.`) : []),
    ...walls.map((w) => `Inside ${w.name}: ${inside(w).map((p) => p.name).join(", ")}.`),
    ...arrows.map((a, i) => `${i + 1}. ${name(a.from)} to ${name(a.to)}: ${a.says}${a.lost ? " (never arrives)" : ""}.`),
  ];
  return (
    <Sheet title={title} caption={caption} legend={legend} words={words}
      owners={[...parts.map((p) => p.owner), ...walls.map((w) => w.owner)]}
      wide={draw(data, false)} tall={inOrder ? drawSteps(data) : draw(turned(data), true)} />
  );
}

/** What can be judged before anything is drawn. */
function check({ title, parts, arrows, inOrder }: PlanData): void {
  if (parts.length > 9) fail(title, `${parts.length} parts is too many to follow. Keep it to 9, or split it into an overview and a close-up.`);
  if (Math.max(...parts.map((p) => p.at[0])) > 5) fail(title, "five columns is the most that stays readable.");
  parts.forEach((p, i) => parts.slice(i + 1).forEach((q) => {
    if (p.at[0] === q.at[0] && p.at[1] === q.at[1]) fail(title, `"${p.name}" and "${q.name}" are both at ${p.at.join(", ")}.`);
  }));
  for (const a of arrows) {
    const p = parts.find((x) => x.id === a.from) ?? fail(title, `the arrow "${a.says}" starts at "${a.from}", which isn't a part.`);
    const q = parts.find((x) => x.id === a.to) ?? fail(title, `the arrow "${a.says}" ends at "${a.to}", which isn't a part.`);
    if (!a.says?.trim()) fail(title, `the arrow from "${p.name}" to "${q.name}" needs to say what passes along it.`);
  }
  if (!inOrder) for (const p of parts) if (!arrows.some((a) => a.from === p.id || a.to === p.id)) fail(title, `nothing reaches "${p.name}". Connect it or leave it out.`);
}

/** For a phone: at most two columns, by turning rows into columns where that is needed. */
function turned(data: PlanData): PlanData {
  const size = (k: 0 | 1) => Math.max(...data.parts.map((p) => p.at[k]));
  if (size(0) <= 2) return data;
  if (size(1) > 2) fail(data.title, "it can't be turned to fit a phone. Keep it to two rows or two columns, or split it.");
  return {
    ...data,
    parts: data.parts.map((p) => ({ ...p, at: [p.at[1], p.at[0]] })),
    walls: data.walls.map((w) => ({ ...w, around: [w.around[1], w.around[0], w.around[3], w.around[2]] })),
  };
}

function draw({ title: plain, parts, arrows, walls, inOrder }: PlanData, tall: boolean): View {
  const title = tall ? `${plain} (phone layout)` : plain;
  const S = tall ? TALL : WIDE;
  const byId = new Map(parts.map((p) => [p.id, p]));
  const cols = Math.max(...parts.map((p) => p.at[0]));
  const rows = Math.max(...parts.map((p) => p.at[1]));
  const sideways = arrows.some((a) => byId.get(a.from)!.at[1] === byId.get(a.to)!.at[1]);
  /* Columns that nothing passes between can have wider tiles. */
  const tileW = tall && cols === 2 && !sideways ? 156 : S.tile;
  const colPitch = cols > 1 ? (S.w - 2 * S.pad - tileW) / (cols - 1) : 0;

  const names = new Map(parts.map((p) => {
    const lines = wrap(p.name, tileW - 12, NAME);
    if (lines.length > S.nameLines) fail(title, `"${p.name}" needs more than ${S.nameLines === 2 ? "two" : "three"} lines. Shorten the name and put the rest in its note.`);
    for (const l of lines) if (textWidth(l, NAME) > tileW) fail(title, `"${l}" is wider than its tile.`);
    return [p.id, lines];
  }));
  /* On the wide sheet a note hangs under its tile. On the tall one it goes inside, out of the arrows' way. */
  const noteLines = new Map(parts.map((p) => [p.id, p.note ? wrap(p.note, tall ? tileW - 14 : Math.min(colPitch - 14 || 210, 210), S.note) : []]));
  const inRow = (r: number) => parts.filter((p) => p.at[1] === r);
  const noteH = (r: number) => Math.max(0, ...inRow(r).map((p) => noteLines.get(p.id)!.length)) * S.note * 1.24;
  const room = (r: number) => (tall ? Math.max(1, ...inRow(r).map((p) => names.get(p.id)!.length)) : 2);
  const tileH = (r: number) => 66 + 19 * room(r) + (tall && noteH(r) ? noteH(r) + 8 : 0);
  const below = (r: number) => (!tall && noteH(r) ? noteH(r) + 16 : 0);

  /* A wall around another wall stands a little further out. */
  const holds = (w: PlanWall) => walls.some((v) => v !== w && w.around[0] <= v.around[0] && w.around[1] <= v.around[1] && w.around[2] >= v.around[2] && w.around[3] >= v.around[3]);
  const over = (w: PlanWall) => 34 + (holds(w) ? 32 : 0);
  const under = (w: PlanWall) => 18 + (holds(w) ? 17 : 0);
  const wallsOver = (r: number) => Math.max(0, ...walls.filter((w) => w.around[1] === r).map(over));
  const wallsUnder = (r: number) => Math.max(0, ...walls.filter((w) => w.around[3] === r).map(under));
  const joined = (r: number) => arrows.some((a) => {
    const ends = [byId.get(a.from)!.at[1], byId.get(a.to)!.at[1]];
    return Math.min(...ends) <= r && Math.max(...ends) > r;
  });

  /* The widest stretch between two points that no wall stands in. */
  const clear = (from: number, to: number, posts: number[]): [number, number] => {
    const stops = [from, ...posts.filter((v) => v > from && v < to).sort((m, n) => m - n), to];
    return stops.slice(1).map((v, k): [number, number] => [stops[k] + (k ? 9 : 4), v - (k < stops.length - 2 ? 9 : 4)]).reduce((m, v) => (v[1] - v[0] > m[1] - m[0] ? v : m));
  };
  const colX = (c: number) => (cols === 1 ? (S.w - tileW) / 2 : S.pad + (c - 1) * colPitch);
  const wallX = (w: PlanWall) => {
    const out = S.wall + (holds(w) ? S.nest : 0);
    return [colX(w.around[0]) - out, colX(w.around[2]) + tileW + out];
  };
  /* The words on an arrow between two columns. A row grows when they need more height. */
  const across = (a: PlanArrow) => {
    const [p, q] = [byId.get(a.from)!, byId.get(a.to)!];
    const [c1, c2] = [p.at[0], q.at[0]].sort((m, n) => m - n);
    const posts = walls.filter((w) => w.around[1] <= p.at[1] && w.around[3] >= p.at[1]).flatMap(wallX);
    const [lo, hi] = clear(colX(c1) + tileW, colX(c2), posts);
    const lines = wrap(a.says, hi - lo, LABEL);
    for (const line of lines) if (textWidth(line, LABEL) > hi - lo + 4) fail(title, `"${line}" is too wide for its arrow. Use shorter words or fewer columns.`);
    return { lo, hi, lines, h: lines.length * LABEL * 1.24 };
  };
  const shaft = (r: number) => Math.min(tileH(r), 104) / 2;
  const lift = (r: number) => Math.max(0, ...arrows.filter((a) => byId.get(a.from)!.at[1] === r && byId.get(a.to)!.at[1] === r)
    .map((a) => across(a).h + 12 - shaft(r) - 6));
  const gapAfter = (r: number) => lift(r + 1) + wallsUnder(r) + wallsOver(r + 1) + (joined(r) ? (walls.length ? 80 : 90) : 38);

  const rowY: number[] = [];
  let y = Math.max(18, wallsOver(1) + 12) + lift(1);
  for (let r = 1; r <= rows; r++) {
    rowY[r] = y;
    y += tileH(r) + below(r) + (r < rows ? gapAfter(r) : 0);
  }
  const height = y + Math.max(22, wallsUnder(rows) + 15);
  const boxOf = (p: PlanPart): Box => ({
    x: colX(p.at[0]), y: rowY[p.at[1]], w: tileW, h: tileH(p.at[1]),
  });

  const nameIn = tall ? 10 : 16;
  const walled = walls.map((w) => {
    const [, r1, , r2] = w.around;
    const [left, right] = wallX(w);
    const t = rowY[r1] - over(w);
    if (textWidth(w.name, 14) > right - left - 30) fail(title, `the wall's name "${w.name}" is longer than the wall. Shorten it and put the rest in the caption.`);
    return { ...w, box: { x: left, y: t, w: right - left, h: rowY[r2] + tileH(r2) + below(r2) + under(w) - t } };
  });

  const partner = (a: PlanArrow) => arrows.findIndex((b) => b.from === a.to && b.to === a.from);
  const upright = (a: PlanArrow) => byId.get(a.from)!.at[1] !== byId.get(a.to)!.at[1];
  const drawn = arrows.map((a, i) => {
    const p = byId.get(a.from)!;
    const q = byId.get(a.to)!;
    const A = boxOf(p);
    const B = boxOf(q);
    const paired = partner(a) >= 0;
    const back = paired && partner(a) < i;
    const shift = paired ? (back ? 17 : -17) : 0;
    const right = B.x > A.x;
    const down = B.y > A.y;
    let points: [number, number][];
    let label: { lines: string[]; box: Box; anchor: "start" | "middle" | "end" };
    if (!upright(a)) {
      const yy = A.y + shaft(p.at[1]) + shift;
      points = [[right ? A.x + A.w : A.x, yy], [right ? B.x : B.x + B.w, yy]];
      const { lo, hi, lines, h } = across(a);
      label = { lines, anchor: "middle", box: { x: lo, y: back ? yy + 12 : yy - h - 12, w: hi - lo, h } };
    } else {
      const same = A.x === B.x;
      const xx = B.x + B.w / 2 + (same && paired ? shift * 1.2 : 0);
      const endY = down ? B.y : B.y + B.h;
      const upper = down ? p : q;
      if (!tall && noteLines.get(upper.id)!.length) fail(title, `"${upper.name}" has a note where an arrow passes. Move the note's words to the caption or the arrow.`);
      points = same
        ? [[xx, down ? A.y + A.h : A.y], [xx, endY]]
        : [[right ? A.x + A.w : A.x, A.y + A.h / 2], [xx, A.y + A.h / 2], [xx, endY]];
      /* The gap the words go in: next to where the arrow lands, or halfway down a long one. */
      const [r1, r2] = [p.at[1], q.at[1]].sort((m, n) => m - n);
      const long = same && r2 - r1 > 1;
      const gapTop = same ? rowY[r1] + tileH(r1) : down ? B.y - gapAfter(q.at[1] - 1) : B.y + B.h;
      const gapEnd = same ? rowY[r2] : down ? B.y : B.y + B.h + gapAfter(q.at[1]);
      const lastCol = tall && cols > 1 && p.at[0] === cols && same;
      const leftSide = (same && paired && !back) || lastCol;
      const posts = walled.filter(({ box }) => xx > box.x && xx < box.x + box.w).flatMap(({ box }) => [box.y, box.y + box.h]);
      const [lo, hi] = clear(gapTop, gapEnd, posts);
      const sides = walled.filter(({ box }) => hi > box.y && lo < box.y + box.h).flatMap(({ box }) => [box.x, box.x + box.w])
        .map((v) => (leftSide ? xx - v : v - xx)).filter((v) => v > 0);
      const crowded = tall && arrows.some((b) => b !== a && upright(b));
      const allowed = Math.min(same && paired ? 118 : long ? 112 : crowded ? 92 : 150, ...sides.map((v) => v - 24));
      const lines = wrap(a.says, allowed, LABEL);
      const w = Math.max(...lines.map((l) => textWidth(l, LABEL)));
      const h = lines.length * LABEL * 1.24;
      const middle = long ? rowY[r1 + 1] + tileH(r1 + 1) / 2 : (lo + hi) / 2;
      if (!long && h > hi - lo + 4) fail(title, `"${a.says}" is too long to stand beside its arrow. Shorten it.`);
      label = { lines, anchor: leftSide ? "end" : "start", box: { x: leftSide ? xx - 13 - w : xx + 13, y: middle - h / 2, w, h } };
    }
    const segs: Box[] = points.slice(1).map(([x2, y2], k) => {
      const [x1, y1] = points[k];
      return { x: Math.min(x1, x2), y: Math.min(y1, y2), w: Math.max(Math.abs(x1 - x2), 1), h: Math.max(Math.abs(y1 - y2), 1) };
    });
    for (const o of parts) {
      if (o.id !== p.id && o.id !== q.id && segs.some((s) => overlap(s, boxOf(o)))) fail(title, `the arrow "${a.says}" runs through "${o.name}". Move one of them.`);
      if (upright(a) || (o.id !== p.id && o.id !== q.id)) if (overlap(label.box, boxOf(o))) fail(title, `the words "${a.says}" cover "${o.name}". Shorten them or move a part.`);
    }
    for (const { box, name } of walled) {
      const sides = [{ ...box, w: 1 }, { ...box, x: box.x + box.w, w: 1 }, { ...box, h: 1 }, { ...box, y: box.y + box.h, h: 1 }];
      if (sides.some((s) => overlap(s, label.box))) fail(title, `the words "${a.says}" run across the wall "${name}". Shorten them.`);
      const sign = { x: box.x + nameIn, y: box.y + 10, w: textWidth(name, 14) * 0.93, h: 16 };
      if (overlap(label.box, sign)) fail(title, `the words "${a.says}" cover the name of the wall "${name}". Shorten them.`);
      if (segs.some((s) => overlap(s, sign))) fail(title, `the arrow "${a.says}" runs through the name of the wall "${name}". Shorten the name.`);
    }
    if (label.box.y < 0) fail(title, `the words "${a.says}" run into the title. Shorten them.`);
    if (label.box.x < 6 || label.box.x + label.box.w > S.w - 6) fail(title, `the words "${a.says}" run off the sheet. Shorten them.`);
    return { a, i, points, label, segs };
  });
  drawn.forEach((d, i) => drawn.slice(i + 1).forEach((e) => {
    if (overlap(d.label.box, e.label.box)) fail(title, `"${d.a.says}" and "${e.a.says}" are written over each other. Shorten one or move a part.`);
    if (d.segs.some((s) => overlap(s, e.label.box)) || e.segs.some((s) => overlap(s, d.label.box))) fail(title, `one of "${d.a.says}" and "${e.a.says}" is drawn across the other's words. Move a part.`);
    if (d.segs.some((s) => e.segs.some((u) => overlap(s, u)))) fail(title, `the arrows "${d.a.says}" and "${e.a.says}" cross or share a line. Move a part.`);
  }));

  /* A gate wherever an arrow crosses a wall. */
  const gates = drawn.flatMap((d) => d.points.slice(1).flatMap(([x2, y2], k) => {
    const [x1, y1] = d.points[k];
    return walled.flatMap(({ box }) => {
      const out: { x: number; y: number; flat: boolean }[] = [];
      const between = (v: number, m: number, n: number) => v > Math.min(m, n) && v < Math.max(m, n);
      if (y1 === y2 && between(y1, box.y, box.y + box.h)) for (const x of [box.x, box.x + box.w]) if (between(x, x1, x2)) out.push({ x, y: y1, flat: true });
      if (x1 === x2 && between(x1, box.x, box.x + box.w)) for (const yy of [box.y, box.y + box.h]) if (between(yy, y1, y2)) out.push({ x: x1, y: yy, flat: false });
      return out;
    });
  }));
  /* An arrow's number stands at its start, past any gate close by so that it never covers one. */
  const sealAt = ([[sx, sy], [tx, ty]]: [number, number][]): [number, number] => {
    const flat = sy === ty;
    const way = (flat ? tx - sx : ty - sy) > 0 ? 1 : -1;
    const near = gates.filter((g) => g.flat === flat && (flat ? g.y === sy : g.x === sx)).map((g) => ((flat ? g.x - sx : g.y - sy) * way)).filter((v) => v > 0 && v < 60);
    const far = (near.length ? Math.max(...near) + 21 : 16) * way;
    return flat ? [sx + far, sy] : [sx, sy + far];
  };
  const steps = inOrder ? parts.slice(1).map((p, i) => ({ A: boxOf(parts[i]), B: boxOf(p) })) : [];

  return {
    width: S.w,
    height,
    body: (
      <>
        {[...walled].sort((v, w) => w.box.w * w.box.h - v.box.w * v.box.h).map((w) => (
          <g key={w.name} className={`ocl-dg__wall ocl-dg--${w.owner}`}>
            {["ground", "brick", "mortar"].map((k) => <rect key={k} className={`ocl-dg__${k}`} x={w.box.x} y={w.box.y} width={w.box.w} height={w.box.h} rx="3" />)}
            <Lines lines={[w.name]} x={w.box.x + nameIn} y={w.box.y + 23} size={14} anchor="start" className="ocl-dg__wallname" />
          </g>
        ))}
        {gates.map((g, i) => (
          <g key={i} className="ocl-dg__gate" transform={`translate(${g.x} ${g.y})${g.flat ? "" : " rotate(90)"}`}>
            <rect x="-6" y="-11" width="12" height="22" />
            <path d="M-8 -17H8V-10H-8zM-8 10H8V17H-8z" />
          </g>
        ))}
        {steps.map(({ A, B }, i) => (
          <g key={i} className="ocl-dg__arrow">
            <path className="line" d={`M${A.x + A.w + 5} ${A.y + A.h / 2}H${B.x - 7}`} />
            <path className="head" d={arrowHead(B.x - 1, B.y + B.h / 2, "r")} />
          </g>
        ))}
        {drawn.map(({ a, points }, i) => {
          const [ex, ey] = points[points.length - 1];
          const [px, py] = points[points.length - 2];
          const dir = py === ey ? (ex > px ? "r" : "l") : ey > py ? "d" : "u";
          const stop: [number, number] = a.lost ? [px + (ex - px) * 0.74, py + (ey - py) * 0.74] : [ex, ey];
          return (
            <g key={i} className={`ocl-dg__arrow${a.bad || a.lost ? " ocl-dg__arrow--bad" : ""}`}>
              <path className="line" d={[...points.slice(0, -1), stop].map(([x, yy], k) => `${k ? "L" : "M"}${x} ${yy}`).join("")} />
              {a.lost
                ? <path className="cross" d={`M${stop[0] - 8} ${stop[1] - 8}l16 16m0 -16l-16 16`} />
                : <path className="head" d={arrowHead(ex, ey, dir)} />}
            </g>
          );
        })}
        {parts.map((p, i) => {
          const b = boxOf(p);
          const r = p.at[1];
          return (
            <g key={p.id}>
              <Tile {...b} owner={p.owner} icon={p.icon} name={names.get(p.id)!} room={room(r)} />
              {inOrder ? <Seal x={b.x} y={b.y} n={i + 1} /> : null}
              {p.note ? <Lines lines={noteLines.get(p.id)!} x={b.x + b.w / 2} y={tall ? b.y + 74 + 19 * room(r) : b.y + b.h + 24} size={S.note} className="ocl-dg__note" /> : null}
            </g>
          );
        })}
        {drawn.map(({ a, i, points, label }) => {
          const b = label.box;
          const [x, yy] = sealAt(points);
          return (
            <g key={i}>
              <Lines lines={label.lines} size={LABEL} className={`ocl-dg__says${a.bad || a.lost ? " ocl-dg__says--bad" : ""}`} anchor={label.anchor}
                x={label.anchor === "middle" ? b.x + b.w / 2 : label.anchor === "end" ? b.x + b.w : b.x} y={b.y + LABEL} />
              <Seal x={x} y={yy} n={i + 1} bad={a.bad || a.lost} />
            </g>
          );
        })}
      </>
    ),
  };
}

/** Numbered steps on a phone: down the page, with each note beside its step. */
function drawSteps({ parts }: PlanData): View {
  const H = 104;
  const gap = 30;
  const x = parts.some((p) => p.note) ? 32 : (TALL.w - 150) / 2;
  return {
    width: TALL.w,
    height: 16 + parts.length * (H + gap) - gap + 22,
    body: parts.map((p, i) => {
      const y = 16 + i * (H + gap);
      const note = p.note ? wrap(p.note, TALL.w - x - 150 - 46, LABEL + 1) : [];
      return (
        <g key={p.id}>
          {i ? (
            <g className="ocl-dg__arrow">
              <path className="line" d={`M${x + 75} ${y - gap + 5}V${y - 7}`} />
              <path className="head" d={arrowHead(x + 75, y - 1, "d")} />
            </g>
          ) : null}
          <Tile x={x} y={y} w={150} h={H} owner={p.owner} icon={p.icon} name={wrap(p.name, 138, NAME)} room={2} />
          <Seal x={x} y={y} n={i + 1} />
          {note.length ? <Lines lines={note} x={x + 150 + 22} y={y + H / 2 + 5 - ((note.length - 1) * (LABEL + 1) * 1.24) / 2} size={LABEL + 1} anchor="start" className="ocl-dg__note" /> : null}
        </g>
      );
    }),
  };
}
