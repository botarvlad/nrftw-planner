import { fmt } from "./registry.js";

export default function register(define) {
  const stacks = (n, name) => `${fmt(n)} ${name} ${n === 1 ? "stack" : "stacks"}`;
  const spheres = (n) => `${fmt(n)} Tempest ${n === 1 ? "Sphere" : "Spheres"}`;
  const sphereRows = (count) => [
    ["Keyword: Tempest Sphere", "Critical bonuses while held", "+5% Critical Chance and +8% Critical Damage per Sphere",
      (v) => `+${fmt(5 * count(v))}% Critical Chance, +${fmt(8 * count(v))}% Critical Damage`],
    ["Keyword: Tempest Sphere", "Next Spell hit launches every Sphere", "Spheres × 100% Lightning damage",
      (v) => `${fmt(count(v) * v.damage)} Lightning damage`],
  ];
  const surgeRows = (count, scale = 1) => [
    ["Keyword: Surge", "Lightning hit with Surge", `hit × (1 + stacks × ${fmt(scale)}%)`,
      (v) => `${fmt(v.lightning * (1 + count(v) * scale / 100))} Lightning damage (was ${fmt(v.lightning)})`],
    ["Keyword: Surge", "Movement Speed", `speed × (1 + stacks × ${fmt(scale * 0.5)}%)`,
      (v) => `${fmt(v.speed * (1 + count(v) * scale * 0.5 / 100))} units/s (was ${fmt(v.speed)})`],
  ];
  const surgeInputs = { lightning: ["Lightning hit damage", 100], speed: ["Base Movement Speed (units/s)", 5] };

  define("storm-bringer-conductor", {
    inputs: { shock: ["Total Shock buildup applied (%)", 250], damage: ["Lightning damage per Sphere (100% base)", 100] },
    scenario: (v) => `You apply ${fmt(v.shock)}% Shock buildup across your hits. Every full 100% grants a Tempest Sphere (max 3), which your next Spell hit launches at the target.`,
    steps: [
      ["Trait effect", "Tempest Spheres gained", "min(3, ⌊Shock buildup ÷ 100%⌋)", (v) => spheres(Math.min(3, Math.floor(v.shock / 100)))],
      ...sphereRows((v) => Math.min(3, Math.floor(v.shock / 100))),
    ],
    note: "Max 3 Tempest Spheres at once.",
  });

  define("storm-bringer-insulated", {
    inputs: { maxHealth: true, shocks: ["Enemies Shocked", 1, { step: 1 }] },
    scenario: (v) => `You Shock ${fmt(v.shocks)} ${v.shocks === 1 ? "enemy" : "enemies"}; each Shock grants a Barrier of 5% Max Health (${fmt(v.maxHealth * 0.05)}), stacking up to 10% (${fmt(v.maxHealth * 0.1)}).`,
    steps: [["Trait effect", "Barrier", "min(10%, Shocks × 5%) × Max Health", (v) => `${fmt(v.maxHealth * Math.min(0.1, v.shocks * 0.05))} Barrier`]],
  });

  define("storm-bringer-live-wire", {
    inputs: { maxFocus: true, hits: ["Skill hits", 4, { step: 1 }] },
    scenario: (v) => `Your Skill lands ${fmt(v.hits)} hits, each restoring 5 Focus, for ${fmt(v.hits * 5)} Focus total.`,
    steps: [["Trait effect", "Focus restored", "min(Max Focus, Skill hits × 5)", (v) => `${fmt(Math.min(v.maxFocus, v.hits * 5))} Focus`]],
    note: "Restoration cannot exceed your Max Focus.",
  });

  define("storm-bringer-arc-step", {
    inputs: { hits: ["Skill hits", 4, { step: 1 }], ...surgeInputs },
    scenario: (v) => `Your Skill lands ${fmt(v.hits)} hits, each granting 3 Surge (max 20), boosting your Lightning damage and Movement Speed.`,
    steps: [
      ["Trait effect", "Surge gained", "min(20, Skill hits × 3)", (v) => stacks(Math.min(20, v.hits * 3), "Surge")],
      ...surgeRows((v) => Math.min(20, v.hits * 3)),
      ["Keyword: Surge", "After being hit or Blocking", "stacks − 7", (v) => stacks(Math.max(0, Math.min(20, v.hits * 3) - 7), "Surge")],
    ],
  });

  define("storm-bringer-thunderclap", {
    inputs: { shocks: ["Enemies Shocked", 2, { step: 1 }], ...surgeInputs },
    scenario: (v) => `You Shock ${fmt(v.shocks)} ${v.shocks === 1 ? "enemy" : "enemies"}, gaining 8 Surge each (max 20) for stronger Lightning damage and faster movement.`,
    steps: [
      ["Trait effect", "Surge gained", "min(20, Shocks × 8)", (v) => stacks(Math.min(20, v.shocks * 8), "Surge")],
      ...surgeRows((v) => Math.min(20, v.shocks * 8)),
      ["Keyword: Surge", "After being hit or Blocking", "stacks − 7", (v) => stacks(Math.max(0, Math.min(20, v.shocks * 8) - 7), "Surge")],
    ],
  });

  define("storm-bringer-grounding-rod", {
    inputs: { enemyHit: ["Enemy hit damage", 100] },
    scenario: (v) => `You Shock an enemy and it becomes Weak for 10 seconds, so its ${fmt(v.enemyHit)}-damage attacks only deal ${fmt(v.enemyHit * 0.85)}.`,
    steps: [["Keyword: Weak", "Enemy hit while Weak", "hit × (1 − 15%)", (v) => `${fmt(v.enemyHit * 0.85)} damage for 10 seconds`]],
  });

  define("storm-bringer-capacitor", {
    inputs: { spent: ["Focus spent on Spells", 150], damage: ["Lightning damage per Sphere (100% base)", 100] },
    scenario: (v) => `You spend ${fmt(v.spent)} Focus on Spells; every 50 Focus grants a Tempest Sphere (max 3).`,
    steps: [
      ["Trait effect", "Tempest Spheres gained", "min(3, ⌊Focus spent ÷ 50⌋)", (v) => spheres(Math.min(3, Math.floor(v.spent / 50)))],
      ...sphereRows((v) => Math.min(3, Math.floor(v.spent / 50))),
    ],
  });

  define("storm-bringer-razor-gale", {
    inputs: { afflictions: ["Afflictions inflicted", 2, { step: 1 }], crit: ["Base Critical Chance (%)", 10] },
    scenario: (v) => `You inflict ${fmt(v.afflictions)} ${v.afflictions === 1 ? "Affliction" : "Afflictions"}, gaining 6 Razor each (max 20); each stack adds 1% Critical Chance.`,
    steps: [
      ["Trait effect", "Razor gained", "min(20, Afflictions × 6)", (v) => stacks(Math.min(20, v.afflictions * 6), "Razor")],
      ["Keyword: Razor", "Critical Chance", "base + 1% × stacks", (v) => `${fmt(v.crit + Math.min(20, v.afflictions * 6))}%`],
      ["Keyword: Razor", "Time until all Razor fades", "2 s + stacks × 0.6 s", (v) => `${fmt(2 + Math.min(20, v.afflictions * 6) * 0.6)} seconds without gaining stacks`],
    ],
    note: "Razor Critical Chance is added as percentage points.",
  });

  define("storm-bringer-flashpoint", {
    inputs: { crits: ["Critical Hits", 2, { step: 1 }], ...surgeInputs },
    scenario: (v) => `You land ${fmt(v.crits)} Critical Hits, each granting 7 Surge (max 20).`,
    steps: [
      ["Trait effect", "Surge gained", "min(20, Critical Hits × 7)", (v) => stacks(Math.min(20, v.crits * 7), "Surge")],
      ...surgeRows((v) => Math.min(20, v.crits * 7)),
    ],
    note: "Being hit or Blocking removes 7 Surge.",
  });

  const crown = (v) => (v.focus > 100 ? Math.min(3, v.spellHits + v.crits + Math.floor(v.shock / 100)) : 0);
  define("storm-bringer-stormcrown", {
    inputs: {
      focus: ["Current Focus", 150],
      spellHits: ["Spell hits", 1, { step: 1 }],
      crits: ["Critical Hits", 1, { step: 1 }],
      shock: ["Shock buildup applied (%)", 100],
      damage: ["Lightning damage per Sphere (100% base)", 100],
    },
    scenario: (v) => `With ${fmt(v.focus)} Focus ${v.focus > 100 ? "(above 100)" : "(not above 100, so nothing triggers)"}, you land ${fmt(v.spellHits)} Spell hit, ${fmt(v.crits)} Critical Hit and apply ${fmt(v.shock)}% Shock buildup, each source feeding Tempest Spheres.`,
    steps: [
      ["Trait effect", "Tempest Spheres gained", "Focus > 100 ? min(3, Spell hits + Crits + ⌊Shock ÷ 100%⌋) : 0", (v) => spheres(crown(v))],
      ...sphereRows(crown),
    ],
  });

  const wsGain = (v) => Math.min(20, v.hits * (v.twoHanded ? 4 : 2));
  define("storm-bringer-weathered-storm", {
    inputs: { hits: ["Hits landed", 5, { step: 1 }], twoHanded: ["Two-handed weapon (1 = yes, 0 = no)", 0, { max: 1, step: 1 }], ...surgeInputs },
    scenario: (v) => `You land ${fmt(v.hits)} hits with a ${v.twoHanded ? "two-handed" : "one-handed"} weapon, gaining ${v.twoHanded ? 4 : 2} Surge each. Getting hit only strips 2 Surge, but each stack is worth half as much.`,
    steps: [
      ["Trait effect", "Surge gained", "min(20, hits × (2 or 4 two-handed))", (v) => stacks(wsGain(v), "Surge")],
      ...surgeRows(wsGain, 0.5),
      ["Keyword: Surge", "After being hit or Blocking", "stacks − 2 (instead of 7)", (v) => stacks(Math.max(0, wsGain(v) - 2), "Surge")],
    ],
    note: "Surge bonuses are halved: 0.5% Lightning damage and 0.25% Movement Speed per stack.",
  });

  define("storm-bringer-calm-before-the-storm", {
    inputs: { hits: ["Spell hits on distant enemies", 2, { step: 1 }], ...surgeInputs },
    scenario: (v) => `From range you land ${fmt(v.hits)} Spell hits on distant enemies, gaining 10 Surge each (max 20) — until something hits you or you Block, which wipes all Surge.`,
    steps: [
      ["Trait effect", "Surge gained", "min(20, Spell hits × 10)", (v) => stacks(Math.min(20, v.hits * 10), "Surge")],
      ...surgeRows((v) => Math.min(20, v.hits * 10)),
      ["Keyword: Surge", "After being hit or Blocking", "all removed", () => stacks(0, "Surge")],
    ],
  });

  define("storm-bringer-tempest-conduit", {
    inputs: { held: ["Tempest Spheres held", 3, { max: 3, step: 1 }], spellHits: ["Spell hits", 3, { step: 1 }], damage: ["Lightning damage per Sphere (100% base)", 100] },
    scenario: (v) => `Holding ${fmt(v.held)} Tempest Spheres, you land ${fmt(v.spellHits)} Spell hits. Each hit launches every Sphere, but none are spent, so they keep firing and keep their Critical bonuses.`,
    steps: [
      ["Trait effect", "Sphere damage without the trait", "Spheres × 100% (launched once, then gone)", (v) => `${fmt(v.held * v.damage)} Lightning damage`],
      ["Trait effect", "Sphere damage with the trait", "Spell hits × Spheres × 100%", (v) => `${fmt(v.spellHits * v.held * v.damage)} Lightning damage`],
      ["Trait effect", "Critical bonuses kept", "+5% Crit Chance, +8% Crit Damage per Sphere", (v) => `+${fmt(5 * v.held)}% Critical Chance, +${fmt(8 * v.held)}% Critical Damage`],
    ],
  });

  define("storm-bringer-eye-of-the-storm", {
    inputs: { damage: ["Base damage", 100], contacts: ["Hits each orbiting Sphere lands in 8 seconds", 8, { step: 1 }] },
    scenario: (v) => `Your Spells stop launching Spheres. When you reach 3, they orbit you for 8 seconds; each lands ${fmt(v.contacts)} hits on nearby enemies for 20% damage per hit.`,
    steps: [
      ["Trait effect", "Damage per Sphere hit", "20% × base damage", (v) => `${fmt(v.damage * 0.2)} damage`],
      ["Trait effect", "Total orbit damage", "3 Spheres × hits × 20%", (v) => `${fmt(3 * v.contacts * v.damage * 0.2)} damage`],
    ],
    note: "The number of orbit hits per Sphere is an assumption; the trait only states 20% damage each.",
  });

  define("storm-bringer-stormcaller", {
    inputs: { held: ["Tempest Spheres held", 5, { max: 5, step: 1 }], damage: ["Lightning damage (100% base)", 100] },
    scenario: (v) => `You can now hold up to 5 Tempest Spheres. With ${fmt(v.held)} held, your Spell hit ${v.held >= 3 ? "launches them all and creates Struck Earth for 3 seconds" : "does not launch them (needs 3 or more)"}.`,
    steps: [
      ["Trait effect", "Sphere damage on launch", "Spheres ≥ 3 ? Spheres × 100% : 0", (v) => `${fmt(v.held >= 3 ? v.held * v.damage : 0)} Lightning damage`],
      ["Keyword: Struck Earth", "Damage per second", "75% Lightning damage", (v) => `${fmt(v.damage * 0.75)} Lightning damage per second`],
      ["Keyword: Struck Earth", "Total over 3 seconds", "3 × 75%", (v) => `${fmt(v.held >= 3 ? v.damage * 2.25 : 0)} Lightning damage (Damage Over Time)`],
      ["Trait effect", "Critical bonuses while held", "+5% Crit Chance, +8% Crit Damage per Sphere", (v) => `+${fmt(5 * v.held)}% Critical Chance, +${fmt(8 * v.held)}% Critical Damage`],
    ],
    note: "Creating another Struck Earth extends the active one rather than stacking.",
  });

  define("storm-bringer-overclock", {
    inputs: { surge: ["Current Surge", 20, { max: 20, step: 1 }], shock: ["Shock buildup per hit (%)", 20] },
    scenario: (v) => `At ${fmt(v.surge)} Surge${v.surge >= 20 ? " (Max Surge)" : ""}, each hit applies ${fmt(v.surge >= 20 ? v.shock * 2 : v.shock)}% Shock buildup instead of ${fmt(v.shock)}%.`,
    steps: [
      ["Trait effect", "Shock buildup per hit", "Surge = 20 ? buildup × 2 : buildup", (v) => `${fmt(v.surge >= 20 ? v.shock * 2 : v.shock)}%`],
      ["Trait effect", "Hits to Shock an enemy (100%)", "⌈100 ÷ buildup⌉", (v) => `${fmt(Math.ceil(100 / Math.max(0.01, v.surge >= 20 ? v.shock * 2 : v.shock)))} hits`],
    ],
  });
}
