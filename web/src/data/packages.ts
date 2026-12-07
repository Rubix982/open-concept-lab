// Installable packages, for /packages. A package is not a /shipped tool and not a
// /built page: there is nothing to open and nothing to look at. What a reader wants
// is the install line, what it is for, what it refuses to do, and how far to trust
// the numbers it prints — so those are the fields, and a screenshot is not one.
//
// `measured` is the field that makes this page worth having. A package that states
// how often it is wrong, on what sample, is making a claim a reader can check; one
// that does not is asking to be trusted. Leave it out rather than fill it with a
// number nothing was measured on.

export type Release = {
  version: string;
  on: string; // the day it went up, as written
  what: string; // one line: what this version changed
};

export type Pkg = {
  name: string; // the import and install name
  title: string;
  index: "PyPI"; // widen when something ships somewhere else
  url: string; // the package's page on its index
  repo: string;
  // The generated API reference on this site, when there is one. Absent
  // rather than empty for a package whose README is still the whole of
  // its documentation.
  reference?: string;
  install: string;
  what: string;
  // The question the package answers, in the form a user would ask it.
  question: string;
  deps: string; // what it pulls in; "none" is a feature and says so
  measured?: string; // how often it is wrong, and on what
  limits?: string[]; // what it does not do, stated here rather than found later
  releases: Release[];
};

export const PACKAGES: Pkg[] = [
  {
    name: "editscreen",
    title: "editscreen",
    index: "PyPI",
    url: "https://pypi.org/project/editscreen/",
    repo: "https://github.com/Rubix982/editscreen",
    reference: "/packages/editscreen",
    install: "pip install editscreen",
    question:
      "Given a knowledge edit and an evaluation probe, does the probe identify the edited subject?",
    what:
      "If it does, a score on that item is not evidence that the edit propagated — the model can " +
      "reach the answer by recalling what was just written into it, with no propagation having " +
      "occurred at all. The package finds those items and hands back their ids. It does not see " +
      "your scores and does not tell you a number was inflated; splitting your results on that " +
      "list is your experiment and stays yours.",
    deps:
      "None. It loads no model, computes no gradient and opens no socket, because contamination " +
      "is a property of how the evaluation item was written rather than of how the weights were " +
      "changed — so the answer is the same for ROME, MEMIT, fine-tuning or a person typing it.",
    measured:
      "Against 441 hand-labelled items on two benchmarks, plus 36 more for the level. The strict " +
      "rule has not yet been seen " +
      "to be wrong: 100% on 261 MQuAKE items and 100% on each of RippleEdits' three subsets. " +
      "Blind second passes agree 25 of 25 on MQuAKE and 22 of 25 on RippleEdits, over thirty " +
      "flagged items with no disagreement between labellers and no error against either; the later " +
      "paired draws agree 35 of 39, 36 of 39 and 32 of 36.",
    limits: [
      "STRICT is a lower bound and that is why it is the headline. It misses every item that identifies the subject some other way, so the true rate is higher than the reported one, never lower.",
      "The STRICT-versus-ALIAS split is right 92.6% [84.9, 100.0] of the time and the flag 95.3%, measured on 36 blind items under the recovery this version ships, agreement 32 of 36. The earlier 20.3% figure was taken under the previous rule on a different draw, so the two are not a paired comparison and the jump is not a measurement of the fix.",
      "A probe that picks the subject out by description without naming it reads CLEAN. Detecting those needs a knowledge base or a model, and there is neither here.",
    ],
    releases: [
      { version: "0.2.0a6", on: "7 December 2026", what: "Documentation. The ALIAS level gets a rate measured under the shipped recovery \u2014 92.6% [84.9, 100.0], agreement 32 of 36 \u2014 so the split is quotable rather than warned about. No code changed." },
      { version: "0.2.0a5", on: "7 December 2026", what: "The canonical subject is read from the five non-aliasing test types, and a relative clause no longer survives into a name. Every RippleEdits rate moved." },
      { version: "0.2.0a4", on: "24 November 2026", what: "The alias rule's fix, measured: alias-inclusive rates moved and every strict rate stayed exactly where it was." },
      { version: "0.1.0a1", on: "23 November 2026", what: "First release. MQuAKE and RippleEdits adapters, the three levels, and the validation set." },
    ],
  },
];
