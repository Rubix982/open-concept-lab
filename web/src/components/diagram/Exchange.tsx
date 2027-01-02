import type { ReactNode } from "react";
import { fail, wrap, Lines, Tile, Seal, Sheet, arrowHead, type Icon, type Key, type Owner } from "./kit";

export type Lane = { id: string; name: string; icon: Icon; owner: Owner };

export type Moment =
  /** A message. `lost` never arrives; `bad` arrives and is an attack or a failure. */
  | { from: string; to: string; says: string; lost?: boolean; bad?: boolean }
  /** Something one side does on its own. */
  | { at: string; does: string; bad?: boolean }
  /** A heading across the whole drawing, for a pause or a new case. */
  | { then: string };

const W = 900;
const TILE_W = 150;
const TILE_H = 104;
const LABEL = 15;

/** Messages between a few parties, read from top to bottom. */
export default function Exchange({ title, caption, legend, lanes, moments }: {
  title: string; caption: string; legend: Key; lanes: Lane[]; moments: Moment[];
}): ReactNode {
  if (lanes.length < 2 || lanes.length > 4) fail(title, "use two to four lanes; with more, the arrows are too long to follow.");
  if (moments.length > 12) fail(title, `${moments.length} moments is too many. Keep it to 12, or split it into two cases.`);
  const edge = lanes.length === 2 ? 210 : 130;
  const pitch = (W - 2 * edge) / (lanes.length - 1);
  const xOf = (id: string, for_: string) => {
    const i = lanes.findIndex((l) => l.id === id);
    if (i < 0) fail(title, `"${for_}" mentions "${id}", which isn't a lane.`);
    return edge + i * pitch;
  };
  const nameOf = (id: string) => lanes.find((l) => l.id === id)!.name;

  let y = 10 + TILE_H + 26;
  let n = 0;
  const words: string[] = [];
  const drawn = moments.map((m, i) => {
    if ("then" in m) {
      const top = y;
      y += 50;
      words.push(`${m.then}:`);
      return (
        <g key={i} className="ocl-dg__then">
          <rect x="24" y={top} width={W - 48} height="30" rx="3" />
          <Lines lines={[m.then]} x={W / 2} y={top + 20} size={14} />
        </g>
      );
    }
    if ("at" in m) {
      const x = xOf(m.at, m.does);
      const boxW = Math.min(250, pitch - 40, 2 * (edge - 24));
      const lines = wrap(m.does, boxW - 22, 14);
      const h = lines.length * 14 * 1.24 + 18;
      const top = y;
      y += h + 22;
      words.push(`${nameOf(m.at)}: ${m.does}.`);
      const owner = m.bad ? "danger" : lanes.find((l) => l.id === m.at)!.owner;
      return (
        <g key={i} className={`ocl-dg__does ocl-dg--${owner}`}>
          <rect className="ocl-dg__print" x={x - boxW / 2 + 3} y={top + 3} width={boxW} height={h} rx="3" />
          <rect className="ocl-dg__paper" x={x - boxW / 2} y={top} width={boxW} height={h} rx="3" />
          <Lines lines={lines} x={x} y={top + 23} size={14} />
        </g>
      );
    }
    n += 1;
    if (!m.says?.trim()) fail(title, `message ${n} needs to say what is sent.`);
    const a = xOf(m.from, m.says);
    const b = xOf(m.to, m.says);
    if (a === b) fail(title, `message ${n} goes from "${m.from}" to itself. Use { at: "${m.from}", does: "…" }.`);
    const dir = b > a ? 1 : -1;
    const lines = wrap(m.says, Math.abs(b - a) - 70, LABEL);
    const lineY = y + lines.length * LABEL * 1.24 + 6;
    y = lineY + 30;
    words.push(`${n}. ${nameOf(m.from)} to ${nameOf(m.to)}: ${m.says}${m.lost ? " (never arrives)" : ""}.`);
    const end = m.lost ? a + (b - a) * 0.68 : b - dir * 3;
    const bad = m.lost || m.bad;
    return (
      <g key={i}>
        <g className={`ocl-dg__arrow${bad ? " ocl-dg__arrow--bad" : ""}`}>
          <path className="line" d={`M${a} ${lineY}H${end}`} />
          {m.lost
            ? <path className="cross" d={`M${end - 8} ${lineY - 8}l16 16m0 -16l-16 16`} />
            : <path className="head" d={arrowHead(end, lineY, dir > 0 ? "r" : "l")} />}
        </g>
        <Lines lines={lines} x={(a + b) / 2} y={lineY - 9 - (lines.length - 1) * LABEL * 1.24} size={LABEL} className={`ocl-dg__says${bad ? " ocl-dg__says--bad" : ""}`} />
        <Seal x={a} y={lineY} n={n} bad={bad} />
      </g>
    );
  });
  const height = y + 4;

  return (
    <Sheet title={title} caption={caption} width={W} height={height} legend={legend} words={words} owners={lanes.map((l) => l.owner)}>
      {lanes.map((l, i) => (
        <path key={l.id} className={`ocl-dg__thread ocl-dg--${l.owner}`} d={`M${edge + i * pitch} ${10 + TILE_H}V${height - 8}`} />
      ))}
      {lanes.map((l, i) => {
        const name = wrap(l.name, TILE_W - 12, 15);
        if (name.length > 2) fail(title, `"${l.name}" needs more than two lines. Shorten it.`);
        return <Tile key={l.id} x={edge + i * pitch - TILE_W / 2} y={10} w={TILE_W} h={TILE_H} owner={l.owner} icon={l.icon} name={name} />;
      })}
      {drawn}
    </Sheet>
  );
}
