# NRFTW Trait Planner – Copilot instructions

A static web app for browsing the No Rest for the Wicked trait catalog (24 classes × 16 traits = 384 traits) and planning a character build. Live at https://botarvlad.github.io/nrftw-planner/.

## Non-negotiables

- **No build step, no dependencies.** Plain HTML, CSS and native ES modules (`<script type="module" src="./src/main.js">`, `import`/`export`). No frameworks, bundlers, CDNs or npm packages; `package.json` only sets `"type": "module"` and scripts. GitHub Pages serves the `main` branch root as-is.
- **Relative paths only**, because the site lives under `/nrftw-planner/`. Imports use relative paths with the `.js` extension; data URLs are resolved with `new URL(..., import.meta.url)`.
- **Follow the [coding standards](instructions/coding-standards.instructions.md)**: layers (config → data → domain → store → app → ui), immutable state changed only by actions, views as `{ select, render }`.
- **Data comes from the screenshots.** Never invent trait text, numbers or costs. Unknown costs are `null` and render as "Not shown".
- **Every keyword has exactly one definition**, stored in `data/traits.json` → `keywordDefinitions`. Trait descriptions never repeat keyword definitions.
- **The window never scrolls.** Only the class list and the trait grid scroll. The details panel uses pages (‹ Prev / Next ›) instead of scrolling.
- **Build rules:** 2 Offensive, 2 Defensive, 1 Utility, 1 Ascension (`SLOT_LIMITS` in `src/config.js`).

## Project map

| Path | Purpose |
| --- | --- |
| `index.html` | Layout: class rail, catalog (filters, trait grid, "Your build" bar), details rail; loads `src/main.js` |
| `styles.css` | Theme, layout, responsive rules |
| `data/traits.json` | `{ keywordDefinitions, traits }` – the database |
| `src/main.js` | Composition root: loads data, creates the store, connects views, global shortcuts |
| `src/config.js` | Constants: trait types, `SLOT_LIMITS`, storage keys, data URLs |
| `src/data/` | Loading and validating catalogs (`trait-catalog.js`) |
| `src/domain/` | Pure game rules (`loadout.js`, `trait-filter.js`) |
| `src/store/` | Observable store + `connect`, `localStorage` adapters |
| `src/app/actions.js` | The only code that changes state |
| `src/ui/` | Views (`{ select, render }`) and DOM helpers (`dom.js`, `format.js`) |
| `src/examples/` | Worked examples: `registry.js`, `index.js` (imports every class), one `<class>.js` per class |
| `tests/*.test.js` | Node tests (`node:test`): data/example consistency, domain rules |
| `package.json` | `"type": "module"` and `npm start` / `npm test` scripts; no dependencies |
| `CHANGELOG.md` | What changed and why (add entries under **Unreleased**) |
| `Traits/` | Source screenshots (gitignored, local only) |

Longer references: [coding standards](instructions/coding-standards.instructions.md), [architecture](guides/architecture.md), [data model](guides/data-model.md), [deploy](guides/deploy.md).

## Direction (planned, partly implemented)

The app is growing into a **full character builder and build visualizer**: a character page with stats (HP, Focus, Armour, Stamina, Level), 9 equipment slots, trait slots and passives; saved builds on a **My Builds** page; catalogs shown in modals; and later, damage output.

- Business rules and open questions: [product spec](guides/product-spec.md)
- Structure and roadmap: [target architecture](guides/target-architecture.md) (Phase 0, the ES-module refactor, is done)
- Decisions: [ADR log](guides/decisions.md)

Before designing any new feature, read the product spec and keep new code compatible with the target architecture. Don't implement roadmap phases unless asked. Proposed ADRs are not rules yet: the non-negotiables above apply until an ADR is marked **Accepted**, and then this file must be updated with it. If a task answers an open question, record the answer in the product spec.

## Commands

```sh
npm start      # python3 -m http.server 8000 --bind 127.0.0.1 → http://127.0.0.1:8000
npm test       # node --test (runs tests/*.test.js); must stay green
```

## Working agreements

- Make small, focused changes that follow the [coding standards](instructions/coding-standards.instructions.md) (2-space indent, double quotes, semicolons, `const` and arrow functions, named exports).
- When changing data or examples, run the tests. When changing layout, check it in a browser at several window sizes (see the `verify-layout` skill).
- A task is not done until the docs match the code (see below).

## Keep the docs current (end of every implementation)

Before you report a task as finished, update every doc that the change affects, in the same change set:

| If you changed… | Update |
| --- | --- |
| Behavior the user sees (features, controls, layout) | `README.md` |
| App structure, modules, layers, rendering, state, actions, CSS layout or breakpoints | [guides/architecture.md](guides/architecture.md) |
| `data/traits.json` shape, ids, keywords, build rules (`SLOT_LIMITS`), storage keys, example spec, test invariants | [guides/data-model.md](guides/data-model.md) |
| Hosting, paths, release steps | [guides/deploy.md](guides/deploy.md) |
| Business rules, product scope, or an answer to an open question | [guides/product-spec.md](guides/product-spec.md) |
| An architectural choice (new layer, library policy, storage format, routing) | Add or update an ADR in [guides/decisions.md](guides/decisions.md), and [guides/target-architecture.md](guides/target-architecture.md) if the plan changes |
| A convention or rule in these files | The matching `.github/instructions/*.instructions.md`, agent or skill |
| Anything that matters to a user or maintainer | Add an entry under **Unreleased** in `CHANGELOG.md`: what changed and why, including any game rule or assumption it depends on |

Rules:
- Describe the code as it is now. Remove or fix outdated statements instead of adding contradictory ones.
- Record business rules (build limits, how a trait or keyword is interpreted, assumptions in worked examples) where they're defined, not only in code comments.
- In the final summary to the user, list which docs you updated, or state that none needed changes and why.
- Git: this repo uses a **repo-local personal identity**. Never change it, and never commit with the work identity (`btwro` / `bmwtechworks`). Do not push unless asked.
