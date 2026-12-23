# Changelog

Notable changes to the NRFTW Trait Planner. Add new entries under **Unreleased**: what changed and why, plus any game rule or assumption it relies on.

## Unreleased

- Added AI collaboration docs in `.github/`: instructions, agents, skills and guides, including the rule that every change also updates the docs it affects.
- Documented the planned character builder (stats, 9 equipment slots, passives, saved builds, modals). See `.github/guides/product-spec.md`. The proposed architecture and roadmap are in `target-architecture.md`, with decisions ADR-001 to ADR-005 in `decisions.md`. Nothing is implemented yet.
- Phase 0: rewrote the app as native ES modules in layered folders (`src/config.js`, `data/`, `domain/`, `store/`, `app/`, `ui/`, `examples/`) with no build step, so the character builder can grow without one 1,000-line script. Behavior is unchanged: the rendered page was compared with the old version step by step and is identical. `traits.json` moved to `data/traits.json` and tests moved to `tests/` (`npm test`). The saved-build key (`nrftw-trait-compendium-v1`) is unchanged, so existing builds still load. ADR-001 and ADR-002 are accepted, and the conventions are written in `.github/instructions/coding-standards.instructions.md`.

## Alpha

- Trait catalog of 384 traits (24 classes × 16) transcribed from the in-game screenshots. Costs that aren't visible in the screenshots are shown as "Not shown".
- Each keyword is defined once in `keywordDefinitions` and shown as a tooltip, so definitions are not repeated inside trait descriptions.
- Worked examples for every trait: an editable scenario with formulas and keyword follow-through.
- Build planner with the game's limits (2 Offensive, 2 Defensive, 1 Utility, 1 Ascension), saved in `localStorage`. Clicking a build slot opens that trait's details.
- Layout fits the window with no page scroll; the details panel uses pages instead of scrolling.
- Deployed to GitHub Pages from the `main` branch root (no build step, `.nojekyll`).
