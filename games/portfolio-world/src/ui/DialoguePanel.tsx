import { useEffect, useRef } from "react";
import { LINKS, SKILLS } from "../content";
import { useGame, type ChoiceView, type Line } from "../store";
import { choose, closeDialogue } from "../dialogue/engine";

const skillOf = Object.fromEntries(SKILLS.map((s) => [s.id, s]));

function LineView({ line }: { line: Line }) {
  switch (line.kind) {
    case "title":
      return <h2 className="plate">{line.text}</h2>;
    case "voice": {
      const s = skillOf[line.skill];
      return (
        <p className="voice">
          <span className="who" style={{ color: s.colour }}>
            {s.name}
          </span>{" "}
          {line.text}
        </p>
      );
    }
    case "link": {
      const target = LINKS[line.id];
      return (
        <p className="linkline">
          {line.text}{" "}
          {target && (
            <a href={target.href} target="_blank" rel="noreferrer">
              {target.label} ↗
            </a>
          )}
        </p>
      );
    }
    case "chosen":
      return <p className="chosen">— {line.text}</p>;
    default:
      return <p>{line.text}</p>;
  }
}

function ChoiceButton({ c, n }: { c: ChoiceView; n: number }) {
  if (c.kind === "locked") {
    const s = skillOf[c.skill];
    return (
      <li className="choice locked" aria-disabled="true">
        <span className="num">{n}.</span>
        <span className="check" style={{ borderColor: s.colour, color: s.colour }}>
          {s.name} {c.level}
        </span>
        <span>{c.text}</span>
        <span className="why">needs {s.name} {c.level}</span>
      </li>
    );
  }
  const s = c.kind === "check" ? skillOf[c.skill] : null;
  return (
    <li className="choice">
      <button onClick={() => choose(c)}>
        <span className="num">{n}.</span>
        {s && (
          <span className="check" style={{ borderColor: s.colour, color: s.colour }}>
            {s.name} {c.kind === "check" ? c.level : ""}
          </span>
        )}
        <span>{c.text}</span>
      </button>
    </li>
  );
}

export function DialoguePanel() {
  const open = useGame((s) => s.dialogueOpen);
  const lines = useGame((s) => s.lines);
  const choices = useGame((s) => s.choices);
  const scroller = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = scroller.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [lines, choices]);

  return (
    <aside className={`panel ${open ? "open" : ""}`} aria-hidden={!open} aria-live="polite">
      <button className="close" onClick={closeDialogue} aria-label="Close (Esc)">
        ×
      </button>
      <div className="scroll" ref={scroller}>
        {lines.map((l, i) => (
          <LineView key={i} line={l} />
        ))}
        <ol className="choices">
          {choices.map((c, i) => (
            <ChoiceButton key={`${lines.length}-${i}`} c={c} n={i + 1} />
          ))}
        </ol>
      </div>
    </aside>
  );
}
