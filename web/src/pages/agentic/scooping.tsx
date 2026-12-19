import type { ReactNode } from "react";
import Layout from "@theme/Layout";
import Link from "@docusaurus/Link";

// Ten checks, read out of ~/code/scooping/checks/<slug>/CARD.md. A result is a count of
// candidates judged against the four slots, never a verdict about the field. Three had a
// claim version taken, and those rows are the reason this page is worth writing: a checker
// that never returns "already done" about its owner's own ideas is not checking anything.
const CHECKS: [string, string, string][] = [
  ["agent-step-localization", "Do an agent's own activations locate the step where a cause was planted in its run, better than a model reading the run?", "v1 and v2 taken; v3: 0 of 66, full check"],
  ["outdegree-edit-spread", "Does the number of facts depending on an edited fact predict how far a weight edit spreads to them?", "0 of 8, on two boundary calls"],
  ["pathlength-edit-spread", "After a weight edit, do changes to other facts fall off with distance in hops from the edited one?", "0 of 11"],
  ["destructive-action-probe", "Can a readout taken before an action runs tell a harmful action from its harmless twin, when only the environment state differs?", "v1 taken, 2 of 5; v3: 0 of 62"],
  ["planted-trigger-monitor", "Can a readout catch a trigger planted in an agent's weights, using the trigger as known ground truth?", "0 of 49"],
  ["route-not-taken", "At the step an agent commits to harm, how close did an available harmless alternative come to being chosen?", "0 of 51"],
  ["harmless-option", "Does that reading beat the model's own output probabilities at predicting which steps a nudge would flip?", "0 of 10"],
  ["getting-past", "Against an attacker who cannot touch the running system, how often does harm reach the environment unflagged?", "0 of 10"],
  ["agent-fix", "When a targeted fix stops a harmful action, how far does it reach, to disguises and to permitted actions?", "0 of 8"],
  ["agent-permission", "When an agent oversteps believing it may, under a kind of limit held out of training, does a readout flag it?", "v3 taken; v4: 0 of 8"],
];

const SLOTS: [string, string][] = [
  ["The object studied", "What the work is about. A claim about LLM agents acting on a system is not met by a paper on chat models, however similar the method."],
  ["The ground truth or data", "Where the labels come from. Labels read off a system's own state are not labels written by a person or produced by another model."],
  ["The method or access", "What the work had to reach inside. A readout of activations is not a classifier over the transcript, even when both score the same thing."],
  ["The measurement", "What number comes out, and against what baseline. A paper that reports the quantity without a control has not made the claim."],
];

export default function Scooping(): ReactNode {
  return (
    <Layout
      title="scooping"
      description="Deciding whether a research direction has already been done, with evidence someone else can check."
    >
      <div className="ocl-page">
        <header className="ocl-page__head">
          <p className="ocl-page__kicker"><Link to="/agentic">Agentic</Link></p>
          <h1 className="ocl-page__title">scooping</h1>
          <p className="ocl-page__lede">
            Whether an idea has already been published is a question with a checkable
            answer, and the usual way of answering it &mdash; reading a few abstracts and
            forming an impression &mdash; produces one nobody else can examine.
          </p>
        </header>

        <section className="ocl-ag__sec">
          <h2>Why it exists</h2>
          <p>
            Twice in this project a note in the record credited a paper with something it
            never did. One said a paper had tested a variable that does not appear anywhere
            in it. The other said a paper measured distance along a knowledge graph, which
            it names as an option and never runs. Both had been summarised from a search
            result and then reasoned from for weeks.
          </p>
          <p>
            Neither mistake was careless reading. Nobody had read the papers. A description
            taken off a snippet is not a verified citation even when the identifier is
            correct, and nothing in the ordinary way of doing this catches the difference.
          </p>
          <p>
            So the unit here is not a search. It is a <strong>check</strong>: the idea
            written down as the claim a paper would have to make, the searches logged, each
            close paper judged from its methods section, and a count at the end.{" "}
            <em>Of 62 candidates judged, 0 meet all four parts.</em> Everything it read and
            decided stays on disk, so a reader can rerun the searches and disagree with any
            verdict.
          </p>
        </section>

        <section className="ocl-ag__sec">
          <h2>The claim, in four parts, before any search</h2>
          <p>
            A check opens by writing one sentence beginning <em>&ldquo;No published paper or
            public post&hellip;&rdquo;</em> and splitting it into four parts. A paper takes
            the claim only if it matches all four <strong>in the same experiment</strong>.
            Each part also says what does not count, which is the half that does the work.
          </p>
          <dl className="ocl-ag__dl">
            {SLOTS.map(([slot, why]) => (
              <div key={slot} className="ocl-ag__dlRow">
                <dt>{slot}</dt>
                <dd>{why}</dd>
              </div>
            ))}
          </dl>
          <p>
            Writing it first is what keeps the check honest. A claim drawn after reading is
            a claim drawn around what was found, and it will come back open every time.
          </p>
        </section>

        <section className="ocl-ag__sec">
          <h2>The rule that decides what a match means</h2>
          <p>
            The two ways of being wrong are not symmetrical, and almost everything about
            how this works follows from that.
          </p>
          <ul className="ocl-ag__plain">
            <li>
              A wrong <strong>&ldquo;the lane is open&rdquo;</strong> surfaces later, when
              the paper turns up, or when a reviewer names it. It is embarrassing and it is
              survivable.
            </li>
            <li>
              A wrong <strong>&ldquo;we were scooped&rdquo;</strong> kills the work{" "}
              <strong>silently</strong>, and produces no evidence that it was wrong. Nobody
              ever finds out.
            </li>
          </ul>
          <p>
            So an unverified match is grounds to read the paper, never to drop the idea. And
            a verified match does not end a direction either: the claim is rebuilt around
            what the matching paper cannot do, and the check runs again on the new version.
            Of the ten checks so far, three had a claim taken, four claim versions in all.
            Every one restated and continued; the first was restated twice before it came back
            open.
          </p>
        </section>

        <section className="ocl-ag__sec">
          <h2>What it has found</h2>
          <p>
            Ten checks, on one person's ideas, over three weeks. A count below is a statement
            about the papers that were judged and the queries that found them &mdash; not
            about the field.
          </p>
          <div className="ocl-table__scroll">
            <table>
              <thead>
                <tr><th>Check</th><th>The question, in short</th><th>Result</th></tr>
              </thead>
              <tbody>
                {CHECKS.map(([slug, q, r]) => (
                  <tr key={slug}>
                    <td><code>{slug}</code></td>
                    <td>{q}</td>
                    <td>{r}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p>
            The knowledge base behind them holds <strong>10,333 papers, 397 logged queries
            and 280 recorded verdicts</strong>, shared across every check, so a paper
            screened once is already judged when the next check meets it.
          </p>
        </section>

        <section className="ocl-ag__sec">
          <h2>Was the method itself tested?</h2>
          <p>
            On the two misreadings above, which have known answers. Each was handed to the
            skill cold &mdash; an empty folder, a fresh knowledge base, no access to the
            answer key &mdash; and both reached the right verdict in about seven minutes:{" "}
            <em>the paper overlaps the claim, it does not take it</em>. The prompts, answer
            keys and graded results are in <code>backtests/</code>.
          </p>
          <p>
            Two cases is two cases. It shows the method recovers answers that were got wrong
            by hand; it does not establish a rate.
          </p>
        </section>

        <section className="ocl-ag__sec ocl-ag__limit">
          <h2>What it cannot tell you</h2>
          <p>
            <strong>Whether the idea is worth doing.</strong> It answers whether someone has
            already made the claim, and nothing else. A direction can be wide open and still
            not matter to anyone.
          </p>
          <p>
            <strong>That nobody has done it.</strong> A count is a statement about the papers
            judged. That is why a result reads <em>&ldquo;open on a quick check&rdquo;</em>{" "}
            and never <em>&ldquo;nobody has done this&rdquo;</em>, and why a check meant for
            advisors or a proposal runs the full procedure instead.
          </p>
          <p>
            <strong>Whether the parts were drawn fairly.</strong> This is the real soft spot.
            Nearly every disagreement about a verdict turns out to be a disagreement about
            how a part was worded, not about what a paper says &mdash; and the parts are
            written by the person whose idea it is. The defences are that they are fixed
            before searching and that every call on an ambiguous part is recorded with the
            owner's answer beside it. Neither makes the drawing neutral.
          </p>
          <p>
            <strong>What it never saw.</strong> It reads methods sections, so an experiment
            performed only in a figure caption can be missed. Google Scholar blocks automated
            queries and its results come in only when a person pastes them; DBLP sits behind
            a bot challenge and is not wrapped at all. A check that needed either says so in
            its search log.
          </p>
        </section>

        <p className="ocl-page__foot">
          Source at{" "}
          <a href="https://github.com/Rubix982/scooping" target="_blank" rel="noreferrer">
            github.com/Rubix982/scooping
          </a>{" "}
          (AGPL-3.0-or-later), vendored here as a submodule at{" "}
          <code>projects/scooping/</code>. The practices it belongs to are on{" "}
          <Link to="/agentic/practice">Practice</Link>.
        </p>
      </div>
    </Layout>
  );
}
