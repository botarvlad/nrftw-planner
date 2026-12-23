# Decisions (ADR log)

Short architecture decision records. Statuses are **Proposed**, **Accepted**, **Superseded by ADR-x** or **Rejected**. Add new decisions at the bottom; don't rewrite accepted ones, supersede them.

## ADR-001: Use native ES modules (no build step)

- **Status:** Accepted (Phase 0)
- **Context:** The app will grow from 3 scripts plus 24 example files into pages, modals, a store and calculation engines. Global classic scripts that depend on load order don't scale.
- **Decision:** Load the app with `<script type="module">` and use `import`/`export`. There is still no bundler, npm dependencies or build step.
- **Consequences:** It works on GitHub Pages and on the local `python3` server (modules need HTTP, which is already required). Node tests import the domain modules directly. `package.json` exists only to set `"type": "module"` and define `npm start` / `npm test`; it has no dependencies. Conventions are in the [coding standards](../instructions/coding-standards.instructions.md).

## ADR-002: Layered architecture (data → domain → store → ui)

- **Status:** Accepted (Phase 0)
- **Decision:** Pure domain logic (slots, stats, damage), a single store that owns state and persistence, and UI that only renders and dispatches actions. See [target architecture](target-architecture.md).
- **Consequences:** Calculations are testable without a browser, and new catalogs and pages plug into existing layers. As implemented, actions live in `src/app/actions.js` (the only callers of `store.update`), persistence is a store subscriber in `main.js`, and views expose `{ select, render }` and are attached with `connect`.

## ADR-003: Versioned localStorage with migrations

- **Status:** Proposed
- **Decision:** Namespaced keys (`nrftw.*`), a `schemaVersion`, and ordered migrations run on start. Builds store ids only.
- **Consequences:** App updates never wipe saved builds. The v1 loadout is migrated into the first saved build.

## ADR-004: Modifier-based stats engine

- **Status:** Proposed
- **Decision:** Every source (equipment, weapon, trait, passive) contributes `Modifier` records; `computeStats` applies them over `BASE_STATS` and returns totals with a per-source breakdown. Effects that aren't modeled are shown as text.
- **Consequences:** New stats and sources need data, not new code paths. Formula order is defined in one place.

## ADR-005: Hash routing and a single `<dialog>` modal host

- **Status:** Proposed
- **Decision:** Pages via `#/route`; catalogs open in a native `<dialog>` through one modal host.
- **Consequences:** No server rewrites are needed on GitHub Pages; focus handling and Esc to close come with the browser; one catalog browser component is reused for every category.
