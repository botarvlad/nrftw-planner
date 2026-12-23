import { DATA_URLS } from "../config.js";

const byName = (a, b) => a.localeCompare(b);

// Validates raw traits.json data and returns the normalized catalog used by the store.
export function parseTraitCatalog(data) {
  if (!Array.isArray(data?.traits) || !data.keywordDefinitions
      || typeof data.keywordDefinitions !== "object" || Array.isArray(data.keywordDefinitions)) {
    throw new Error("Trait database must contain traits and a keyword definition map.");
  }
  const keywordDefinitions = new Map(Object.entries(data.keywordDefinitions));
  const traits = data.traits.map((trait) => ({
    ...trait,
    cost: trait.cost == null ? null : Number(trait.cost),
    tier: Number(trait.tier),
  }));
  for (const trait of traits) {
    if (!Array.isArray(trait.keywords)) throw new Error(`Invalid keyword list for ${trait.id}.`);
    for (const keyword of trait.keywords) {
      const definition = keywordDefinitions.get(keyword);
      if (typeof definition !== "string" || !definition.trim()) {
        throw new Error(`Missing definition for keyword "${keyword}" on ${trait.id}.`);
      }
    }
  }
  return {
    traits,
    traitsById: new Map(traits.map((trait) => [trait.id, trait])),
    keywordDefinitions,
    keywords: [...keywordDefinitions.keys()].sort(byName),
    classes: [...new Set(traits.map((trait) => trait.className))].sort(byName),
  };
}

export async function loadTraitCatalog(url = DATA_URLS.traits) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Trait database request failed (${response.status}).`);
  return parseTraitCatalog(await response.json());
}
