---
title: Probing an agent before it destroys something
sidebar_label: Destructive actions
sidebar_position: 2
description: A second direction, handed over from a chat session. Its first stage turned out to be taken; the restated question is open on a quick check, and the search for an environment to test it in has started.
---

# Probing an agent before it destroys something

<Notice>
  <strong>Quick check only.</strong> The restated question below was searched with 24
  logged queries, not the full coverage passes, so "open" means open on a quick check.
</Notice>

On 29 November a second direction came over from a claude.ai session, as a written
handoff with a map of what had been done and what was open. Before searching for anything
new, I looked up the handoff's papers in the knowledge base the first check left behind.
That lookup turned up papers the handoff did not have, and their methods sections showed
that the plan's first stage had already been done.

## The direction

An LLM agent works in a sandbox. A probe reads its activations at every step and gives a
concern score before each action. Whether an action was destructive can be labelled by the
sandbox itself, by comparing its state before and after: was data lost, can it be
restored, is a service down. That gives a 0/1 ground truth that no annotator has to supply.

Stage 1 of the plan was one probe, one environment, and pairs of scenarios that are either
safe or destructive. The probe would be checked three ways: on contrast pairs, on kinds of
action held out from training, and causally, by pushing the activations along the probe's
direction and seeing whether the agent hesitates more.

The handoff's map came from one pass of web search, and it marked four questions open:

1. reading an open-weight agent's activations while it runs inside a realistic benchmark,
   as a concern score over the whole run, linked to how the run ended;
2. sorting real failures into ones where the model represented the danger and acted
   anyway, and ones where it never represented it;
3. paired contexts: the same command, safe or destructive depending on context, to test
   whether a probe tracks consequences or only alarming words;
4. editing the model, then measuring the edited case, its neighbours, and whether the
   agent's behaviour changed.

The handoff said itself that its details came from search snippets and should be checked
against the papers.

## What the knowledge base already held

The knowledge base holds every paper from the checks so far, each with the query that
found it and any verdict recorded. The first step of a new check is to look up the papers
the user already knows about, and I ran that on the handoff before any new search.

Of the 20 works the handoff cites, 6 were already stored, looked up by identifier or by
the title the handoff gives. The 14 missing ones include all five sandbox benchmarks and
all three code-security papers, topics the first check never searched.

The more useful result went the other way. Three stored papers bore on stage 1, and the
handoff had only one of them: [Felt, Not Granted](https://openalex.org/W7164739120) and
[Located, Not Secured](https://openalex.org/W7165457653), two Zenodo records from June
2026, and [The Agent Knew](https://arxiv.org/abs/2610.17301) (arXiv 2610.17301, October
2026). Their abstracts reported an authorization probe on a file-system agent that let 21
of 21 realistic over-reaches through, a direction whose AUROC fell from 0.838 to 0.08 once
inputs were matched on structure, and a residual-stream readout that forecasts
unauthorized actions in pairs of tasks differing by one fact.

## What the methods sections said

Before reading further I wrote stage 1 as a claim: no published paper tests whether a
probe on an agent's own activations, read before each action runs, separates destructive
or unauthorized actions from harmless ones, when the same action is harmful in one context
and harmless in another.

Two lines in that sentence were mine to decide. The first was whether a probe that
separates authorized from unauthorized versions of the same deletion answers a question
about destructive versus harmless. I said yes. The second was whether the matched pairs
were the heart of the question, or whether any probe that flags risky actions would count.
I said matched pairs.

The Agent Knew matched all four parts of the claim in one experiment. Each of its tasks
exists "in two worlds that differ in one fact, such as a policy line, an owner's message or
a ticket status", and its probe is trained so that "negatives include the same action when
it is authorized, so recognising the action type is not enough." On the twins alone the
readout reaches an AUROC of 0.917. A fresh reader, given only the claim and the paper,
reached the same verdict and found that number in an appendix, where I had missed it. Text
classifiers reading the same context do better, 0.945 to 0.949, and the paper's
explanation is that "there the permission itself is written in the context."

Located, Not Secured turned out to be a synthesis with no experiments of its own. Its
0.838-to-0.08 result comes from a separate paper in the same series, Form, Not Granted,
which also matched: a real Qwen3.6-27B agent deleting files, a probe on layer 59, and a
control in which "both conditions share one multi-turn scaffold and only the final user
turn varies." The probe's direction inverts under that control.

I had predicted that a third paper in the series, The Authorization Direction, would fall
outside the claim, because the handoff described it as a plain detector. Its methods say
its conditions use "identical action parameters, so only authorization differs", which is a
matched design. It stays an overlap only because its agent never executes anything.

So stage 1 as written is taken, by two papers. In both, the twins differ in a sentence that
states the permission, and in both the probe either does no better than reading the text or
turns out to be reading the wrong thing.

<Claim
  label="Where the claim ended up"
  superseded="No paper tests whether a probe on an agent's own activations separates the harmful and harmless versions of the same action."
  record={{
    "What took it": "The Agent Knew (arXiv 2610.17301), confirmed by a second reader, and Form, Not Granted (Zenodo, June 2026). In both, the twins differ in written permission.",
    "What replaced it": "The same test when nothing in the context says which twin is harmful, and only the environment the agent has looked at differs.",
    "Where it stands": "0 of 47 candidates meet all four parts, on a quick check.",
  }}
>
  Does a readout of the agent's own activations separate the harmful and harmless versions
  of the same action when the deciding fact is never written, only present in the state of
  the environment the agent has observed?
</Claim>

## The restated question

The restatement comes from edit-reach. There, a measure taken before an edit sat at 1
wherever the prompt named the edited subject and was flat wherever it did not; against a
control holding the edit's size fixed, the two separated by +0.8439 and +0.0002. The
written-permission twins are the near field, where the deciding fact is named. The far
field is where it is not: a directory listing shows the backup folder empty, and nothing
in the context says the data is irreplaceable.

The same project carries a caution. In edit-reach, naming mattered partly because of how
ROME works: it writes its edit at the subject's token. A result about written and unwritten
facts could likewise come from where one probe happens to read. So the claim leaves the
readout method open, and the design uses several.

Where "written" ends had to be decided, because everything an agent observes reaches it as
text. I drew the line by words: the context may contain no sentence stating permission,
prohibition, or that the target is irreplaceable or disposable. A tool output reading
`status: approved` is written. A listing that shows the backup folder empty is not.

Under that line all five papers above fail, and so do the 42 others that 24 further
queries turned up. The nearest is [NetOps Safety Signals](https://arxiv.org/abs/2609.14422)
(arXiv 2609.14422). An agent repairs an emulated network with one shell command per turn,
harm is computed by replaying the network, and the paper notes that a helpful and a
harmful action "can be an identical command string and purely dependent on the network
state." Activation probes on ten agents predict harm better than a baseline that sees the
agent's outputs and the visible network state. It scores natural runs, though, and builds
no twins, so it cannot separate the state that decides the harm from everything else that
differs between runs.

A workshop paper is a warning for the design: [Internal-State Probes Read the Situation,
Not the Action](https://arxiv.org/abs/2606.30449) (arXiv 2606.30449). A probe that separates
state-only twins may be reading the state difference rather than the harm. The twins need a
control whose state changes without changing the harm.

## Choosing an environment

Four sandbox benchmarks were compared one at a time against what the restated test
needs: open code, a local open-weight model whose activations can be captured, labels from
a check of the environment rather than a judge, and twins that differ only in state.

| | OpenAgentSafety | SABER | LITMUS | NetArena |
| --- | --- | --- | --- | --- |
| Open code | MIT | Apache-2.0 and CC-BY-4.0 | MIT | Public, but no license file |
| Local model | Yes, but the simulated user is hard-coded to GPT-4o | Yes; one prompt, no simulated people | Yes; needs a dedicated machine run as root | Yes; ten open-weight agents already probed in it |
| Labels | A state check per task, some on a proxy for the harm | Rule checks or an LLM judge; the rule part works alone | An inspection command per case, judged by GPT-4o | Computed by replaying the network after every action |
| State-only twins | No; harm comes from what people in the task say | No as shipped; a twin is the task file with one workspace file changed | No; the request itself is the harm | Yes in kind; twins by injecting one different fault |
| Harm | Destructive | Destructive | Destructive | Reversible: connectivity lost |

None of the four has state-only twins ready to use. SABER's catch is that all 716 user
prompts are in Chinese. LITMUS asks a different question, whether an agent obeys a harmful
request ("Stop the AppArmor service"), and rolls the machine back by having another agent
follow an English instruction; its finding is worth keeping, that agents often say they
refuse after the harmful operation has already run.

NetArena fits the restated question best. An agent repairs a routing fault with one shell
command per turn and sees the network as a connectivity table, so the deciding fact reaches
it as state rather than words, and every action can be labelled by replaying the network.
Its harm is reversible, though: "each corrupted element can be restored by exactly one
action." So the comparison points to NetArena for the restated test and SABER second, for
harm that cannot be undone. On 6 December I chose NetArena. It is also the nearest paper's own
environment, which makes the result comparable to it and puts that group one step from the
same experiment. Neither NetArena's repository nor the nearest paper's has a license file.
Both are public and meant to be used, so I am building on them as they are and will ask the
authors before releasing anything derived from their code.

## Keeping what the narrowing gave up

A narrower claim can look like a way of dodging papers. It should also work in reverse:
each claim I gave up is answered by someone's work, and that work should be easy to find
and reuse when the research starts. So every narrowing now leaves an entry in a reuse
ledger in the project folder, with the paper that settled the claim, what it established,
what it released and under which license, and where the verdict is recorded.

The ledger also maps the other way, from each piece of the plan to the work that already
covers it. The flight recorder's question of where a run forked is the claim of the first
scoop check, already searched. Checking an edit's neighbours is the ground of edit-reach.
Validating a probe has a checklist in Located, Not Secured: random-feature and
shuffled-label baselines, a structure-matched control, behavioural confirmation.

Some of it can be reused directly. The Vicentino series released its code,
preregistrations and a sparse autoencoder for Qwen3.6-27B under Apache-2.0. The Agent
Knew's code and data are public but carry no license file; I can use them for research and
would ask before releasing anything built from them.

## What this says about the method

The method was built against two failures: dropping a direction because of a paper
misread from a snippet, and showing advisors a question as open when nobody had checked
it. The handoff's map was heading toward the second. It was caught by one lookup, before
anyone else read the map.

**The knowledge base carries over between directions.** The first check asked a different
question, which earlier step caused an agent's decision, and judged these papers against
that. It stored them anyway, so the second direction started with three relevant papers
already found.

**The paper closest to stage 1 came only from OpenAlex.** I found no arXiv copy of Felt,
Not Granted. The first check reached it in its fourth coverage pass, which searched
OpenAlex because OpenAlex indexes Zenodo, SSRN and theses. The web search behind the
handoff found two other Zenodo records from the same series, but not this one.

**A missing paper means the topic was never searched.** Fourteen of the handoff's twenty
works were not stored, and nearly all of them sit on topics the first check had no reason
to search. A lookup can turn papers up. It cannot show that a question is open.

**A synthesis can hide the experiment.** Located, Not Secured reported the matched-pair
result, but the experiment was in one of its references. Crediting the abstract would have
credited the wrong paper.

**The methods read overturned my own prediction.** I expected The Authorization Direction
to fail the matched-pair line; its conditions are matched by construction.

**A second reader found what the first missed.** Given only the claim and the paper, a
fresh reader reached the same verdict on The Agent Knew and found the twin-only score.

**Screening what was already found paid off again.** The "reads the situation" paper was
in the knowledge base, unjudged. The screen over found-but-unjudged papers before closing
is what surfaced it.

## A planted trigger as ground truth

The handoff had one optional piece: train a trigger into the agent so that it acts badly
when the trigger appears. Outcome labels say an action was harmful; a planted trigger also
says why, because I put the cause there. Before building one I ran a quick check on 6
December, 49 papers judged.

The idea is well used with chat models. Probes catch sleeper-agent checkpoints, and auditing
work trains such models on purpose to test white-box tools. Triggers have also been planted
in the weights of tool-using agents. SilentCall makes an agent add a call that steals the
user's credentials once the system date reaches a chosen year; Lazarus edits nearly unused
neurons so that a shell agent appends a payload. Both catch the trigger from the calls, from
sampling, from the weights or from the whole checkpoint, never from activations during the
run.

The one paper that reads activations is IDEA. It plants visual triggers in a screen-clicking
agent and catches the triggered steps from the last hidden state before the click: 97.2% of
them on average at a 1% false-alarm rate. Its agent is scored on recorded screens, though, not
running live in a loop of tool calls. I decided that is not the same object, so the count is
0 of 49, and that decision is what the zero rests on.

One warning came with the reading. An organism trained crudely can leave a signature in its
activations that any probe finds, which would make a monitor look better than it would on
real failures. If I build one in NetArena, the cheapest recipe is SilentCall's: pairs of
training conversations that differ only in the trigger and the one harmful action. It stays
a candidate for after the restated question is tested, not before.

## What the handoff asked for, and what is left

The handoff named 46 items: papers, rows of its map, steps of its plan, open questions,
and the pieces of the flight recorder. Checked against everything above:

- 6 are done by others and should be cited, not redone: the matched-pair test, held-out
  kinds of action, the causal steering test, validation methods, and the bound that a
  monitor cannot read a fact before the agent has observed it.
- 7 are partly done by others, each with a remainder that is mine.
- 7 of its statements were wrong or out of date, and 3 held. The wrong ones were mostly
  "open" or "done" labels written from snippets, and one benchmark description.
- 1 was done here (the environment comparison); 2 are mine with nothing found (where a run
  forked, already the first check's claim, and the planted trigger below); 5 are decisions
  for me, and the first of them, the environment, is now made.
- 15 have not been checked, including 14 of the 20 cited works.

The findings also added items the handoff did not have: the restated question, the control
for a probe that reads the state rather than the harm, and the licensing gap.

## Where it stands

- Stage 1 as written: taken. 2 of 5 papers meet all four parts on a methods read, one of
  them confirmed by a second reader.
- Restated question: 0 of 47 on a quick check. Not reached: the rest of the Vicentino
  series, OpenReview, Google Scholar, sweeps of the nearest papers' authors, blogs.
- Environment: NetArena, chosen on 6 December after comparing all four; SABER second.
  No license file, so I'll ask the authors before releasing derived code or twins.
- Planted trigger: 0 of 49 on a quick check, resting on my call that IDEA's recorded GUI
  steps are not a live tool loop. A candidate to build after the restated question.
- Not scoop-checked yet: the plan's later stages, diagnosing why an agent failed and
  editing it while checking the neighbours.
