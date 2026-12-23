---
name: add-worked-example
description: Step-by-step procedure for writing or fixing a trait's worked example (scenario plus dynamic formulas) in src/examples/<class>.js. Use when a trait is added or changed, or when an example is wrong or unclear.
---

# Add or fix a worked example

## 1. Gather the facts

```sh
node -e 'const d=require("./traits.json");const t=d.traits.find(x=>x.id===process.argv[1]);console.log(t);for(const k of t.keywords)console.log(k+":",d.keywordDefinitions[k])' <trait-id>
```

List every number in the trait text and its keyword definitions (percentages, thresholds, durations, caps, cooldowns).

## 2. Turn the text into formulas

| Text pattern | Formula |
| --- | --- |
| "1 X for every N% of Max Health" | `Math.floor(amount / (maxHealth × N/100))` |
| "Every N hits …" | `Math.floor(hits / N)` triggers, plus `N - hits % N` more to the next |
| "Max K stacks" | `Math.min(K, stacks)` and say when capped |
| "deals P% damage" | `damage × P / 100` |
| "increased by P%" | `base × (1 + P/100)` |
| "once every S seconds" | `Math.floor(fightSeconds / S) + 1` triggers (if instant on first) |

Write a `formula` string a player can read, such as `"⌊Damage blocked ÷ 4% Max Health⌋"`, not JS code.

## 3. Pick the inputs

- Use presets for base values: `maxHealth: true`, `maxStamina: true`, `maxFocus: true`, `damage: true`.
- Add situational inputs (hits landed, damage blocked, starting stacks), using `{ step: 1 }` for counts and `max` where the game caps it.
- Choose defaults that show the mechanic working, e.g. cross a threshold at least once.
- Any value not stated in the text → a labeled input such as `"(assumed)"`, explained in `note`.

## 4. Write the spec

Add it to `src/examples/<class-slug>.js` inside the file's `register(define)` function, in tier order:

```js
define("guardian-take-the-weight", {
  inputs: {
    maxHealth: true,
    hit: ["Damage blocked", 80],
    startingStacks: ["Starting Retribution", 0, { step: 1, max: 15 }],
  },
  scenario: (v) => `You block a hit for ${fmt(v.hit)} damage with ${fmt(v.maxHealth)} Max Health ...`,
  steps: [
    ["Trait effect", "Retribution gained", "⌊Damage blocked ÷ 4% Max Health⌋", (v) => `...`],
    ["Keyword: Retribution", "Damage when spent", "stacks × 10% × Damage", (v) => `...`],
  ],
  note: "Retribution caps at 15 stacks.",
});
```

The first column is the group: `"Trait effect"` or `"Keyword: <Name>"`. Every trait keyword must appear in the scenario or in a group or label.

## 5. Verify

```sh
EXAMPLE_CLASSES=Guardian node --test tests/examples.test.js   # fast loop
npm test                                                      # full suite before finishing
```

For thresholds, caps or chains, add a focused test to `tests/examples.test.js` that asserts outputs for the defaults and for two or three edge inputs (like the "Take the Weight" test).

Then serve the app (`python3 -m http.server 8000 --bind 127.0.0.1`), open the trait, change the inputs and confirm the results update and the details pager still fits.

## 6. Document

Add a `CHANGELOG.md` entry naming the trait and any assumption in the example. If you introduced a new pattern or preset, add it to the table above and to `.github/instructions/worked-examples.instructions.md`.
