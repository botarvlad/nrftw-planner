---
applyTo: "index.html,styles.css,src/ui/**/*.js,src/main.js"
---

# Front end

See the [architecture guide](../guides/architecture.md) for how rendering and pagination work, and the [coding standards](coding-standards.instructions.md) for layers, state and the view contract.

## Code

- Native ES modules, no frameworks, bundlers or CDNs. `index.html` loads only `./src/main.js`; new views are created and `connect`ed there.
- Views in `src/ui/` export `createX(nodes, deps)` returning `{ select, render }`. They change state only through `actions`; persistence happens in the store subscriber in `main.js`.
- Build DOM with `h()` from `src/ui/dom.js` (`text:` / string children). Never put data into `innerHTML`.
- `createWorkedExample` caches the panel per trait so input values survive re-renders; keep that cache when changing `trait-detail.js`.

## Layout invariants (must hold at every viewport)

- `html, body` never scroll. Only `.class-list` and `.trait-grid` scroll.
- "Your build" sits under the trait grid, with all 6 slots on one row. Filled slots are clickable (`.slot-open`) and open that trait's details.
- The right rail shows only the selected trait's details: fixed header, paginated body (`createPager` in `src/ui/pager.js`), pager, pinned assign button. Wrap new detail content in flow blocks so pagination can measure it, and mark headings `keep-next`.
- Keyword tooltips are absolute overlays and must not change the layout (flip with `.above` near the bottom).
- Responsive breakpoints: width 860px and 600px, height 760px and 600px. Test after changes using the `verify-layout` skill.

## Style and accessibility

- Use the CSS custom properties in `:root` for colors and fonts; don't hard-code new colors. Each trait type has its own color; keep contrast readable (WCAG AA).
- Interactive elements are real `<button>`s with clear `aria-label` / `aria-pressed`. Keep visible focus styles and keyboard access (tooltips open on focus too).
- `styles.css` starts with `@charset "utf-8"`; write non-ASCII glyphs in CSS `content` as escapes (e.g. `"\2726"`).
