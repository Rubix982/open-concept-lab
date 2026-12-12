// Everything on the island that is not 3D geometry or dialogue.

export const SITE = "https://rubix982.github.io/open-concept-lab";

export const PLAIN_VERSION = `${SITE}/research`;

export type Skill = "mechanism" | "context" | "craft" | "skepticism";

export const SKILLS: { id: Skill; name: string; colour: string; blurb: string }[] = [
  { id: "mechanism", name: "Mechanism", colour: "#6fb3a8", blurb: "how a thing works inside" },
  { id: "context", name: "Context", colour: "#a99ad0", blurb: "where it sits among other work" },
  { id: "craft", name: "Craft", colour: "#d4a04c", blurb: "how it was built" },
  { id: "skepticism", name: "Skepticism", colour: "#d0614c", blurb: "whether it holds" },
];

export const SKILL_MAX = 3;

/** Targets for `# link: <id>` tags and the notebook. */
export const LINKS: Record<string, { href: string; label: string }> = {
  "edit-slice": { href: `${SITE}/notebook/edit-slice/`, label: "edit-slice in the notebook" },
  "claim-graph": { href: `${SITE}/notebook/claim-graph/`, label: "claim-graph in the notebook" },
  opz: { href: "https://github.com/Rubix982/opz", label: "opz on GitHub" },
};

/** How many `# question:` tags exist in story.ink. Checked by scripts/check-ink.mjs. */
export const QUESTION_TOTAL = 4;

export type LandmarkId = "archive" | "stones" | "workshop";

export interface Landmark {
  id: LandmarkId;
  name: string;
  /** Centre of the structure on the ground plane (x, z). */
  at: [number, number];
  /** Radius the player cannot walk inside. 0 means the structure handles its own colliders. */
  solid: number;
  /** Distance from the centre, toward the island's middle, where the player stands to enter. */
  door: number;
  verb: string;
}

export const LANDMARKS: Landmark[] = [
  { id: "archive", name: "the Archive", at: [-9.5, -9.5], solid: 3.6, door: 4.6, verb: "Enter" },
  { id: "stones", name: "the Stone Circle", at: [8.5, -10], solid: 0, door: 4.8, verb: "Step into" },
  { id: "workshop", name: "the Workshop", at: [-11.5, 7], solid: 3.3, door: 4.4, verb: "Enter" },
];

export const SPAWN: [number, number] = [0, 1.5];

/** Door position: from the landmark's centre toward the spawn point. */
export function doorOf(l: Landmark): [number, number] {
  const dx = SPAWN[0] - l.at[0];
  const dz = SPAWN[1] - l.at[1];
  const d = Math.hypot(dx, dz);
  return [l.at[0] + (dx / d) * l.door, l.at[1] + (dz / d) * l.door];
}

/** Rotation (around y) that turns a landmark's front (+z) toward the spawn point. */
export function facingOf(l: Landmark): number {
  return Math.atan2(SPAWN[0] - l.at[0], SPAWN[1] - l.at[1]);
}
