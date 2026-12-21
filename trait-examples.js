// Registry of hand-written worked examples. Each class file in examples/ calls TraitExamples.define().
const TraitExamples = (() => {
  const number = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });
  const fmt = (value) => number.format(value);
  const presets = {
    maxHealth: ["Max Health", 1000, { min: 1 }],
    maxStamina: ["Max Stamina", 100, { min: 1 }],
    maxFocus: ["Max Focus", 100, { min: 1 }],
    damage: ["Base hit damage", 100],
  };
  const registry = new Map();

  function define(id, spec) {
    if (registry.has(id)) throw new Error(`Duplicate worked example for ${id}.`);
    registry.set(id, spec);
  }

  function build(trait) {
    const spec = registry.get(trait.id);
    if (!spec) return null;
    const inputs = Object.entries(spec.inputs || {}).map(([key, config]) => {
      const [label, value, options = {}] = config === true ? presets[key] : config;
      if (label === undefined) throw new Error(`Unknown preset input ${key} on ${trait.id}.`);
      return { key, label, value, min: 0, step: "any", ...options };
    });
    const scenario = typeof spec.scenario === "function" ? spec.scenario : () => spec.scenario;
    const rows = (spec.steps || []).map(([group, label, formula, calculate]) => ({ group, label, formula, calculate }));
    return { inputs, scenario, rows, note: spec.note || "" };
  }

  return { define, build, fmt, ids: () => [...registry.keys()] };
})();
