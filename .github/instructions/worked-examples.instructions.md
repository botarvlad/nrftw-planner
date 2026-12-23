---
applyTo: "src/examples/**/*.js,tests/**/*.js"
---

# Worked examples

Each trait has a hand-written worked example: a plain-language scenario plus a table of formulas computed from editable inputs. For step-by-step authoring, use the `add-worked-example` skill.

## Spec format

```js
import { fmt } from "./registry.js";

export default function register(define) {
  define("<trait-id>", {
    inputs: {
      maxHealth: true,                                   // preset: Max Health 1000
      hits: ["Attack hits", 4, { step: 1, max: 20 }],    // [label, default, options]
    },
    scenario: (v) => `Plain-language story using ${fmt(v.hits)} ...`,  // or a static string
    steps: [
      ["Trait effect", "Row label", "human-readable formula", (v) => `${fmt(...)} result`],
      ["Keyword: Retribution", "Keyword follow-through", "formula", (v) => "..."],
    ],
    note: "Assumptions and limits.",                     // optional
  });
}
```

- Presets (`src/examples/registry.js`): `maxHealth` 1000, `maxStamina` 100, `maxFocus` 100, `damage` 100. Use them instead of redefining base values.
- Input options are spread onto `<input type="number">`: `min` (default 0), `max`, `step` (default `"any"`; use `1` for counts).
- Step groups: `"Trait effect"` for the trait's own math and `"Keyword: <Name>"` for keyword follow-through.

## Rules (enforced by tests)

- Exactly one `define` per trait id, in the file for the trait's class (`src/examples/<class-slug>.js`). No examples for unknown ids.
- A new class file must also be imported and added to the list in `src/examples/index.js` (alphabetical). The browser and the tests both load examples only through that file.
- The scenario is a full sentence (more than 40 characters).
- Every keyword in `trait.keywords` appears in the scenario or in a step group or label.
- Output must never contain `NaN`, `undefined`, `Infinity`, `null` or `[object` for the default inputs or for every input doubled (0 → 1, clamped to `max`).

## Math conventions

- Use only numbers stated in the trait or keyword text. If you must assume something (movement speed, regen rate), make it an input and say so in `note`.
- "1 X for every N%" thresholds count **completed** thresholds: `Math.floor(...)`.
- Apply caps from the text ("Max 15 stacks") with `Math.min`, and show when the cap is hit.
- Format numbers with `fmt` and say singular or plural correctly ("1 stack" / "2 stacks").
- Add a focused test in `tests/examples.test.js` when the math is non-trivial (thresholds, caps, chained keywords).

Run `npm test` (or `EXAMPLE_CLASSES=Guardian node --test tests/examples.test.js` while working on one class).
