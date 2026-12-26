# Open Concept Lab

Research done in the open, and the things built along the way. Most of it is about
what language models know and how that changes when you edit them: knowledge
editing, interpretability and AI safety. Some of it checks a public claim about AI
against the evidence the claim rests on. The rest is tools, interactive pages and
smaller projects in security, systems, HPC and other fields.

It is published as a working notebook at
**[rubix982.github.io/open-concept-lab](https://rubix982.github.io/open-concept-lab/)**:
plans, experiments and write-ups sit next to each other, and a result that was later
given up stays on the page with what replaced it.

## The site

| Section | What it holds |
| :-- | :-- |
| [Writing](https://rubix982.github.io/open-concept-lab/writing) | Dated pieces: essays, write-ups and checks of public claims |
| [Notebook](https://rubix982.github.io/open-concept-lab/notebook) | A living set of pages for each research project: its plan, its experiments and its write-up |
| [Research](https://rubix982.github.io/open-concept-lab/research) | The overall write-up of each research project: what it set out to establish and what it found |
| [Labs](https://rubix982.github.io/open-concept-lab/labs) | opz: deployment and security, learned one small broken system at a time |
| [Reading](https://rubix982.github.io/open-concept-lab/reading) | What I have read, skimmed and still need to read, with which entries have been checked against the paper |
| [Agentic](https://rubix982.github.io/open-concept-lab/agentic) | Things built for working with AI agents: what each does, and how to use it |
| [Graphics](https://rubix982.github.io/open-concept-lab/graphics) | Two libraries for graphics work: reusing the computation behind images, and design knowledge for pages |
| [Packages](https://rubix982.github.io/open-concept-lab/packages) | Installable packages, with what each one measures and how often it is wrong |
| [Built](https://rubix982.github.io/open-concept-lab/built) | Interactive pages: explanations, explorers and datasets you can poke at |
| [Shipped](https://rubix982.github.io/open-concept-lab/shipped) | Tools that are out for anyone to use, each with a page of its own |
| [Unfinished](https://rubix982.github.io/open-concept-lab/unfinished) and [Someday](https://rubix982.github.io/open-concept-lab/someday) | Projects started and stopped partway, and things to do someday |

## What is where

```sh
.
├── ai/               # knowledge editing and interpretability (edit-slice, edit-reach,
│                     #   rome-neighbors, lookback, model-microscope), claim checks
│                     #   (autofit-check, bending-spoons-check, subq-savant-check),
│                     #   agents and responsible AI
├── security/         # model download checks, edit forensics, a post-quantum library
│                     #   map, cyber RL tests, multi-turn refusal
├── hpc/              # cache locality, a DataScalar simulator, a Metal GPU benchmark
├── systems/          # Systems in Miniature (seven simulations of AI infrastructure and
│                     #   backend failures, each with its fix) and a Raft key-value store
├── math/             # a proof assistant
├── medicine/         # ApoB and the cardiometabolic cascade, an explainer
├── mind/             # belief revision, and how a line of research actually moves
├── economics/        # a mango supply chain
├── games/            # a portfolio world and a Rubik's cube
├── projects/         # standalone projects; those with their own repository are
│                     #   submodules (opz, scooping, patternbook, bearing,
│                     #   research-craft, rank-nsf-linker)
├── reproducibility/  # empty so far
├── tooling/          # CLI experiments, test kits and automation
├── templates/        # the claim-check write-up, README and reflection templates
├── meta/             # an older index of projects
└── web/              # the site (Docusaurus); see web/README.md
```

Most project folders have their own `README.md` or `plan.md`. Research projects keep
a `plan.md` whose objective and current phase the site reads directly, so the
project pages follow the work rather than being updated separately.

## Working on it

Some projects live in their own repositories, so clone with submodules:

```sh
git clone --recurse-submodules https://github.com/Rubix982/open-concept-lab.git
# in an existing clone: git submodule update --init

cd open-concept-lab/web
npm ci
npm start          # http://localhost:3000/open-concept-lab/
npm run build      # the static site, with its link and data checks
```

Where each kind of page goes, the data files that feed the site, and the components
available in a page are described in [`web/README.md`](web/README.md). A push to
`main` that touches the site, or a page it reads from elsewhere in the repository,
rebuilds it and deploys it to GitHub Pages.

## License

MIT. See [LICENSE](LICENSE).
