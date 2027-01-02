import type { ReactNode } from "react";
import { useId } from "react";
import Figure from "@site/src/components/Figure";
import "./diagram.css";

/*
 * The shared parts of the technical diagrams: ink, colours, pictograms and
 * checks. They are drawn to sit beside the craft illustrations, so the outlines
 * are heavy, the colours are flat and slightly off their outlines, as in block
 * printing, and a patterned strip runs along the top and bottom.
 *
 * A colour says whose something is, and it means the same in every diagram.
 */
export type Owner = "person" | "ours" | "them" | "outside" | "danger";

export type Icon =
  | "person" | "shop" | "servers" | "vault" | "bank" | "network"
  | "book" | "page" | "key" | "letter" | "scale" | "pot" | "box" | "clock";

export type Key = Partial<Record<Owner, string>>;

/** A broken rule stops the build, and the message says which diagram and how to fix it. */
export function fail(title: string, problem: string): never {
  throw new Error(`Diagram "${title}": ${problem}`);
}

/* Lato averages about 0.52em a character; 0.56 leaves a margin, so a line that
   passes here fits when it is drawn. */
export const textWidth = (s: string, size: number) => s.length * size * 0.56;

/** Wrapped to the width, then evened out so that no word is left alone on the last line. */
export function wrap(text: string, width: number, size: number): string[] {
  const lines = fill(text, width, size);
  let best = lines;
  for (let w = width - 4; lines.length > 1 && w > width / 2; w -= 4) {
    const next = fill(text, w, size);
    if (next.length > lines.length || next.some((l) => textWidth(l, size) > w)) break;
    best = next;
  }
  return best;
}

function fill(text: string, width: number, size: number): string[] {
  const lines: string[] = [];
  for (const word of text.split(/\s+/)) {
    const last = lines[lines.length - 1];
    if (last !== undefined && textWidth(`${last} ${word}`, size) <= width) lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
  }
  return lines;
}

export function Lines({ lines, x, y, size, className, anchor = "middle" }: {
  lines: string[]; x: number; y: number; size: number; className?: string; anchor?: "start" | "middle" | "end";
}): ReactNode {
  return (
    <text className={className} textAnchor={anchor} fontSize={size}>
      {lines.map((l, i) => <tspan key={i} x={x} y={y + i * size * 1.24}>{l}</tspan>)}
    </text>
  );
}

/** Each is drawn in a 48 by 48 square. `f` is filled with the owner's colour. */
const ICONS: Record<Icon, ReactNode> = {
  person: <><path className="f" d="M7 45Q7 27 24 27T41 45z" /><circle className="p" cx="24" cy="15" r="10" /><path d="M13 13Q24 -2 35 13z" className="f" /></>,
  shop: <><path className="p" d="M7 20H41V45H7z" /><path className="f" d="M4 20L9 5H39L44 20Q39 27 34 20Q29 27 24 20Q19 27 14 20Q9 27 4 20z" /><path className="f" d="M18 45V35Q24 27 30 35V45z" /></>,
  servers: <><path className="f" d="M7 5H41V17H7zM7 18H41V30H7zM7 31H41V43H7z" /><path d="M13 11H24M13 24H24M13 37H24" className="l" /><circle className="g" cx="34" cy="11" r="2.6" /><circle className="g" cx="34" cy="24" r="2.6" /><circle className="g" cx="34" cy="37" r="2.6" /></>,
  vault: <><path className="f" d="M3 45V25Q4 12 24 3Q44 12 45 25V45z" /><path className="p" d="M10 45V28Q11 18 24 11Q37 18 38 28V45z" /><path className="g" d="M17 45V32Q18 25 24 20Q30 25 31 32V45z" /></>,
  bank: <><path className="f" d="M4 18L24 4L44 18z" /><path className="p" d="M8 18H40V40H8z" /><path className="f" d="M11 18H17V40H11zM21 18H27V40H21zM31 18H37V40H31zM4 40H44V45H4z" /></>,
  network: <><path className="l" d="M24 12L10 36M24 12L38 36M10 36H38" /><circle className="g" cx="24" cy="11" r="8" /><circle className="f" cx="10" cy="36" r="8" /><circle className="f" cx="38" cy="36" r="8" /></>,
  book: <><path className="f" d="M3 9Q15 5 24 11Q33 5 45 9V42Q33 38 24 44Q15 38 3 42z" /><path className="p" d="M8 13Q17 11 24 16V38Q17 34 8 36zM40 13Q31 11 24 16V38Q31 34 40 36z" /><path className="l" d="M12 20L20 22M12 27L20 29M36 20L28 22M36 27L28 29" /></>,
  page: <><path className="p" d="M4 7H44V42H4z" /><path className="f" d="M4 7H44V16H4z" /><path className="g" d="M11 23H37V34H11z" /><path className="l" d="M16 28.5H32" /></>,
  key: <><circle className="g" cx="15" cy="17" r="11" /><circle className="p" cx="15" cy="17" r="4" /><path className="f" d="M21 25L26 20L44 38L39 43L35 39L31 42L27 38L30 34z" /></>,
  letter: <><path className="p" d="M4 11H44V40H4z" /><path className="f" d="M4 11H44L24 28z" /><circle className="g" cx="24" cy="29" r="5" /></>,
  scale: <><path className="l" d="M24 6V42M8 14H40" /><path className="f" d="M2 27H18Q16 36 10 36T2 27zM30 27H46Q44 36 38 36T30 27zM14 41H34V46H14z" /><path className="l" d="M10 14L3 27M10 14L17 27M38 14L31 27M38 14L45 27" /><circle className="g" cx="24" cy="7" r="4" /></>,
  pot: <><path className="f" d="M15 6H33L30 14Q45 22 41 34Q37 45 24 45T7 34Q3 22 18 14z" /><path className="g" d="M8 27Q24 36 40 27L41 33Q24 42 7 33z" /></>,
  box: <><path className="f" d="M5 14H43V44H5z" /><path className="g" d="M20 14H28V44H20zM5 25H43V32H5z" /><path className="f" d="M24 14Q8 2 11 12Q14 16 24 14Q40 2 37 12Q34 16 24 14" /></>,
  clock: <><circle className="f" cx="24" cy="24" r="20" /><circle className="p" cx="24" cy="24" r="13" /><path className="l" d="M24 15V24L30 28" /></>,
};

export function Pictogram({ icon, x, y, size = 48 }: { icon: Icon; x: number; y: number; size?: number }): ReactNode {
  return (
    <g className="ocl-dg__icon" transform={`translate(${x} ${y}) scale(${size / 48})`}>
      <g className="ocl-dg__rough">{ICONS[icon]}</g>
    </g>
  );
}

/** Somebody or something, as a printed tile: pictogram above, name below. */
export function Tile({ x, y, w, h, owner, icon, name, room, size = 15 }: {
  x: number; y: number; w: number; h: number; owner: Owner; icon: Icon; name: string[];
  /** Lines of name the tile has space for. A shorter name sits lower, so no empty band is left. */
  room: number; size?: number;
}): ReactNode {
  const drop = (room - name.length) * 8;
  return (
    <g className={`ocl-dg__tile ocl-dg--${owner}`}>
      <rect className="ocl-dg__print" x={x + 4} y={y + 4} width={w} height={h} rx="5" />
      <rect className="ocl-dg__paper" x={x} y={y} width={w} height={h} rx="5" />
      <Pictogram icon={icon} x={x + w / 2 - 22} y={y + 9 + drop} size={44} />
      <Lines lines={name} x={x + w / 2} y={y + 71 + drop} size={size} className="ocl-dg__name" />
    </g>
  );
}

/** The number on an arrow, so the text can say "at 3". */
export function Seal({ x, y, n, bad }: { x: number; y: number; n: number; bad?: boolean }): ReactNode {
  return (
    <g className={`ocl-dg__seal${bad ? " ocl-dg__seal--bad" : ""}`}>
      <circle cx={x} cy={y} r="10.5" />
      <text x={x} y={y + 4.3} textAnchor="middle" fontSize="12.5">{n}</text>
    </g>
  );
}

export function arrowHead(x: number, y: number, dir: "l" | "r" | "u" | "d"): string {
  const s = 10;
  const t = 5.5;
  if (dir === "r") return `M${x} ${y}L${x - s} ${y - t}V${y + t}z`;
  if (dir === "l") return `M${x} ${y}L${x + s} ${y - t}V${y + t}z`;
  if (dir === "d") return `M${x} ${y}L${x - t} ${y - s}H${x + t}z`;
  return `M${x} ${y}L${x - t} ${y + s}H${x + t}z`;
}

const STRIP = 14;

/** One drawing of a diagram. Every diagram has two: a wide one, and a tall one for phones. */
export type View = { width: number; height: number; body: ReactNode };

/** The sheet every diagram is printed on: patterned strips, drawing, then the key. */
export function Sheet({ title, caption, owners, legend, words, wide, tall }: {
  title: string; caption: string; owners: Owner[]; legend: Key; words: string[]; wide: View; tall: View;
}): ReactNode {
  const id = `dg${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  if (!title?.trim()) fail("(untitled)", "give it a title that says what it shows.");
  if (!caption?.trim()) fail(title, "give it a caption with the one thing to take away.");
  const used = [...new Set(owners)];
  for (const o of used) if (!legend[o]) fail(title, `the colour "${o}" is used but the legend doesn't say whose it is. Add legend={{ ${o}: "…" }}.`);
  return (
    <Figure plain wide caption={caption}>
      <div className="ocl-dg">
        <Drawing id={`${id}w`} kind="wide" title={title} words={words} view={wide} />
        <Drawing id={`${id}t`} kind="tall" title={title} words={words} view={tall} />
      </div>
      <ul className="ocl-dg__key" aria-label="What the colours mean">
        {used.map((o) => <li key={o} className={`ocl-dg--${o}`}><span aria-hidden="true" />{legend[o]}</li>)}
      </ul>
    </Figure>
  );
}

/* The stylesheet shows one of the two, by the width the figure really has. The
   hidden one is hidden from screen readers too. */
function Drawing({ id, kind, title, words, view: { width, height, body } }: {
  id: string; kind: "wide" | "tall"; title: string; words: string[]; view: View;
}): ReactNode {
  const heading = wrap(title, (width - 48) * 1.12, 20);
  const head = STRIP + 16 + heading.length * 24.8;
  const total = head + height + STRIP;
  return (
    <svg className={`ocl-dg__${kind}`} viewBox={`0 0 ${width} ${total}`} role="img" aria-labelledby={`${id}t ${id}d`}>
      <title id={`${id}t`}>{title}</title>
      <desc id={`${id}d`}>{words.join(" ")}</desc>
      <defs>
        <pattern id={`${id}p`} width="28" height={STRIP} patternUnits="userSpaceOnUse">
          <rect width="28" height={STRIP} className="ocl-dg__strip-a" />
          <path d={`M0 ${STRIP}L7 2L14 ${STRIP}z`} className="ocl-dg__strip-b" />
          <path d={`M14 ${STRIP}L21 2L28 ${STRIP}z`} className="ocl-dg__strip-c" />
        </pattern>
        <filter id={`${id}r`} x="-10%" y="-10%" width="120%" height="120%">
          <feTurbulence type="fractalNoise" baseFrequency="0.025" numOctaves="1" seed="7" />
          <feDisplacementMap in="SourceGraphic" scale="2.4" />
        </filter>
      </defs>
      <rect className="ocl-dg__sheet" width={width} height={total} />
      <rect width={width} height={STRIP} fill={`url(#${id}p)`} />
      <g transform={`translate(0 ${total - STRIP})`}><rect width={width} height={STRIP} fill={`url(#${id}p)`} /></g>
      <Lines className="ocl-dg__title" lines={heading} x={24} y={STRIP + 31} size={20} anchor="start" />
      <g transform={`translate(0 ${head})`} style={{ ["--dg-rough" as string]: `url(#${id}r)` }}>{body}</g>
    </svg>
  );
}
