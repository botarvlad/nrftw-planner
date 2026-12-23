# Architecture

This guide describes the app **as it is today**. For where it's heading (character builder, saved builds, stats engine), see the [product spec](product-spec.md) and the [target architecture](target-architecture.md).

The NRFTW planner is a static single-page app with no build step, no framework and no backend. The browser loads the files exactly as they are in the repo.

## Structure

Native ES modules, no bundler ([ADR-001](decisions.md)). Code is split into layers that only depend downward; the rules are in the [coding standards](../instructions/coding-standards.instructions.md).

```
index.html            layout markup; loads ./src/main.js as a module
styles.css            theme, layout, breakpoints
data/traits.json      { keywordDefinitions, traits }
src/
  main.js             composition root (see below)
  config.js           TRAIT_TYPES, SLOT_LIMITS, TOTAL_TRAIT_SLOTS, STORAGE_KEYS, DATA_URLS
  data/trait-catalog.js     parseTraitCatalog (validate + index) / loadTraitCatalog (fetch)
  domain/loadout.js         pure loadout rules: assignTrait, removeTrait, isTypeFull, sanitizeLoadout…
  domain/trait-filter.js    EMPTY_FILTERS, hasActiveFilters, filterTraits
  store/store.js            createStore (getState / update / subscribe) and connect(store, view)
  store/loadout-storage.js  readLoadout / writeLoadout (localStorage adapter)
  app/actions.js            createActions: every state change, with toast feedback
  ui/                       views and DOM helpers (table below)
  examples/registry.js      fmt, presets, createExampleRegistry → { build, ids }
  examples/index.js         imports the 24 class files → traitExamples
  examples/<class>.js       export default function register(define) { … }
tests/                node:test suites (examples.test.js, domain.test.js)
```

## Startup (`src/main.js`)

1. `loadTraitCatalog()` fetches `data/traits.json` (URL resolved from `import.meta.url`) and `parseTraitCatalog` validates it and returns `{ traits, traitsById, keywordDefinitions (Map), keywords, classes }`. On failure the grid shows an error message.
2. Creates the store with the catalog plus UI state: `activeClass` (first class), `selectedId`, `filters`, and `loadout` restored by `readLoadout` from `localStorage` (`nrftw-trait-compendium-v1`).
3. Subscribes persistence: when `state.loadout` changes, `writeLoadout` saves it (toast on failure).
4. Creates `actions`, then the views, passing each its DOM nodes and dependencies, and `connect`s them.
5. Registers global listeners: Escape hides the keyword tooltip, Cmd/Ctrl+K focuses search, and a `ResizeObserver` on `.right-rail` re-paginates the details.

## Data flow

```
user event → view calls actions.x() → store.update(new state)
          → subscribers: persistence, connect(view) → view.render(state) if its select() values changed
```

State is immutable; actions use the pure `domain/` functions to compute the next state. Each view declares the state it reads with `select`, so for example typing in the search box re-renders the catalog but not the class list or details.

## Layout

```
┌ header ─────────────────────────────────────────────────────────────┐
├ class rail ─┬ catalog ─────────────────────────┬ right rail ─────────┤
│ .class-list │ filters (search, keyword, type)  │ .detail-head        │
│ (scrolls)   │ .trait-grid (scrolls)            │ .detail-pages       │
│             │ "Your build" – 6 slots, one row  │ pager · assign btn  │
└─────────────┴──────────────────────────────────┴─────────────────────┘
```

- The page is 100% of the viewport (`html, body { overflow: hidden }`), and only the two lists scroll.
- Breakpoints: ≤860px wide puts the classes in a row on top with two columns; ≤600px wide stacks everything; heights of 760px and 600px switch to compact spacing.

## Views (`src/ui/`)

| Module | Responsibility |
| --- | --- |
| `class-list.js` | Class rail with counts; selects `traits`, `classes`, `activeClass` |
| `filters.js` | Search box, keyword and type selects, clear button; `focusSearch()` for Cmd/Ctrl+K |
| `catalog.js` | Heading, result count, filter note and trait cards (`filterTraits`); `revealSelected()` scrolls the selected card into view |
| `trait-detail.js` | Selected trait: header, description, keyword section, worked example, pager, assign/remove button |
| `keyword-section.js` | Keyword chips with definition tooltips (hover/focus; click filters by keyword) |
| `worked-example.js` | Inputs, scenario and result table from `traitExamples.build(trait)`. Cached per trait so input values survive re-renders |
| `pager.js` | `createPager` – splits the details into pages (below) |
| `loadout-bar.js` | "Your build" slots. Filled slots have a `.slot-open` button (select + reveal) and × (remove) |
| `toast.js` | `createToast(node)` → `notify(message)` |
| `dom.js`, `format.js` | `h()` element builder and `tag()`; `typeClass`, `formatCost`, `plural` |

Actions (`src/app/actions.js`): `selectClass`, `selectTrait`, `setFilters`, `clearFilters`, `assignTrait`, `removeTrait`, `resetBuild`. `assignTrait` enforces `SLOT_LIMITS` through `domain/loadout.js` and reports "full" / "already equipped" with a toast.

## Details pagination

The details panel never scrolls. `createPager(root).paginate(traitId)` (`src/ui/pager.js`):

1. Collects the flow blocks. Elements with `.page-flow` (`display: contents`) are flattened recursively, so their children paginate individually.
2. Measures each block's bottom against `.detail-pages` `clientHeight`, with the pager visible so the height is final.
3. Starts a new page when a block would overflow; a `.keep-next` block (headings, input groups) moves with the block after it.
4. Showing a page toggles `.off-page`. The page index is kept per trait, and the page holding the focused input wins after a recalculation.
5. If a single block is taller than the panel, `.oversized` lets the panel scroll internally as a fallback.

A `ResizeObserver` on `.right-rail` re-paginates when the window resizes.

## Tests

`npm test` runs `node --test`, which finds `tests/*.test.js`:

- `examples.test.js` imports `parseTraitCatalog` and `traitExamples` and checks every worked example against `data/traits.json` (see [data model](data-model.md)). `EXAMPLE_CLASSES=Guardian` limits it to one class.
- `domain.test.js` covers the loadout rules (limits, duplicates, immutability, sanitizing saved data) and filtering.

The DOM is not tested in Node; check layout with the `verify-layout` skill.
