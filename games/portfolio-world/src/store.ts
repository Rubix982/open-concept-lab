import { create } from "zustand";
import type { LandmarkId, Skill } from "./content";

export type Line =
  | { kind: "title"; text: string }
  | { kind: "text"; text: string }
  | { kind: "voice"; skill: Skill; text: string }
  | { kind: "link"; text: string; id: string }
  | { kind: "chosen"; text: string };

export type ChoiceView =
  | { kind: "plain"; index: number; text: string }
  | { kind: "check"; index: number; skill: Skill; level: number; text: string }
  | { kind: "locked"; skill: Skill; level: number; text: string };

export interface Question {
  text: string;
  project: string;
}

export interface Toast {
  id: number;
  text: string;
  colour?: string;
}

/** Where the player should walk to, and which door to open on arrival. */
export interface WalkTarget {
  x: number;
  z: number;
  open?: LandmarkId;
}

interface GameState {
  skills: Record<Skill, number>;
  questions: Question[];
  dialogueOpen: boolean;
  lines: Line[];
  choices: ChoiceView[];
  near: LandmarkId | null;
  notebookOpen: boolean;
  toasts: Toast[];
  walkTarget: WalkTarget | null;

  setSkill: (s: Skill, v: number) => void;
  addQuestion: (q: Question) => boolean;
  setDialogue: (open: boolean, lines?: Line[], choices?: ChoiceView[]) => void;
  setNear: (id: LandmarkId | null) => void;
  setNotebook: (open: boolean) => void;
  toast: (text: string, colour?: string) => void;
  setWalkTarget: (t: WalkTarget | null) => void;
}

let toastId = 0;

export const useGame = create<GameState>((set, get) => ({
  skills: { mechanism: 0, context: 0, craft: 0, skepticism: 1 },
  questions: [],
  dialogueOpen: false,
  lines: [],
  choices: [],
  near: null,
  notebookOpen: false,
  toasts: [],
  walkTarget: null,

  setSkill: (s, v) => set((st) => ({ skills: { ...st.skills, [s]: v } })),
  addQuestion: (q) => {
    if (get().questions.some((x) => x.text === q.text)) return false;
    set((st) => ({ questions: [...st.questions, q] }));
    return true;
  },
  setDialogue: (open, lines, choices) =>
    set((st) => ({
      dialogueOpen: open,
      lines: lines ?? (open ? st.lines : []),
      choices: choices ?? (open ? st.choices : []),
    })),
  setNear: (id) => {
    if (get().near !== id) set({ near: id });
  },
  setNotebook: (open) => set({ notebookOpen: open }),
  toast: (text, colour) => {
    const id = ++toastId;
    set((st) => ({ toasts: [...st.toasts, { id, text, colour }] }));
    setTimeout(() => set((st) => ({ toasts: st.toasts.filter((t) => t.id !== id) })), 3600);
  },
  setWalkTarget: (t) => set({ walkTarget: t }),
}));
