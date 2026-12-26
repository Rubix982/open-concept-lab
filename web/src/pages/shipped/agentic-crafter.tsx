import type { ReactNode } from "react";
import Layout from "@theme/Layout";
import Link from "@docusaurus/Link";
import useBaseUrl from "@docusaurus/useBaseUrl";

const REPO = "https://github.com/Rubix982/agentic-crafter";
// Read from the agentic-crafter README, its skills' lookup.py and its experiments folder
// as of 26 December 2026. Nothing here checks them against that repo, so they are a snapshot.
const TALLY: [string, string][] = [
  ["433", "system-design cards"],
  ["55", "company and product cards"],
  ["38", "coding-style cards"],
  ["6", "diagram cards"],
  ["20", "words at most in each quote, checked against its page"],
  ["65", "experiments on record, including the ones it lost"],
  ["0", "Python packages to install"],
];

function Shot({ name, alt }: { name: string; alt: string }): ReactNode {
  const src = useBaseUrl(`/img/shipped/agentic-crafter/${name}.jpg`);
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

export default function AgenticCrafter(): ReactNode {
  return (
    <Layout
      title="Agentic Crafter"
      description="Claude Code skills that check work against the books and public sources of a field (system design, coding, company building, diagrams), and an entry point that puts several of them on one problem at once."
    >
      <div className="ocl-page ocl-ship">
        <p className="ocl-ship__back"><Link to="/shipped">Shipped</Link></p>
        <header className="ocl-ship__head">
          <h1 className="ocl-page__title">Agentic Crafter</h1>
          <p className="ocl-ship__lede">
            Claude Code skills, called brains, that check work against the books
            and public sources of a field: system design, coding, company
            building and diagrams. A fifth skill, crafter, puts several brains on
            one problem at once. Claude writes the answer from the problem first;
            the brains check it, and change it only where a cited card changes
            what to do.
          </p>
          <p className="ocl-ship__actions">
            <a href={REPO} target="_blank" rel="noreferrer" className="ocl-ship__primary">Code on GitHub ↗</a>
            <a href={`${REPO}#readme`} target="_blank" rel="noreferrer">README ↗</a>
          </p>
          <dl className="ocl-ship__facts">
            <div><dt>Started</dt><dd>28 November 2026</dd></div>
            <div><dt>Brains</dt><dd>Four, a drawing skill, and crafter</dd></div>
            <div><dt>Runs</dt><dd>In Claude Code, on your machine</dd></div>
          </dl>
        </header>

        <Shot name="search" alt="A terminal: crafter searched with one question about launching a paid subscription product, and the top cards from each of the four brains below it, from payment consent and card data to testing first, pricing and diagrams." />

        <section className="ocl-ship__section ocl-ship__prose">
          <h2 className="ocl-page__sectionTitle">Why it exists</h2>
          <p>
            A model can answer a design, coding or business question fluently
            from memory. What it does not do unprompted is check that answer
            against where the hard-won detail lives: the failure story, the
            branch that depends on your situation, the page that says when the
            advice does not apply.
          </p>
          <p>
            Agentic Crafter keeps that detail as cards, one brain per field, each
            with its own sources and its own limits. Real problems cross fields:
            a product launch is a design question, a coding question and a
            business question at once. Crafter brings the brains a problem needs
            to it together, each answering in its own terms.
          </p>
        </section>

        <section className="ocl-ship__section">
          <h2 className="ocl-page__sectionTitle">What you do with it</h2>
          <ol className="ocl-ship__steps">
            <Step n={1} title="Answer first, then check against the cards" shot="card"
              alt="A terminal showing one card in full: the question whether a retried payment can charge twice, what it drives, four if-then branches, when to skip it, the failure it prevents, its source in Stripe's API reference, the quote, and when that quote was checked.">
              <p>
                Ask in Claude Code, as you would anyway. Claude writes its answer
                from your situation first, then searches the cards (crafter ranks
                them within each brain, so the large system-design brain does not
                drown the small ones) and changes the answer only where a card
                changes what to do. The sources of those changes go in one
                closing line.
              </p>
              <p>
                A card is one question worth asking, with what the answer
                drives, its branches, when it can be skipped, a real failure
                where the source has one, and the source with a quote checked
                against its page.
              </p>
            </Step>
            <Step n={2} title="Cut a design down to a first release" shot="roundtrip"
              alt="A diagram: a full system design passes through the coding brain, the company brain, the coding brain again and the system-design brain, each handing the next its verdict, and comes out as a first release.">
              <p>
                For a product with a full system design and a small team,
                crafter can run the round trip: forward through the coding brain
                (effort, risk and what is hard to undo, per capability) and the
                company brain (build, buy, do by hand or drop), then back,
                keeping each design decision with the failure it prevents and
                deferring the rest with a stated reason. Each step hands the next
                at most 300 words.
              </p>
            </Step>
          </ol>
        </section>

        <section className="ocl-ship__section">
          <h2 className="ocl-page__sectionTitle">What it holds</h2>
          <dl className="ocl-tally ocl-ship__tally">
            {TALLY.map(([n, label]) => (
              <div key={label}><dt>{label}</dt><dd>{n}</dd></div>
            ))}
          </dl>
          <p className="ocl-page__note">
            The system-design cards alone draw on about twenty-five books and on
            official standards and documentation (OWASP, NIST, IETF, W3C,
            vendors' own docs); the other brains add their own, from SICP and
            Clean Code to The Lean Startup and the C4 model. The books and saved pages are not in the repository, because
            they belong to their owners; what ships is the record of where each
            quote was found when it was checked, and the URL of every web
            source.
          </p>
        </section>

        <section className="ocl-ship__section ocl-ship__prose">
          <h2 className="ocl-page__sectionTitle">What the tests found</h2>
          <dl className="ocl-ship__choices">
            <dt>Answer first, cards second</dt>
            <dd>
              The first instructions had Claude write from the cards, with
              citations in the body. Judged blind, those answers lost to plain
              answers in every brain: 6.0 against 8.5 out of 10 for system
              design, 5.7 against 8.6 for company questions, 6.5 against 8.6 for
              code. The citations crowded out advice about the user's situation.
              With the order reversed (answer first, check against the cards,
              sources in one closing line), system design scored 8.6 against 7.6
              and was picked best in 21 of 24 judgments, company questions 7.9
              against 8.0, and code 7.7 against 8.0.
            </dd>

            <dt>Every quote checked against its page</dt>
            <dd>
              An audit script opens the cited page for every system-design card
              and looks for the quote. Of 279 quotes cited by page, 276 are on
              that page, 2 start there and run onto the next, and 1, a pull-quote
              both PDF extractions scramble, was confirmed by eye. Of 48 cited
              by section of a web page, 37 are in that section and 11 were found
              elsewhere in the saved page.
            </dd>

            <dt>Search is a check, not the reader</dt>
            <dd>
              Searching with a whole design point put 39% of the right cards
              from the original test set in the top 20, and 69% of the right
              cards among the newest. Under half is not enough to rely on, so
              the system-design brain reads its full index first and uses search
              as a check.
            </dd>

            <dt>Tests that survive a refactor</dt>
            <dd>
              Asked to test a 44-line billing job, plain Claude's tests caught
              all 20 planted bugs, but 40 of its 53 tests broke when the code
              passed the same values by keyword, because they asserted exact
              calls on mocks. With the coding brain the tests caught the same 20
              bugs and 1 of 49 broke. One task, three runs each.
            </dd>

            <dt>The round trip, by model and by person</dt>
            <dd>
              Claude judges preferred round-trip first releases to a plain
              "cut this to a first release" in 8 of 8 judgments, by about a
              point out of 10, and a plain session told the judges' criteria
              still lost 8 of 8. A person judging the same designs blind split 2
              of 4, preferring the plain designs for one company as easier to
              read.
            </dd>
          </dl>
        </section>

        <section className="ocl-ship__section ocl-ship__prose">
          <h2 className="ocl-page__sectionTitle">What it is still missing</h2>
          <ul>
            <li>
              Most of the judging was done by Claude models. A blind test with
              design points written by a person is set up and waiting for input.
            </li>
            <li>
              On questions other people posted in 2026 (Ask HN and Stack
              Exchange), the brains' answers came out level with plain ones
              overall, and the system-design gain did not carry over.
            </li>
            <li>
              Asked to infer ten startups' stacks from their public pages,
              Claude scored 0.31 against their job postings and 0.33 with the
              brain: no measurable help. A fixed generic template scored 0.48.
            </li>
            <li>
              Cards cover chosen chapters, not whole books, so a brain's silence
              on something is not evidence. Vendor sources describe their own
              services and lean toward them.
            </li>
            <li>
              Search matches words, not meanings: "retry" does not find
              "retries", and "keep each customer's data separate" does not find
              "tenant isolation".
            </li>
          </ul>
        </section>

        <section className="ocl-ship__section ocl-ship__prose">
          <h2 className="ocl-page__sectionTitle">Try it</h2>
          <p>
            Clone the repository and copy the skills into Claude Code's skills
            folder:
          </p>
          <pre><code>{`git clone https://github.com/Rubix982/agentic-crafter
cd agentic-crafter
for s in system-design-brain coding-styles-brain company-brain diagrams-brain software-diagrams crafter; do
  cp -R "$s" ~/.claude/skills/
done`}</code></pre>
          <p>
            Then ask a question in one of these fields and the right brain loads
            by itself, or type <code>/crafter</code> to bring every brain to it.
            Each brain also installs on its own.
          </p>
          <p className="ocl-ship__actions">
            <a href={REPO} target="_blank" rel="noreferrer" className="ocl-ship__primary">Code on GitHub ↗</a>
          </p>
        </section>

        <p className="ocl-page__foot ocl-ship__sources">
          Python's standard library only. The cards are plain text files with
          their sources; an audit script checks each quote against its page, and
          the record of those checks ships in each brain's <code>verified.tsv</code>.
          The software-diagrams skill renders through a local browser and is
          optional. MIT-licensed.
        </p>
      </div>
    </Layout>
  );
}
