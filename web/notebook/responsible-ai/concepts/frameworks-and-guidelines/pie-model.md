---
# Copied from my responsible-ai notes, keeping only the findings:
# sections applying them to my own projects, references to where the
# notes came from, and names of people I know are left out.
# Plain Markdown, not MDX, so the notes render as written.
format: md
sidebar_position: 2
description: "Notes on responsible AI: The PiE Model \u2014 Puzzle-solving in Ethics"
# The picture: the note's sections as a squarified treemap through parchin-kari, drawn by patternbook (C-058).
image: /img/notebook/responsible-ai/concepts/frameworks-and-guidelines/pie-model.webp
---

# The PiE Model — Puzzle-solving in Ethics

![](/img/notebook/responsible-ai/concepts/frameworks-and-guidelines/pie-model.webp)

_Personal study notes on the PiE model and the paper that describes it, "Operationalizing AI Ethics Principles" (Communications of the ACM, 2020)._

---

**Primary source:** https://aiethicslab.com/pie-model/
**Published description:** "Operationalizing AI Ethics Principles", _Communications of the ACM_,
Vol. 63 No. 12, pp. 18-21, 2020.

- ACM: https://cacm.acm.org/opinion/operationalizing-ai-ethics-principles/
- YouTube lecture on PiE: https://www.youtube.com/watch?v=29pzpwlsWV4

### Core Philosophy

- Ethics in AI development is not a compliance exercise — it is collaborative puzzle-solving
- Steers away from **ethics policing** (checklists, approval gates) toward **ethics integration**
- Gives equal weight to **ethical risks** AND **ethical opportunities** — not just harm avoidance
- Grounded in applied ethics from moral and political philosophy, then layered with
  systems thinking and design methodology to make it actionable

### The Critical Distinction — Core vs. Instrumental Principles

This is the sharpest insight from the 2020 CACM paper:

Most AI ethics principle sets **improperly conflate** two different kinds of principles:

| Type                        | Examples                               | Nature                                                    |
| --------------------------- | -------------------------------------- | --------------------------------------------------------- |
| **Core principles**         | Autonomy, Beneficence, Justice         | The actual ethical values — what we are trying to achieve |
| **Instrumental principles** | Transparency, Accountability, Fairness | Mechanisms for achieving core values in specific contexts |

You cannot implement "justice" directly. You can implement transparency as a mechanism
that serves justice in a given context. Conflating these two levels is why most AI ethics
frameworks fail to operationalize — they treat instruments as if they were ends.

This also explains why "fairness" debates in AI go in circles: fairness is instrumental,
not foundational. Which core value is fairness serving? In this context? For whom?
Answer that first, then determine which fairness metric actually serves it.

### The Core vs. Instrumental Distinction — Full Argument (from CACM paper)

**The problem the paper identifies:** Over 100 sets of AI ethics principles have been published.
None of them have proven helpful in guiding actual practice. The reason: they conflate two
fundamentally different kinds of principles without distinguishing them.

**Core principles** — encapsulate intrinsic values. Valuable for their own sake.
Drawn from moral and political philosophy:

- **Autonomy** — respect for persons as self-determining agents
- **Beneficence** — avoid harm, do good
- **Justice** — equal treatment, equal opportunity, protection of the worst off

These answer: _"Is this ethically problematic at all?"_ Any action that disrespects autonomy,
inflicts harm, or discriminates is ethically problematic by definition.

Notably: across all published AI principles, globally and across industries, the distribution
is remarkably consistent — ~25-30% autonomy-focused, ~32-34% beneficence-focused,
~36-41% justice-focused. The content converges even when organisations don't coordinate.

**Instrumental principles** — valuable only because of what they achieve. Their value is
derived, not intrinsic:

- **Transparency** — valuable because it allows people to understand and audit systems,
  which upholds autonomy and justice. Not valuable in itself.
- **Accountability** — valuable because it assigns responsibility (justice) and deters harm
  (beneficence). Not valuable in itself.
- **Explainability** — valuable in some contexts (a bail risk-assessment tool — judges and
  defendants need to engage autonomously with the system) and unnecessary in others (an
  AI optimising fuel efficiency in cars — explainability should not be prioritised if it
  compromises accuracy and safety).
- **Fairness, Privacy, Consent** — all instrumental.

**The key operational implication:** Instrumental principles are **interchangeable**.
You can substitute one for another, or deprioritise one, if a different instrument better
serves the core value in context. There is no deep ethical dilemma when an instrumental
principle is not applicable.

But when **core principles conflict** — that is a genuine ethical dilemma. No checklist
resolves it. Ethics experts must be brought in to apply ethical theory.

Example from the paper: Developing an AI diagnostic system for a dangerous, rapidly
spreading disease. To minimise harm, you need large amounts of personal data quickly —
you cannot fully anonymise it, and seeking proper consent would delay the project and
cause more infections. But circumventing consent violates autonomy. Beneficence and
autonomy point in opposite directions. That is a real dilemma. Principles cannot resolve
it. Ethical theory and expert analysis must.

**The lineage:** This framework is explicitly drawn from bioethics — specifically the
_Belmont Report_ (1978) and Beauchamp & Childress' _Principles of Biomedical Ethics_ (1979),
which established autonomy, beneficence, non-maleficence, and justice as the canonical
core principles for human subjects research. The paper imports a mature bioethics
framework into AI ethics, where it did not previously exist in this form.

### "The Box" — Practical Tool for Developers

A simplified checklist for developers to use for basic ethics analysis:

1. **Identify the ethical concern** — which core principle is at stake?
   (autonomy / beneficence / justice)
2. **Weigh instrumental principles** — which instruments apply here?
   Which can be substituted or deprioritised without violating the core value?
3. **Detect core conflicts** — do core principles point in opposite directions?
   If yes: this is a complex case. Bring in ethics experts. Do not try to resolve with
   a checklist.

The Box does not resolve hard cases — it tells you whether you have a hard case or a
manageable one. That distinction alone is valuable: most developers treat every ethics
question as equally complex (paralysis) or equally simple (rubber-stamp). The Box
calibrates which is which.

_Note: The visual figure of The Box did not render in the preprint PDF. The published ACM
version (Vol. 63 No. 12) likely contains it. Worth finding._

### On the Proliferation of Principles

Why do companies publish their own principles if the content is largely the same?

The paper's answer: if well done, organisational principles serve to declare **priority orderings**
when core principles conflict and no single argument emerges as strongest after full analysis.
When push comes to shove — does this organisation prioritise individual autonomy or
minimisation of harm? The organisation's principles should answer that. They are not a
substitute for ethics analysis. They are a tiebreaker that reflects the organisation's
stated values when genuine dilemmas have no clean resolution.

This is a useful reframe: principles documents are not ethics frameworks. They are
declarations of priority in hard cases. Most organisations publish them as if they were
frameworks. That is the mismatch.

### The PiE Model Architecture — Four Components, Three Layers

The model is not a flat list of four equal services. It is a layered architecture,
as shown in the official diagrams.

```
┌─────────────────────────────────────────────────┐
│                   STRATEGY                       │  ← Governance layer
│         Playbook   │   People   │   Process      │
├──────────────────────┬──────────────────────────┤
│       TRAINING       │         ANALYSIS          │  ← Operational layer
│  Toolkits +          │  Ethics Risks/            │
│  Interactive         │  Opportunities +          │
│  sessions            │  Ethics-by-Design         │
└──────────────────────┴──────────────────────────┘
                    ROADMAP                           ← Foundation layer
              Assessment + Action-plan
```

**Layer 1 — Roadmap (foundation)**
Before anything else: assess where the organisation actually is. What ethical risks and
readiness gaps exist? What action-plan fits this organisation's specific context?
The roadmap is the entry point — without it, the other components have no grounding.

**Layer 2 — Training and Analysis (operational wings)**
These run continuously at the product and project level:

- **AI Ethics Analysis** — detect the ethical puzzles in a specific product or project.
  Covers both _Ethics Risks/Opportunities_ (what could go wrong, what could go right)
  and _Ethics-by-Design_ (building ethical considerations into the design process itself,
  not auditing after). The "opportunities" framing is deliberate — ethics surfaces
  beneficial possibilities, not only harm avoidance.

- **AI Ethics Training** — equip creators, deployers, and managers to be "first-responders"
  to ethical issues. Toolkits and interactive sessions. The goal: ethics capacity inside
  the team, not permanently dependent on external ethics consultants.

**Layer 3 — Strategy (governance roof)**
The overarching governance layer that holds everything together:

- **Playbook** — what to do when ethical puzzles arise. Pre-defined responses for
  recurring situations so teams are not starting from scratch each time.
- **People** — who is responsible for what. Roles, escalation paths, accountability.
- **Process** — how ethical analysis gets integrated into workflows. When does it trigger?
  Who is involved? How are decisions recorded?

Together: **Playbook + People + Process** — the classic organisational change triad,
applied to ethics governance.

**The city infrastructure metaphor (from official illustrations)**
The PiE model's visual design uses an isometric city — a person standing at a crossroads,
with each component as a different structure in the environment. The metaphor is
intentional: ethics as urban infrastructure. Not a checkpoint you pass through. Something
built into the environment that you navigate as you work. The developer is the person
at the crossroads, not a subject being evaluated.

---

---

## The "No Skin in the Game" Pattern — Cross-Domain

The same institutional failure appears consistently across fields:

**Economics:** Trained in models assuming rational agents, clearing markets, growth as
objective. Institutional incentives (journals, central bank appointments, consulting)
flow toward consensus-maintainers. The economists designing monetary and fiscal policy
are almost never the people who lose houses, jobs, or savings when the policy fails.
The 2008 crash was predicted accurately by people who were marginalised before it,
briefly celebrated after, then ignored again.

**AI research:** Trained on capability benchmarks and publication metrics that reward
impressive results. The researchers designing systems are almost never the people
whose jobs are automated, communities are surveilled, or data is harvested when the
system deploys. The people raising structural concerns are marginalised the same way.

**The construction of neutrality:** In both cases, the field was built around a particular
objective function (growth / capability) and called it neutral. The neutrality was always
a construction. The assumptions served specific interests. Whoever defined the objective
function decided whose interests the field would serve — without ever stating that openly.

> "Inflation rate go brrr" and "the model achieved SOTA on the benchmark" are
> structurally the same response: technically accurate within the frame, entirely
> silent about who the frame serves.

---
