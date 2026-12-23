import { fmt } from "./registry.js";

export default function register(define) {
  const stacks = (n, name) => `${fmt(n)} ${name} ${n === 1 ? "stack" : "stacks"}`;
  const malady = (n) => Math.min(10, n);
  const rats = (n) => Math.min(5, n);
  const maladyRows = (total) => [
    ["Keyword: Malady", "Healing Efficiency", "+3% per stack", (v) => `+${fmt(3 * total(v))}% Healing Efficiency`],
    ["Keyword: Malady", "Damage Resistance", "+1% per stack", (v) => `+${fmt(total(v))}% Damage Resistance (each stack lasts 6 seconds)`],
  ];
  const ratRows = (total) => [
    ["Keyword: Plague Rats", "Damage per rat", "250% × Base Plague damage", (v) => `${fmt(2.5 * v.plague)} Plague damage (Bomb)`],
    ["Keyword: Plague Rats", "All rats released", "rats × 250% × Base Plague damage", (v) => `${fmt(total(v) * 2.5 * v.plague)} Plague damage over ${fmt(total(v) * 2)} seconds`],
  ];
  const plagueInput = ["Base Plague damage", 100];

  define("plaguebearer-incubation", {
    inputs: { buildup: ["Infection buildup applied (%)", 100] },
    scenario: (v) => `You apply ${fmt(v.buildup)}% Infection buildup across your hits. Every full 20% grants 1 Malady, toughening you and boosting your healing.`,
    steps: [
      ["Trait effect", "Malady gained", "min(10, ⌊buildup ÷ 20%⌋)", (v) => stacks(malady(Math.floor(v.buildup / 20)), "Malady")],
      ...maladyRows((v) => malady(Math.floor(v.buildup / 20))),
    ],
    note: "Malady caps at 10 stacks; each stack lasts 6 seconds.",
  });

  define("plaguebearer-plague-mask", {
    inputs: {
      maxHealth: true,
      hits: ["Hits on Infected enemies", 3, { step: 1 }],
      twoHanded: ["Two-handed weapon? (1 = yes, 0 = no)", 0, { max: 1, step: 1 }],
    },
    scenario: (v) => `You hit Infected enemies ${fmt(v.hits)} times with a ${v.twoHanded ? "two-handed" : "one-handed"} weapon. Each hit adds a ${v.twoHanded ? 3 : 2}% Max Health stack until combat ends.`,
    steps: [
      ["Trait effect", "Stacks", "min(5, hits)", (v) => `${fmt(Math.min(5, v.hits))} stacks`],
      ["Trait effect", "Max Health bonus", "stacks × (2% or 3% two-handed)", (v) => `+${fmt(Math.min(5, v.hits) * (v.twoHanded ? 3 : 2))}%`],
      ["Trait effect", "New Max Health", "Max Health × (1 + bonus)", (v) => `${fmt(v.maxHealth * (1 + Math.min(5, v.hits) * (v.twoHanded ? 0.03 : 0.02)))} Max Health`],
    ],
    note: "Max 5 stacks; lasts until combat ends. Assumes the stacks add together.",
  });

  define("plaguebearer-open-vein", {
    inputs: { maxHealth: true, skillDamage: ["Skill damage", 100], skills: ["Skills used", 3, { step: 1 }] },
    scenario: (v) => `You use ${fmt(v.skills)} Skills. Each deals 20% more damage and grants 1 Malady, but costs ${fmt(v.maxHealth * 0.02)} Health (2% of ${fmt(v.maxHealth)} Max Health).`,
    steps: [
      ["Trait effect", "Skill damage", "damage × 120%", (v) => `${fmt(v.skillDamage * 1.2)} damage per Skill`],
      ["Trait effect", "Health cost", "Skills × 2% × Max Health", (v) => `${fmt(v.skills * v.maxHealth * 0.02)} Health`],
      ["Trait effect", "Malady gained", "min(10, Skills)", (v) => stacks(malady(v.skills), "Malady")],
      ...maladyRows((v) => malady(v.skills)),
    ],
  });

  define("plaguebearer-epidemic", {
    inputs: { infected: ["Enemies Infected", 3, { step: 1 }], plague: plagueInput },
    scenario: (v) => `You Infect ${fmt(v.infected)} enemies, gaining 1 Plague Rat each. Your next Spells release the Plague Rats one every 2 seconds to leap and explode.`,
    steps: [
      ["Trait effect", "Plague Rats gained", "min(5, enemies Infected)", (v) => `${fmt(rats(v.infected))} Plague Rats`],
      ...ratRows((v) => rats(v.infected)),
    ],
    note: "The description reads \"I Plague Rat\", modelled as 1. Plague Rats cap at 5.",
  });

  define("plaguebearer-quarantine", {
    inputs: { spellHits: ["Spell hits with no enemy Nearby", 2, { step: 1 }] },
    scenario: (v) => `Keeping every enemy outside the Nearby radius of 6 units, you land ${fmt(v.spellHits)} Spell hits from range, each granting 3 Malady.`,
    steps: [
      ["Trait effect", "Malady gained", "min(10, 3 × Spell hits)", (v) => stacks(malady(3 * v.spellHits), "Malady")],
      ...maladyRows((v) => malady(3 * v.spellHits)),
    ],
    note: "Nearby is a 6-unit radius. Malady caps at 10 stacks.",
  });

  define("plaguebearer-plague-kiss", {
    inputs: { enemyHit: ["Enemy hit damage", 200], infection: ["Infection duration remaining (seconds)", 12] },
    scenario: (v) => `You hit an Infected enemy. It becomes Weak for the ${fmt(v.infection)} seconds its Infection lasts, so its ${fmt(v.enemyHit)}-damage swings only deal ${fmt(v.enemyHit * 0.85)}.`,
    steps: [
      ["Keyword: Weak", "Enemy hit damage", "damage × 85%", (v) => `${fmt(v.enemyHit * 0.85)} damage`],
      ["Keyword: Weak", "Duration", "Infection duration (instead of 10 seconds)", (v) => `${fmt(v.infection)} seconds`],
    ],
  });

  define("plaguebearer-rabies", {
    inputs: { cost: ["Spell Focus Cost", 50], damage: true, resistance: ["Current Damage Resistance (%)", 20] },
    scenario: (v) => `You cast a ${fmt(v.cost)}-Focus Spell on an Infected target. ${v.cost >= 50 ? "It costs 50 or more, so it consumes the Infection and grants Rabid for 10 seconds." : "It costs under 50 Focus, so Rabid is not granted."}`,
    steps: [
      ["Trait effect", "Triggers?", "Focus Cost ≥ 50", (v) => (v.cost >= 50 ? "Yes – Infection consumed" : "No")],
      ["Keyword: Rabid", "Hit damage", "Base hit damage × 120%", (v) => `${fmt(v.damage * 1.2)} damage`],
      ["Keyword: Rabid", "Damage Resistance", "current − 10%", (v) => `${fmt(v.resistance - 10)}% Damage Resistance for 10 seconds`],
    ],
    note: "Assumes the −10% is subtracted from your Damage Resistance percentage.",
  });

  define("plaguebearer-carrier", {
    inputs: { maxHealth: true, lost: ["Health lost", 300], plague: plagueInput },
    scenario: (v) => `With ${fmt(v.maxHealth)} Max Health, every ${fmt(v.maxHealth * 0.1)} Health lost grants 1 Plague Rat. Losing ${fmt(v.lost)} Health fills your Plague Rats for your next Spells.`,
    steps: [
      ["Trait effect", "Plague Rats gained", "min(5, ⌊lost ÷ (10% × Max Health)⌋)", (v) => `${fmt(rats(Math.floor(v.lost / (v.maxHealth * 0.1))))} Plague Rats`],
      ...ratRows((v) => rats(Math.floor(v.lost / (v.maxHealth * 0.1)))),
    ],
    note: "Only full 10% thresholds count. Plague Rats cap at 5.",
  });

  define("plaguebearer-devour", {
    inputs: { maxHealth: true, seconds: ["Seconds fighting an Infected enemy", 30] },
    scenario: (v) => `You fight an Infected enemy for ${fmt(v.seconds)} seconds, gaining 1 Mend every 6 seconds. Each Mend heals ${fmt(v.maxHealth * 0.05)} Health.`,
    steps: [
      ["Trait effect", "Mend gained", "min(9, ⌊seconds ÷ 6⌋)", (v) => stacks(Math.min(9, Math.floor(v.seconds / 6)), "Mend")],
      ["Keyword: Mend", "Heal per tick", "5% × Max Health every 2 seconds", (v) => `${fmt(v.maxHealth * 0.05)} Health`],
      ["Keyword: Mend", "Total healing", "Mend gained × 5% × Max Health", (v) => `${fmt(Math.floor(v.seconds / 6) * v.maxHealth * 0.05)} Health`],
    ],
    note: "Mend is modelled as one 5% heal per stack every 2 seconds; since gains are 6 seconds apart, stacks are spent before the 9-stack cap is reached.",
  });

  define("plaguebearer-feeding-time", {
    inputs: { maxHealth: true, spells: ["Spells cast", 2, { step: 1 }], plague: plagueInput },
    scenario: (v) => `You cast ${fmt(v.spells)} Spells. Each grants 2 Plague Rats but costs ${fmt(v.maxHealth * 0.15)} Health (15% of Max Health).`,
    steps: [
      ["Trait effect", "Health cost", "Spells × 15% × Max Health", (v) => `${fmt(v.spells * v.maxHealth * 0.15)} Health`],
      ["Trait effect", "Plague Rats gained", "min(5, 2 × Spells)", (v) => `${fmt(rats(2 * v.spells))} Plague Rats`],
      ...ratRows((v) => rats(2 * v.spells)),
    ],
    note: "Plague Rats cap at 5; Spells also release them, one every 2 seconds.",
  });

  define("plaguebearer-bad-blood", {
    inputs: { maxHealth: true, spells: ["Spells cast", 2, { step: 1 }] },
    scenario: (v) => `You cast ${fmt(v.spells)} Spells. Each grants 5 Malady but costs ${fmt(v.maxHealth * 0.1)} Health (10% of Max Health).`,
    steps: [
      ["Trait effect", "Health cost", "Spells × 10% × Max Health", (v) => `${fmt(v.spells * v.maxHealth * 0.1)} Health`],
      ["Trait effect", "Malady gained", "min(10, 5 × Spells)", (v) => stacks(malady(5 * v.spells), "Malady")],
      ...maladyRows((v) => malady(5 * v.spells)),
    ],
    note: "Malady caps at 10 stacks.",
  });

  define("plaguebearer-bloodletting", {
    inputs: { maxHealth: true, cost: ["Spell Focus Cost", 40] },
    scenario: (v) => `You cast a ${fmt(v.cost)}-Focus Spell. It now costs ${fmt(v.cost * 0.85)} Focus, plus ${fmt(v.maxHealth * 0.08)} Health (8% of ${fmt(v.maxHealth)} Max Health).`,
    steps: [
      ["Trait effect", "Focus Cost", "Focus Cost × 85%", (v) => `${fmt(v.cost * 0.85)} Focus`],
      ["Trait effect", "Health cost", "8% × Max Health", (v) => `${fmt(v.maxHealth * 0.08)} Health`],
    ],
  });

  define("plaguebearer-outbreak", {
    inputs: {
      maxHealth: true,
      malady: ["Malady when casting", 10, { max: 10, step: 1 }],
      nearby: ["Seconds an enemy is Nearby", 6, { max: 6 }],
      plague: plagueInput,
    },
    scenario: (v) => `At Max Malady you cast a Spell and start a 6-second outbreak. For each second an enemy is Nearby (within 6 units), it spends 2 Malady to deal Plague damage, costing you 2% Max Health each time.`,
    steps: [
      ["Trait effect", "Outbreak ticks", "min(⌊seconds Nearby⌋, ⌊Malady ÷ 2⌋)", (v) => `${fmt(v.malady >= 10 ? Math.min(Math.floor(v.nearby), Math.floor(v.malady / 2)) : 0)} ticks${v.malady >= 10 ? "" : " (needs Max Malady)"}`],
      ["Trait effect", "Plague damage per tick", "80% × Base Plague damage", (v) => `${fmt(0.8 * v.plague)} Plague damage`],
      ["Trait effect", "Total Plague damage", "ticks × 80% × Base Plague damage", (v) => `${fmt((v.malady >= 10 ? Math.min(Math.floor(v.nearby), Math.floor(v.malady / 2)) : 0) * 0.8 * v.plague)} Plague damage`],
      ["Trait effect", "Total Health cost", "ticks × 2% × Max Health", (v) => `${fmt((v.malady >= 10 ? Math.min(Math.floor(v.nearby), Math.floor(v.malady / 2)) : 0) * 0.02 * v.maxHealth)} Health`],
    ],
    note: "Max Malady is 10 stacks, enough for 5 ticks; Malady gained during the outbreak would extend this.",
  });

  define("plaguebearer-rat-king", {
    inputs: { released: ["Plague Rats released", 5, { step: 1 }], plague: plagueInput },
    scenario: (v) => `Your Spells release ${fmt(v.released)} Plague Rats. Every 2 released create 1 extra, so ${fmt(v.released + Math.floor(v.released / 2))} rats leap at enemies.`,
    steps: [
      ["Trait effect", "Extra rats", "⌊released ÷ 2⌋", (v) => `${fmt(Math.floor(v.released / 2))} extra Plague Rats`],
      ["Keyword: Plague Rats", "Total explosion damage", "(released + extra) × 250% × Base Plague damage", (v) => `${fmt((v.released + Math.floor(v.released / 2)) * 2.5 * v.plague)} Plague damage`],
    ],
  });

  define("plaguebearer-it-festers", {
    inputs: {
      damage: true,
      lifesteal: ["Current Lifesteal (%)", 0],
      resistance: ["Current Damage Resistance (%)", 30],
      enemyHit: ["Incoming hit damage", 200],
    },
    scenario: (v) => `At Max Malady your ${fmt(v.damage)}-damage hit deals ${fmt(v.damage * 1.2)} and steals more life, but your Damage Resistance falls from ${fmt(v.resistance)}% to ${fmt(v.resistance - 25)}%.`,
    steps: [
      ["Trait effect", "Hit damage", "damage × 120%", (v) => `${fmt(v.damage * 1.2)} damage`],
      ["Trait effect", "Health stolen per hit", "boosted damage × (Lifesteal + 10%)", (v) => `${fmt(v.damage * 1.2 * (v.lifesteal + 10) / 100)} Health`],
      ["Trait effect", "Damage taken from a hit", "hit × (1 − (Damage Resistance − 25%))", (v) => `${fmt(v.enemyHit * (1 - (v.resistance - 25) / 100))} damage instead of ${fmt(v.enemyHit * (1 - v.resistance / 100))}`],
    ],
    note: "Assumes the Lifesteal and Damage Resistance changes are added to/subtracted from the percentages.",
  });

  define("plaguebearer-patient-zero", {
    inputs: { targetHealth: ["Target's Health", 2000] },
    scenario: (v) => `At Max Malady your next Spell hit spends all 10 Malady to apply Necrosis to a ${fmt(v.targetHealth)}-Health enemy, dealing ${fmt(v.targetHealth * 0.06)} Plague damage every second for 6 seconds.`,
    steps: [
      ["Trait effect", "Necrosis per second", "6% × target's Health", (v) => `${fmt(v.targetHealth * 0.06)} Plague damage`],
      ["Trait effect", "Necrosis total", "6 seconds × 6% × target's Health", (v) => `${fmt(v.targetHealth * 0.36)} Plague damage`],
    ],
    note: "Assumes 6% of the target's Health when Necrosis is applied; if it uses current Health each second, later ticks are slightly smaller.",
  });
}
