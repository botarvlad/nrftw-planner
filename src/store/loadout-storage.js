// The only module that touches localStorage for the trait loadout.
import { STORAGE_KEYS } from "../config.js";
import { createEmptyLoadout, sanitizeLoadout } from "../domain/loadout.js";

export function readLoadout(traitsById, storage = globalThis.localStorage) {
  try {
    return sanitizeLoadout(JSON.parse(storage.getItem(STORAGE_KEYS.loadout) || "null"), traitsById);
  } catch (error) {
    console.warn("Could not read the saved character build.", error);
    return createEmptyLoadout();
  }
}

// Returns false when the browser refuses the write (storage full or disabled).
export function writeLoadout(loadout, storage = globalThis.localStorage) {
  try {
    storage.setItem(STORAGE_KEYS.loadout, JSON.stringify(loadout));
    return true;
  } catch (error) {
    console.error("Could not save the character build.", error);
    return false;
  }
}
