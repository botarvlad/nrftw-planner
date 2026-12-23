---
applyTo: "index.html,styles.css,src/**/*.js,tests/**/*.js"
---

# Coding standards

These rules keep every change, by any person or agent, consistent with the same structure. When a rule here and existing code disagree, follow the rule and fix the code in the same area if the change is small. The structure is explained in the [architecture guide](../guides/architecture.md).

## 1. Platform

- **Native ES modules, no build step, no runtime dependencies** ([ADR-001](../guides/decisions.md)). The browser loads `src/main.js` with `<script type="module">`, and everything else is reached via `import`.
- Always import with a relative path **and** the `.js` extension: `import { h } from "./dom.js";`. Bare specifiers (`"lodash"`) don't work without a bundler.
- Resolve asset URLs from the module, not the page: `new URL("../data/traits.json", import.meta.url)`. This keeps the `/nrftw-planner/` sub-path on GitHub Pages working.
- Target current evergreen browsers. Modern syntax (optional chaining, `structuredClone`, `<dialog>`, `ResizeObserver`) is fine; no polyfills.
- `package.json` exists only for `"type": "module"` and scripts. Adding a dependency requires a new ADR.

## 2. Layers and dependency direction

```
main.js  →  ui/  →  app/ (actions)  →  store/  →  domain/  →  config.js
                         └──────────────→ data/ ──┘
examples/ (pure, used by ui/trait-detail via main.js)
```

| Layer | Owns | May import | Must not |
| --- | --- | --- | --- |
| `config.js` | Constants: trait types, slot limits, storage keys, data URLs | nothing | contain logic |
| `data/` | Loading and validating JSON into catalogs (`Map`s, sorted lists) | `config` | touch the DOM or the store |
| `domain/` | Pure game rules: loadout limits, filtering, later stats/damage | `config`, other `domain` | touch the DOM, `localStorage`, `fetch`, `Date.now`, `Math.random` |
| `store/` | State container and persistence adapters (`localStorage`) | `config`, `domain` | touch the DOM |
| `app/` | Actions: the only code that calls `store.update` | `domain`, `store` | touch the DOM (use the injected `notify`) |
| `ui/` | Views: read state, render DOM, call actions | `dom`, `format`, `domain` (read-only helpers), `config` | call `store.update` or write `localStorage` |
| `examples/` | Worked-example specs and their registry | `examples/registry.js` | touch the DOM |
| `main.js` | Composition root: create store, views, wiring, global listeners | everything | contain business rules |

If you need to break an arrow, the code is in the wrong layer; move it.

## 3. Modules

- One responsibility per file, named after it in kebab-case (`loadout-bar.js`, `trait-filter.js`). Aim for files under ~200 lines; split when a file does two things.
- **Named exports only.** The single exception is `src/examples/<class>.js`, whose default export is the class's register function.
- No side effects at import time (no DOM queries, no fetches, no listeners) except in `main.js`. Modules export factories or functions; `main.js` calls them.
- Pass dependencies in as arguments (`createActions(store, { notify })`, `createTraitDetail(nodes, { actions, examples })`) instead of importing singletons. This keeps modules testable.
- Factory naming: `createX(...)` returns an object or function; `parseX`/`loadX` for data; `readX`/`writeX` for storage adapters.

## 4. State

- One store (`createStore`) holds all UI state. State is **immutable**: produce new objects or arrays, never mutate (`{ ...loadout, [type]: [...loadout[type], id] }`). Views and `connect` compare by reference.
- Only **actions** change state. A view handles an event by calling an action (`actions.selectTrait(id)`), never by editing state.
- Side effects that follow state changes (persistence) are store **subscribers** in `main.js`, not code inside actions or views.
- Derive, don't store: filtered lists, counts and "is full" flags are computed from state with domain functions, not kept as separate state.
- Persisted data goes through a storage adapter that validates on read (`sanitizeLoadout`). Never trust `localStorage` contents. Changing a stored shape needs a new storage version and a migration (see [ADR-003](../guides/decisions.md)).

## 5. Views (`src/ui/`)

Every view follows the same contract:

```js
export function createThing(nodes, { actions }) {
  return {
    select: (state) => [state.a, state.b],  // values this view depends on
    render(state) { /* rebuild the DOM it owns */ },
  };
}
```

- `main.js` calls `connect(store, view)`. The view re-renders only when a value returned by `select` changes (compared with `Object.is`), so return exactly what `render` reads.
- A view owns only the DOM nodes it is given. Look up nodes in `main.js` and pass them in; views don't call `document.querySelector` for nodes outside their root.
- Build DOM with `h(tag, props, ...children)` from `ui/dom.js`. Put text in with `text:` or string children. **Never put data into `innerHTML`.**
- Real `<button type="button">`s for anything clickable, with `aria-label` / `aria-pressed` where the text alone isn't clear. Keep keyboard access and visible focus.
- Formatting helpers (`formatCost`, `plural`, `typeClass`) live in `ui/format.js`; don't format numbers inline in several places.
- Keep transient UI state (an open tooltip, the current details page, example input values) inside the view's closure, not in the store, unless another view needs it.

## 6. Data and rules

- No magic numbers or strings for game rules: slot limits, trait types, storage keys and URLs live in `config.js`.
- Game text and numbers come only from `data/traits.json`, which is transcribed from the screenshots. Never hard-code trait text in code.
- Validate at the boundary: `parseTraitCatalog` throws on malformed data with a clear message; downstream code may assume valid data.

## 7. Errors

- Catch errors at boundaries only: loading data (`main.js` shows a visible error state), reading or writing storage (adapters return a fallback or `false`), user input in examples (fall back to the default value).
- Tell the user through `notify(...)` (toast) or an inline message; log the details with `console.error`. Never swallow an error silently.
- Domain functions don't catch; they return results such as `{ status: "full", loadout }` for expected outcomes and throw only for programmer errors.

## 8. Style

- 2-space indent, double quotes, semicolons, trailing commas in multi-line literals.
- `const` by default, `let` only when reassigned, never `var`. Arrow functions for callbacks and small helpers; `function` declarations for exported factories.
- Small functions with descriptive names (`isTypeFull`, `assignTrait`). Use early returns instead of deep nesting.
- Comments explain **why** or a non-obvious contract, not what the next line does. Each module starts with at most a one-line purpose comment when its name isn't enough.
- CSS: use the custom properties in `:root` for colors, fonts and spacing; BEM-ish kebab-case class names (`trait-card`, `slot-open`); non-ASCII glyphs in `content` as escapes (`"\2726"`).

## 9. Tests (`tests/*.test.js`)

- Run `npm test` (= `node --test`), which must stay green. Tests use only `node:test` and `node:assert/strict`.
- Test pure modules directly (`domain/`, `data/`, `examples/`). Don't test the DOM in Node; check UI with the `verify-layout` skill in a real browser.
- Add a few focused cases for each new rule or bug fix, including edge cases (limits, empty input, invalid saved data). Don't test constants or re-exports.

## 10. Recipes

- **New game rule:** pure function in `domain/<topic>.js` → test in `tests/` → call it from an action or view.
- **New state + control:** add the field to the initial state in `main.js` → add an action in `app/actions.js` → read it in the view's `select`/`render`.
- **New view:** `ui/<name>.js` exporting `createName(nodes, deps)` with `{ select, render }` → add markup or a mount node to `index.html` → create and `connect` it in `main.js`.
- **New data catalog** (equipment, weapons): JSON in `data/` → `parseX` and `loadX` in `data/<name>-catalog.js` that validate and index it → URL in `config.js` → load it in `main.js`.
- **New persisted data:** a storage adapter in `store/` with `read`/`write` and validation → a store subscriber in `main.js`.
- **New worked-example class file:** `src/examples/<class>.js` with a default register function → import it in `src/examples/index.js`.

Before finishing, update the docs listed in `copilot-instructions.md` → "Keep the docs current".
