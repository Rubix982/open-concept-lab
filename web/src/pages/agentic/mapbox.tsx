import type { ReactNode } from "react";
import Layout from "@theme/Layout";
import Link from "@docusaurus/Link";
import Figure from "@site/src/components/Figure";

// Every number here is read from evals/results.md in github.com/Rubix982/agentic-mapbox, at
// commit e2755c4. The C- numbers in the comments are that file's sections.
const REPO = "https://github.com/Rubix982/agentic-mapbox";

// C-006, C-022 (Mapbox's 27 skills alone); C-017, C-029 (this skill added beside them).
const RUNS: [string, string, string, string, string][] = [
  ["Mapbox's 27 skills", "25 November", "0 of 3", "3 of 3", "$2.94"],
  ["Mapbox's 27 skills", "27 November, morning", "0 of 3", "3 of 3", "$2.25"],
  ["The same, plus this one", "27 November, morning", "3 of 3", "0 of 3", "$0.87"],
  ["The same, plus this one", "27 November, afternoon", "3 of 3", "0 of 3", "$0.80"],
];

export default function Mapbox(): ReactNode {
  return (
    <Layout
      title="agentic-mapbox"
      description="A skill and a searchable knowledge base for agents that write Mapbox maps, and the tests that decided what went in them."
    >
      <div className="ocl-page">
        <header className="ocl-page__head">
          <p className="ocl-page__kicker"><Link to="/agentic">Agentic</Link></p>
          <h1 className="ocl-page__title">agentic-mapbox</h1>
          <p className="ocl-page__lede">
            A skill and a searchable knowledge base for coding agents that write maps with
            Mapbox GL JS. They hold the details an agent would otherwise guess, or download
            the library to find.
          </p>
        </header>

        <section className="ocl-ag__sec">
          <h2>Why it is useful</h2>
          <p>
            A wrong name in a Mapbox map can fail without telling anyone. I asked Claude for
            each of the 48 settings of Mapbox's Standard style in plain words, with no help. It
            wrote working code for 44. For three of the others it invented a name:
            asked to show lane details, it wrote <code>showLaneMarkings</code>, and the setting
            is called <code>showHdRoads</code>. Mapbox ignores a setting it does not know and
            prints no warning, so the code runs, the map loads, and the lanes are missing.
          </p>
          <p>
            The other cost is money and time. When Claude is unsure of a newer feature and has a
            network, it downloads the library's source and reads it. It gets the answer that
            way, but every new session pays for the same reading again.
          </p>
          <p>
            Writing the fact down once deals with both. The agent reads a short file instead of
            the library, and a name can be checked before it goes into a map.
          </p>
        </section>

        <section className="ocl-ag__sec">
          <h2>What is in it</h2>
          <dl className="ocl-ag__dl">
            <div className="ocl-ag__dlRow">
              <dt>The skill, <code>gl-js-3d-layers</code></dt>
              <dd>
                One file, covering three 3D features: placing 3D models on points and colouring
                them from data, clearing Mapbox's own buildings and trees from an area, and
                drawing buildings from your own footprints with real roof shapes. Each has a
                snippet and the facts it depends on, such as a model's colour doing
                nothing until a second property is raised above 0.
              </dd>
            </div>
            <div className="ocl-ag__dlRow">
              <dt>The knowledge base, <code>kb.mjs</code></dt>
              <dd>
                A command-line search over what the library says about itself: 16 layer types,
                276 paint and layout properties, 98 expressions and 152 map methods, with types,
                defaults and ranges. It is read out of the installed package, not written from
                memory. Where a test here found a model getting a name wrong, the entry says so.
              </dd>
            </div>
            <div className="ocl-ag__dlRow">
              <dt>The tests</dt>
              <dd>
                Map tasks with checks that open each page in a browser and look at what was
                drawn, plus deliberately wrong pages to show the checks can fail.
              </dd>
            </div>
          </dl>
          <pre className="ocl-ag__sample">{`$ node tools/kb.mjs prop model-color-mix-intensity

model paint · model-color-mix-intensity
  type: number   default: 0
  range: 0 to 1
  property-type: data-driven, transitions
  Intensity of model-color (on a scale from 0 to 1) in color mix
  with original 3D model's colors. […]`}</pre>
        </section>

        <section className="ocl-ag__sec">
          <h2>What the skill changed</h2>
          <p>
            I expected the model to need more help than it did. On ten everyday map tasks it got
            10 of 10 right on its own, and on ten more using newer features it again got 10 of 10. There was no gap in correctness for a guide to fill.
          </p>
          <p>
            But in three of the second ten it had downloaded Mapbox's code to get there. So I ran
            those three again with the 27 skills Mapbox publishes installed, and then with this
            one added beside them.
          </p>
          <div className="ocl-table__scroll">
            <table>
              <thead>
                <tr>
                  <th>Skills installed</th><th>Run</th><th>Opened one</th>
                  <th>Downloaded the library</th><th>Cost of the three</th>
                </tr>
              </thead>
              <tbody>
                {RUNS.map(([skills, when, opened, downloaded, cost]) => (
                  <tr key={when + skills}>
                    <td>{skills}</td><td>{when}</td><td>{opened}</td>
                    <td>{downloaded}</td><td>{cost}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p>
            All twelve maps were right. With the skill, each session opened it first, downloaded
            nothing, and the three together cost about a third as much.
          </p>
          <Figure
            src="/img/agentic/mapbox/planned-buildings.png"
            alt="A 3D map of a park with five planned buildings in cream with terracotta roofs, each roof a different shape, and the city's own plain buildings behind them."
            caption="One of those maps, written with the skill: five planned buildings drawn from a file of footprints. Map © Mapbox © OpenStreetMap."
          />
          <p>
            The buildings task also shows what being unsure costs when there is nothing to
            download. With no network, Claude used Mapbox's building layer 1 time in 4. The other
            three times it said it could not confirm how the layer works, and drew the roofs by
            hand, in pages of 580 to 766 lines. Those maps show five buildings with
            different roofs, but my check counts them as failures because it accepts only
            Mapbox's own layer, which the task did not name.
          </p>
          <p>
            Told in one sentence that the layer exists, it used it 3 times in 3, in pages of 124
            to 266 lines, and passed twice. The miss was one character, an underscore where the
            property has a hyphen, and it left every roof the colour of the walls. That property
            is now in the skill.
          </p>
        </section>

        <section className="ocl-ag__sec">
          <h2>A skill only helps if it is opened</h2>
          <p>
            An agent sees a skill's name and description before it decides to read the rest. On
            the afternoon of 27 November, a version of this skill with a general description
            (&ldquo;patterns and snippets for web maps&rdquo;) was opened in 3 of 9 sessions. The
            one whose description names the features was opened in 3 of 3.
          </p>
          <p>
            That morning the general description had been opened every time, and I do not know
            what changed in between. The description that names its features is the one that
            held at both times.
          </p>
        </section>

        <section className="ocl-ag__sec ocl-ag__limit">
          <h2>What this does not show</h2>
          <ul className="ocl-ag__plain">
            <li>
              I wrote the skill knowing the three tasks it was tested on. How much it helps on a
              map I had not seen is untested.
            </li>
            <li>
              The runs are small: one session per task each time, all on Claude Opus 5.5.
            </li>
            <li>
              The tests above are of the skill. I have not measured whether an agent given
              the knowledge base's search writes better maps.
            </li>
            <li>
              It describes GL JS 3.35.2. The search can be rebuilt from a newer version with one
              command, but the skill's facts would have to be checked again.
            </li>
          </ul>
        </section>

        <section className="ocl-ag__sec">
          <h2>Try it</h2>
          <pre className="ocl-ag__sample">{`git clone ${REPO}
cd agentic-mapbox

# the skill, for Claude Code
cp -R evals/skills/gl-js-3d-layers ~/.claude/skills/

# the knowledge base
npm install --ignore-scripts
node tools/inventory.mjs
node tools/kb.mjs find roof
node tools/kb.mjs layer building`}</pre>
          <p>
            Neither needs a Mapbox account. Looking up the Standard style's settings, and running
            a map, need a free access token.
          </p>
        </section>

        <p className="ocl-page__foot">
          Source at{" "}
          <a href={REPO} target="_blank" rel="noreferrer">
            github.com/Rubix982/agentic-mapbox
          </a>{" "}
          (MIT for the code and writing; Mapbox GL JS is under Mapbox's own terms). Every run is
          in{" "}
          <a href={`${REPO}/blob/main/evals/results.md`} target="_blank" rel="noreferrer">
            evals/results.md
          </a>
          . An independent project, not affiliated with Mapbox.
        </p>
      </div>
    </Layout>
  );
}
