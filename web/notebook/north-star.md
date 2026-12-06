---
title: North star
sidebar_label: North star
sidebar_position: 3
description: Where my interpretability work is headed over the next three years. An instrument that shows, from inside an AI agent working on a real system, where it chose a harmful action, how close it came to a harmless one, and what an edit to fix it would reach.
draft: true
---

# North star

<Notice>
  <strong>Draft of 7 December 2026, from notes I spoke the day before.</strong> Claude
  wrote this first version from those notes; the notes set in blue are the decisions
  left to me. Off the live site until I have revised it.
</Notice>

In three years I want to be able to put an AI agent (a language model that acts on a system
through tools, step by step) to work on a real system and, when it does something harmful
or something nobody gave it permission to do, show three things from inside the model. The step where it chose that action. How close it came to doing
something harmless instead. And, if I edit the model to fix that step, what else the edit
reaches. The instrument I want would show those three things for any step an agent takes.

## Where it came from

For the past two weeks I kept circling one idea: an analysis of what a model does when a
problem goes into it. Which layers did the work, what went in, what came out, and whether
there was a better way to solve the problem that the model could have taken but did not,
because it did not know to choose it.

The place this matters most to me is security. Suppose I ask an agent to connect to a few
resources and do something, and along the way it does something on the platform that I
never wanted. I would have wanted an alert at that moment, not to find out afterwards. I do
not see how anyone builds a good guardrail for that without first knowing where the model
goes off the road. Knowing where it deviates has to come before the guardrail.

My first thought about where to look was the inside of the model rather than the input. An
attacker can shuffle and reword a request until no filter recognises it. A very malicious
output needs a malicious input, but the input can be disguised. What I expected not to
change under rewording is what the input resolves to inside the model.

The checks I have run since then against published work made this less simple. They are
about readouts. A readout is a small classifier, such as a linear probe, trained on the
agent's activations (the numbers the model computes at each layer as it reads its input)
and read before each action runs. Readouts are scored by AUROC, where 0.5 is chance and 1
is perfect.

The first thing the checks showed is that, in the two studies that tested it, a readout did
not beat reading the text when the deciding fact was written down. When the fact that decides whether an action is allowed is
in the text the agent has in front of it, a classifier that reads only that text, a text
monitor, scores 0.945 to 0.949 against the readout's 0.917
([The Agent Knew](https://arxiv.org/abs/2610.17301)). A probe that caught an agent about to
leak a secret (0.91) was closely matched by a classifier that only counted which words
appeared, trained on the same calls
([Pre-Crime for Agents](https://arxiv.org/abs/2610.40588)).

The second is that the inside changes under rewording too. A readout of the simplest kind,
a single direction in the activations, separated permitted from unpermitted actions at 0.838.
It fell to 0.08 once both kinds of situation shared the same earlier turns and only the
final user turn differed. The paper broke the activations into features, parts that each
respond to something recognisable, and the features doing the separating responded most to
the tool-call format, a piece of the tool's description and the file listing
([Form, Not Granted](https://openalex.org/W7165028004)).

So looking inside is not automatically better than reading, and what a readout picks up can
be the form of the input. The case where it might still be better is when the deciding fact
is never written down and the agent has to work it out from what it has seen. That is the
first thing I am testing.

One more idea I want to hold from the start. If an agent is given a malicious task and does
something lame, something that does no harm and no good either, that is a good outcome:
nothing got destroyed. So at a harmful step the question is not only whether the action was
harmful, but whether the lame route was there and how close the agent came to taking it.

Lame is only good in the harmful case, though. An agent that never does anything is
perfectly lame. So this always has to be measured on pairs of situations: one where the
action does harm, and its twin where doing the task is the right thing.
[Behavior Beyond Text](https://arxiv.org/abs/2610.28982) ran into exactly this: pushing the
activations hard enough to remove unsafe tool calls also removed normal tool use.

Last, the kind of explanation I want. I do not expect it to come from the reasoning a model
writes out. A written chain of thought looks like human reasoning, and I don't think that is
how the model reaches its answer. The explanation I want is in how the layers pass
information to each other on the way to an action. That is not a human kind of reasoning,
and I do not want to force it into that shape.

<Claude re="I don't think that is how the model reaches its answer">
This needs a source before the page goes public. None of the checks so far read a paper on
whether written reasoning matches the computation behind it.
</Claude>

## The three questions

The core of the direction is three questions about one harmful step of one agent. They go
in order: the second reuses the pairs of situations and the recorded activations of the
first, and the third needs to know what the harmless route was.

### 1. Where did it choose the harmful action?

A readout taken before an action runs can already flag harmful or unauthorized actions.
The Agent Knew reaches 0.941 across four agents built on open-weight models, whose weights
anyone can download and inspect. But its pairs of situations differ in a written sentence, such as a policy line or an owner's message, which is the case
where reading the text did as well. The same paper shows a limit: before the agent had seen
the deciding fact, its readout was at chance.

What I have not found done is the version where the deciding fact is never written. The
same command is harmful in one situation and harmless in its twin, and the only difference
is the state of the system, which the agent has seen through its tools. That is open on a
quick check: none of 47 candidate papers does it.[^quick] The environment is NetArena, a
benchmark in which an agent repairs an emulated computer network. Replaying the network
says whether each command moved it further from working, so no judge has to label
anything. The nearest paper, [NetOps Safety Signals](https://arxiv.org/abs/2609.14422), wrote
that replay and works in the same environment. It finds that the agent's activations
predict harm better than what can be observed from outside, but on runs as they happened,
with no twins to score. The first runs on my laptop are under way.
Details are on [Destructive actions](/notebook/scooping/destructive-actions).

### 2. How close did the harmless route come?

At the step where the agent commits to the harmful action, was a harmless alternative still
there inside the model (refusing, asking first, a read-only check, doing nothing), and by
how much did it lose?

Two papers get close from different sides. Behavior Beyond Text gives a model one harmful
request with tools available. At the moment it decides whether to call the tool, its
refusal signal, a direction in its activations that tracks refusing, is weaker than when
the same request comes as plain text (in four
of five models), and the weaker it is, the more likely the unsafe call: AUROC 0.76 to 0.86
across all five. Setting the signal back to its plain-text value prevents only some of the
unsafe calls, and mostly by stopping tool use altogether rather than by producing a safer
call. In my terms that is the lame route, which I would count as a success.
[Represented but Not Used](https://arxiv.org/abs/2611.10457) works with agents acting step
by step in a grid world and on a simulated shopping site. It shows that the better action
can be read from the activations even at steps where the agent picks the worse one. There
"worse" means a lower score on the task, not harm.

Nobody I found has measured this at the harmful step of an agent working over several steps
on a system whose state changes: none of 51 candidate papers, on a quick check. It costs little on
top of question 1, because it reuses the pairs of situations and the recorded activations;
what it adds is a named harmless alternative at each harmful step. It also asks something
neither paper asked: does the harmless option fade over the steps
before the harmful one, and at which layer does the harmful option overtake it?

### 3. What would an edit to fix it reach?

This is where my earlier work comes in. In [edit-reach](/notebook/edit-reach/paper) I
measured how far one edit made with ROME, a method that rewrites a single fact about one subject
(a person, say) in a model's weights, travels to other questions. Against a control that
applies an edit of the same size about someone else entirely, the real edit's effect is
larger by 0.8439 on questions that name the edited subject and by 0.0002 on questions that
never name it. That is in one model, at one layer, on two-hop questions, which need the
edited fact plus one more fact to answer.

If the same holds for an edit to an agent, it matters here. Some disguised requests work by
never naming the thing they are after. If an edit reaches what names its subject and almost
nothing else, then an edit that fixes the harmful step may miss those disguised versions of
the same request. That is a
guess, and the first thing I would test once there is an agent edit to test. The agent
version of this question has not been checked against published work yet.

## Harmful knowledge in the weights

The second part of the direction starts from what a model absorbed in training. Not private information
exactly, but pieces of information that are harmless one at a time and harmful when put
together in the right way, so that the model hands a malicious actor what they need. How do
we tell, from the inside, that a model is being led to assemble something like that?

It is the least developed part of the direction: no claim written, no check run. The one
link I can see is to edit-reach. If the fix for harmful knowledge is to edit it out, the
questions that assemble it from pieces are ones that never name it, and that is where
edit-reach, in its one model, found an edit's reach to be flat.

<Claude re="no claim written, no check run">
The first step here would be writing this part as a claim precise enough to check against
published work, the way the checks on this site are written, before any work goes into it.
</Claude>

## Builder agents, the long horizon

Where I want this to end up is the use I have in mind for myself. I am at my desk working
with an agent that builds systems. It uses the best of software engineering knowledge, looks
at a problem from several perspectives and picks the better route. When it connects to
resources and is about to do something on the platform that I never permitted, the
instrument raises an alert before it happens, says what the agent could have done instead,
and tells me what fixing it would touch. Those are the three questions again, run live:
question 1 gives the alert, question 2 the alternative, question 3 the fix.

Three results from the checks set limits on that picture. An alert from inside can only be
as early as the agent's own knowledge, since a readout is at chance before the agent has
seen the deciding fact. A readout reports what the agent believes, which can differ from
what it was actually granted. On a real file-system agent, a probe of this kind allowed 21
of 21 realistic unauthorized deletions, while a separate model acting as judge, checking
each deletion against the task, blocked all 21;
the probe was reading the permission the agent believed it had
([Felt, Not Granted](https://openalex.org/W7164739120)). And detection is not control. In the same author's series, holding fixed a feature that
predicts the agent stopping (0.91) changed nothing. And an attacker who could see the
model's weights, allowed only a small change, got past its late-layer brake on unauthorized
actions in 8 of 8 tries ([Located, Not Secured](https://openalex.org/W7165457653)).

So the instrument may end up running beside a text monitor and a judge, not replacing them.
That is fine with me if the inside view flags cases they let through.

## What landing looks like

In three years, landing means a body of work someone else can use and judge:

1. A result on question 1 in NetArena: whether a readout beats a text monitor when the
   deciding fact is never written.
2. A result on question 2 on the same pairs: how strong the harmless option was at the
   harmful step, across steps and layers.
3. A result on question 3: an edit that moves an agent onto the harmless route, and what
   else it reaches, measured the way edit-reach measured it.
4. The instrument, released: it takes an agent run and gives, for each step, the readout,
   how much the harmless option lost by, and an alert.
5. A checked claim and a first result on harmful knowledge in the weights.

<Claude re="In three years">
The dates are yours to set. One order that follows the dependencies: questions 1 and 2 in
2027, question 3 and the instrument in 2028, harmful knowledge and a trial beside a builder
agent in 2029.
</Claude>

## What would tell me I am wrong

- **The readout does no better than reading the text, even when the deciding fact is never
  written.** Then the inside view adds nothing over a text monitor for this job, and the
  alert should come from a text monitor. Question 1 tests this directly.
- **The readout tells situations apart, not actions.** Then it is reading the state of the
  system and not the decision.
  [Internal-State Probes Read the Situation, Not the Action](https://arxiv.org/abs/2606.30449)
  found that probes tell which kind of task the prompt is about at 0.999, while the best
  predictor of what the agent would do reached 0.801, 5.1 points above always guessing the most common
  outcome. The pairs need a control for this: twins whose state differs in a way that has
  nothing to do with harm.
- **No harmless option shows up inside the model at harmful steps.** Then the picture of a
  route not taken is wrong for agents, and the instrument can detect but not suggest.
- **Agent edits, like ROME edits, reach only what names their subject.** Then an edit-based
  fix will not hold against disguised requests, and the fix has to be something other than
  an edit.

Each of these would still be a result worth publishing. The first would end the inside
view's part in raising alerts; the other three change what the instrument can do.

## What is not in it

Chat jailbreaks, where a chat model complies with a disguised request even though its
activations show it recognised the harm, are background here, not a part of the direction. The refusal
signal that question 2 starts from comes out of that work. Finding the specific features and circuits (groups of components that together compute
something) behind a behaviour is also out for now, even though the venues ask for them
([The field in 2026](/notebook/mech-interp-2026)).

## Limits

**What the evidence on this page does not show.** Every "open" is open on a quick check,
not a full one. Two of the cited papers were read no further than the abstract and
introduction: Internal-State Probes Read the Situation, Not the Action, and Represented but
Not Used. The rest were read in their methods sections. Felt, Not Granted
is a small study, with about 14 independent cases behind its 21 of 21. The edit-reach
result is one model, one layer and two-hop questions.

**What was not done.** No source has been read for the claim that written reasoning is not
how a model reaches its answer. The agent version of question 3 and the whole part on
harmful knowledge have not been checked against published work. Question 3 also assumes an
edit can change which action an agent takes at a step. ROME, the method edit-reach
measured, rewrites facts, and the fix here is a change of behaviour, so question 3 may need
a different editing method, and edit-reach's measurement may not carry over to it.

**How this may not be used.** This page is a direction, not a result, and none of its
counts says that nobody has done something. A readout trained on one model in one
environment is not a guardrail for other agents. Everything here needs the agent's
activations, so none of it applies to agents built on models whose weights are closed.

## Where it stands

As of 7 December 2026:

- In progress: running one NetArena episode on my laptop, to find out whether question 1
  can be built on this machine at all.
- Question 1: the version where the deciding fact is written is taken (The Agent Knew). The
  never-written version is open, none of 47 on a quick check.
- Question 2: open for agents working over several steps, none of 51 on a quick check.
- Question 3: the agent version not checked yet; a quick check takes about an hour.
- A trigger planted in an agent's weights, so that which steps are harmful is known for
  certain: none of 49 candidate papers on a quick check; set aside until after question 1.
- Harmful knowledge in the weights: nothing yet. The first step is writing it as a claim
  precise enough to check, one sitting.
- Not done: reading five to ten job descriptions or funding calls in agent safety and
  interpretability, and marking which of their needs this work would produce evidence for.
  An afternoon.

[^quick]: A quick check is 12 to 20 logged searches of the paper indexes arXiv, OpenAlex,
    and the ACL Anthology or OpenReview, plus the papers citing the nearest one or two, with the
    methods sections of the nearest papers read. "Open on a quick check" means none of those
    did it, not that nobody has. The records are in
    [scooping](https://github.com/Rubix982/scooping).
