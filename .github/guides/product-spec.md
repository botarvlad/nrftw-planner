# Product spec: character builder and build visualizer

Status: **planned, not implemented**. This is the reference for the business logic. Keep it current as decisions are made (see [decisions](decisions.md)).

## Vision

The app grows from a trait compendium into a **full character builder and build visualizer** for No Rest for the Wicked. The user assembles a character and sees the resulting **stats** and, later, the **damage output** of the build.

A build is made of four parts:

1. **Traits:** the existing trait system (2 Offensive, 2 Defensive, 1 Utility, 1 Ascension).
2. **Equipment:** armour and rings worn by the character.
3. **Weapon:** the main-hand weapon (plus an off-hand item).
4. **Passive abilities:** the character's passives.

All of them can influence the character's stats.

## Glossary

| Term | Meaning |
| --- | --- |
| Character | The base character shown on the main page: level + stats + equipped items + traits + passives |
| Stats | View-only values derived from the build: **HP, Focus, Armour, Stamina**. More stats will be added later. |
| Level | The character level, shown next to the stats |
| Build | A saved snapshot of a character configuration (traits, equipment, weapon, passives, level) with a name |
| Loadout / My Builds | The collection of saved builds, listed on the **My Builds** page |
| Slot | A place where exactly one item or trait can be equipped |
| Catalog | A browsable list of things that can be equipped (traits, equipment, weapons, passives) |
| Modal | An overlay window that presents one catalog or category at a time |

## Rules

### Character defaults

- A new character starts at **level 1**.
- Every stat starts at **100**: HP 100, Focus 100, Armour 100, Stamina 100.
- The stats area is **view only**. The user changes stats only by changing what the build contains.

### Stats

- Stats = base value (100) + the contributions of every source: equipment, weapon, traits and passive abilities.
- Each contribution must be traceable to its source, so the UI can explain why a stat has its value (a breakdown on hover or click).
- New stats (e.g. damage stats, resistances) must be addable without changing how existing stats work.

### Equipment slots

| Slot | Count |
| --- | --- |
| Weapon | 1 |
| Off-hand | 1 |
| Helmet | 1 |
| Chest | 1 |
| Gloves | 1 |
| Leggings | 1 |
| Ring | 3 |

9 slots in total. Each slot holds at most one item of the matching kind.

### Trait slots

Unchanged: 2 Offensive, 2 Defensive, 1 Utility, 1 Ascension. Traits from any class can be combined.

### Builds and persistence

- The user can **save** the current character as a named build and later **open** it from the **My Builds** page.
- Everything runs in the browser. There is no backend or account; builds are persisted in **`localStorage`** and loaded from it on start.
- The existing single loadout (`nrftw-trait-compendium-v1`) must be migrated, not lost, when builds are introduced.

### Presentation

- The main page shows the **base character**: the stats area (HP, Focus, Armour, Stamina, Level), the equipment slots, and the trait slots.
- Each category is browsed in a **modal**. For example, the current full-page trait compendium becomes the **Traits** modal; equipment, weapons and passives get their own modals. Choosing an entry in a modal equips it into the slot it was opened from.
- The app is multi-page: today the **Character** page and the **My Builds** page, with more pages to come.

### Data integrity (carried over)

- Game data (items, values, passives) is transcribed from the game; never invented. Unknown values are `null` and shown as "Not shown".
- Effects that cannot be calculated yet are shown as text and marked **"not modeled"**, never silently ignored.

## Out of scope for now

- Damage output calculation. This is the end goal, but it comes after stats work (see the roadmap in [target architecture](target-architecture.md)).
- Accounts, sync, a backend, or sharing builds between devices.

## Open questions

Decide these before implementing the related part, then record the answer here and in [decisions](decisions.md).

1. **Level:** how does the level change stats? What is the maximum level? Can the user set the level directly?
2. **Stat formulas:** are modifiers flat, percentage or both? In what order do they apply? Does Armour starting at 100 match the game?
3. **Passive abilities:** what are they in the game (a skill tree, points per level, fixed per class)? Are there limits on how many can be active?
4. **Weapons:** do two-handed weapons block the off-hand slot? What counts as an off-hand item (shield, catalyst, dagger...)?
5. **Rings:** can the same ring be equipped in more than one ring slot?
6. **Item data:** where do the equipment, weapon and passive catalogs come from? Screenshots like `Traits/`? Do items have rarities, random rolls or enchantments that the user must enter?
7. **My Builds:** besides save and open, do we need rename, duplicate, delete, export and import (a JSON file, for backups)? Is there a limit on the number of builds?
8. **Unsaved changes:** does editing an opened build change it immediately (autosave) or only on an explicit Save?
9. **Layout:** does the "the window never scrolls" rule also apply to the Character and My Builds pages?
10. **Damage output:** against what target (training dummy, an enemy with armour or resistances)? Per hit, per combo, DPS?
