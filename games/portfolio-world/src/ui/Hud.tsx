import { LANDMARKS, LINKS, PLAIN_VERSION, QUESTION_TOTAL, SKILLS, SKILL_MAX } from "../content";
import { useGame } from "../store";

export function Skills() {
  const skills = useGame((s) => s.skills);
  return (
    <section className="skills" aria-label="Your skills">
      <h3>Your skills</h3>
      {SKILLS.map((s) => (
        <div key={s.id} className="skill" title={s.blurb}>
          <span className="name" style={{ color: s.colour }}>
            {s.name}
          </span>
          <span className="pips" aria-label={`${skills[s.id]} of ${SKILL_MAX}`}>
            {Array.from({ length: SKILL_MAX }, (_, i) => (
              <i key={i} style={i < skills[s.id] ? { background: s.colour, borderColor: s.colour } : undefined} />
            ))}
          </span>
        </div>
      ))}
    </section>
  );
}

export function Notebook() {
  const open = useGame((s) => s.notebookOpen);
  const questions = useGame((s) => s.questions);
  const setNotebook = useGame((s) => s.setNotebook);
  return (
    <>
      <button className="notebook-button" onClick={() => setNotebook(!open)}>
        Notebook · {questions.length} of {QUESTION_TOTAL} open questions <kbd>N</kbd>
      </button>
      {open && (
        <section className="notebook" aria-label="Notebook">
          <h3>Open questions</h3>
          {questions.length === 0 ? (
            <p className="muted">Nothing yet. They turn up when you read closely.</p>
          ) : (
            <ol>
              {questions.map((q) => (
                <li key={q.text}>
                  <p>{q.text}</p>
                  {LINKS[q.project] && (
                    <a href={LINKS[q.project].href} target="_blank" rel="noreferrer">
                      {LINKS[q.project].label} ↗
                    </a>
                  )}
                </li>
              ))}
            </ol>
          )}
          {questions.length === QUESTION_TOTAL && (
            <p className="muted">That is every open question on the island.</p>
          )}
        </section>
      )}
    </>
  );
}

export function Hud() {
  const near = useGame((s) => s.near);
  const open = useGame((s) => s.dialogueOpen);
  const toasts = useGame((s) => s.toasts);
  const landmark = LANDMARKS.find((l) => l.id === near);

  return (
    <>
      <Skills />
      <a className="plain" href={PLAIN_VERSION}>
        Plain version ↗
      </a>
      <div className="toasts" role="status">
        {toasts.map((t) => (
          <div key={t.id} className="toast" style={{ borderColor: t.colour ?? "#e8e0d0" }}>
            {t.text}
          </div>
        ))}
      </div>
      {landmark && !open && (
        <div className="prompt">
          <kbd>E</kbd> {landmark.verb} {landmark.name}
        </div>
      )}
      <Notebook />
      <p className="keys">
        <kbd>WASD</kbd> or click to walk · <kbd>E</kbd> enter · <kbd>Esc</kbd> close · <kbd>P</kbd> paint on/off · scroll to zoom
      </p>
    </>
  );
}
