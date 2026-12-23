---
applyTo: "data/**/*.json"
---

# Editing `data/traits.json`

Full schema: [data model guide](../guides/data-model.md).

- Shape: `{ "keywordDefinitions": { "<Keyword>": "<definition>" }, "traits": [ ... ] }`.
- Trait fields (all required): `id`, `className`, `name`, `tier` (1–4), `type` (`Offensive` | `Defensive` | `Utility` | `Ascension`), `cost` (integer or `null`), `description`, `keywords`, `sourceImage`.
- `id` is `<class-slug>-<trait-slug>`, lowercase kebab case (e.g. `guardian-take-the-weight`). Ids are referenced by `src/examples/*.js` and saved builds in `localStorage`, so **never rename an existing id**.
- Transcribe text exactly as shown in the screenshot, keeping the game's capitalization of terms (Focus, Max Health, Critical Hit). Separate lines with `\n`.
- `description` holds only the trait's own text. Keyword explanations go in `keywordDefinitions`, never inline.
- Each name in `keywords` must exist in `keywordDefinitions`. Add a definition once; if the same keyword appears with different wording, flag it rather than creating a second entry.
- Unknown cost → `null` (shown as "Not shown"). Do not estimate.
- Each class has exactly 16 traits, 4 per tier.
- `sourceImage` is the relative path to the screenshot under `Traits/`.
- Keep 2-space JSON formatting and UTF-8. After editing, run `npm test` (`parseTraitCatalog` in `src/data/trait-catalog.js` also validates the shape at load time); a new or renamed trait needs a worked example.
