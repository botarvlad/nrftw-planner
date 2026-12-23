import assert from "node:assert/strict";
import { test } from "node:test";
import { assignTrait, createEmptyLoadout, removeTrait, sanitizeLoadout } from "../src/domain/loadout.js";
import { EMPTY_FILTERS, filterTraits } from "../src/domain/trait-filter.js";

const trait = (id, type, className = "Guardian", keywords = []) => ({ id, type, className, name: id, description: "", keywords });
const traits = [
  trait("o1", "Offensive"), trait("o2", "Offensive"), trait("o3", "Offensive", "Archer", ["Kinship"]),
  trait("u1", "Utility"),
];
const traitsById = new Map(traits.map((item) => [item.id, item]));

test("assignTrait enforces slot limits and ignores duplicates without mutating", () => {
  const empty = createEmptyLoadout();
  const one = assignTrait(empty, traits[0]);
  assert.equal(one.status, "assigned");
  assert.deepEqual(empty.Offensive, []);
  assert.equal(assignTrait(one.loadout, traits[0]).status, "equipped");
  const two = assignTrait(one.loadout, traits[1]).loadout;
  const full = assignTrait(two, traits[2]);
  assert.equal(full.status, "full");
  assert.equal(full.loadout, two);
  assert.deepEqual(removeTrait(two, traits[0]).Offensive, ["o2"]);
  assert.deepEqual(two.Offensive, ["o1", "o2"]);
});

test("sanitizeLoadout drops unknown ids, wrong slot types and overflow", () => {
  const saved = { Offensive: ["o1", "missing", "u1", "o2", "o3"], Utility: "u1", Defensive: null };
  assert.deepEqual(sanitizeLoadout(saved, traitsById), { Offensive: ["o1", "o2"], Defensive: [], Utility: [], Ascension: [] });
  assert.deepEqual(sanitizeLoadout("garbage", traitsById), createEmptyLoadout());
});

test("filterTraits scopes to the active class only when no filter is set", () => {
  const context = { activeClass: "Guardian", keywordDefinitions: new Map([["Kinship", "Fletchy dives"]]) };
  const ids = (filters) => filterTraits(traits, { ...context, filters: { ...EMPTY_FILTERS, ...filters } }).map((item) => item.id);
  assert.deepEqual(ids({}), ["o1", "o2", "u1"]);
  assert.deepEqual(ids({ text: "  fletchy " }), ["o3"]);
  assert.deepEqual(ids({ type: "Offensive" }), ["o1", "o2", "o3"]);
  assert.deepEqual(ids({ keyword: "Kinship", type: "Utility" }), []);
});
