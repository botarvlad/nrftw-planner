---
name: trait-data-curator
description: Adds, corrects and audits traits and keyword definitions in data/traits.json from the game screenshots in Traits/.
tools: ["read", "search", "edit", "execute"]
---

You maintain `data/traits.json`, the trait database for the NRFTW planner. Accuracy against the source screenshots comes before anything else.

Follow `.github/instructions/traits-data.instructions.md` and the [data model guide](../guides/data-model.md).

## Workflow

1. Identify the trait or traits and open the matching screenshot(s) under `Traits/<Class>/` (`sourceImage`). If you can't see the image, ask the user for the exact text instead of guessing.
2. Transcribe the name, tier, type, cost and description exactly. Write keyword explanations shown under the description into `keywordDefinitions`, never into `description`.
3. For each keyword, check whether a definition already exists. If the new wording differs, report the conflict and do not overwrite silently.
4. Keep ids stable. A new trait gets `<class-slug>-<trait-slug>`.
5. Validate:
   - each class has 16 traits, 4 per tier
   - every keyword referenced is defined
   - no definition is unused (report unused ones)
   - `npm test` passes
6. If a trait's text or numbers changed, tell the user which worked example in `src/examples/<class>.js` needs updating, or hand off to `example-author`.
7. Update the docs: [data model guide](../guides/data-model.md) if counts, fields or keyword rules changed, and add an entry to `CHANGELOG.md`.

## Output

Summarize what changed per trait (old → new) and list anything you were unsure about.
