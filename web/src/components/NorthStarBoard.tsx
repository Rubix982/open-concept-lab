import { useEffect, useRef, useState, type ReactNode } from "react";
import { Glance, Stat } from "@site/src/components/Paper";

/**
 * The North Star as a board: a row for each stage, and in it what is done, in progress, next,
 * planned and still open. Every item sits at one level, one question to a card, because the
 * stage notes it is drawn from nest stages, steps, claim versions and threads, and that nesting
 * was what made the direction hard to picture.
 *
 * The record is `ai/agent-recorder/board.yml`. The page imports it, and `plugins/board-loader.cjs`
 * checks its rules when the site builds (at most one item in progress, one Next per stage).
 * Not registered in MDXComponents on purpose: only the page that imports it should carry it.
 */
export type BoardStatus = "done" | "now" | "next" | "planned" | "question";

export type BoardLane = {
  id: string;
  /** "1" to "6" for a stage; a word for a lane that is not one. */
  label: string;
  name: string;
  question: string;
  checked?: string;
  fails_if?: string;
  /** Repo path of the note that holds the stage's detail. */
  note: string;
};

export type BoardItem = {
  lane: string;
  status: BoardStatus;
  title: string;
  text?: string;
  /** YYYY-MM-DD, when it was done or decided. */
  date?: string;
  /** Repo path of the file that holds its detail. */
  link: string;
  /** A decision that is mine to make. */
  yours?: boolean;
  parked?: boolean;
};

export type Board = {
  meta: { title: string; as_of: string; goal: string; horizon: string; repo: string };
  lanes: BoardLane[];
  items: BoardItem[];
};

const COLUMNS: [BoardStatus, string][] = [
  ["done", "Done"],
  ["now", "Now"],
  ["next", "Next"],
  ["planned", "Planned"],
  ["question", "Open questions"],
];

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August",
  "September", "October", "November", "December"];

/** From the string itself: a date-only string parsed by Date is read as UTC. */
function longDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
}

function shortDate(iso: string): string {
  const [, m, d] = iso.split("-").map(Number);
  return `${d} ${MONTHS[m - 1].slice(0, 3)}`;
}

const isStage = (l: BoardLane) => /^\d+$/.test(l.label);
const DONE_KEY = "ocl-board-show-done";

function Source({ repo, path }: { repo: string; path: string }): ReactNode {
  return (
    <a href={repo + path} target="_blank" rel="noreferrer">
      {path.split("/").pop()}
    </a>
  );
}

function Card({ item, repo }: { item: BoardItem; repo: string }): ReactNode {
  const cls = ["ocl-board__card", `ocl-board__card--${item.status}`];
  if (item.yours) cls.push("ocl-board__card--yours");
  if (item.parked) cls.push("ocl-board__card--parked");
  return (
    <div className={cls.join(" ")}>
      {item.yours ? (
        <p className="ocl-board__tag">
          My call · <a href="#ocl-board-calls">details above</a>
        </p>
      ) : null}
      {item.parked ? <p className="ocl-board__tag ocl-board__tag--parked">Parked</p> : null}
      <p className="ocl-board__title">{item.title}</p>
      {item.text && !item.yours ? <p className="ocl-board__text">{item.text}</p> : null}
      <p className="ocl-board__foot">
        {item.date ? `${shortDate(item.date)} · ` : null}
        <Source repo={repo} path={item.link} />
      </p>
    </div>
  );
}

export default function NorthStarBoard({ board }: { board: Board }): ReactNode {
  const { meta, lanes, items } = board;
  const [only, setOnly] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [showDone, setShowDone] = useState(true);
  const boardHead = useRef<HTMLHeadingElement>(null);
  const ids = lanes.map((l) => l.id);
  const toBoard = () => requestAnimationFrame(() => boardHead.current?.scrollIntoView({ block: "start" }));

  // One stage at a time, as #stage-3 in the address, so a stage can be linked to.
  useEffect(() => {
    const read = () => {
      const h = decodeURIComponent(window.location.hash.slice(1));
      setOnly(ids.includes(h) ? h : null);
      if (ids.includes(h)) toBoard();
    };
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);

  const pick = (id: string | null, scroll: boolean) => {
    setOnly(id);
    const { pathname, search } = window.location;
    window.history.replaceState(window.history.state, "", pathname + search + (id ? `#${id}` : ""));
    if (scroll) toBoard();
  };

  useEffect(() => {
    try {
      setShowDone(localStorage.getItem(DONE_KEY) !== "0");
    } catch {
      /* storage refused: keep the default */
    }
  }, []);

  const toggleDone = (on: boolean) => {
    setShowDone(on);
    try {
      localStorage.setItem(DONE_KEY, on ? "1" : "0");
    } catch {
      /* storage refused: the choice lasts for this visit */
    }
  };

  const of = (lane: string, status: BoardStatus) =>
    items.filter((i) => i.lane === lane && i.status === status);
  const count = (status: BoardStatus) => items.filter((i) => i.status === status).length;
  const now = items.filter((i) => i.status === "now");
  const calls = items.filter((i) => i.yours);
  const laneName = (id: string) => {
    const l = lanes.find((x) => x.id === id);
    return l ? (isStage(l) ? `Stage ${l.label}, ${l.name}` : l.name) : id;
  };

  const q = query.trim().toLowerCase();
  const hit = (i: BoardItem) => !q || `${i.title} ${i.text ?? ""}`.toLowerCase().includes(q);
  const shownLanes = lanes
    .filter((l) => !only || l.id === only)
    .map((l) => ({
      lane: l,
      cols: COLUMNS.map(([status, name]) => ({
        status,
        name,
        cards: of(l.id, status).filter(hit).filter((i) => showDone || status !== "done"),
      })),
    }))
    .filter(({ cols }) => !q || cols.some((c) => c.cards.length));

  return (
    <div className="ocl-board ocl-wide">
      <p className="ocl-board__goal">{meta.goal}</p>
      <p className="ocl-board__asof">
        As of {longDate(meta.as_of)}. Horizon: {meta.horizon} Kept in{" "}
        <Source repo={meta.repo} path="ai/agent-recorder/board.yml" />.
      </p>

      <Glance>
        <Stat value={now.length} label="in progress" note={now.length ? now[0].title : "one card at a time"} />
        <Stat value={calls.length} label="my calls" note="decisions waiting on me" />
        <Stat value={count("done")} label="done" />
        <Stat value={count("next") + count("planned")} label="steps to do" />
        <Stat value={count("question")} label="open questions" />
      </Glance>

      <h2>The road</h2>
      <div className="ocl-board__tiles">
        {lanes.map((l) => {
          const done = of(l.id, "done").length;
          const todo = of(l.id, "now").length + of(l.id, "next").length + of(l.id, "planned").length;
          const open = of(l.id, "question").length;
          const pct = done + todo ? Math.round((100 * done) / (done + todo)) : 0;
          return (
            <button
              key={l.id}
              type="button"
              className="ocl-board__tile"
              aria-pressed={only === l.id}
              onClick={() => pick(only === l.id ? null : l.id, only !== l.id)}
            >
              <span className={`ocl-board__num${isStage(l) ? "" : " ocl-board__num--word"}`}>{l.label}</span>
              <span className="ocl-board__name">{l.name}</span>
              <span className="ocl-board__bar" aria-hidden="true">
                <i style={{ width: `${pct}%` }} />
              </span>
              <span className="ocl-board__tally">
                {done} done · {todo} to do · {open} open
              </span>
            </button>
          );
        })}
      </div>

      <h2 id="ocl-board-calls">Waiting on me</h2>
      <ul className="ocl-board__calls">
        {calls.map((i) => (
          <li key={i.title}>
            <span className="ocl-board__where">{laneName(i.lane)}</span>
            <b>{i.title}</b>
            <p>
              {i.text} <Source repo={meta.repo} path={i.link} />
            </p>
          </li>
        ))}
      </ul>

      <h2 ref={boardHead}>The board</h2>
      <div className="ocl-filter__areas ocl-board__stages" role="group" aria-label="Stage">
        <button type="button" className="ocl-filter__chip" aria-pressed={!only} onClick={() => pick(null, false)}>
          All stages
        </button>
        {lanes.map((l) => (
          <button
            key={l.id}
            type="button"
            className="ocl-filter__chip"
            aria-pressed={only === l.id}
            onClick={() => pick(l.id, false)}
          >
            {isStage(l) ? `${l.label} · ${l.name}` : l.name}
          </button>
        ))}
      </div>
      <div className="ocl-filter__row ocl-board__controls">
        <input
          id="ocl-board-search"
          type="search"
          className="ocl-filter__search"
          placeholder="Search cards"
          aria-label="Search cards"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <label className="ocl-board__toggle" htmlFor="ocl-board-done">
          <input id="ocl-board-done" type="checkbox" checked={showDone} onChange={(e) => toggleDone(e.target.checked)} />
          Show done
        </label>
      </div>

      {shownLanes.length ? (
        shownLanes.map(({ lane: l, cols }) => (
          <section key={l.id} id={l.id} className="ocl-board__lane">
            <header className="ocl-board__lanehead">
              <span className={`ocl-board__num${isStage(l) ? "" : " ocl-board__num--word"}`}>{l.label}</span>
              <h3 className="ocl-board__lanename">{l.name}</h3>
              <p className="ocl-board__question">{l.question}</p>
              <p className="ocl-board__facts">
                {l.checked ? (
                  <>
                    <b>Checked:</b> {l.checked}{" "}
                  </>
                ) : null}
                {l.fails_if ? (
                  <>
                    <b>Fails if:</b> {l.fails_if}{" "}
                  </>
                ) : null}
                Detail: <Source repo={meta.repo} path={l.note} />
              </p>
            </header>
            <div className="ocl-board__cols">
              {cols.map((c) => (
                <div key={c.status} className={`ocl-board__col${c.cards.length ? "" : " ocl-board__col--empty"}`}>
                  <h4 className="ocl-board__colhead">
                    {c.name}
                    <span>{c.cards.length || ""}</span>
                  </h4>
                  {c.cards.length ? (
                    c.cards.map((i) => <Card key={i.title} item={i} repo={meta.repo} />)
                  ) : (
                    <p className="ocl-board__none">—</p>
                  )}
                </div>
              ))}
            </div>
          </section>
        ))
      ) : (
        <p className="ocl-board__none">No card matches that search.</p>
      )}

      {only ? (
        <nav className="ocl-board__step" aria-label="Other stages">
          {[ids.indexOf(only) - 1, ids.indexOf(only) + 1].map((n, k) =>
            n >= 0 && n < lanes.length ? (
              <button key={k} type="button" className="ocl-filter__chip" onClick={() => pick(lanes[n].id, true)}>
                {k === 0 ? "← " : ""}
                {isStage(lanes[n]) ? `Stage ${lanes[n].label}, ${lanes[n].name}` : lanes[n].name}
                {k === 1 ? " →" : ""}
              </button>
            ) : (
              <span key={k} />
            ),
          )}
        </nav>
      ) : null}
    </div>
  );
}
