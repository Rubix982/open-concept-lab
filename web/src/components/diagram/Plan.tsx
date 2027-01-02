import type { ReactNode } from "react";
import { fail, wrap, textWidth, Lines, Tile, Seal, Sheet, arrowHead, type Icon, type Key, type Owner } from "./kit";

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

const W = 900;
const TILE_W = 150;
const TILE_H = 104;
const PAD = 26;
const LABEL = 14;
const NOTE = 14;

type Box = { x: number; y: number; w: number; h: number };
const overlap = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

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
  if (parts.length > 9) fail(title, `${parts.length} parts is too many to follow. Keep it to 9, or split it into an overview and a close-up.`);
  const byId = new Map(parts.map((p) => [p.id, p]));
  const cols = Math.max(...parts.map((p) => p.at[0]));
  const rows = Math.max(...parts.map((p) => p.at[1]));
  if (cols > 5) fail(title, "five columns is the most that stays readable.");

  const colPitch = (W - 2 * PAD - 20 - TILE_W) / Math.max(cols - 1, 1);
  const gap = colPitch - TILE_W;
  const noteLines = new Map(parts.map((p) => [p.id, p.note ? wrap(p.note, Math.min(colPitch - 14, 210), NOTE) : []]));
  const noteH = (r: number) => Math.max(0, ...parts.filter((p) => p.at[1] === r).map((p) => noteLines.get(p.id)!.length)) * NOTE * 1.24;

  /* A wall around another wall stands a little further out. */
  const holds = (w: PlanWall) => walls.some((v) => v !== w && w.around[0] <= v.around[0] && w.around[1] <= v.around[1] && w.around[2] >= v.around[2] && w.around[3] >= v.around[3]);
  const nested = walls.some(holds);
  const rowGap = walls.length ? 122 : 92;
  const top = nested ? 78 : walls.length ? 46 : 18;
  /* Rows that no arrow joins can stand closer together. */
  const joined = (r: number) => arrows.some((a) => {
    const ends = [byId.get(a.from)?.at[1] ?? 0, byId.get(a.to)?.at[1] ?? 0];
    return Math.min(...ends) <= r && Math.max(...ends) > r;
  });
  const rowY: number[] = [];
  let y = top;
  for (let r = 1; r <= rows; r++) {
    rowY[r] = y;
    y += TILE_H + (noteH(r) ? noteH(r) + 16 : 0) + (r < rows ? (joined(r) ? rowGap : walls.length ? 78 : 40) : 0);
  }
  const height = y + (nested ? 50 : walls.length ? 34 : 22);
  const boxOf = (p: PlanPart): Box => ({
    x: cols === 1 ? (W - TILE_W) / 2 : PAD + 10 + (p.at[0] - 1) * colPitch, y: rowY[p.at[1]], w: TILE_W, h: TILE_H,
  });

  const names = new Map(parts.map((p) => {
    const lines = wrap(p.name, TILE_W - 12, 15);
    if (lines.length > 2) fail(title, `"${p.name}" needs more than two lines. Shorten the name and put the rest in its note.`);
    return [p.id, lines];
  }));
  parts.forEach((p, i) => parts.slice(i + 1).forEach((q) => {
    if (p.at[0] === q.at[0] && p.at[1] === q.at[1]) fail(title, `"${p.name}" and "${q.name}" are both at ${p.at.join(", ")}.`);
  }));

  const walled = walls.map((w) => {
    const [c1, r1, c2, r2] = w.around;
    const out = holds(w) ? 17 : 0;
    const left = PAD + 10 + (c1 - 1) * colPitch - 20 - out;
    const right = PAD + 10 + (c2 - 1) * colPitch + TILE_W + 20 + out;
    const t = rowY[r1] - 34 - (out ? 32 : 0);
    if (textWidth(w.name, 14) > right - left - 30) fail(title, `the wall's name "${w.name}" is longer than the wall. Shorten it and put the rest in the caption.`);
    return { ...w, box: { x: left, y: t, w: right - left, h: rowY[r2] + TILE_H + (noteH(r2) ? noteH(r2) + 16 : 0) + 18 + out - t } };
  });

  const pairs = (a: PlanArrow) => arrows.some((b) => b.from === a.to && b.to === a.from);
  const drawn = arrows.map((a, i) => {
    const p = byId.get(a.from) ?? fail(title, `the arrow "${a.says}" starts at "${a.from}", which isn't a part.`);
    const q = byId.get(a.to) ?? fail(title, `the arrow "${a.says}" ends at "${a.to}", which isn't a part.`);
    if (!a.says?.trim()) fail(title, `the arrow from "${p.name}" to "${q.name}" needs to say what passes along it.`);
    const A = boxOf(p);
    const B = boxOf(q);
    const back = pairs(a) && arrows.findIndex((b) => b.from === a.to && b.to === a.from) < i;
    const shift = pairs(a) ? (back ? 17 : -17) : 0;
    const right = B.x > A.x;
    const down = B.y > A.y;
    let points: [number, number][];
    let label: { lines: string[]; box: Box };
    if (A.y === B.y) {
      const yy = A.y + TILE_H / 2 + shift;
      points = [[right ? A.x + A.w : A.x, yy], [right ? B.x : B.x + B.w, yy]];
      /* The widest stretch that no wall stands in. */
      const ends = [points[0][0], points[1][0]].sort((m, n) => m - n);
      const posts = walled.filter(({ box }) => yy > box.y && yy < box.y + box.h).flatMap(({ box }) => [box.x, box.x + box.w]).filter((v) => v > ends[0] && v < ends[1]);
      const stops = [ends[0] - 5, ...posts.sort((m, n) => m - n), ends[1] + 5];
      const [lo, hi] = stops.slice(1).map((v, k) => [stops[k] + 9, v - 9]).reduce((m, v) => (v[1] - v[0] > m[1] - m[0] ? v : m));
      const wide = hi - lo;
      const lines = wrap(a.says, wide, LABEL);
      const h = lines.length * LABEL * 1.24;
      label = { lines, box: { x: lo, y: back ? yy + 12 : yy - h - 12, w: wide, h } };
    } else {
      const same = A.x === B.x;
      const xx = B.x + B.w / 2 + (same ? (pairs(a) ? shift * 1.2 : 0) : 0);
      const endY = down ? B.y : B.y + B.h;
      const under = noteLines.get((down ? p : q).id)!.length;
      if (under) fail(title, `"${(down ? p : q).name}" has a note where an arrow passes. Move the note's words to the caption or the arrow.`);
      points = same
        ? [[xx, down ? A.y + A.h : A.y], [xx, endY]]
        : [[right ? A.x + A.w : A.x, A.y + A.h / 2], [xx, A.y + A.h / 2], [xx, endY]];
      const leftSide = same && pairs(a) && !back;
      const from = same ? (down ? A.y + A.h : B.y + B.h) : down ? B.y - rowGap : B.y + B.h;
      /* Room before the next wall on the side the words are on. */
      const room = walled.filter(({ box }) => from + rowGap > box.y && from < box.y + box.h)
        .flatMap(({ box }) => [box.x, box.x + box.w]).map((v) => (leftSide ? xx - v : v - xx)).filter((v) => v > 0);
      const allowed = Math.min(same && pairs(a) ? 118 : 150, ...room.map((v) => v - 24));
      const lines = wrap(a.says, allowed, LABEL);
      const wide = Math.max(...lines.map((l) => textWidth(l, LABEL)));
      const h = lines.length * LABEL * 1.24;
      label = { lines, box: { x: leftSide ? xx - 10 - wide : xx + 12, y: from + (walls.length ? 30 + (rowGap - 30 - h) / 2 : (rowGap - h) / 2), w: wide, h } };
    }
    const segs: Box[] = points.slice(1).map(([x2, y2], k) => {
      const [x1, y1] = points[k];
      return { x: Math.min(x1, x2), y: Math.min(y1, y2), w: Math.max(Math.abs(x1 - x2), 1), h: Math.max(Math.abs(y1 - y2), 1) };
    });
    for (const o of parts) {
      if (o.id === p.id || o.id === q.id) continue;
      if (segs.some((s) => overlap(s, boxOf(o)))) fail(title, `the arrow "${a.says}" runs through "${o.name}". Move one of them.`);
      if (overlap(label.box, boxOf(o))) fail(title, `the words "${a.says}" cover "${o.name}". Shorten them or move a part.`);
    }
    for (const { box, name } of walled) {
      const sides = [{ ...box, w: 1 }, { ...box, x: box.x + box.w, w: 1 }, { ...box, h: 1 }, { ...box, y: box.y + box.h, h: 1 }];
      if (sides.some((s) => overlap(s, label.box))) fail(title, `the words "${a.says}" run across the wall "${name}". Shorten them.`);
    }
    for (const line of label.lines) if (textWidth(line, LABEL) > label.box.w + 4) fail(title, `"${line}" is too wide for its arrow. Use shorter words or fewer columns.`);
    return { a, i, points, label, segs };
  });
  drawn.forEach((d, i) => drawn.slice(i + 1).forEach((e) => {
    if (overlap(d.label.box, e.label.box)) fail(title, `"${d.a.says}" and "${e.a.says}" are written over each other. Shorten one or move a part.`);
    if (d.segs.some((s) => overlap(s, e.label.box)) || e.segs.some((s) => overlap(s, d.label.box))) fail(title, `one of "${d.a.says}" and "${e.a.says}" is drawn across the other's words. Move a part.`);
    if (d.segs.some((s) => e.segs.some((u) => overlap(s, u)))) fail(title, `the arrows "${d.a.says}" and "${e.a.says}" cross or share a line. Move a part.`);
  }));
  if (!inOrder) for (const p of parts) if (!arrows.some((a) => a.from === p.id || a.to === p.id)) fail(title, `nothing reaches "${p.name}". Connect it or leave it out.`);

  /* A gate wherever an arrow crosses a wall. */
  const gates = drawn.flatMap((d) => d.points.slice(1).flatMap(([x2, y2], k) => {
    const [x1, y1] = d.points[k];
    return walled.flatMap(({ box }) => {
      const out: { x: number; y: number; upright: boolean }[] = [];
      const between = (v: number, m: number, n: number) => v > Math.min(m, n) && v < Math.max(m, n);
      if (y1 === y2 && between(y1, box.y, box.y + box.h)) for (const x of [box.x, box.x + box.w]) if (between(x, x1, x2)) out.push({ x, y: y1, upright: true });
      if (x1 === x2 && between(x1, box.x, box.x + box.w)) for (const yy of [box.y, box.y + box.h]) if (between(yy, y1, y2)) out.push({ x: x1, y: yy, upright: false });
      return out;
    });
  }));

  const steps = inOrder ? parts.slice(1).map((p, i) => ({ A: boxOf(parts[i]), B: boxOf(p) })) : [];
  const words = [
    ...(inOrder ? parts.map((p, i) => `Step ${i + 1}, ${p.name}${p.note ? `: ${p.note}` : ""}.`) : []),
    ...walls.map((w) => `Inside ${w.name}: ${parts.filter((p) => p.at[0] >= w.around[0] && p.at[0] <= w.around[2] && p.at[1] >= w.around[1] && p.at[1] <= w.around[3]).map((p) => p.name).join(", ")}.`),
    ...arrows.map((a, i) => `${i + 1}. ${byId.get(a.from)!.name} to ${byId.get(a.to)!.name}: ${a.says}${a.lost ? " (never arrives)" : ""}.`),
  ];

  return (
    <Sheet title={title} caption={caption} width={W} height={height} legend={legend} words={words}
      owners={[...parts.map((p) => p.owner), ...walls.map((w) => w.owner)]}>
      {[...walled].sort((v, w) => w.box.w * w.box.h - v.box.w * v.box.h).map((w) => (
        <g key={w.name} className={`ocl-dg__wall ocl-dg--${w.owner}`}>
          <rect className="ocl-dg__ground" x={w.box.x} y={w.box.y} width={w.box.w} height={w.box.h} rx="3" />
          <rect className="ocl-dg__brick" x={w.box.x} y={w.box.y} width={w.box.w} height={w.box.h} rx="3" />
          <rect className="ocl-dg__mortar" x={w.box.x} y={w.box.y} width={w.box.w} height={w.box.h} rx="3" />
          <Lines lines={[w.name]} x={w.box.x + 16} y={w.box.y + 23} size={14} anchor="start" className="ocl-dg__wallname" />
        </g>
      ))}
      {gates.map((g, i) => (
        <g key={i} className="ocl-dg__gate" transform={`translate(${g.x} ${g.y})${g.upright ? "" : " rotate(90)"}`}>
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
        return (
          <g key={p.id}>
            <Tile {...b} owner={p.owner} icon={p.icon} name={names.get(p.id)!} />
            {inOrder ? <Seal x={b.x} y={b.y} n={i + 1} /> : null}
            {p.note ? <Lines lines={noteLines.get(p.id)!} x={b.x + b.w / 2} y={b.y + b.h + 24} size={NOTE} className="ocl-dg__note" /> : null}
          </g>
        );
      })}
      {drawn.map(({ a, i, points, label }) => {
        const flat = points[0][1] === points[1][1] && points.length === 2;
        const b = label.box;
        const leftSide = !flat && b.x < points[points.length - 1][0];
        const [sx, sy] = points[0];
        const [tx, ty] = points[1];
        /* Past any gate that stands close to the start, so the number never covers one. */
        const way = tx > sx ? 1 : -1;
        const near = gates.filter((g) => g.upright && g.y === sy && (g.x - sx) * way > 0 && (g.x - sx) * way < 60).map((g) => (g.x - sx) * way);
        const seal = ty === sy ? [sx + way * (near.length ? Math.max(...near) + 21 : 15), sy] : [sx, sy + (ty > sy ? 16 : -16)];
        return (
          <g key={i}>
            <Lines lines={label.lines} size={LABEL} className={`ocl-dg__says${a.bad || a.lost ? " ocl-dg__says--bad" : ""}`}
              anchor={flat ? "middle" : leftSide ? "end" : "start"}
              x={flat ? b.x + b.w / 2 : leftSide ? b.x + b.w : b.x} y={b.y + LABEL} />
            <Seal x={seal[0]} y={seal[1]} n={i + 1} bad={a.bad || a.lost} />
          </g>
        );
      })}
    </Sheet>
  );
}
