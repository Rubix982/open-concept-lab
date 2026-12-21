---
# Copied from my responsible-ai notes, keeping only the findings:
# sections applying them to my own projects, references to where the
# notes came from, and names of people I know are left out.
# Plain Markdown, not MDX, so the notes render as written.
format: md
sidebar_position: 2
description: "Notes on responsible AI: Wei Xu's HCAI Framework \u2014 Detailed Notes and Application"
# The picture: the note's sections as a squarified treemap through parchin-kari, drawn by patternbook (C-058).
image: /img/notebook/responsible-ai/concepts/frameworks-and-guidelines/xu-hcai-framework-and-application.webp
---

# Wei Xu's HCAI Framework — Detailed Notes and Application

![](/img/notebook/responsible-ai/concepts/frameworks-and-guidelines/xu-hcai-framework-and-application.webp)

_Personal study notes — synthesis of Wei Xu, "Toward Human-Centered AI: A Perspective
from Human-Computer Interaction," ACM Interactions, July-August 2019._

---

## Context and Author

**Wei Xu** — Researcher at Intel Corporation, Chair of the Intel IT Cross-Domain HCI/UX
Technical Working Group. PhD in psychology (HCI-focused), MS in computer science, Miami
University. Research interests: HCI, cognitive engineering, aviation human factors.

Written in 2019 at the moment the third wave of AI was cresting — right as deep learning
had proven itself at scale but before serious questions about HCAI had become mainstream.
The article is a call to the HCI community to proactively enter AI R&D rather than waiting
to be invited.

---

## The Three Waves of AI — A Historical Framework

Xu provides a comparative table of the three waves of AI development. The pattern matters:
the first two waves failed not just because the technology was immature, but because they
never asked what humans actually needed from it.

| Wave       | Period      | Technology                                                                                                    | Human Needs                                                   | Focus                                                                                   | Characteristics                                                      |
| ---------- | ----------- | ------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- | --------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| **First**  | 1950s–1970s | Early symbolism, connectionism, expert systems, knowledge inference                                           | Not satisfied                                                 | Technological solutions                                                                 | Academia driven                                                      |
| **Second** | 1980s–1990s | Statistical models, neural networks for pattern recognition, expert systems, speech recognition               | Not satisfied                                                 | Technological solutions                                                                 | Academia driven                                                      |
| **Third**  | 2006–       | Breakthroughs in deep learning, speech recognition, pattern recognition, big data, high-performance computing | Starting to provide useful and real problem-solving solutions | Integrated solutions: ethical design + technological enhancement + human factors design | Technological enhancement and application + a human-centred approach |

**The key insight:** The first two waves failed not only because they lacked mature
technologies but also because they left human needs unsatisfied. The third wave is
the first one where the question of human need is being asked at all — which is why
HCAI only becomes urgent now, even though AI has existed for 70 years.

> "The third wave of AI can be characterized by technological enhancement and
> application + a human-centered approach."

---

## The PC Parallel — History Repeating

Xu draws a precise historical analogy. When PCs emerged in the 1980s, they were designed
by programmers for programmers. The interface was command-line. The mental model was
technical. The assumption was that users would adapt to the machine.

It took the entire HCI field a decade to correct this. User-Centred Design (UCD) emerged
as the discipline that forced the field to reckon with actual human use, comprehension,
and need. The result was the visual interfaces everyone takes for granted today.

**His argument:** AI is at the same stage PCs were in 1983. Designed by ML engineers for
ML engineers. "Much current AI research focuses only on technical aspects, and therefore
AI solutions are facing similar problems." The HCI community's job is to do for AI what
it did for PCs — force the discipline to reckon with actual human use and need.

> "A new version of UCD practice, HAI, has again fallen on the shoulders of
> HCI professionals, promising many great opportunities for the HCI community."

---

## The Extended HAI Framework — Three Components

Xu proposes a framework with three main components. He argues that human factors design
is not fully considered in today's HCAI research agenda — the conversation is dominated
by ethics and technology, with the human factors dimension underrepresented.

```
┌─────────────────────────────────────────────────────┐
│                                                     │
│            ETHICALLY ALIGNED DESIGN                │
│    Avoids discrimination, maintains fairness        │
│    and justice, does not replace humans             │
│                                                     │
├──────────────────────┬──────────────────────────────┤
│                      │                              │
│  TECHNOLOGY          │   HUMAN FACTORS DESIGN       │
│  ENHANCEMENT         │                              │
│                      │   Explainable AI             │
│  Fully reflects      │   Comprehensible AI          │
│  human intelligence  │   Useful AI                  │
│                      │   Usable AI                  │
│                      │                              │
└──────────────────────┴──────────────────────────────┘
```

The three components are synergistic. For example: ethical AI design emphasises human
capability enhancement rather than replacement, which requires HCI design to ensure
that human operators can quickly and effectively take over control of an intelligent
system in an emergency — so that fatal accidents like autonomous vehicle crashes can
be avoided.

### Component 1 — Ethically Aligned Design

- Creates AI solutions that avoid discrimination
- Maintains fairness and justice
- Does not replace humans

AI engineers typically lack formal training in applying ethics to design in their
engineering courses and tend to view ethical decision-making as another form of
technical problem-solving. The HCI community can leverage their interdisciplinary
skills to assess ethics-related issues — not just as a philosophical exercise but
from a broader sociotechnical systems perspective.

### Component 2 — Technology Enhancement

- Reflects the depth characterised by human intelligence
- Makes AI more like human intelligence in the fullness of its reasoning

HCI can contribute here by following a human-centred ML approach: defining UX criteria,
testing and optimising ML training data and algorithms iteratively, and avoiding extreme
algorithmic bias by keeping humans involved in the training pipeline.

### Component 3 — Human Factors Design

This is the most neglected component and the one Xu focuses on most. It has four
sub-requirements:

**Explainable AI (XAI)**
**Comprehensible AI**
**Useful AI**
**Usable AI**

---

## The Black Box Problem

ML and its learning processes are opaque. Neural networks for pattern recognition in
deep learning are especially so. This "black-box phenomenon" causes users to question
decisions:

- Why did you do this?
- Why is this the result?
- When did you succeed or fail?
- When can I trust you?

This reflexive skepticism directly affects users' trust and decision-making efficiency,
thus affecting adoption. The black-box effect makes AI solutions not explainable and
not comprehensible to users — across financial decisions, legal decisions, medical
diagnoses, industrial monitoring, security screening, employment recruitment, legal
judgment, university admissions, smart homes, autonomous vehicles.

---

## Explainable AI vs. Comprehensible AI — A Critical Distinction

Xu draws a distinction that most XAI research misses entirely.

**Explainable AI (XAI):**
Enables users to understand the algorithm and parameters used. The DARPA XAI five-year
program organised 13 universities and research institutes primarily to develop new or
improved explainable ML algorithms. It also investigates explanation UIs with advanced
HCI techniques (UI visualisation, conversational UI) and evaluates psychological
explanation theories.

**The problem with current XAI approaches:**

- Previous research used primarily two methods: visualisation of ML processes and
  explainable ML algorithms
- These approaches may be biased in explaining how ML algorithms work
- They rely mainly on abstract visualisation methods or statistical algorithms
- This may further increase complexity rather than reduce it
- Most importantly: **the XAI version created for data scientists is incomprehensible
  to most non-expert users**

**Comprehensible AI:**
Goes further than explainability. According to UCD principles, a design must provide
comprehensible AI based on **target users' needs and capabilities** — specifically their
knowledge level and mental models.

> "The ultimate goal of XAI should be to ensure that target users can understand the
> outputs, thus helping them improve their decision-making efficiency."

**The critical insight:** There is no guarantee that the target users of an XAI system
will be able to understand it just because it produces explanations. The explanation
must fit the user's existing mental model — which varies by expertise, domain, context,
and task. This is fundamentally a cognitive science and HCI problem, not an ML problem.

**What HCI professionals can contribute to XAI/comprehensible AI:**

1. Effective HCI design for explanation UIs — visualisation models, adaptive UI,
   natural UI dialogue technologies
2. Application of psychological theories of explanation — these exist in the literature
   but have not been incorporated into XAI research driven by AI professionals
3. Rigorous user-involved behavioural experimental methods to validate proposed
   explanations — this was overlooked in most previous AI-driven research

---

## Useful AI

Xu defines useful AI specifically:

> "Useful AI is defined as an AI solution that can provide the functions required to
> satisfy target users' needs in the valid usage scenarios of their work and life."

One of the main reasons third-wave AI is penetrating people's work and life is that it
can now solve practical problems with the right usage scenarios and UX — something not
achieved in past waves. Some AI applications were very expensive and failed due to a
lack of use value.

**What HCI professionals can contribute:**

- Identifying usage scenarios based on HCI methods — ethnographic studies and
  contextual inquiries
- Mining user needs, behavioural patterns, and usage scenarios
- Using AI and big data to model real-time user behaviours
- Building digital user personas to identify potential user needs and real-world
  usage scenarios

---

## Usable AI

Xu defines usable AI as:

> "An AI solution that is easy to learn and use via optimal UX created by effective
> HCI design."

### Challenge 1 — Moving Beyond Mere Interaction

With the addition of learning capabilities in AI-based machine intelligence, the
human-machine relationship has shifted:

```
Human-Computer Interaction
        ↓
Human-Machine Integration
        ↓
Human-Machine Teaming
```

Humans and machines are teammates and collaborative partners now. The dynamic
cooperation between two cognitive agents — with enhanced capability on the machine
side as it learns over time — brings added complexity to HCI design.

Questions requiring systematic HCI research:

- Dynamic functional allocation and task assignments between human and machine
- Dynamic goal setting
- Allocation of decision-making power between the two over time

### Challenge 2 — HCI Methods Were Built for Non-Intelligent Systems

Current HCI methods were originally created for non-intelligent solutions. They assume
the system has no learning ability to change its behaviour — the system is predictable.
Intelligent systems behave differently: their behaviour develops over time.

**The AI-First Design Approach (Xu's proposal):**

During UI prototyping, instead of rushing to focus on visual and interactive design
as usual, HCI designers should:

1. **Consider the AI-first approach first** — carry out dynamic functional allocation
   between human and machine
2. **Prioritise machine intelligence functions** — smart search, real-time user
   behaviour, contextual information, voice input — to reduce repetitive human activities
3. **Design more intuitive UIs** that leverage what the AI does well rather than
   designing around human tasks and bolting AI on afterward

### Challenge 3 — Verification and Validation

Traditional software verification assumes the system has no learning ability and its
behaviour is predictable. AI behaviour develops over time.

Verification evaluation of AI solutions requires collaboration between AI software
engineers and HCI professionals — a combination of:

- Software validation methods
- User-involved UX validation methods

**Wizard of Oz (WOZ) prototyping:**
Early UX evaluation of low-fidelity intelligent design prototypes requires alternatives
like WOZ design prototypes — where a human simulates the AI's intelligent behaviour —
to validate the learning and intelligent behaviours of AI before they are built. This
allows UX testing of AI behaviour without the ML system being operational yet.

### Challenge 4 — No HCI Design Standards for AI

Current AI-related standards focus primarily on ethical design issues (e.g., IEEE
guidelines). There are currently **no specific HCI design standards** for guiding
AI solutions. The HCI community needs to develop these.

---

## The Human-Machine Teaming Model

The shift from interaction to teaming is not just terminological. In the teaming model:

- **Tasks shift dynamically** — between human and machine depending on who is better
  positioned at that moment in the task
- **Decision-making authority is not fixed** — it moves based on context, expertise,
  and system confidence
- **The machine learns over time** — so the relationship itself evolves; what was
  appropriate to delegate at t=0 may not be appropriate at t=100
- **Trust is calibrated, not binary** — not "do I trust this system?" but "in what
  conditions, for what decisions, to what degree do I trust this system?"

This requires HCI research on:

- When and how to transfer control between human and machine
- How to communicate machine confidence levels in ways humans can interpret
- How to maintain appropriate human oversight as systems become more capable
- How to avoid both over-reliance (human defers when they should not) and
  under-reliance (human overrides when they should not)

---

## The Human Override Problem — Where Xu's Framework Overpromises

Xu states:

> "It requires HCI design to ensure that human operators are able to quickly and
> effectively take over the control of an intelligent system in an emergency, so
> that fatal accidents such as the accidents of autonomous cars mentioned above
> can be avoided."

This is the right aspiration. It is also, in many deployment contexts, close to
impossible — and Xu does not acknowledge how hard it is.

### The Theoretical Requirement vs. The Empirical Reality

**The theoretical model:**
Human can take over at any time → emergency is handled → no fatal accident.

**The empirical reality — documented failure modes:**

**Uber / Elaine Herzberg, 2018:**
The safety driver was watching a video on her phone. She had **1.3 seconds** between
when the sensor first detected something in the road and impact. No human can
meaningfully intervene in 1.3 seconds after being inattentive. The system required
human oversight. The human was structurally unable to provide it.

**Tesla Autopilot — 211 cases (NHTSA EA22002):**
211 cases where an attentive driver had time to react but did not. Not because they
were negligent. Because Autopilot had been managing the car smoothly for long enough
that the driver's brain had genuinely disengaged. This is **automation complacency**
— a documented, reproducible human cognitive phenomenon.

The more reliable the automation, the less ready the human is to intervene when it
fails. The automation that makes the system useful is the same automation that
degrades human readiness to override.

### The Fundamental Cognitive Constraint

You cannot have both simultaneously:

- **Genuine automation** — the system handles the task with sufficient reliability
  that human attention drifts
- **Genuine human readiness to override** — the human remains cognitively engaged
  enough to intervene effectively at any moment

These two requirements are in direct conflict at a cognitive level. Designing for
both simultaneously without acknowledging the conflict produces systems that look
safe on paper and are not safe in practice.

Aviation has managed a partial solution through **active monitoring requirements**
— pilots must perform control inputs at regular intervals to prove engagement, and
two-pilot crews have defined monitoring roles. But aviation also has:

- Much more predictable failure modes
- Much longer reaction time windows
- Highly trained operators with simulator hours on failure scenarios

None of those conditions apply to most AI deployment contexts.

### What Human Override Actually Looks Like in Practice

**Meaningful pre-execution oversight:**
Human reviews decisions before they are executed. Works for low-speed, high-stakes
decisions. Does not work for anything requiring real-time response.

**Exception-based review:**
AI handles routine cases; human reviews flagged edge cases. Works well, but requires
the AI to know what it does not know — which is exactly what current systems are
worst at. The system's confidence is not reliably calibrated to its actual accuracy.

**Audit and correction:**
Human reviews decisions after the fact, corrects errors, improves the system.
Works for quality improvement and ongoing learning. Does not prevent the initial harm.

**Hard domain limits:**
The AI simply cannot act in certain domains or above certain consequence thresholds
without explicit human initiation. The most honest version of human control — you
remove the automation rather than pretend humans can override it in real time.
Crude but reliable.

### The Corrected Design Principle

Xu's requirement, corrected for what human cognition actually allows:

> Design systems where the human's role is to exercise the kind of oversight they
> are actually capable of, at the speed the decision actually requires, with the
> information they actually have.

Do not design for the human override that looks good in the architecture diagram.
Design for the human contribution that is actually possible given:

- The time available for the decision
- The cognitive load the human is under
- The information asymmetry between human and system
- The automation complacency that will develop over time

If genuine real-time human override is not achievable in a given deployment context,
the honest response is not to claim it anyway. It is either to limit the system to
domains where meaningful oversight is achievable, or to acknowledge that the system
is operating autonomously in that context and design the accountability framework
accordingly.

## Key Insight

> The first two waves of AI failed not only because the technology wasn't ready,
> but because they never asked what humans needed.
>
> The third wave asks — but the asking is dominated by ML engineers asking on behalf
> of users rather than with them. Comprehensibility is not the same as explainability.
> Usefulness is not the same as accuracy. Usability requires knowing who is using it.
