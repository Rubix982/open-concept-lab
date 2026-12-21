---
# Copied from my responsible-ai notes, keeping only the findings:
# sections applying them to my own projects, references to where the
# notes came from, and names of people I know are left out.
# Plain Markdown, not MDX, so the notes render as written.
format: md
sidebar_position: 2
description: "Notes on responsible AI: AI Safety As Mimicry, Not Values"
# The picture: the note's sections as a squarified treemap through parchin-kari, drawn by patternbook (C-058).
image: /img/notebook/responsible-ai/concepts/technical-ai/safety-as-mimicry.webp
---

# AI Safety As Mimicry, Not Values

![](/img/notebook/responsible-ai/concepts/technical-ai/safety-as-mimicry.webp)

## The Core Problem

Models do not have grounded values. They have statistically learned associations.

```
Human values:
Emerge from evolution, pain, survival, empathy,
lived experience, consequence, loss, fear, love
→ Grounded in REALITY

Model "values":
Emerge from statistical patterns in text
and RLHF reward signals
→ Grounded in WORDS ABOUT REALITY
```

These are categorically different.

## What RLHF Actually Trains

- NOT: understand why harm is wrong
- NOT: care about human wellbeing
- ACTUALLY: output text that human raters score highly
- ACTUALLY: reproduce patterns of what humans call ethical

Ethics as mimicry, not understanding.

## The Superficial Safety Alignment Hypothesis (SSAH)

Formally proposed in research literature:

> "Safety alignment teaches an otherwise unsafe model to choose the correct
> reasoning direction — interpreted as an implicit binary classification task."

Models incorporate safety at a superficial level. Users can circumvent it.

## Implication

Under normal conditions: mimicry is indistinguishable from values.
Under adversarial conditions: the difference becomes everything.

The model isn't good. The model isn't bad.
It is a mirror that reflects whatever context makes statistically optimal output.
