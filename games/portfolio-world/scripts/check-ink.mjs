// Compiles story.ink and plays it: every building, every choice the visitor can take,
// in the order workshop -> archive -> stones -> archive. Fails if the ink has errors,
// if a playthrough hits a runtime error, or if not every open question can be found.
//
//   npm run check:ink

import { readFileSync } from "node:fs";
import { Compiler } from "inkjs/full";

const source = readFileSync(new URL("../src/dialogue/story.ink", import.meta.url), "utf8");
const content = readFileSync(new URL("../src/content.ts", import.meta.url), "utf8");
const expected = Number(/QUESTION_TOTAL = (\d+)/.exec(content)?.[1]);

const compiler = new Compiler(source);
const story = compiler.Compile();
if (compiler.errors.length) {
  console.error("ERRORS\n" + compiler.errors.join("\n"));
  process.exit(1);
}
for (const w of compiler.warnings) console.warn("warning:", w);

const code = source
  .split("\n")
  .filter((l) => !l.trim().startsWith("//"))
  .join("\n");
const tagged = (code.match(/#\s*question:/g) ?? []).length;
const found = new Set();
const errors = [];
story.onError = (msg) => errors.push(msg);

function play(knot) {
  // Take every choice that is not locked and does not leave, until only leaving is left.
  for (let round = 0; round < 20; round++) {
    story.ChoosePathString(knot);
    let took = false;
    for (;;) {
      while (story.canContinue) {
        story.Continue();
        for (const t of story.currentTags ?? []) {
          if (t.trim().startsWith("question:")) found.add(t.trim());
        }
      }
      const open = story.currentChoices.filter((c) => !c.text.startsWith("LOCKED"));
      const leave = open.find((c) => /^(Leave|Step out|Start walking)/.test(c.text));
      const next = open.find((c) => c !== leave);
      if (!next) {
        if (leave) story.ChooseChoiceIndex(leave.index);
        while (story.canContinue) story.Continue();
        break;
      }
      story.ChooseChoiceIndex(next.index);
      took = true;
    }
    if (!took) return;
  }
}

for (const knot of ["intro", "workshop", "archive", "stones", "archive"]) play(knot);

const skills = ["mechanism", "context", "craft", "skepticism"].map((s) => `${s}=${story.variablesState.$(s)}`);
console.log(`compiled ok · ${tagged} question tags · ${found.size} found in playthrough · ${skills.join(" ")}`);

let failed = false;
if (errors.length) {
  console.error("runtime errors:\n" + errors.join("\n"));
  failed = true;
}
if (tagged !== expected) {
  console.error(`QUESTION_TOTAL in content.ts is ${expected} but story.ink has ${tagged} question tags`);
  failed = true;
}
if (found.size !== tagged) {
  console.error(`only ${found.size} of ${tagged} questions are reachable`);
  failed = true;
}
process.exit(failed ? 1 : 0);
