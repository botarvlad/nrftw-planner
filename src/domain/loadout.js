// Pure trait-slot rules. Loadouts are immutable: every change returns a new object.
import { SLOT_LIMITS, TRAIT_TYPES } from "../config.js";

export const createEmptyLoadout = () => Object.fromEntries(TRAIT_TYPES.map((type) => [type, []]));

export const isEquipped = (loadout, traitId) => TRAIT_TYPES.some((type) => loadout[type].includes(traitId));

export const equippedCount = (loadout) => TRAIT_TYPES.reduce((total, type) => total + loadout[type].length, 0);

export const isTypeFull = (loadout, type) => loadout[type].length >= SLOT_LIMITS[type];

// Returns { status: "assigned" | "equipped" | "full", loadout }.
export function assignTrait(loadout, trait) {
  if (isEquipped(loadout, trait.id)) return { status: "equipped", loadout };
  if (isTypeFull(loadout, trait.type)) return { status: "full", loadout };
  return { status: "assigned", loadout: { ...loadout, [trait.type]: [...loadout[trait.type], trait.id] } };
}

export function removeTrait(loadout, trait) {
  return { ...loadout, [trait.type]: loadout[trait.type].filter((id) => id !== trait.id) };
}

// Turns untrusted saved data into a valid loadout: unknown ids, wrong types and overflow are dropped.
export function sanitizeLoadout(saved, traitsById) {
  const loadout = createEmptyLoadout();
  if (!saved || typeof saved !== "object") return loadout;
  for (const type of TRAIT_TYPES) {
    if (!Array.isArray(saved[type])) continue;
    loadout[type] = saved[type]
      .filter((id) => traitsById.get(id)?.type === type)
      .slice(0, SLOT_LIMITS[type]);
  }
  return loadout;
}
