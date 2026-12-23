import { fmt } from "./registry.js";

export default function register(define) {
  const stacks = (n, name) => `${fmt(n)} ${name} ${n === 1 ? "stack" : "stacks"}`;
  const savagery = (n, damage) => `${fmt(damage * (1 + 0.07 * n))} Physical damage per ${fmt(damage)}-damage hit (+${fmt(7 * n)}%)${n >= 3 ? ", +10 Poise Defense" : ""}`;
  const savageryRow = (count) => ["Keyword: Savagery", "Physical/Bleed hit with those stacks", "hit × (1 + 7% × stacks)",
    (v) => savagery(count(v), v.damage)];

  define("barbarian-heavy-hands", {
    inputs: {
      hits: ["Attack hits", 5, { step: 1 }],
      twoHanded: ["Two-handed weapon? (1 = yes, 0 = no)", 0, { max: 1, step: 1 }],
      damage: true,
    },
    scenario: (v) => `You land ${fmt(v.hits)} Attack hits with a ${v.twoHanded ? "two-handed" : "one-handed"} weapon, gaining ${v.twoHanded ? 2 : 1} Primal Smash per hit. At 8 stacks your next hit unleashes the ancient weapon.`,
    steps: [
      ["Trait effect", "Primal Smash built", "min(8, hits × (2 if two-handed else 1))", (v) => stacks(Math.min(8, v.hits * (v.twoHanded ? 2 : 1)), "Primal Smash")],
      ["Keyword: Primal Smash", "Smash at 8 stacks", "200% × Base hit damage, within 3 units",
        (v) => v.hits * (v.twoHanded ? 2 : 1) >= 8 ? `${fmt(2 * v.damage)} Physical damage + Heavy Poise Damage` : `${fmt(8 - v.hits * (v.twoHanded ? 2 : 1))} more stacks needed`],
    ],
  });

  define("barbarian-brawn", {
    inputs: {
      maxStamina: true,
      cost: ["Attack Stamina Cost", 20],
    },
    scenario: (v) => `Your attacks normally cost ${fmt(v.cost)} Stamina. Brawn cuts that to ${fmt(v.cost * 0.85)}, so a full ${fmt(v.maxStamina)} Stamina bar lasts longer.`,
    steps: [
      ["Trait effect", "Attack Stamina Cost", "cost × 0.85", (v) => `${fmt(v.cost * 0.85)} Stamina`],
      ["Trait effect", "Attacks from a full bar", "⌊Max Stamina ÷ cost⌋", (v) => `${fmt(Math.floor(v.maxStamina / Math.max(0.01, v.cost * 0.85)))} attacks (was ${fmt(Math.floor(v.maxStamina / Math.max(0.01, v.cost)))})`],
    ],
    note: "Ignores Stamina regenerating between attacks.",
  });

  define("barbarian-shrug-it-off", {
    inputs: {
      taken: ["Hits taken", 2, { step: 1 }],
      damage: true,
    },
    scenario: (v) => `You take ${fmt(v.taken)} hits and gain 1 Savagery each, boosting your Physical and Bleed damage while you keep swinging.`,
    steps: [
      ["Trait effect", "Savagery gained", "min(3, hits taken)", (v) => stacks(Math.min(3, v.taken), "Savagery")],
      savageryRow((v) => Math.min(3, v.taken)),
    ],
    note: "Savagery caps at 3 and lasts 6 seconds, refreshed by your Attack hits.",
  });

  define("barbarian-follow-through", {
    inputs: { damage: true },
    scenario: (v) => `You Stagger an enemy, then follow up immediately. That next Attack deals ${fmt(v.damage * 1.5)} damage instead of ${fmt(v.damage)}.`,
    steps: [
      ["Trait effect", "Next Attack after a Stagger", "hit × 1.5", (v) => `${fmt(v.damage * 1.5)} damage`],
    ],
  });

  define("barbarian-grudge", {
    inputs: {
      maxHealth: true,
      maxStamina: true,
      lost: ["Health lost", 150],
    },
    scenario: (v) => `A heavy hit takes ${fmt(v.lost)} Health. That is ${fmt(Math.floor(v.lost / (v.maxHealth * 0.01)))}% of your Max Health, restoring ${fmt(Math.floor(v.lost / (v.maxHealth * 0.01)) * 0.02 * v.maxStamina)} Stamina.`,
    steps: [
      ["Trait effect", "Max Health % lost", "⌊Health lost ÷ (1% × Max Health)⌋", (v) => `${fmt(Math.floor(v.lost / (v.maxHealth * 0.01)))}%`],
      ["Trait effect", "Stamina restored", "% lost × 2% × Max Stamina", (v) => `${fmt(Math.floor(v.lost / (v.maxHealth * 0.01)) * 0.02 * v.maxStamina)} Stamina`],
    ],
    note: "Only whole 1% chunks count; Stamina can't exceed Max Stamina.",
  });

  define("barbarian-meet-it-head-on", {
    inputs: {
      taken: ["Hits taken while attacking", 1, { step: 1 }],
      damage: true,
    },
    scenario: (v) => `You trade blows and take ${fmt(v.taken)} hit(s) mid-swing. Each grants 2 Savagery, so your Physical damage climbs.`,
    steps: [
      ["Trait effect", "Savagery gained", "min(3, 2 × hits taken while attacking)", (v) => stacks(Math.min(3, 2 * v.taken), "Savagery")],
      savageryRow((v) => Math.min(3, 2 * v.taken)),
    ],
  });

  define("barbarian-pain-is-fuel", {
    inputs: {
      maxHealth: true,
      health: ["Current Health", 600],
      damage: true,
    },
    scenario: (v) => `You are at ${fmt(v.health)} of ${fmt(v.maxHealth)} Health. Every full 10% missing adds 3% damage.`,
    steps: [
      ["Trait effect", "Missing Health chunks", "⌊max(0, Max − Current) ÷ (10% × Max Health)⌋", (v) => `${fmt(Math.floor(Math.max(0, v.maxHealth - v.health) / (v.maxHealth * 0.1)))} × 10%`],
      ["Trait effect", "Damage bonus", "chunks × 3%", (v) => `+${fmt(Math.floor(Math.max(0, v.maxHealth - v.health) / (v.maxHealth * 0.1)) * 3)}%`],
      ["Trait effect", "Hit damage", "hit × (1 + bonus)", (v) => `${fmt(v.damage * (1 + Math.floor(Math.max(0, v.maxHealth - v.health) / (v.maxHealth * 0.1)) * 0.03))} damage`],
    ],
  });

  define("barbarian-thick-hide", {
    inputs: {
      maxHealth: true,
      savagery: ["Current Savagery stacks", 3, { max: 3, step: 1 }],
    },
    scenario: (v) => `Your ${fmt(v.maxHealth)} Max Health becomes ${fmt(v.maxHealth * 1.05)}. With ${fmt(v.savagery)} Savagery${v.savagery >= 3 ? " (max)" : ""}, it is ${fmt(v.maxHealth * (v.savagery >= 3 ? 1.2 : 1.05))}.`,
    steps: [
      ["Trait effect", "Max Health", "Max Health × 1.05", (v) => `${fmt(v.maxHealth * 1.05)} Health`],
      ["Keyword: Savagery", "Max Health at Max Savagery (3)", "Max Health × (1 + 5% + 15%)", (v) => v.savagery >= 3 ? `${fmt(v.maxHealth * 1.2)} Health` : `${fmt(3 - v.savagery)} more Savagery needed`],
    ],
    note: "Assumes the extra 15% adds to the base 5% (20% total).",
  });

  define("barbarian-savage-swing", {
    inputs: {
      hits: ["Attack hits within 8 s of being hit", 3, { step: 1 }],
      damage: true,
    },
    scenario: (v) => `An enemy hits you, and for the next 8 seconds you land ${fmt(v.hits)} Attack hits, each granting 1 Savagery.`,
    steps: [
      ["Trait effect", "Savagery gained", "min(3, hits)", (v) => stacks(Math.min(3, v.hits), "Savagery")],
      savageryRow((v) => Math.min(3, v.hits)),
    ],
  });

  define("barbarian-pile-on", {
    inputs: {
      hits: ["Attack hits on Staggered enemies", 1, { step: 1 }],
      damage: true,
    },
    scenario: (v) => `You Stagger an enemy and land ${fmt(v.hits)} hit(s) on it while it reels. Each grants 3 Savagery, instantly maxing it.`,
    steps: [
      ["Trait effect", "Savagery gained", "min(3, 3 × hits)", (v) => stacks(Math.min(3, 3 * v.hits), "Savagery")],
      savageryRow((v) => Math.min(3, 3 * v.hits)),
    ],
  });

  define("barbarian-bloodied", {
    inputs: {
      maxHealth: true,
      health: ["Current Health", 600],
      hits: ["Attack hits", 2, { step: 1 }],
      damage: true,
    },
    scenario: (v) => `You are at ${fmt(v.health)} of ${fmt(v.maxHealth)} Health (threshold ${fmt(v.maxHealth * 0.7)}). Each of your ${fmt(v.hits)} Attack hits grants 1 Savagery while you are below it.`,
    steps: [
      ["Trait effect", "Savagery gained", "Health < 70% ? min(3, hits) : 0", (v) => stacks(v.health < v.maxHealth * 0.7 ? Math.min(3, v.hits) : 0, "Savagery")],
      savageryRow((v) => (v.health < v.maxHealth * 0.7 ? Math.min(3, v.hits) : 0)),
    ],
  });

  define("barbarian-wrath-of-the-ancients", {
    inputs: {
      damage: true,
      enemies: ["Enemies within 3 units", 2, { step: 1 }],
    },
    scenario: (v) => `You Stagger an enemy and an ancient copy of your weapon smashes down at once, hitting ${fmt(v.enemies)} enemies within 3 units for ${fmt(2 * v.damage)} Physical damage each.`,
    steps: [
      ["Keyword: Primal Smash", "Smash per enemy", "200% × Base hit damage", (v) => `${fmt(2 * v.damage)} Physical damage + Heavy Poise Damage`],
      ["Keyword: Primal Smash", "Total across enemies", "per-enemy × enemies", (v) => `${fmt(2 * v.damage * v.enemies)} damage`],
    ],
    note: "Read plainly: Staggering triggers Primal Smash directly, without needing 8 stacks.",
  });

  define("barbarian-blood-feud", {
    inputs: {
      stacks: ["Savagery stacks", 6, { max: 6, step: 1 }],
      damage: true,
    },
    scenario: (v) => `Max Savagery rises to 6 and stacks last 10 seconds. At ${fmt(v.stacks)} stacks you hit harder but lose ${fmt(2 * v.stacks)}% Damage Resistance. Perfect Dodges add 1 stack.`,
    steps: [
      ["Trait effect", "Max Savagery", "3 + 3", () => "6 stacks, lasting 10 seconds"],
      ["Trait effect", "Physical/Bleed hit", "hit × (1 + 7% × stacks)", (v) => `${fmt(v.damage * (1 + 0.07 * v.stacks))} damage (+${fmt(7 * v.stacks)}%)`],
      ["Trait effect", "Damage Resistance penalty", "−2% × stacks", (v) => `−${fmt(2 * v.stacks)}%`],
    ],
  });

  define("barbarian-weight-of-the-ages", {
    inputs: {
      weight: ["Equipped Weight", 60],
      damage: true,
    },
    scenario: (v) => `You carry ${fmt(v.weight)} Weight. Each full 30 Weight raises Primal Smash damage by 25%, up to 350% damage.`,
    steps: [
      ["Trait effect", "Damage bonus", "25% × ⌊Weight ÷ 30⌋", (v) => `+${fmt(25 * Math.floor(v.weight / 30))}%`],
      ["Trait effect", "Primal Smash damage", "min(350%, 200% × (1 + bonus))", (v) => `${fmt(Math.min(350, 200 * (1 + 0.25 * Math.floor(v.weight / 30))))}% → ${fmt(v.damage * Math.min(3.5, 2 * (1 + 0.25 * Math.floor(v.weight / 30))))} damage`],
    ],
    note: "Assumes the bonus multiplies Primal Smash's 200%, so the 350% cap is reached at 90 Weight.",
  });

  define("barbarian-demon-within", {
    inputs: { damage: true, hit: ["Incoming hit damage", 100] },
    scenario: (v) => `You reach 3 Savagery and the demon wakes: for 10 seconds Physical and Bleed damage gain 25% and Damage Resistance 20%. Dodging ends it early, and you lose all Savagery when it ends.`,
    steps: [
      ["Trait effect", "Physical hit (3 Savagery + demon)", "hit × (1 + 21% + 25%)", (v) => `${fmt(v.damage * 1.46)} damage`],
      ["Trait effect", "Incoming hit", "hit × (1 − 20%)", (v) => `${fmt(v.hit * 0.8)} damage`],
      ["Trait effect", "Duration", "10 s unless you Dodge", () => "10 seconds, then Savagery resets to 0"],
    ],
    note: "Assumes the 25% adds to Savagery's 21%; damage reduction assumes proportional scaling.",
  });

  define("barbarian-earthshaker", {
    inputs: { damage: true, resist: ["Enemy Damage Resistance (%)", 20, { max: 100 }] },
    scenario: (v) => `After your Primal Smash, your next 3 Attack hits deal ${fmt(v.damage * 1.25)} damage and apply Vulnerability. You can't build Primal Smash again until all 3 are used.`,
    steps: [
      ["Trait effect", "Each empowered hit", "hit × 1.25", (v) => `${fmt(v.damage * 1.25)} damage`],
      ["Trait effect", "All 3 hits", "3 × hit × 1.25", (v) => `${fmt(v.damage * 3.75)} damage`],
      ["Trait effect", "Vulnerability: enemy Damage Resistance", "max(0, resistance − 15)", (v) => `${fmt(Math.max(0, v.resist - 15))}% for 8 seconds`],
    ],
  });
}
