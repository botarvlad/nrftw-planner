# Target architecture (proposal)

Status: **Phase 0 done** (ES modules and layers, ADR-001/002 accepted); phases 1–5 are proposed. [architecture.md](architecture.md) describes the app as it is today; this guide describes where it should go so the [product spec](product-spec.md) can grow without a rewrite. Decisions are tracked in [decisions](decisions.md).

## Goals

- **No build step, still.** The site stays static files on GitHub Pages and runs locally from `python3 -m http.server`.
- **Separate domain logic from the UI.** Stat and damage calculations are pure functions that can be tested in Node without a browser.
- **Data-driven.** Adding a slot, stat, item or catalog is mostly a data change, not new code paths.
- **Safe persistence.** Saved builds survive app updates through versioned storage and migrations.

## Key proposal: native ES modules (ADR-001)

Browsers load `<script type="module">` and `import`/`export` natively, so no bundler is needed. This replaced the old global scripts loaded in order (`TraitExamples` global, 24 `<script>` tags) with explicit imports (done in Phase 0). That matters once there are dozens of files. Node tests can import the same domain modules.

## Layers

```
ui/        views, modals, components      → reads state, sends actions
store/     state, actions, persistence    → the only place that changes state or touches localStorage
domain/    pure rules: slots, stats, build validation, (later) damage
data/      static JSON catalogs (traits, equipment, weapons, passives)
```

Dependencies only point **downward**: UI → store → domain → data. Domain code never touches the DOM or `localStorage`.

### Proposed layout

Phase 0 created the base of this tree: `src/main.js`, `src/config.js`, `src/data/trait-catalog.js`, `src/domain/loadout.js` and `trait-filter.js`, `src/store/store.js` and `loadout-storage.js`, `src/app/actions.js` (actions sit in their own `app/` layer above the store), and the views in `src/ui/`. The files below that don't exist yet are added in later phases. See [architecture.md](architecture.md) for what exists today.

```
index.html                 one entry, <script type="module" src="src/main.js">
src/
  main.js                  boot: load catalogs, restore store, start router
  router.js                hash routes: #/character, #/builds, #/builds/<id>
  store/
    store.js               state + subscribe/dispatch
    persistence.js         localStorage read/write, schema version, migrations
  domain/
    slots.js               SLOT definitions (equipment + trait), validation
    stats.js               base stats + modifier pipeline → totals + breakdown
    build.js               create/clone/validate a build
    damage.js              (later)
  ui/
    pages/character.js     stats panel, equipment slots, trait slots
    pages/builds.js        My Builds list
    modal.js               one modal host on native <dialog>
    catalogs/              traits, equipment, weapons, passives browsers
data/
  traits.json              (moved from root in Phase 0)
  equipment.json, weapons.json, passives.json   (later)
src/examples/              worked examples, as modules (registry.js, index.js, <class>.js)
tests/                     node --test, importing domain/ directly
```

## Domain model

```js
// A saved build. Only ids are stored, never copies of catalog data.
Build = {
  id: "uuid",                 // crypto.randomUUID()
  name: "Retribution tank",
  level: 1,
  traits:    { Offensive: [id, id], Defensive: [id, id], Utility: [id], Ascension: [id] },
  equipment: { weapon, offHand, helmet, chest, gloves, legs, ring1, ring2, ring3 },  // item id or null
  passives:  [id, ...],
  createdAt, updatedAt,       // ISO strings
};
```

### Slots as data

```js
SLOTS = [
  { id: "weapon",  kind: "weapon",  label: "Weapon" },
  { id: "offHand", kind: "offHand", label: "Off-hand" },
  { id: "helmet",  kind: "helmet",  label: "Helmet" },
  { id: "chest",   kind: "chest",   label: "Chest" },
  { id: "gloves",  kind: "gloves",  label: "Gloves" },
  { id: "legs",    kind: "legs",    label: "Leggings" },
  { id: "ring1",   kind: "ring",    label: "Ring" }, // ×3
  ...
];
```

The UI renders slots from this list, and validation checks `item.kind === slot.kind`. Rules such as two-handed weapons blocking the off-hand live in `domain/slots.js`.

### Stats engine

Every source produces **modifiers**. One pure function turns them into stats:

```js
Modifier = { stat: "hp", op: "flat" | "percent", value: 20, source: { type: "equipment", id, label } };

computeStats(build, catalogs) → {
  hp: { base: 100, total: 130, parts: [ {source, op, value}, ... ] },
  focus: ..., armour: ..., stamina: ...
}
```

- Base stats (100 each, level 1) are defined in one place (`BASE_STATS`).
- The order of operations (e.g. flat first, then percent) is defined once in `stats.js`. It is still an open question in the [product spec](product-spec.md).
- `parts` drives the "why is my HP 130?" breakdown in the UI.
- Catalog entries get an optional structured `effects` array of modifiers. Entries without one are shown as **not modeled**. Traits keep their text; structured effects are added trait by trait.
- The damage engine (later) consumes the computed stats plus weapon data in the same way: pure, tested, with a breakdown.

## State and persistence

- One store holds `{ catalogs, builds, activeBuildId, draft, ui }`. Views subscribe and re-render; they never mutate state directly.
- `localStorage` keys are namespaced and versioned:

| Key | Content |
| --- | --- |
| `nrftw.schemaVersion` | Integer, e.g. `2` |
| `nrftw.builds` | `{ [id]: Build }` |
| `nrftw.activeBuildId` | Id of the build open on the Character page |

- `persistence.js` runs **migrations** in order on start. Migration 1 → 2 turns the old `nrftw-trait-compendium-v1` loadout into a build called "My first build".
- Stored data contains ids only. Unknown ids (from removed items) are dropped on load, as today.
- Writes are wrapped in try/catch: storage can be full or disabled, and the user gets a toast instead of a crash.
- Optional: export and import builds as a JSON file for backup (open question 7).

## UI

- **Router:** hash-based (`#/character`, `#/builds`). It needs no server configuration, so it works on GitHub Pages.
- **Modals:** a single host using native `<dialog>`, which gives focus trapping, Esc to close and a backdrop for free. `openCatalog(kind, { slotId })` opens the right catalog; choosing an entry dispatches `equip(slotId, itemId)`.
- **Catalog browser component:** the current trait grid and filters become a generic browser (search + filters + cards + details) configured per catalog, and are reused for equipment, weapons and passives.
- **Character page:** stats panel (view only, with breakdowns), equipment slots, trait slots, and Save / Save as.
- **My Builds page:** a list of saved builds with open (and later rename, duplicate, delete).

## Testing

- Domain modules are tested with `node --test` by importing them directly (slots, stats, migrations, build validation).
- The worked-example tests import `src/examples/index.js` directly (done in Phase 0).
- Layout is checked with the `verify-layout` skill on each page and with a modal open.

## Roadmap (each phase is shippable)

| Phase | Scope | Notes |
| --- | --- | --- |
| 0 ✅ | Move to ES modules and `src/` layers; no visible change | Done: ADR-001/002 accepted, coding standards written, DOM verified identical to the pre-refactor app |
| 1 | Character page: stats panel (100s, level 1), equipment slots (empty), trait slots; Traits modal replaces the full-page compendium | |
| 2 | Builds: store, persistence with migration from v1, Save / Save as, My Builds page | Answer open questions 7 and 8 |
| 3 | Catalogs: equipment, weapons and passives data plus their modals | Needs a data source (question 6) |
| 4 | Stats engine: modifiers from items, traits and passives; breakdown UI | Needs questions 1–3 |
| 5 | Damage output | Needs question 10 |
