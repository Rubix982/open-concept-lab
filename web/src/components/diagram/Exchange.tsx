import type { ReactNode } from "react";
import { fail, wrap, textWidth, Lines, Tile, Seal, Sheet, arrowHead, type Icon, type Key, type Owner, type View } from "./kit";

export type Lane = { id: string; name: string; icon: Icon; owner: Owner };

export type Moment =
  /** A message. `lost` never arrives; `bad` arrives and is an attack or a failure. */
  | { from: string; to: string; says: string; lost?: boolean; bad?: boolean }
  /** Something one side does on its own. */
  | { at: string; does: string; bad?: boolean }
  /** A heading across the whole drawing, for a pause or a new case. */
  | { then: string };

/** Messages between a few parties, read from top to bottom. */
export default function Exchange({ title, caption, legend, lanes, moments }: {
  title: string; caption: string; legend: Key; lanes: Lane[]; moments: Moment[];
}): ReactNode {
  if (lanes.length < 2 || lanes.length > 4) fail(title, "use two to four lanes; with more, the arrows are too long to follow.");
  if (moments.length > 12) fail(title, `${moments.length} moments is too many. Keep it to 12, or split it into two cases.`);
  const nameOf = (id: string, where: string) => (lanes.find((l) => l.id === id) ?? fail(title, `"${where}" mentions "${id}", which isn't a lane.`)).name;
  let n = 0;
  const words = moments.map((m) => {
    if ("then" in m) return `${m.then}:`;
    if ("at" in m) return `${nameOf(m.at, m.does)}: ${m.does}.`;
    n += 1;
    if (!m.says?.trim()) fail(title, `message ${n} needs to say what is sent.`);
    if (m.from === m.to) fail(title, `message ${n} goes from "${m.from}" to itself. Use { at: "${m.from}", does: "…" }.`);
    return `${n}. ${nameOf(m.from, m.says)} to ${nameOf(m.to, m.says)}: ${m.says}${m.lost ? " (never arrives)" : ""}.`;
  });
  return (
    <Sheet title={title} caption={caption} legend={legend} words={words} owners={lanes.map((l) => l.owner)}
      wide={draw(title, lanes, moments, false)} tall={draw(`${title} (phone layout)`, lanes, moments, true)} />
  );
}

function draw(title: string, lanes: Lane[], moments: Moment[], tall: boolean): View {
  const W = tall ? 400 : 900;
  const few = lanes.length;
  const tileW = tall ? [0, 0, 140, 116, 88][few] : 150;
  const edge = tall ? tileW / 2 + 12 : few === 2 ? 210 : 130;
  const pitch = (W - 2 * edge) / (few - 1);
  const nameSize = tall && few === 4 ? 13 : 15;
  const LABEL = tall ? 14 : 15;
  const margin = tall ? 12 : 24;
  const xOf = (id: string) => edge + lanes.findIndex((l) => l.id === id) * pitch;
  const within = (x: number, w: number) => Math.min(Math.max(x, margin + w / 2), W - margin - w / 2);

  const names = lanes.map((l) => {
    const lines = wrap(l.name, tileW - 8, nameSize);
    if (lines.length > (tall ? 3 : 2)) fail(title, `"${l.name}" needs more than ${tall ? "three" : "two"} lines. Shorten it.`);
    for (const line of lines) if (textWidth(line, nameSize) > tileW + 2) fail(title, `"${line}" is wider than its tile.`);
    return lines;
  });
  const room = tall ? Math.max(...names.map((l) => l.length)) : 2;
  const tileH = 66 + 19 * room;

  let y = 10 + tileH + (tall ? 20 : 26);
  let n = 0;
  const drawn = moments.map((m, i) => {
    if ("then" in m) {
      const lines = wrap(m.then, W - 2 * margin - 20, 14);
      const top = y;
      const h = 13 + lines.length * 17.4;
      y += h + 20;
      return (
        <g key={i} className="ocl-dg__then">
          <rect x={margin} y={top} width={W - 2 * margin} height={h} rx="3" />
          <Lines lines={lines} x={W / 2} y={top + 20} size={14} />
        </g>
      );
    }
    if ("at" in m) {
      const boxW = tall ? 172 : Math.min(250, pitch - 40, 2 * (edge - 24));
      const x = within(xOf(m.at), boxW + 4);
      const lines = wrap(m.does, boxW - 22, 14);
      const h = lines.length * 14 * 1.24 + 18;
      const top = y;
      y += h + 22;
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
    const a = xOf(m.from);
    const b = xOf(m.to);
    const dir = b > a ? 1 : -1;
    /* On a phone the lanes are close, so the words may run past them, higher above the arrow. */
    const lines = wrap(m.says, tall ? Math.max(Math.abs(b - a) - 30, 138) : Math.abs(b - a) - 70, LABEL);
    const lift = tall ? 15 : 9;
    const x = within((a + b) / 2, Math.max(...lines.map((l) => textWidth(l, LABEL))));
    const lineY = y + lines.length * LABEL * 1.24 + lift - 3;
    y = lineY + 30;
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
        <Lines lines={lines} x={x} y={lineY - lift - (lines.length - 1) * LABEL * 1.24} size={LABEL} className={`ocl-dg__says${bad ? " ocl-dg__says--bad" : ""}`} />
        <Seal x={a} y={lineY} n={n} bad={bad} />
      </g>
    );
  });
  const height = y + 4;

  return {
    width: W,
    height,
    body: (
      <>
        {lanes.map((l, i) => (
          <path key={l.id} className={`ocl-dg__thread ocl-dg--${l.owner}`} d={`M${edge + i * pitch} ${10 + tileH}V${height - 8}`} />
        ))}
        {lanes.map((l, i) => (
          <Tile key={l.id} x={edge + i * pitch - tileW / 2} y={10} w={tileW} h={tileH} owner={l.owner} icon={l.icon} name={names[i]} room={room} size={nameSize} />
        ))}
        {drawn}
      </>
    ),
  };
}
