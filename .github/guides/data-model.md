# Data model

## `data/traits.json`

Loaded and validated by `parseTraitCatalog` (`src/data/trait-catalog.js`), which throws if the top-level shape is wrong, a trait has no `keywords` array, or a keyword has no definition. It also normalizes `cost` and `tier` to numbers. The tests check the rest of the schema.

```json
{
  "keywordDefinitions": {
    "Retribution": "Your next Attack hit unleashes all stacks, each dealing 10% Retaliation damage to the target. Max 15 stacks."
  },
  "traits": [
    {
      "id": "guardian-take-the-weight",
      "className": "Guardian",
      "name": "Take the Weight",
      "tier": 2,
      "type": "Defensive",
      "cost": 800,
      "description": "With a shield equipped, Blocking an attack grants 1 Retribution for every 4% of your Max Health in damage blocked. Parries grant 2 Retribution for every 2%.",
      "keywords": ["Retribution"],
      "sourceImage": "Traits/Guardian/Screenshot (122).png"
    }
  ]
}
```

| Field | Type | Notes |
| --- | --- | --- |
| `id` | string | `<class-slug>-<trait-slug>`. Stable: used by examples and saved builds |
| `className` | string | One of the 24 classes |
| `name` | string | As shown in game |
| `tier` | 1–4 | 4 traits per tier, 16 per class |
| `type` | string | `Offensive`, `Defensive`, `Utility`, `Ascension` |
| `cost` | integer or `null` | `null` = not visible in screenshot → "Not shown" |
| `description` | string | Trait text only, lines separated by `\n` |
| `keywords` | string[] | Names that must exist in `keywordDefinitions` |
| `sourceImage` | string | Screenshot path (the `Traits/` folder is local only) |

### Keyword definitions

- **One definition per keyword**, shared by all traits that use it. This avoids repeating the same explanation on many traits.
- The UI shows a definition as a tooltip on the keyword chip in the details panel. Clicking a chip filters the catalog by that keyword.

Current size: 384 traits, 66 keyword definitions.

## Build (loadout)

- Limits: 2 Offensive, 2 Defensive, 1 Utility, 1 Ascension (`SLOT_LIMITS` in `src/config.js`). Traits from any class can be mixed.
- Saved in `localStorage` under `nrftw-trait-compendium-v1` as `{ Offensive: [id, ...], ... }`. On load, `sanitizeLoadout` (`src/domain/loadout.js`) drops unknown ids, ids saved under the wrong type, and anything over the limit.

## Worked examples

One spec per trait, registered from `src/examples/<class-slug>.js` (each file's default export is `register(define)`, and `src/examples/index.js` imports every class file):

```js
define(id, {
  inputs: { key: true | [label, default, { min, max, step }] },
  scenario: string | (values) => string,
  steps: [[group, label, formulaText, (values) => resultText], ...],
  note: "assumptions",
});
```

Presets (`src/examples/registry.js`): `maxHealth` (1000), `maxStamina` (100), `maxFocus` (100), `damage` (100). Groups are `"Trait effect"` or `"Keyword: <Name>"`.

## Invariants checked by `tests/examples.test.js`

- Every trait has exactly one example, and no example exists for an unknown id.
- Input defaults are finite and within `min`/`max`, and every input has a label.
- The scenario is more than 40 characters. No output contains `NaN`, `undefined`, `Infinity`, `null` or `[object`, either for the defaults or with every input doubled.
- Every trait keyword is mentioned in the scenario or in a step group or label.
- Focused math tests (e.g. Take the Weight thresholds and the 15-stack cap).
