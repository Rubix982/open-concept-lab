import type { ReactNode } from "react";
import Layout from "@theme/Layout";
import Link from "@docusaurus/Link";
import useBaseUrl from "@docusaurus/useBaseUrl";

const SITE = "https://rubix982.github.io/prmap/";
const REPO = "https://github.com/Rubix982/prmap";
// Read from prmap's README, docs/accuracy.md and experiments/agent-tokens as of
// 27 December 2026. Nothing here checks them against that repo, so they are a snapshot.
const TALLY: [string, string][] = [
  ["7", "languages it reads"],
  ["491", "merged pull requests it has been run on"],
  ["13", "whole repositories compared with their language's type checker"],
  ["94.8–99.9%", "of the calls the checkers found, found by prmap too"],
  ["97.9–99.99%", "of its solid lines the checkers have too"],
];

function Shot({ name, alt }: { name: string; alt: string }): ReactNode {
  const src = useBaseUrl(`/img/shipped/prmap/${name}.jpg`);
  return (
    <a href={src} target="_blank" rel="noreferrer" className="ocl-ship__shot">
      <img src={src} alt={alt} loading="lazy" decoding="async" />
    </a>
  );
}

function Step({ n, title, shot, alt, children }: {
  n: number; title: string; shot: string; alt: string; children: ReactNode;
}): ReactNode {
  return (
    <li className="ocl-ship__step">
      <div className="ocl-ship__stepText">
        <h3><span className="ocl-ship__stepN">{n}</span>{title}</h3>
        {children}
      </div>
      <Shot name={shot} alt={alt} />
    </li>
  );
}

export default function Prmap(): ReactNode {
  return (
    <Layout
      title="prmap"
      description="A map of a pull request: the methods it changes, the code that calls them, and the calls that no longer fit."
    >
      <div className="ocl-page ocl-ship">
        <p className="ocl-ship__back"><Link to="/shipped">Shipped</Link></p>
        <header className="ocl-ship__head">
          <h1 className="ocl-page__title">prmap</h1>
          <p className="ocl-ship__lede">
            A diff shows what a pull request changed. It doesn't show what else
            calls that code. prmap draws both on one page: every method the pull
            request adds, changes or removes, the code that calls it, and the
            calls that no longer fit.
          </p>
          <p className="ocl-ship__actions">
            <a href={SITE} target="_blank" rel="noreferrer" className="ocl-ship__primary">Try the demo ↗</a>
            <a href={REPO} target="_blank" rel="noreferrer">Code on GitHub ↗</a>
          </p>
          <dl className="ocl-ship__facts">
            <div><dt>Public since</dt><dd>13 December 2026</dd></div>
            <div><dt>Reads</dt><dd>Python, JavaScript, TypeScript, Go, Java, Rust, C#</dd></div>
            <div><dt>Runs</dt><dd>On your own computer</dd></div>
          </dl>
        </header>

        <Shot name="map" alt="The map of a demo pull request: changed methods grouped in boxes by component, lines for the calls between them, and a side panel listing what to look at first." />

        <section className="ocl-ship__section ocl-ship__prose">
          <h2 className="ocl-page__sectionTitle">Why it exists</h2>
          <p>
            To review a pull request, I normally check out the branch, go to the
            methods that changed, and look at who calls them and what they pass.
            With more pull requests coming in, and larger ones now that AI writes
            some of the code, that takes a lot of effort. And a pull request can
            look fine and still break code that is outside its diff.
          </p>
          <p>
            So prmap starts from one question: what can this pull request break
            that I cannot see in it?
          </p>
        </section>

        <section className="ocl-ship__section">
          <h2 className="ocl-page__sectionTitle">What you do with it</h2>
          <ol className="ocl-ship__steps">
            <Step n={1} title="Start from what the diff leaves out" shot="hidden-call"
              alt="A diff with the lines it does not show opened up: add_item calls cart.add_line with two arguments, just above where the diff starts, and is labelled as not shown in the diff.">
              <p>
                In the demo, <code>add_line</code> gains a required price. One
                caller doesn't pass it, and that call is two lines above where the
                diff starts, so a reviewer reading the diff never sees it. The
                shop is made up, but the code runs, and fails with
                a <code>TypeError</code>.
              </p>
            </Step>
            <Step n={2} title="Select a method and see its callers" shot="map-breaks"
              alt="Cart.add_line selected on the map: its one caller is drawn in blue, and the side panel shows the old and new signature, the calling line, and the words: doesn't fit, leaves out price.">
              <p>
                Give prmap a pull request's link and the map opens in your
                browser. Select a method and its callers turn blue. The side panel
                shows each calling line, whether it still fits the new signature,
                and the routes that reach it.
              </p>
              <p>
                A solid line is a call the types prove. A dashed line is a guess,
                and the panel says what the guess rests on.
              </p>
            </Step>
          </ol>
        </section>

        <section className="ocl-ship__section ocl-ship__prose">
          <h2 className="ocl-page__sectionTitle">With an AI agent</h2>
          <p>
            An agent can read the same map as text, or ask about any method
            through prmap's MCP server. I gave Claude Code one question, which
            endpoints a pull request affects, on five pull requests from Apache
            DolphinScheduler, three times each. With prmap's tools the runs cost
            60% less ($0.36 against $0.90) and used 74% fewer tokens, and found 58
            of the 60 affected endpoints against 57 without.
          </p>
          <p>
            Most of that saving came from one large pull request; on the other
            four the tools saved 42% of the tokens. The agents also repeated a
            mistake in the map, naming three wrong endpoints where the plain runs
            named none. prmap now marks that kind of step as likely not taken, and
            a second test on that pull request had no wrong ones. It is one Java
            project, one model, and the question prmap is built for.{" "}
            <a href={`${REPO}/tree/main/experiments/agent-tokens`} target="_blank" rel="noreferrer">Every answer is in the repository</a>.
          </p>
        </section>

        <section className="ocl-ship__section">
          <h2 className="ocl-page__sectionTitle">How accurate it is</h2>
          <dl className="ocl-tally ocl-ship__tally">
            {TALLY.map(([n, label]) => (
              <div key={label}><dt>{label}</dt><dd>{n}</dd></div>
            ))}
          </dl>
          <p className="ocl-page__note">
            The ranges run from the lowest to the highest of the 13
            repositories, which were picked after prmap's rules were
            written.{" "}
            <a href={`${REPO}/blob/main/docs/accuracy.md`} target="_blank" rel="noreferrer">The tables and the method</a>.
          </p>
        </section>

        <section className="ocl-ship__section ocl-ship__prose">
          <h2 className="ocl-page__sectionTitle">What it is still missing</h2>
          <ul>
            <li>It can miss callers, because it does not do full type inference.</li>
            <li>It reads no SQL, templates or configuration, and follows no calls from one language into another.</li>
            <li>It names no routes for Express, gin or axum.</li>
            <li>
              If it gets your code wrong,{" "}
              <a href={`${REPO}/issues`} target="_blank" rel="noreferrer">open an issue</a> with the
              pull request's link.
            </li>
          </ul>
        </section>

        <section className="ocl-ship__section ocl-ship__prose">
          <h2 className="ocl-page__sectionTitle">Try it</h2>
          <p>
            You need git, the GitHub CLI logged in with <code>gh auth login</code>,
            and uv:
          </p>
          <pre><code>{`uvx --from git+https://github.com/Rubix982/prmap \\
  prmap https://github.com/owner/repo/pull/123`}</code></pre>
          <p>To give it to Claude Code:</p>
          <pre><code>{`claude mcp add prmap -- \\
  uvx --from git+https://github.com/Rubix982/prmap \\
  prmap mcp`}</code></pre>
          <p>
            The map is one HTML file that loads nothing from the network. It holds
            the full source of the changed files, so share it only with people who
            may see the repository.
          </p>
          <p className="ocl-ship__actions">
            <a href={SITE} target="_blank" rel="noreferrer" className="ocl-ship__primary">Try the demo ↗</a>
            <a href={REPO} target="_blank" rel="noreferrer">Code on GitHub ↗</a>
          </p>
        </section>

        <p className="ocl-page__foot ocl-ship__sources">
          Written in Python, with tree-sitter to read the code. MIT-licensed.
        </p>
      </div>
    </Layout>
  );
}
