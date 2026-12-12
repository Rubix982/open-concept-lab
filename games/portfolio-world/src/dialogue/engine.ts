// Runs story.ink and turns its output into lines and choices for the panel.

import { Story } from "inkjs";
import compiled from "./story.ink";
import { SKILLS, type Skill } from "../content";
import { useGame, type ChoiceView, type Line } from "../store";

const SKILL_IDS = new Set<string>(SKILLS.map((s) => s.id));
const VOICE = /^([A-Z]{4,}):\s+(.*)$/;
const CHECK = /^(CHECK|LOCKED)\s+(\w+)\s+(\d+)\s*::\s*(.*)$/;

let story: Story | null = null;

export function initStory(): void {
  if (story) return;
  story = new Story(compiled);
  const game = useGame.getState();
  for (const s of SKILLS) {
    game.setSkill(s.id, Number(story.variablesState.$(s.id)));
    story.ObserveVariable(s.id, (_name: string, value: unknown) => {
      const next = Number(value);
      const before = useGame.getState().skills[s.id];
      useGame.getState().setSkill(s.id, next);
      if (next > before) useGame.getState().toast(`${s.name.toUpperCase()} rose to ${next}`, s.colour);
    });
  }
}

function lineFrom(raw: string, tags: string[]): Line[] {
  const text = raw.trim();
  const out: Line[] = [];
  let isTitle = false;
  let link: string | null = null;
  for (const tag of tags) {
    const t = tag.trim();
    if (t === "title") isTitle = true;
    else if (t.startsWith("link:")) link = t.slice(5).trim();
    else if (t.startsWith("question:")) {
      const [q, project = ""] = t.slice(9).split(" @ ");
      const added = useGame.getState().addQuestion({ text: q.trim(), project: project.trim() });
      if (added) {
        const { questions } = useGame.getState();
        useGame.getState().toast(`Open question written in your notebook (${questions.length} found)`, "#e8e0d0");
      }
    }
  }
  if (!text) return out;
  if (isTitle) out.push({ kind: "title", text });
  else if (link) out.push({ kind: "link", text, id: link });
  else {
    const m = VOICE.exec(text);
    const skill = m?.[1].toLowerCase();
    if (m && skill && SKILL_IDS.has(skill)) out.push({ kind: "voice", skill: skill as Skill, text: m[2] });
    else out.push({ kind: "text", text });
  }
  return out;
}

function choicesNow(s: Story): ChoiceView[] {
  return s.currentChoices.map((c) => {
    const m = CHECK.exec(c.text.trim());
    if (m && SKILL_IDS.has(m[2])) {
      const skill = m[2] as Skill;
      const level = Number(m[3]);
      return m[1] === "LOCKED"
        ? { kind: "locked", skill, level, text: m[4] }
        : { kind: "check", index: c.index, skill, level, text: m[4] };
    }
    return { kind: "plain", index: c.index, text: c.text.trim() };
  });
}

/** Runs the story until it needs a choice or ends. Closes the panel when it ends. */
function advance(prefix: Line[]): void {
  if (!story) return;
  const lines = [...prefix];
  while (story.canContinue) {
    const raw = story.Continue() ?? "";
    lines.push(...lineFrom(raw, story.currentTags ?? []));
  }
  const choices = choicesNow(story);
  if (choices.length === 0) {
    useGame.getState().setDialogue(false);
    return;
  }
  useGame.getState().setDialogue(true, lines, choices);
}

export function openKnot(knot: string): void {
  initStory();
  if (!story) return;
  story.ChoosePathString(knot);
  advance([]);
}

export function choose(view: ChoiceView): void {
  if (!story || view.kind === "locked") return;
  const chosen: Line = { kind: "chosen", text: view.text };
  story.ChooseChoiceIndex(view.index);
  advance([...useGame.getState().lines, chosen]);
}

export function closeDialogue(): void {
  useGame.getState().setDialogue(false);
}
