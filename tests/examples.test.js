import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { parseTraitCatalog } from "../src/data/trait-catalog.js";
import { traitExamples } from "../src/examples/index.js";

const { traits } = parseTraitCatalog(JSON.parse(readFileSync(new URL("../data/traits.json", import.meta.url), "utf8")));
// EXAMPLE_CLASSES limits the coverage check while class files are being written.
const only = process.env.EXAMPLE_CLASSES?.split(",").map((name) => name.trim());
const scoped = traits.filter((trait) => !only || only.includes(trait.className));
const bad = /NaN|undefined|Infinity|null|\[object/;

function evaluate(model, values) {
  const scenario = model.scenario(values);
  const results = model.rows.map((row) => String(row.calculate(values)));
  return { scenario, results };
}

test("every trait has an example", () => {
  const known = new Set(traits.map((trait) => trait.id));
  assert.deepEqual(traitExamples.ids().filter((id) => !known.has(id)), [], "examples for unknown trait ids");
  assert.deepEqual(scoped.filter((trait) => !traitExamples.build(trait)).map((trait) => trait.id), []);
});

test("Take the Weight counts completed thresholds and caps Retribution at 15", () => {
  if (only && !only.includes("Guardian")) return;
  const model = traitExamples.build(traits.find((trait) => trait.id === "guardian-take-the-weight"));
  const defaults = Object.fromEntries(model.inputs.map(({ key, value }) => [key, value]));
  const outputs = (values) => evaluate(model, { ...defaults, ...values }).results;
  assert.deepEqual(outputs({}), [
    "2 Retribution stacks", "20 Retaliation damage", "10 Retribution stacks", "100 Retaliation damage",
  ]);
  assert.deepEqual(outputs({ maxHealth: 175, hit: 21 }), [
    "3 Retribution stacks", "30 Retaliation damage", "12 Retribution stacks", "120 Retaliation damage",
  ]);
  assert.deepEqual(outputs({ hit: 39, startingStacks: 14 }), [
    "0 Retribution stacks", "140 Retaliation damage", "1 Retribution stack", "150 Retaliation damage",
  ]);
});

for (const trait of scoped) {
  const model = traitExamples.build(trait);
  if (!model) continue;
  test(`${trait.id} renders valid examples`, () => {
    const defaults = Object.fromEntries(model.inputs.map(({ key, value }) => [key, value]));
    for (const input of model.inputs) {
      assert.ok(Number.isFinite(input.value) && input.value >= input.min, `${input.key} default below min`);
      if (input.max !== undefined) assert.ok(input.value <= input.max, `${input.key} default above max`);
      assert.ok(input.label.trim(), `${input.key} needs a label`);
    }
    const variants = [defaults, Object.fromEntries(Object.entries(defaults).map(([key, value]) => {
      const input = model.inputs.find((item) => item.key === key);
      const changed = value === 0 ? 1 : value * 2;
      return [key, input.max !== undefined ? Math.min(changed, input.max) : changed];
    }))];
    for (const values of variants) {
      const { scenario, results } = evaluate(model, values);
      assert.ok(scenario.length > 40, "scenario must be a full plain-language example");
      assert.doesNotMatch(scenario, bad);
      for (const [index, result] of results.entries()) {
        assert.ok(result.trim(), `row ${index} is empty`);
        assert.doesNotMatch(result, bad, `row ${index}: ${result}`);
      }
    }
    const text = [model.scenario(defaults), ...model.rows.map((row) => `${row.group} ${row.label}`)].join(" ");
    for (const keyword of trait.keywords) assert.ok(text.includes(keyword), `keyword ${keyword} has no follow-through`);
  });
}
