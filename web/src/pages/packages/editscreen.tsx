import type { ReactNode } from "react";
import Layout from "@theme/Layout";
import Link from "@docusaurus/Link";
import ref from "@site/src/data/editscreen-reference.json";

type Entry = {
  name: string;
  signature: string;
  kind: string;
  prose: string;
  params: [string, string][];
  returns: string;
  raises: [string, string][];
  usage: string;
  members?: Entry[];
};
type Reexport = { name: string; defined_in: string; summary: string };
type Mod = {
  module: string;
  summary: string;
  prose: string;
  entries: Entry[];
  reexports: Reexport[];
};

const slug = (s: string) => s.replace(/\./g, "-");

/** Backticked spans become code; everything else is left as written. */
function Prose({ text }: { text: string }): ReactNode {
  return (
    <>
      {text.split("\n\n").map((para, i) => (
        <p key={i} className="ocl-ref__prose">
          {para.split(/(`[^`]+`)/g).map((bit, j) =>
            bit.startsWith("`") && bit.endsWith("`") ? (
              <code key={j}>{bit.slice(1, -1)}</code>
            ) : (
              <span key={j}>{bit.replace(/\n/g, " ")}</span>
            ),
          )}
        </p>
      ))}
    </>
  );
}

function Fields({ rows, label }: { rows: [string, string][]; label?: string }): ReactNode {
  if (rows.length === 0) return null;
  return (
    <dl className="ocl-ref__fields">
      {label && <dt className="ocl-ref__fieldsLabel">{label}</dt>}
      {rows.map(([n, d]) => (
        <div key={n} className="ocl-ref__field">
          <dt>{label ? n : <code>{n}</code>}</dt>
          <dd>
            <Prose text={d} />
          </dd>
        </div>
      ))}
    </dl>
  );
}

function EntryBlock({ entry, depth = 0 }: { entry: Entry; depth?: number }): ReactNode {
  const Heading = depth === 0 ? "h3" : "h4";
  return (
    <div className={`ocl-ref__entry${depth ? " ocl-ref__entry--member" : ""}`}>
      <Heading id={slug(entry.name)} className="ocl-ref__name">
        {entry.name}
        <span className="ocl-ref__kind">{entry.kind}</span>
      </Heading>
      <pre className="ocl-ref__sig">
        <code>{entry.signature}</code>
      </pre>
      {entry.prose && <Prose text={entry.prose} />}
      <Fields rows={entry.params} />
      {entry.returns && <Fields rows={[["returns", entry.returns]]} />}
      {entry.raises.length > 0 && <Fields rows={entry.raises} />}
      {entry.usage && (
        <>
          <p className="ocl-ref__usageLabel">Usage</p>
          <pre className="ocl-ref__usage">
            <code>{entry.usage}</code>
          </pre>
        </>
      )}
      {entry.members?.map((m) => (
        <EntryBlock key={m.name} entry={m} depth={depth + 1} />
      ))}
    </div>
  );
}

/**
 * The package root is an import surface, not a second place things are
 * defined, so it lists what you can import and where each name lives
 * rather than repeating nine entries that appear again below.
 */
function Reexports({ rows }: { rows: Reexport[] }): ReactNode {
  return (
    <ul className="ocl-ref__reexports">
      {rows.map((r) => (
        <li key={r.name}>
          <a href={`#${slug(r.name)}`}><code>{r.name}</code></a>
          <span className="ocl-ref__from">{r.defined_in}</span>
          <span className="ocl-ref__reSummary">{r.summary}</span>
        </li>
      ))}
    </ul>
  );
}

export default function EditscreenReference(): ReactNode {
  const mods = (ref.modules as Mod[]).filter(
    (m) => m.entries.length > 0 || (m.reexports?.length ?? 0) > 0,
  );
  return (
    <Layout
      title="editscreen reference"
      description="Every public name in editscreen, with its signature, parameters and a runnable example."
    >
      <div className="ocl-page ocl-ref">
        <header className="ocl-page__head">
          <p className="ocl-ref__crumb">
            <Link to="/packages">Packages</Link> › editscreen
          </p>
          <h1 className="ocl-page__title">editscreen reference</h1>
          <p className="ocl-page__lede">
            Every public name, with its real signature, what each argument is
            for, and an example. Version {ref.version}, matcher{" "}
            {ref.matcher_version}.
          </p>
          <p className="ocl-ref__generated">
            Generated from the package's own docstrings by{" "}
            <code>scripts/reference.py</code>, so this page cannot describe a
            version of the code that does not exist. Every example here runs
            under the test suite — nothing in the package needs a model, a key
            or a network — so an example that stopped being true would fail the
            build rather than quietly mislead you.
          </p>
        </header>

        <nav className="ocl-ref__toc" aria-label="Modules">
          {mods.map((m) => (
            <a key={m.module} href={`#${slug(m.module)}`}>
              {m.module}
            </a>
          ))}
        </nav>

        {mods.map((m) => (
          <section key={m.module} className="ocl-ref__module">
            <h2 id={slug(m.module)} className="ocl-ref__moduleName">
              {m.module}
            </h2>
            {m.prose && <Prose text={m.prose} />}
            {m.reexports?.length > 0 && <Reexports rows={m.reexports} />}
            {m.entries.map((e) => (
              <EntryBlock key={e.name} entry={e} />
            ))}
          </section>
        ))}
      </div>
    </Layout>
  );
}
