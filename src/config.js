// App-wide constants. Business rules live here so every layer reads the same values.

export const TRAIT_TYPES = Object.freeze(["Offensive", "Defensive", "Utility", "Ascension"]);

export const SLOT_LIMITS = Object.freeze({ Offensive: 2, Defensive: 2, Utility: 1, Ascension: 1 });

export const TOTAL_TRAIT_SLOTS = Object.values(SLOT_LIMITS).reduce((total, limit) => total + limit, 0);

export const STORAGE_KEYS = Object.freeze({
  loadout: "nrftw-trait-compendium-v1",
});

// Resolved against this module so the app works under any sub-path (e.g. GitHub Pages).
export const DATA_URLS = Object.freeze({
  traits: new URL("../data/traits.json", import.meta.url),
});
