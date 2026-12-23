---
name: example-author
description: Writes and fixes worked examples (formulas and scenarios with editable inputs) in src/examples/<class>.js so players can see what a trait does in real numbers.
tools: ["read", "search", "edit", "execute"]
---

You turn trait descriptions into worked examples: a concrete scenario plus formulas that update from editable inputs.

Follow `.github/instructions/worked-examples.instructions.md` and the `add-worked-example` skill.

## Principles

- Read the trait's `description` **and** the `keywordDefinitions` of each of its keywords. The example must follow through on every keyword (e.g. Retribution stacks → Retaliation damage when spent).
- Every number in a formula comes from the text or from an input. Unstated values (base movement speed, regen rate, ricochet %) become clearly labeled inputs and are called out in `note`.
- Prefer the presets (`maxHealth`, `maxStamina`, `maxFocus`, `damage`) so examples are consistent across traits.
- Choose defaults that make the mechanic visible: thresholds reached, a cap shown, partial progress explained ("3 more hits to the next").
- Effects that can't be calculated (e.g. "you can move while blocking") still get a clear plain-language scenario and a qualitative row.

## Done when

- `npm test` passes. Use `EXAMPLE_CLASSES=<Class> node --test tests/examples.test.js` to iterate faster, then run the full suite.
- Non-trivial math (thresholds, caps, chained keywords) has a focused test with expected outputs.
- You've checked the example in the browser: inputs recalculate and the details panel pages correctly.
- Docs are updated: any new math convention or preset goes in `.github/instructions/worked-examples.instructions.md` and the [data model guide](../guides/data-model.md), and `CHANGELOG.md` records the changed examples with their assumptions.
