// Where everything stands on the island. Seeded, so the island is the same on every load.

import { LANDMARKS, SPAWN, doorOf } from "../content";

export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Distance from the island's centre to its grassy edge, at world angle atan2(z, x). */
export function islandRadius(angle: number): number {
  return 23 + 1.6 * Math.sin(3 * angle + 0.5) + 1.0 * Math.sin(5 * angle + 1.3) + 0.6 * Math.sin(9 * angle + 2.1);
}

/** How far the player may walk from the centre at a given angle. */
export function walkRadius(angle: number): number {
  return islandRadius(angle) - 1.3;
}

export interface Segment {
  from: [number, number];
  to: [number, number];
}

/** Paths from the spawn point to each door. */
export const PATHS: Segment[] = LANDMARKS.map((l) => ({ from: SPAWN, to: doorOf(l) }));

function distToSegment(x: number, z: number, s: Segment): number {
  const [ax, az] = s.from;
  const [bx, bz] = s.to;
  const vx = bx - ax;
  const vz = bz - az;
  const t = Math.max(0, Math.min(1, ((x - ax) * vx + (z - az) * vz) / (vx * vx + vz * vz)));
  return Math.hypot(x - (ax + t * vx), z - (az + t * vz));
}

export interface Tree {
  x: number;
  z: number;
  scale: number;
  kind: "conifer" | "broadleaf";
  colour: string;
  turn: number;
}

export interface Rock {
  x: number;
  z: number;
  scale: number;
  turn: number;
}

export interface Patch {
  x: number;
  z: number;
  r: number;
  colour: string;
}

const LEAVES = ["#56683f", "#6b7a43", "#7f7a3a", "#4c5f45", "#9a6b34", "#a07a3a"];
const GROUND = ["#6f7c4c", "#808454", "#66744a", "#8c8656", "#5f6d47"];

function clearOf(x: number, z: number, margin: number): boolean {
  if (Math.hypot(x - SPAWN[0], z - SPAWN[1]) < 4 + margin) return false;
  for (const l of LANDMARKS) {
    const keep = (l.solid || 4.2) + 2.4 + margin;
    if (Math.hypot(x - l.at[0], z - l.at[1]) < keep) return false;
    const [dx, dz] = doorOf(l);
    if (Math.hypot(x - dx, z - dz) < 2.5 + margin) return false;
  }
  for (const p of PATHS) if (distToSegment(x, z, p) < 1.7 + margin) return false;
  return true;
}

function scatter<T>(seed: number, count: number, edge: number, margin: number, make: (x: number, z: number, r: () => number) => T): T[] {
  const r = rng(seed);
  const out: T[] = [];
  let tries = 0;
  while (out.length < count && tries++ < count * 60) {
    const a = r() * Math.PI * 2;
    const d = Math.sqrt(r()) * (walkRadius(a) - edge);
    const x = Math.cos(a) * d;
    const z = Math.sin(a) * d;
    if (!clearOf(x, z, margin)) continue;
    if (out.some((o) => Math.hypot((o as { x: number }).x - x, (o as { z: number }).z - z) < 1.8)) continue;
    out.push(make(x, z, r));
  }
  return out;
}

export const TREES: Tree[] = scatter(7, 58, 0.6, 0, (x, z, r) => ({
  x,
  z,
  scale: 0.8 + r() * 0.7,
  kind: r() < 0.45 ? "conifer" : "broadleaf",
  colour: LEAVES[Math.floor(r() * LEAVES.length)],
  turn: r() * Math.PI * 2,
}));

export const ROCKS: Rock[] = scatter(19, 18, 0.2, -0.6, (x, z, r) => ({
  x,
  z,
  scale: 0.35 + r() * 0.55,
  turn: r() * Math.PI * 2,
}));

export const PATCHES: Patch[] = (() => {
  const r = rng(31);
  return Array.from({ length: 34 }, () => {
    const a = r() * Math.PI * 2;
    const size = 1.5 + r() * 3;
    const d = Math.sqrt(r()) * (islandRadius(a) - size - 1.5);
    return { x: Math.cos(a) * d, z: Math.sin(a) * d, r: size, colour: GROUND[Math.floor(r() * GROUND.length)] };
  });
})();

/** Stepping stones along each path. */
export const STEPS: { x: number; z: number; r: number; turn: number }[] = (() => {
  const r = rng(43);
  const out: { x: number; z: number; r: number; turn: number }[] = [];
  for (const p of PATHS) {
    const len = Math.hypot(p.to[0] - p.from[0], p.to[1] - p.from[1]);
    const n = Math.floor(len / 1.05);
    for (let i = 1; i < n; i++) {
      const t = i / n;
      out.push({
        x: p.from[0] + (p.to[0] - p.from[0]) * t + (r() - 0.5) * 0.45,
        z: p.from[1] + (p.to[1] - p.from[1]) * t + (r() - 0.5) * 0.45,
        r: 0.32 + r() * 0.18,
        turn: r() * Math.PI,
      });
    }
  }
  return out;
})();

/** Lamp posts: one beside each path, two thirds of the way to the door. */
export const LAMPS: [number, number][] = PATHS.map((p) => {
  const t = 0.62;
  const x = p.from[0] + (p.to[0] - p.from[0]) * t;
  const z = p.from[1] + (p.to[1] - p.from[1]) * t;
  const len = Math.hypot(p.to[0] - p.from[0], p.to[1] - p.from[1]);
  // Step 1.3 to the path's right.
  return [x + ((p.to[1] - p.from[1]) / len) * 1.3, z - ((p.to[0] - p.from[0]) / len) * 1.3];
});

/** The standing stones of the claim-graph circle, in world coordinates. */
export const STONE_RING = 3.6;
export const STONE_COUNT = 8;

export interface Circle {
  x: number;
  z: number;
  r: number;
}

/** Everything the player cannot walk through. */
export const COLLIDERS: Circle[] = (() => {
  const out: Circle[] = [];
  for (const l of LANDMARKS) {
    if (l.solid > 0) out.push({ x: l.at[0], z: l.at[1], r: l.solid });
  }
  const stones = LANDMARKS.find((l) => l.id === "stones");
  if (stones) {
    out.push({ x: stones.at[0], z: stones.at[1], r: 0.8 });
    for (let i = 0; i < STONE_COUNT; i++) {
      const a = (i / STONE_COUNT) * Math.PI * 2 + 0.2;
      out.push({ x: stones.at[0] + Math.cos(a) * STONE_RING, z: stones.at[1] + Math.sin(a) * STONE_RING, r: 0.55 });
    }
  }
  for (const t of TREES) out.push({ x: t.x, z: t.z, r: 0.45 * t.scale });
  for (const k of ROCKS) out.push({ x: k.x, z: k.z, r: 0.6 * k.scale });
  for (const [x, z] of LAMPS) out.push({ x, z, r: 0.25 });
  out.push({ x: SPAWN[0] - 1.6, z: SPAWN[1] - 1.2, r: 0.3 }); // signpost
  return out;
})();

export const SIGNPOST: [number, number] = [SPAWN[0] - 1.6, SPAWN[1] - 1.2];
