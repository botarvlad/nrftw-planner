# NRFTW Trait Compendium

A static trait browser and character loadout builder, live at https://botarvlad.github.io/nrftw-planner/. The trait catalog is stored in `data/traits.json`; character assignments are saved in this browser's local storage.

Hover over or focus a keyword in the trait details to see its definition. Clicking or tapping a keyword shows its definition and filters the catalog. Each keyword is defined once in `keywordDefinitions`; traits reference those definitions by name.

The **Worked example** panel below Keywords explains every trait with a concrete scenario. For numeric effects, change the sample inputs (such as 1,000 Max Health) to recalculate the results and see the formulas. The examples can include keyword follow-through, such as the damage from spending the stacks you earn. They illustrate individual effects, not a full combat simulation; check each example's notes for assumptions and limits. Effects without a stated calculation are explained in plain language or shown as a range where possible. Examples live in `src/examples/<class>.js`, one file per class.

Click a filled slot in **Your build** to open that trait's details, just like clicking it in the trait list; use **×** to remove it.

The app fits the browser window without page scrolling: only the class list and trait list scroll. When a trait's details don't fit the details panel, use **‹ Prev / Next ›** to page through them.

Run the checks with `npm test` (Node 20+, no install needed). The code is plain ES modules under `src/` with no build step; see `.github/instructions/coding-standards.instructions.md` for the structure and conventions.

## Deploy

GitHub Pages serves the `main` branch root as-is (`.nojekyll` turns off Jekyll processing). Pushing to `main` redeploys the site.

## Run locally

From this folder, run:

```sh
npm start   # or: python3 -m http.server 8000 --bind 127.0.0.1
```

Opening `index.html` straight from disk (`file://`) doesn't work: browsers only load ES modules and `data/traits.json` over HTTP.

Then open [http://127.0.0.1:8000](http://127.0.0.1:8000). Keep the server running while using the app. No account, backend, or external service is required.

The supplied screenshots show 16 traits for each class (four tiers with four traits each); the catalog follows the source images. Costs not visible in the screenshots are shown as “Not shown” rather than estimated.
