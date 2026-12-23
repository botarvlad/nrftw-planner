// Worked-example registry. Each class module in this folder exports `register(define)`.
const number = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });

export const fmt = (value) => number.format(value);

const PRESETS = Object.freeze({
  maxHealth: ["Max Health", 1000, { min: 1 }],
  maxStamina: ["Max Stamina", 100, { min: 1 }],
  maxFocus: ["Max Focus", 100, { min: 1 }],
  damage: ["Base hit damage", 100],
});

export function createExampleRegistry(registrars = []) {
  const specs = new Map();

  function define(id, spec) {
    if (specs.has(id)) throw new Error(`Duplicate worked example for ${id}.`);
    specs.set(id, spec);
  }

  function build(trait) {
    const spec = specs.get(trait.id);
    if (!spec) return null;
    const inputs = Object.entries(spec.inputs || {}).map(([key, config]) => {
      const [label, value, options = {}] = config === true ? PRESETS[key] ?? [] : config;
      if (label === undefined) throw new Error(`Unknown preset input ${key} on ${trait.id}.`);
      return { key, label, value, min: 0, step: "any", ...options };
    });
    const scenario = typeof spec.scenario === "function" ? spec.scenario : () => spec.scenario;
    const rows = (spec.steps || []).map(([group, label, formula, calculate]) => ({ group, label, formula, calculate }));
    return { inputs, scenario, rows, note: spec.note || "" };
  }

  for (const register of registrars) register(define);

  return { build, ids: () => [...specs.keys()] };
}
