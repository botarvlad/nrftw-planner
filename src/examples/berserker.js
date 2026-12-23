import { fmt } from "./registry.js";

export default function register(define) {
  const stacks = (n, name) => `${fmt(n)} ${name} ${n === 1 ? "stack" : "stacks"}`;
  const twoHanded = ["Two-handed weapon? (1 = yes, 0 = no)", 0, { max: 1, step: 1 }];
  const rageRow = (count) => ["Keyword: Rage", "Regainable Health per Attack hit", "stacks × (2% or 4% two-handed) × Max Health",
    (v) => `${fmt(count(v) * (v.twoHanded ? 0.04 : 0.02) * v.maxHealth)} Regainable Health`];
  const regainInputs = {
    maxHealth: true,
    hit: ["Damage taken", 200],
    share: ["Regainable share of damage taken (%)", 50],
  };
  const regainCap = (v) => v.maxHealth * 0.5;
  const regainRows = (mult) => [
    ["Trait effect", "Regainable Health from the hit", `damage × share × ${mult}`, (v) => `${fmt(Math.min(regainCap(v), v.hit * v.share / 100 * mult))} Regainable Health (was ${fmt(Math.min(regainCap(v), v.hit * v.share / 100))})`],
    ["Keyword: Regainable Health", "Cap", "50% × Max Health", (v) => `${fmt(regainCap(v))} Regainable Health max`],
  ];

  define("berserker-wounded-beast", {
    inputs: { ...regainInputs, poise: ["Base Poise Defense", 20] },
    scenario: (v) => `You take a ${fmt(v.hit)}-damage hit. Your Regainable Health from it rises by 30% and you damage enemies to recover it; your Poise Defense becomes ${fmt(v.poise + 10)}.`,
    steps: [...regainRows(1.3), ["Trait effect", "Poise Defense", "base + 10", (v) => `${fmt(v.poise + 10)} Poise Defense`]],
    note: "The normal Regainable share of damage taken is an assumption.",
  });

  define("berserker-breaking-point", {
    inputs: { maxHealth: true, lost: ["Health lost", 450], twoHanded },
    scenario: (v) => `You lose ${fmt(v.lost)} Health. Every 20% of Max Health (${fmt(v.maxHealth * 0.2)}) lost grants 1 Rage.`,
    steps: [
      ["Trait effect", "Rage gained", "min(3, ⌊lost ÷ (20% × Max Health)⌋)", (v) => stacks(Math.min(3, Math.floor(v.lost / (v.maxHealth * 0.2))), "Rage")],
      rageRow((v) => Math.min(3, Math.floor(v.lost / (v.maxHealth * 0.2)))),
    ],
  });

  define("berserker-double-edged-axe", {
    inputs: { damage: true, hit: ["Incoming Physical hit damage", 100] },
    scenario: (v) => `Your ${fmt(v.damage)}-damage Physical hit deals ${fmt(v.damage * 1.15)}, but a ${fmt(v.hit)}-damage Physical hit on you deals ${fmt(v.hit * 1.1)}.`,
    steps: [
      ["Trait effect", "Your Physical hit", "hit × 1.15", (v) => `${fmt(v.damage * 1.15)} damage`],
      ["Trait effect", "Physical damage taken", "hit × 1.1", (v) => `${fmt(v.hit * 1.1)} damage`],
    ],
  });

  define("berserker-coup", {
    inputs: { maxHealth: true, twoHanded },
    scenario: () => "An enemy hits you, and within 3 seconds you hit back. That hit grants 1 Rage, so later Attack hits build Regainable Health.",
    steps: [
      ["Trait effect", "Rage gained", "1 per qualifying hit (within 3 s)", () => stacks(1, "Rage")],
      rageRow(() => 1),
    ],
  });

  define("berserker-grit", {
    inputs: regainInputs,
    scenario: (v) => `You take a ${fmt(v.hit)}-damage hit. Grit increases the Regainable Health from it by 30%, which you recover by damaging enemies.`,
    steps: regainRows(1.3),
    note: "The normal Regainable share of damage taken is an assumption.",
  });

  define("berserker-open-wounds", {
    inputs: { maxHealth: true, lost: ["Health lost", 300] },
    scenario: (v) => `You lose ${fmt(v.lost)} Health. Each full 10% of Max Health (${fmt(v.maxHealth * 0.1)}) lost restores 7 Focus.`,
    steps: [
      ["Trait effect", "10% chunks lost", "⌊lost ÷ (10% × Max Health)⌋", (v) => `${fmt(Math.floor(v.lost / (v.maxHealth * 0.1)))} chunks`],
      ["Trait effect", "Focus restored", "chunks × 7", (v) => `${fmt(Math.floor(v.lost / (v.maxHealth * 0.1)) * 7)} Focus`],
    ],
  });

  define("berserker-lean-in", {
    inputs: { maxHealth: true, taken: ["Hits taken while attacking", 1, { step: 1 }], twoHanded },
    scenario: (v) => `You take ${fmt(v.taken)} hit(s) mid-swing. Each grants 2 Rage.`,
    steps: [
      ["Trait effect", "Rage gained", "min(3, 2 × hits)", (v) => stacks(Math.min(3, 2 * v.taken), "Rage")],
      rageRow((v) => Math.min(3, 2 * v.taken)),
    ],
  });

  define("berserker-battle-hunger", {
    inputs: { lifesteal: ["Base Lifesteal (%)", 0], dealt: ["Damage dealt over the next 5 s", 500] },
    scenario: (v) => `You cast a Spell and gain Vampirism for 5 seconds, then deal ${fmt(v.dealt)} damage while it lasts.`,
    steps: [
      ["Keyword: Vampirism", "Lifesteal", "base + 10%", (v) => `${fmt(v.lifesteal + 10)}%`],
      ["Keyword: Vampirism", "Extra Health from Vampirism", "damage dealt × 10%", (v) => `${fmt(v.dealt * 0.1)} Health`],
    ],
  });

  define("berserker-red-thirst", {
    inputs: { ...regainInputs, lifesteal: ["Current Lifesteal (%)", 15] },
    scenario: (v) => `With ${fmt(v.lifesteal)}% Lifesteal you take a ${fmt(v.hit)}-damage hit. At 15% or more Lifesteal, its Regainable Health is increased by 60%.`,
    steps: [
      ["Trait effect", "Lifesteal threshold met?", "Lifesteal ≥ 15%", (v) => (v.lifesteal >= 15 ? "yes" : "no — bonus inactive")],
      ["Keyword: Regainable Health", "Regainable Health from the hit", "damage × share × (1.6 if active)", (v) => `${fmt(Math.min(regainCap(v), v.hit * v.share / 100 * (v.lifesteal >= 15 ? 1.6 : 1)))} Regainable Health`],
      ["Keyword: Regainable Health", "Cap", "50% × Max Health", (v) => `${fmt(regainCap(v))} Regainable Health max`],
    ],
    note: "The normal Regainable share of damage taken is an assumption.",
  });

  define("berserker-see-red", {
    inputs: { maxHealth: true, taken: ["Hits taken", 2, { step: 1 }], twoHanded },
    scenario: (v) => `Enemies hit you ${fmt(v.taken)} times. Each hit grants 1 Rage, so your own Attack hits then build Regainable Health.`,
    steps: [
      ["Trait effect", "Rage gained", "min(3, hits taken)", (v) => stacks(Math.min(3, v.taken), "Rage")],
      rageRow((v) => Math.min(3, v.taken)),
    ],
  });

  define("berserker-berserker-s-bargain", {
    inputs: { maxHealth: true, maxStamina: true },
    scenario: (v) => `You would become Overexerted, but instead restore ${fmt(v.maxStamina * 0.5)} Stamina and lose ${fmt(v.maxHealth * 0.2)} Health. This can happen once every 10 seconds.`,
    steps: [
      ["Trait effect", "Stamina restored", "50% × Max Stamina", (v) => `${fmt(v.maxStamina * 0.5)} Stamina`],
      ["Trait effect", "Health lost", "20% × Max Health", (v) => `${fmt(v.maxHealth * 0.2)} Health`],
      ["Trait effect", "Cooldown", "fixed", () => "10 seconds"],
    ],
  });

  define("berserker-struggler-s-resolve", {
    inputs: { maxHealth: true, lost: ["Health lost", 100], damage: true, twoHanded },
    scenario: (v) => `You lose ${fmt(v.lost)} Health, then hit within 3 seconds. That hit is stronger based on Max Health lost and grants 1 Rage, but your Damage Resistance is 5% lower.`,
    steps: [
      ["Trait effect", "Damage bonus", "clamp(1%, % Max Health lost, 20%)", (v) => `+${fmt(Math.min(20, Math.max(1, v.lost / v.maxHealth * 100)))}%`],
      ["Trait effect", "Next Attack hit", "hit × (1 + bonus)", (v) => `${fmt(v.damage * (1 + Math.min(20, Math.max(1, v.lost / v.maxHealth * 100)) / 100))} damage`],
      ["Trait effect", "Rage gained", "1 per qualifying hit", () => stacks(1, "Rage")],
      rageRow(() => 1),
      ["Trait effect", "Damage Resistance", "always −5%", () => "−5%"],
    ],
    note: "The 1–20% scale isn't stated. This assumes +1% per 1% of Max Health lost, capped at 20%.",
  });

  define("berserker-blood-rite", {
    inputs: { maxHealth: true, damage: true, bleed: ["Bleed damage you take over 6 s", 60] },
    scenario: (v) => `You cast a Spell and Bleed for 6 seconds. While Bleeding, your Physical and Bleed hits deal ${fmt(v.damage * 1.15)} instead of ${fmt(v.damage)}, and the ${fmt(v.bleed)} Bleed damage you take becomes Regainable Health.`,
    steps: [
      ["Trait effect", "Physical/Bleed hit while Bleeding", "hit × 1.15", (v) => `${fmt(v.damage * 1.15)} damage`],
      ["Keyword: Regainable Health", "Regainable Health from your Bleed", "min(50% × Max Health, Bleed taken)", (v) => `${fmt(Math.min(v.maxHealth * 0.5, v.bleed))} Regainable Health`],
    ],
  });

  define("berserker-blood-rage", {
    inputs: {
      rage: ["Rage stacks", 3, { max: 3, step: 1 }],
      damage: true,
      cost: ["Stamina Cost of the action", 20],
      recover: ["Regainable Health normally recovered per hit", 20],
    },
    scenario: (v) => `At ${fmt(v.rage)} Rage your damage is ${fmt(6 * v.rage)}% higher and Stamina Costs are ${fmt(5 * v.rage)}% lower. Regainable Health refills twice as fast.`,
    steps: [
      ["Trait effect", "Hit damage", "hit × (1 + 6% × Rage)", (v) => `${fmt(v.damage * (1 + 0.06 * v.rage))} damage`],
      ["Trait effect", "Stamina Cost", "cost × (1 − 5% × Rage)", (v) => `${fmt(v.cost * (1 - 0.05 * v.rage))} Stamina`],
      ["Trait effect", "Regainable Health recovered per hit", "normal × 2", (v) => `${fmt(v.recover * 2)} Health`],
    ],
  });

  define("berserker-monster", {
    inputs: { maxHealth: true, health: ["Current Health", 700], damage: true },
    scenario: (v) => `You are at ${fmt(v.health)} of ${fmt(v.maxHealth)} Health. Each full 5% missing (up to 10 times) adds 3% damage and 2% Damage Resistance. Only Spell hits recover Regainable Health.`,
    steps: [
      ["Trait effect", "Missing 5% chunks", "min(10, ⌊max(0, Max − Current) ÷ (5% × Max Health)⌋)", (v) => `${fmt(Math.min(10, Math.floor(Math.max(0, v.maxHealth - v.health) / (v.maxHealth * 0.05))))} chunks`],
      ["Trait effect", "Hit damage", "hit × (1 + 3% × chunks)", (v) => `${fmt(v.damage * (1 + 0.03 * Math.min(10, Math.floor(Math.max(0, v.maxHealth - v.health) / (v.maxHealth * 0.05)))))} damage`],
      ["Trait effect", "Damage Resistance bonus", "2% × chunks", (v) => `+${fmt(2 * Math.min(10, Math.floor(Math.max(0, v.maxHealth - v.health) / (v.maxHealth * 0.05))))}%`],
    ],
    note: "Max is +30% damage and +20% Damage Resistance at 50% Health missing.",
  });

  define("berserker-blood-furnace", {
    inputs: { maxHealth: true, rage: ["Rage stacks", 3, { max: 3, step: 1 }], damage: true },
    scenario: (v) => `You cast a Spell with ${fmt(v.rage)} Rage. Each stack becomes a Barrier worth ${fmt(v.maxHealth * 0.05)}. After 6 seconds the Barrier explodes on nearby enemies.`,
    steps: [
      ["Trait effect", "Barrier", "Rage × 5% × Max Health", (v) => `${fmt(v.rage * 0.05 * v.maxHealth)} Barrier for 6 seconds`],
      ["Trait effect", "Explosion after 6 s", "Rage × 80% × Base hit damage", (v) => `${fmt(v.rage * 0.8 * v.damage)} Physical damage per enemy hit`],
    ],
    note: "Assumes the Rage stacks are consumed by the conversion.",
  });
}
