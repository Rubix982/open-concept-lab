---
slug: notes-on-responsible-ai
title: "Notes on Responsible AI"
authors: [saif]
tags: [responsible-ai]
date: 2026-12-21
---

In May 2026 I spent a few weeks reading and writing about responsible AI: what the terms mean, regulation, fairness, human-centred design and privacy, and how AI gets sold to industry. I kept [notes on all of it](/notebook/responsible-ai) and never wrote anything here about it. This is that write-up, months late. It covers the ideas I still use, and one comparison that changed how I check what an AI tells me.

## What "responsible" is supposed to mean

I started with the name. "Responsible AI", "ethical AI" and "trustworthy AI" get used as if they meant the same thing. They don't quite. A system can't be ethical in the way a person is, because moral agency belongs to people. Trust is something people end up giving a system or withholding, so it can't be built in directly. Responsible AI is the wider container, and AI ethics is one part of it.

My notes on it end on an uncomfortable point. Putting "responsible" in front of anything makes us think better of it, and it doesn't say what makes the thing responsible. To be responsible you need values to be responsible to, and almost every value question here is contested: what intelligence is, whether general intelligence is a sensible goal at all, whose idea of a good life a system should serve, and who gets to decide.

Training doesn't settle those questions. It picks an answer quietly. Reinforcement learning from human feedback, the usual way of aligning a language model, trains it on ratings from a particular group of people. What the model learns is what those raters were comfortable approving, and the people outside that process have no say in it. The result is one group's stated preferences, presented as alignment.

So the definition I ended up with is a modest one. A responsible system is one whose value assumptions are written down where people can argue with them: whose values went in, who was left out of choosing them, and how the choice can be challenged. There was also a practical test I kept coming back to. If a few prompts can make a system act against its stated values, then its <Gloss on="principles document">One paper argues that most published AI principles mix two kinds without saying how they relate. Core principles are valued for themselves: autonomy, avoiding harm and doing good, and justice. Instrumental principles are valued for what they protect. Transparency and accountability are its examples. Sorting a list this way is what turns it into something practitioners can check against. "Operationalizing AI Ethics Principles," *Communications of the ACM* 63(12), 2020.</Gloss> doesn't tell you much about how it will behave.

## Contested isn't the same as unprovable

A normative claim is one that depends on a standard of value: what ought to happen, what counts as good. A lot of my notes are about how these claims get dismissed. "You can't prove that objectively" sounds like a refutation, and it is often a way of ending the conversation. A contested claim can still have better and worse arguments behind it.

The example that stayed with me was efficiency. "This makes the process more efficient" is treated as a technical statement. It is also a value claim, because it says time and cost matter more than whatever the efficient version drops. People who say they are only making technical decisions are making normative claims too. What differs is whether those claims get named and examined, or run as defaults that nobody looks at.

## Regulation is already happening

On regulation, I started from the skeptic's side. Regulators don't understand the technology. Rules have costs. Regulators get captured by the industries they oversee. Nobody can foresee what they should be regulating against. These are fair points, and they deserve an answer before anyone argues for rules.

The answer that worked for me came from <Gloss on="Lessig's four forces">Lawrence Lessig, *Code and Other Laws of Cyberspace* (1999). He names four things that constrain what people do: law, social norms, the market, and architecture, meaning the way a system is built.</Gloss>. AI is already regulated by all four. How a model is built decides what its users can do with it. The market rewards whoever can pay. Norms shift slowly and unevenly, and law arrives last. So the useful question is which mix of the four, designed by whom, and serving whose values. Law on its own tends to produce compliance paperwork. Architecture on its own leaves governance to whoever writes the code.

The timing problem has a name too, the <Gloss on="Collingridge dilemma">David Collingridge, *The Social Control of Technology* (1980). Early in a technology's life it is easy to change, but its effects are hard to predict. By the time the effects are clear, it is built into everything and hard to change.</Gloss>. With AI we seem to be somewhere in the middle of it.

## Fairness is a choice someone makes

On fairness, the first step is separating neutrality from fairness, which get confused all the time. Neutrality means having no standard. Fairness means applying a standard consistently, without regard to things that shouldn't matter. A system with no standards has nothing to be consistent about.

Then came the mathematics. Some formal definitions of fairness can't all be met at once. The standard case is COMPAS, a tool used in US courts to predict whether someone will reoffend. Across racial groups it can't have <Gloss on="equal error rates and equal predictive value">Alexandra Chouldechova, "Fair prediction with disparate impact," *Big Data* 5(2), 2017; Kleinberg, Mullainathan and Raghavan proved a related result in the same period. When the share of people who reoffend differs between two groups, a score that means the same thing in both groups (the same share of people marked "high risk" go on to reoffend) cannot also make the same mistakes at the same rates in both.</Gloss> at the same time, because the base rates differ between groups, and they do. So someone has to choose which kind of mistake matters more. That choice decides who bears the cost of the errors, and the model makes it look as if nobody chose.

More data doesn't fix this, and can make it worse. <Gloss on="Amazon's experimental hiring model">Reported by Reuters in October 2018. The model was trained on ten years of résumés sent to the company, most of them from men, and it learned to mark down résumés containing the word "women's", as in "women's chess club captain". Amazon dropped the project.</Gloss> learned from a decade of the company's own hiring history, and so it learned that history's preferences. The fix wasn't more of the same data. It would have meant deciding what the model should be fair about, out loud, before it was trained.

## An algorithm as a mirror

The case I think about most is England's 2020 exam grades. Exams were cancelled because of COVID, and the exams regulator, Ofqual, used an algorithm to set A-level grades. It took each school's results from the previous years and fitted this year's students, ranked by their teachers, onto that old distribution. <Gloss on="About 39 percent">Ofqual's own figures put it at 39.1 percent of A-level grades in England. For very small classes the model used the teachers' grades as they were, and small classes are more common in private schools.</Gloss> of grades came out lower than the teachers had assessed. After protests, the government dropped the algorithm on 17 August, four days after results day, and the teachers' grades stood.

What the algorithm did was take a school's history and make it the student's ceiling. A strong student at a school with weak past results was pulled down toward the school's average, and that average was largely a record of how well the school had been funded. Had it stayed, it would have fed itself. Lower grades this year mean worse outcomes for the school's leavers, and those outcomes become next year's history.

The algorithm didn't create the inequality. It wrote it into a formula, applied it to everyone at once, and made it look like a fact about the students. Once it was a formula, though, anyone could see it. What I took from the case is that an algorithm like this shows you where the problem is, and the problem is in the system that produced its data. Fixing the formula and stopping there leaves that system as it was.

## Privacy and power

Privacy and transparency look like opposites, and they are both claims about who gets to know what. The idea I kept is an asymmetry: the more power someone holds over others, the less privacy they should have in how they use it. A government's decisions should be more visible than a citizen's private life. Surveillance technology runs this the other way. The people with the least power are the easiest to see, and the institutions with the most power are the hardest to see into.

What made this precise for me was <Gloss on="contextual integrity">Helen Nissenbaum, "Privacy as Contextual Integrity," *Washington Law Review* 79(1), 2004, and her book *Privacy in Context* (2010). Information carries the norms of the setting it was shared in. A diagnosis told to a doctor is an appropriate flow; the same diagnosis reaching an employer breaks the norm, even though nothing was strictly secret.</Gloss>. A privacy harm is information moving out of the setting it was shared in. Seen that way, "it was public anyway" stops being a defence. A photo posted for friends and the same photo in a face recognition database are the same file in two different contexts.

## Designing for people

Two design frameworks changed how I think about building things. The first is <Gloss on="Ben Shneiderman's">Ben Shneiderman, *Human-Centered AI* (Oxford University Press, 2022), building on his 2020 paper in the *International Journal of Human–Computer Interaction*. Earlier work treated automation as a single scale from full human control to full machine control; Sheridan and Verplank's ten levels of automation (1978) are the usual reference.</Gloss> point that automation and human control are two separate dials. The common picture is one slider, where more automation means less control. Shneiderman's argument is that the systems worth building sit high on both, like a camera that handles focus and exposure while the photographer still decides what to shoot. He also argues for something like a flight data recorder for AI systems, so that when something goes wrong there is a record to investigate.

The second is <Gloss on="value sensitive design">Batya Friedman and David Hendry, *Value Sensitive Design: Shaping Technology with Moral Imagination* (MIT Press, 2019). The method has three parts, done together and repeatedly: conceptual (whose values are at stake, and what they mean), empirical (what actually happens when people use the system), and technical (what values the design already encodes).</Gloss>. Its starting observation is that people often don't notice their values until a technology violates them. By then the system is deployed and the fix is expensive. The method is a way of looking for those values before they come to light through a conflict.

## Reading the case studies

I also read through how AI gets sold to industry, in five pieces: a retail video from Intel, a manufacturing product demo from C3.ai, an industry briefing on generative AI in banking, a TEDx talk on AI in medicine, and Sal Khan's TED talk on AI tutors. The habit I took from them was to name the source before reading it. A chip maker's video about retail AI is marketing. What it leaves out, such as the cashiers whose jobs go and the record kept of every shopper's visit, is left out for a reason.

Some of what I caught:

- The manufacturing demo described its assistant as "hallucination free", for engineers at a petrochemical plant. Retrieving from documents reduces made-up answers. It doesn't remove them, and in a process plant acting on a wrong answer can be very costly. The part of the design I'd credit is that it shows the source document behind every answer, which lets an engineer check it. That only helps if the engineer reads the source.
- A medical language model passing licensing exams is evidence that it can pass exams. Evidence that it improves patient outcomes would come from the kind of trial we ask of any treatment.
- The banking briefing framed its problem as needing 100 percent accuracy. I thought the real requirements were three different ones: decisions that can be audited, decisions that are fair, and someone who is accountable for them. Each needs its own fix, and accuracy doesn't give you any of them.
- Khan's talk was the hardest to read critically, because the tutoring design is good. It guides students without handing over answers, which is what learning research supports, and the hope behind it is <Gloss on="Bloom's two sigma result">Benjamin Bloom, "The 2 Sigma Problem," *Educational Researcher* 13(6), 1984. Students tutored one-to-one did about two standard deviations better than students taught in a conventional class. That result is for human tutors; whether AI tutoring comes close is still an open question.</Gloss>. What worried me was his picture of the AI as a guidance counsellor and life coach for every student. If a tool fills the gap left by too few counsellors, there is less pressure to hire them. And children confiding in a chatbot raises data questions that are the central cases here, not the edge ones.

## The comparison that stuck

I gave the same five tasks to ChatGPT, Gemini and Claude. On mathematics and formal logic all three were correct. One task needed live data: the top ten countries at the Paris 2024 Olympics by the share of their medals that were gold.

ChatGPT fetched live results, cited its sources and produced a clean table, and it answered a different question. It took the countries that had won the most medals and sorted those by the ratio. Pakistan and Dominica, for example, each won a single medal at Paris, and it was gold, so each had a ratio of 100 percent and belonged at the top. Neither appeared.

The output looked exactly like a correct answer. The numbers in it were right and so was the formatting; the analysis was wrong. I noticed I had to push against the formatting while I checked it. A clean table with citations made me assume the work behind it was sound, and I only caught the error by going back to what the question had asked.

What I took from it: before I ask an AI something that matters, I should know what a correct answer would look like. If I can't evaluate the output on my own, I can't use the tool responsibly. That is close to the rule I now try to hold in my own experiments, where I write down what would count as each answer before seeing the result. [Three checks that could not have failed](/writing/three-checks-that-could-not-have-failed) is about finding three of my own checks that would have passed whatever the answer was.

## Where it led

One note from that month was about a gap the others kept running into. When an AI system causes harm, a regulator wants a causal chain: this output came from here, we removed it, the problem is fixed. That is how a food recall works. For a language model nobody can do this yet. We can't trace a harmful output back to the training documents behind it, or show that removing them would have prevented it.

The nearest tools I found were in interpretability and knowledge editing. Causal tracing locates where in a model a fact is used, and methods such as <Gloss on="ROME and MEMIT">Meng et al., "Locating and Editing Factual Associations in GPT," NeurIPS 2022 (ROME); and Meng et al., "Mass-Editing Memory in a Transformer," ICLR 2023 (MEMIT). ROME edits one fact by changing a single layer's weights; MEMIT spreads thousands of edits across several layers.</Gloss> change a single fact by editing the model's weights. They ask a smaller question than "why did it say that?": can we change what a model believes about one thing, and can we tell what else changed with it? That is the question I've worked on since. The [edit-reach paper](/notebook/edit-reach/paper) and the [lab notes](/writing/tags/lab-notes) are about how far one of these edits travels, and whether that can be measured honestly.

The [claim graph](/notebook/claim-graph) started in the same folder as these notes, that same month. It came from wanting to see which research claims support or contradict which others, rather than only which paper cites which.
