import type { ReactNode } from "react";
import Layout from "@theme/Layout";
import Link from "@docusaurus/Link";
import useBaseUrl from "@docusaurus/useBaseUrl";

const SITE = "https://rubix982.github.io/scout/";
const REPO = "https://github.com/Rubix982/scout";
// Read from the Scout README and its database as of 26 December 2026. Nothing here
// checks them against that repo, so they are a snapshot.
const TALLY: [string, string][] = [
  ["30", "default sources, read four ways"],
  ["5", "fields it follows"],
  ["10", "items in a day's note, at most"],
  ["1,193", "items on the watch page"],
  ["100", "companies on the list"],
  ["38 of 77", "employers whose job boards it reads"],
  ["2,340", "open roles at the last snapshot"],
  ["0", "pages read from LinkedIn, X or Google Scholar"],
];

function Shot({ name, alt }: { name: string; alt: string }): ReactNode {
  const src = useBaseUrl(`/img/shipped/scout/${name}.jpg`);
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

export default function Scout(): ReactNode {
  return (
    <Layout
      title="Scout"
      description="A watch over research and hiring that runs on your own Mac: a short daily note of what labs and researchers publish, a local page to pick what to write up, and a tracker of what companies are hiring for."
    >
      <div className="ocl-page ocl-ship">
        <p className="ocl-ship__back"><Link to="/shipped">Shipped</Link></p>
        <header className="ocl-ship__head">
          <h1 className="ocl-page__title">Scout</h1>
          <p className="ocl-ship__lede">
            A watch over research and hiring, run on your own Mac. Each day it
            reads what researchers and labs publish in interpretability,
            knowledge editing, AI safety, model safety and AI ethics, drafts a
            short note, and keeps everything on a local page where you pick what
            is worth writing up. It also tracks what a list of companies is
            hiring for. A read-only copy of both, rebuilt from each new snapshot
            of its data, is online.
          </p>
          <p className="ocl-ship__actions">
            <a href={SITE} target="_blank" rel="noreferrer" className="ocl-ship__primary">Open the public copy ↗</a>
            <a href={REPO} target="_blank" rel="noreferrer">Code on GitHub ↗</a>
            <a href={`${REPO}#readme`} target="_blank" rel="noreferrer">README ↗</a>
          </p>
          <dl className="ocl-ship__facts">
            <div><dt>Hiring watch since</dt><dd>8 September 2026</dd></div>
            <div><dt>Research watch since</dt><dd>25 December 2026</dd></div>
            <div><dt>Runs</dt><dd>On your own Mac</dd></div>
            <div><dt>Public copy since</dt><dd>26 December 2026</dd></div>
          </dl>
        </header>

        <Shot name="page" alt="The watch page: the New tab with 129 items, filters for field, source and note status, and the day's first item, a paper with its authors, summary and a Pick for a writeup button." />

        <section className="ocl-ship__section ocl-ship__prose">
          <h2 className="ocl-page__sectionTitle">Why it exists</h2>
          <p>
            More is published in these fields each week than one person can
            read, and most of it doesn't need reading in full. What I wanted was
            a short list each day, a note of how far I got with each item, and
            a way to set aside the few that deserve more than a line.
          </p>
          <p>
            Picking is the hard part, so Scout doesn't decide for you. It
            collects, ranks and lays things out. The note and the writeup card
            are skeletons with room for your own words, and a writeup starts only
            from an item you chose.
          </p>
        </section>

        <section className="ocl-ship__section">
          <h2 className="ocl-page__sectionTitle">What you do with it</h2>
          <ol className="ocl-ship__steps">
            <Step n={1} title="Let it read" shot="filter"
              alt="The New tab filtered to the field Knowledge and latent information, 11 items, the first a paper on knowledge editing marked as in the 25 December note.">
              <p>
                Once a day, the first time after 07:00 that you are logged in
                and online, Scout fetches its sources: lab blogs and newsletters
                through their feeds, lab pages without one, five arXiv searches,
                and researchers' papers through OpenAlex. It drafts the day's
                note from the best new items, up to ten, with the fields taking
                turns. Everything else stays on the page, filtered by field,
                source and whether it made a note.
              </p>
            </Step>
            <Step n={2} title="Pick what deserves more than a line" shot="picked"
              alt="A picked paper on the Picked tab, marked Assigned on 26 December with the reason 'Small enough to reproduce on GPT-2', and a Start writeup button.">
              <p>
                In the note, each item gets one word for how far you went with
                it (read, ran or checked) and a line of your own. On the page,
                <i> Pick for a writeup</i> keeps an item with a line on why.
                Picks cost nothing: they are a queue, not a commitment.
              </p>
            </Step>
            <Step n={3} title="Start one card" shot="flow"
              alt="A diagram of how an item travels: research sources to the daily run, into the watch database, out to the daily note and the watch page, from a pick to a writeup folder, and by hand to Open Concept Lab.">
              <p>
                <i>Start writeup</i> turns one pick into a folder with a{" "}
                <code>CARD.md</code>: where the item came from, your reason, and
                six fields to fill in before any work starts, including what you
                will conclude whichever way it comes out. One card is open at a
                time; the page asks before opening a second. A card closes with
                a number, or with a sentence that could have come out the other
                way.
              </p>
            </Step>
          </ol>
        </section>

        <section className="ocl-ship__section ocl-ship__prose">
          <h2 className="ocl-page__sectionTitle">The hiring watch</h2>
          <p>
            The older half of Scout keeps a list of companies, one Markdown file
            each, finds each one's job board, and records every open role in a
            local database. Each run is compared with the last, so new, closed
            and reopened roles show up without re-reading anything. It reads the
            80,000 Hours job board as a second source, kept apart because that
            board is curated. It also lists the companies it cannot see and why,
            since a comparison is only as good as what is missing from it.
          </p>
        </section>

        <section className="ocl-ship__section">
          <h2 className="ocl-page__sectionTitle">What it holds</h2>
          <dl className="ocl-tally ocl-ship__tally">
            {TALLY.map(([n, label]) => (
              <div key={label}><dt>{label}</dt><dd>{n}</dd></div>
            ))}
          </dl>
          <p className="ocl-page__note">
            Everything lives in one DuckDB file on your machine. A compressed
            copy, under a megabyte, is kept in the repository and restores with
            one command; it leaves out your private notes and the text of job
            ads. The public copy is built from it.
          </p>
        </section>

        <section className="ocl-ship__section ocl-ship__prose">
          <h2 className="ocl-page__sectionTitle">Choices that shaped it</h2>
          <dl className="ocl-ship__choices">
            <dt>Ten items a day, and the rest set aside for good</dt>
            <dd>
              A daily list that carries over everything it didn't show turns
              into a backlog. The note keeps up to ten, at most three from one
              source, and sets the rest aside. They stay on the
              page, so nothing is lost, but nothing waits for you either.
            </dd>

            <dt>It waits for you to be at the machine</dt>
            <dd>
              The first schedule ran at 07:00 sharp. One morning the Mac woke
              locked and offline, all 28 sources failed, and a note was drafted
              anyway, from four leftover items. Now the job tries every 15
              minutes and runs once you are logged in and online, and a fetch
              where every source fails drafts nothing.
            </dd>

            <dt>Labs are followed by what they publish</dt>
            <dd>
              Watching a lab's home page for new links caught its menus too: of
              134 items from one lab page, 17 were arXiv papers, and the rest
              included a CV, a PhD application page and the university's
              research pages. Labs are now
              followed through their papers, through the works citing their
              tools, or through a page's body with the menus and footer skipped.
            </dd>

            <dt>When arXiv refuses, OpenAlex</dt>
            <dd>
              arXiv's search API once refused every request for hours, even a
              single search sent after a minute's wait. Scout now retries a
              refusal twice, and if arXiv still says no, runs the same searches
              through OpenAlex's index of arXiv. A paper is keyed by its arXiv
              number either way, so it never appears twice.
            </dd>

            <dt>Nothing about people goes in the repository</dt>
            <dd>
              The code and the company list are public; names, contact details
              and the reasons you give for saving things stay on your machine.
              The database snapshot was scanned before it was committed. The
              text of the job ads linked six people's LinkedIn profiles, across
              33 ads, and gave five staff email addresses, across 58, so the ad
              text is left out of the copy.
            </dd>

            <dt>A failed fetch closes nothing</dt>
            <dd>
              Roles are only marked closed for a company whose fetch succeeded,
              so a network blip can't look like a hiring freeze. "Fetched, zero
              roles" and "fetch failed" are kept apart.
            </dd>
          </dl>
        </section>

        <section className="ocl-ship__section ocl-ship__prose">
          <h2 className="ocl-page__sectionTitle">What it is still missing</h2>
          <ul>
            <li>
              It needs a Mac. The schedule is a launchd job and the
              notifications come from AppleScript.
            </li>
            <li>
              Waiting for an unlocked screen hasn't been confirmed on a locked
              one yet. If macOS doesn't report the lock the way the code expects,
              the run still waits for the network and drafts nothing when every
              source fails.
            </li>
            <li>
              Publishing is by hand. The note is MDX ready for this site, but
              nothing posts it.
            </li>
            <li>
              One lab page still yields team pages alongside its research, and
              one-off announcements from a lab with no news page or feed are not
              covered.
            </li>
            <li>
              The hiring watch reads boards for 38 of 77 employers. The rest use
              career pages with no job system Scout can read, or none it can
              find.
            </li>
          </ul>
        </section>

        <section className="ocl-ship__section ocl-ship__prose">
          <h2 className="ocl-page__sectionTitle">Try it</h2>
          <p>
            To look before installing anything, open{" "}
            <a href={SITE} target="_blank" rel="noreferrer">the public copy</a>: the
            research watch from the latest snapshot, with the same filters, and a
            Hiring tab with every company, its open roles and what changed in the
            last run. It is read-only, and your picks show without your reasons.
          </p>
          <p>
            Clone the repository on a Mac with Python 3.11 or later, then run{" "}
            <code>make venv</code>, <code>make watch</code> for the first day's
            fetch and note, and <code>make ui</code> for the page at{" "}
            <code>http://127.0.0.1:8765</code>. <code>make schedule</code> runs
            the watch every day after that. The sources and topic terms are one
            file, <code>src/watch/seeds.toml</code>, so it can follow any field,
            not only these. <code>make run</code> is the hiring watch.
          </p>
          <p className="ocl-ship__actions">
            <a href={SITE} target="_blank" rel="noreferrer" className="ocl-ship__primary">Open the public copy ↗</a>
            <a href={REPO} target="_blank" rel="noreferrer">Code on GitHub ↗</a>
          </p>
        </section>

        <p className="ocl-page__foot ocl-ship__sources">
          Python 3.14 with DuckDB and feedparser. Sources are read through their
          RSS or Atom feeds, the arXiv API and the OpenAlex API; the schedule is a
          launchd job. The page is served by Python's standard library on this
          machine only; its typefaces come from Google Fonts and fall back to
          system fonts offline.
        </p>
      </div>
    </Layout>
  );
}
