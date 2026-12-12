// The whole island's dialogue. Edit it here or in Inky (inkle's free editor).
//
// Conventions the page understands:
//   SKILLNAME: text             a skill speaking (MECHANISM, CONTEXT, CRAFT, SKEPTICISM)
//   text # title                a building's name plate
//   text # link: <id>           a line that links to the real page (ids in src/content.ts)
//   text # question: <q> @ <id> adds an open question to the visitor's notebook
//   [CHECK skill N :: text]     a choice that needs skill N, shown as passed
//   [LOCKED skill N :: text]    the same choice while the visitor is below N (not clickable)
//
// Every knot ends in -> DONE, which closes the panel.

VAR mechanism = 0
VAR context = 0
VAR craft = 0
VAR skepticism = 1

-> DONE

=== intro ===
Late afternoon on a small island. Three buildings, a few paths between them, the lamps coming on.
Each building holds one piece of work. The name plate on each door says what state the work is in.
MECHANISM: You know nothing yet. What you read here will sharpen you.
SKEPTICISM: Some of it is a draft. Hold it to that.
Walk with WASD or the arrow keys, or click the ground. Click a building to walk to its door, or press E when you stand at it.
Open questions you find go into your notebook, bottom left.
+ [Start walking] -> DONE

=== archive ===
THE ARCHIVE · edit-slice · draft # title
Shelves of index cards. Each card is a fact someone tried to write into a language model by changing its weights.
The full write-up is in the notebook. # link: edit-slice
-> menu
= menu
* [Read the card pinned by the door]
    In its owner's words: measure whether weight-level knowledge edits (ROME, MEMIT) leave their own grounds intact and contradictory, and show that this backward failure is worse than the forward propagation these methods were tuned against.
    MECHANISM: Plainly: an edit changes one answer the model gives. Editing methods are tested on what should follow from the new answer. This project looks the other way, at the facts the old answer followed from.
    MECHANISM: If those are left standing, the model holds the new answer and the reasons against it at the same time. The card calls that an orphan.
    ~ mechanism += 1
    -> menu
* {mechanism >= 1} [CHECK mechanism 1 :: Ask what decides how far an edit spreads]
    MECHANISM: Nobody here knows yet. There is a question in the margin, still open.
    "What actually sets how far a layer-5 edit travels?" # question: What actually sets how far a layer-5 edit travels? @ edit-slice
    -> menu
* {mechanism < 1} [LOCKED mechanism 1 :: Ask what decides how far an edit spreads] -> menu
* {skepticism >= 2} [CHECK skepticism 2 :: Ask whose test set the numbers come from]
    SKEPTICISM: The phase note answers it. The measurement moved onto a published benchmark's own materials. Someone else's test set, then.
    SKEPTICISM: Next question. Is the orphan a quirk of these two methods, or of every method that can add a fact but never take one back?
    The owner asks the same thing. # question: Is orphaning structural to expansion operators as a class? That is, would any method that can only add facts, never retract them, leave orphans? @ edit-slice
    -> menu
* {skepticism < 2} [LOCKED skepticism 2 :: Ask whose test set the numbers come from] -> menu
* {context >= 1} [CHECK context 1 :: Connect it to the stone circle]
    CONTEXT: Same worry, other side of the island. The stones record which claims support which. Here the question is whether a model keeps its own supports in order after an edit.
    -> menu
* {context < 1} [LOCKED context 1 :: Connect it to something you have seen] -> menu
+ [Leave the archive] -> DONE

=== stones ===
THE STONE CIRCLE · claim-graph · standing # title
A ring of standing stones with ropes strung between them. Each stone has one sentence carved into it.
The full record is in the notebook. # link: claim-graph
-> menu
= menu
* [Read the stone at the centre]
    In its owner's words: feed real research papers in; get a queryable claim graph out. Claims as nodes, typed edges (supports, contradicts, refines), every node carrying provenance back to its source sentence in a real paper.
    CONTEXT: So each stone is one claim taken from a paper, and each rope says how two claims relate.
    ~ context += 1
    -> menu
* {mechanism >= 1} [CHECK mechanism 1 :: Ask where a stone's sentence came from]
    MECHANISM: Every stone carries its paper, its section and a character offset. Any claim can be walked back to the exact sentence it came from.
    -> menu
* {mechanism < 1} [LOCKED mechanism 1 :: Ask where a stone's sentence came from] -> menu
* {skepticism >= 2} [CHECK skepticism 2 :: Count the ropes by kind]
    SKEPTICISM: Most of them say RELATED. Even between papers that cite each other, about four links in five came out as background.
    SKEPTICISM: The owner's own reading is that the method is not the problem, the papers are. They were picked for being similar, so they cluster by topic instead of building on each other.
    So the next question is about the papers, not the code. # question: Which set of papers has real build-on lineage, so the ropes say USES and REFINES instead of RELATED? @ claim-graph
    -> menu
* {skepticism < 2} [LOCKED skepticism 2 :: Count the ropes by kind] -> menu
+ [Step out of the circle] -> DONE

=== workshop ===
THE WORKSHOP · opz · draft # title
Benches covered in small broken machines. Each one is a real outage, shrunk to fit on a laptop.
The labs have their own repository. # link: opz
-> menu
= menu
* [Read the sign over the bench]
    In its owner's words: each lab shrinks a real incident to something that runs on a laptop in under an hour. Break it, diagnose it, fix it, prove the fix with a check that can fail, and write a short retro.
    CRAFT: Forty-four of these are built, at least one in every section of four tracks. Four are solved.
    ~ craft += 1
    -> menu
* {craft >= 1} [CHECK craft 1 :: Look closer at "a check that can fail"]
    CRAFT: A test that cannot fail proves nothing. Every fix here has to come with one that could have.
    SKEPTICISM: Noted. You will want that elsewhere on this island.
    ~ skepticism += 1
    -> menu
* {craft < 1} [LOCKED craft 1 :: Look closer at "a check that can fail"] -> menu
* [Pick up the next machine on the pile]
    Two tags hang from it. 05: OOMKilled. 06: webhook replay. Both built, neither solved yet. # question: Lab 05: why does the container get OOMKilled, and what check proves the fix? @ opz
    -> menu
+ [Leave the workshop] -> DONE
