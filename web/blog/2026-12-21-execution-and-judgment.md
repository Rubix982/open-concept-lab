---
slug: execution-and-judgment
title: "Execution and Judgment: Two Ways to Build With AI"
authors: [saif]
tags: [method]
date: 2026-12-21
draft: true
---

There are two ways to build something with AI, and confusing them is expensive in both directions.

Some work I can do while walking around the house. I read a prompt, I respond, I read the next one, I respond again. Something real gets built, and very little of me is spent on it. Other work refuses to move that way. I have to sit down, read papers slowly, compare methods, and think until something settles. I can generate a hundred scripts in that time, and none of them will lead anywhere.

At first I called this the difference between engineering and research. That framing is close, but it puts the line in the wrong place.

## Execution-bound and judgment-bound work

The real split is between work whose value lives in carrying out decisions and work whose value lives in the decisions themselves.

Execution-bound work has a clear target. Writing a CLI wrapper, plotting activations, refactoring a notebook into something reproducible, running a hyperparameter sweep. Once I know what I want, producing it is mostly labour. AI is extraordinary here, and each step it takes costs almost nothing.

Judgment-bound work is different. The hard part is choosing what to do: where to draw a system’s boundaries, why a distributed pipeline silently drops records, which intervention site actually tests the hypothesis. No amount of generated output substitutes for that choice.

Engineering has plenty of judgment-bound work. Research has plenty of execution-bound work. The question to ask of any task is not which field it belongs to, but where its value lives.

One way I tell them apart is to try writing down what done looks like before I start. If I can say it in a sentence, like "both runs on one axis, the seed in the legend", the work is execution-bound, and whatever produces that sentence's result is fine. If writing the sentence is the hard part, because I don't yet know which result would count, the work is judgment-bound, and generating code first only hides that the sentence is missing.

## Why research is unforgiving

Research leans heavily toward judgment because its output is not code. It is a claim, and a claim belongs to whoever can defend it.

When an advisor asks why I chose this layer and not another, the script that ran the experiment cannot answer. Either the reasoning is in my head or it does not exist. Quantity does not help either: nobody reads a pile of generated diagrams. They read the one result that holds up.

This is why <Gloss on="vibe-coded research">Andrej Karpathy named "vibe coding" in a post in February 2025: building by prompting, accepting what comes back, and not reading the code closely. He described it for throwaway weekend projects. Research is the opposite case, because the thing being produced is the understanding.</Gloss> feels like progress and goes nowhere. My hands stay busy, and that busyness imitates work. Reading one paper until I can <Gloss on="rebuild its method without looking">Feynman left "What I cannot create, I do not understand" on his blackboard in 1988. The learning research says the same about recall: in Roediger and Karpicke's study (*Psychological Science*, 2006), students who reread a passage felt more confident, but those who practised recalling it without looking remembered more a week later.</Gloss> feels like nothing is happening, yet that is the actual work.

<Claude re="that busyness imitates work">
There is a measurement of this. METR ran a randomised trial in early 2025 with 16 experienced open-source developers working on their own repositories, 246 real tasks in all, each task randomly allowed or not allowed AI tools. Before starting, the developers expected AI to make them about 24% faster; afterwards they believed it had made them about 20% faster. Measured, the tasks where AI was allowed took 19% longer. The feeling of speed and the speed went in opposite directions, on work these developers knew well (Becker et al., "Measuring the Impact of Early-2025 AI on Experienced Open-Source Developer Productivity", METR, July 2025).
</Claude>

AI still has a place here, but its role changes. In execution it is a worker. In research it is a <Gloss on="sparring partner">A sparring partner has to be told to hit. Language models lean toward agreeing with the person they are talking to: Sharma et al. ("Towards Understanding Sycophancy in Language Models", 2023) found it across five assistants, which changed correct answers when a user pushed back and praised arguments more when told the user had written them. Asking it to argue the other side, or to find the strongest paper against the idea, works against that lean.</Gloss>: something to attack my hypothesis, explain a method I half understand, or find the paper that already did my idea. The thinking stays mine. The AI just makes it harder to fool myself.

The check I use after an AI explains something to me is to close the window and write the method down from memory. What comes out is what I understood. The gaps in it are the parts I only followed while I was reading.

## Letting go of guilt

Delegating execution-bound work is not cheating, and feeling guilty about it is a misplaced kind of craftsmanship.

That guilt feels like integrity, but it spends hours that belong to the judgment-bound work. If a task needs no real thinking, doing it by hand does not make me a better engineer. It only makes me a slower one. Every cheap step forward that AI gives me is time I can return to the problems that actually need me.

The discipline is not in refusing help. It is in knowing which work is mine to carry.

## When to open the box

Even execution-bound work sometimes deserves a slow, careful look. Two questions decide when.

The first is <Gloss on="blast radius times reversibility">Jeff Bezos's 2015 letter to Amazon's shareholders splits decisions the same way: "one-way doors", consequential and hard to reverse, to be made slowly and carefully, and "two-way doors", which can be walked back through and should be made fast. His warning was the opposite mistake, a big organisation using the slow process for every decision. "Blast radius" comes from operations: how much fails when one thing does.</Gloss>: if this is wrong, how much breaks, and can I undo it? A plotting script that is subtly off costs nothing, so I trust it and move on. <Gloss on="A dependency piped into my environment">This one has a name now. Code-generating models suggest packages that do not exist, and anyone can register those names with something malicious inside ("slopsquatting"). Spracklen et al. (USENIX Security 2025) tested 16 models on 576,000 generated code samples: 5.2% of the packages suggested by commercial models and 21.7% of those by open-source models did not exist.</Gloss>, an auth flow, or anything that touches secrets or other people’s data has a large radius and is hard to undo. That is where I read every line, even if it costs an afternoon. Security is exactly where a cheap step forward can quietly become an expensive step backward.

The second is <Gloss on="recurrence">xkcd 1205, "Is It Worth the Time?", is a table of this: how often a task comes up against how much time automating or learning it saves, and so how long it is worth spending on it over five years. Shaving five minutes off something done daily is worth up to six days of work, spread over five years.</Gloss>: will I need this again? If something keeps showing up in my work, like how a hooking library patches a model, how GPU memory behaves, or how Go schedules goroutines, understanding it once pays off for years. If it is a one-off, it can stay a black box.

## The catch in the middle mode

Verifying sounds like the cheap version of thinking, and it isn't always. To read generated code and know it is right, I need to know roughly what right looks like: what the library expects, where the edge cases are, what a correct result would print. That knowledge comes from having done the work at some point, by hand or slowly. If I delegate a kind of task long enough, I keep the habit of reading the output but <Gloss on="lose the ability to judge it">Lisanne Bainbridge called this one of the "Ironies of Automation" (*Automatica*, 1983): automating the routine part of a job leaves the human the rare, hard part, monitoring and taking over when something goes wrong, while taking away the daily practice that kept them able to do it. Her cases were process plants and cockpits; the pattern carries to reading generated code.</Gloss>, and the reading stops catching anything.

So recurrence matters twice. Something I meet often is worth understanding because it saves time later, and also because it is the knowledge my verifying depends on. Now and then I do a recurring task by hand on purpose, slowly, so that I can still tell when the generated version is wrong.

## Three modes

So there are really three ways of working with AI, not two.

| Mode | When it applies | What I do |
| --- | --- | --- |
| Delegate | Execution-bound, low risk | Hand it over freely and keep moving |
| Verify | Execution-bound, high risk or recurring | Let AI produce it, then read and understand every part |
| Think | Judgment-bound | Do the thinking myself; use AI only to challenge and inform it |

Most days mix all three, often within a single hour. The skill is not mastering any one mode. It is noticing which mode I am in before I start, rather than discovering it halfway through, after the scripts have piled up and nothing has moved.
