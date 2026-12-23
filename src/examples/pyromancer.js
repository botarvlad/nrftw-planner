import { fmt } from "./registry.js";

export default function register(define) {
  const stacks = (n, name) => `${fmt(n)} ${name} ${n === 1 ? "stack" : "stacks"}`;
  const brand = (n) => Math.min(5, n);
  const heat = (n) => Math.min(5, n);
  const fireInput = ["Base Fire damage", 100];
  const brandRows = (total) => [
    ["Keyword: Brand", "Damage Over Time", "DoT × (1 + 10% × stacks)", (v) => `${fmt(v.dot * (1 + 0.1 * total(v)))} per tick (+${fmt(10 * total(v))}%)`],
    ["Keyword: Brand", "Affliction Buildup", "+8% per stack", (v) => `+${fmt(8 * total(v))}% Affliction Buildup`],
  ];
  const heatRows = (total) => [
    ["Keyword: Heat", "Fire damage / Focus Cost", "+4% Fire damage and +2% Focus Cost per stack", (v) => `+${fmt(4 * total(v))}% Fire damage, +${fmt(2 * total(v))}% Focus Cost`],
    ["Keyword: Heat", "Heat Burst at 5 stacks", "175% × Base Fire damage", (v) => (total(v) >= 5 ? `${fmt(1.75 * v.fire)} Fire damage on your next Spell hit` : `${fmt(5 - total(v))} more Heat needed`)],
  ];
  const dotInput = ["Damage Over Time per tick", 20];

  define("pyromancer-kindling", {
    inputs: { burning: ["Burning enemies", 2, { step: 1 }], seconds: ["Seconds they burn", 2], dot: dotInput },
    scenario: (v) => `${fmt(v.burning)} enemies are Burning for ${fmt(v.seconds)} seconds. Each grants 1 Brand every second, strengthening your Damage Over Time.`,
    steps: [
      ["Trait effect", "Brand gained", "min(5, enemies × ⌊seconds⌋)", (v) => stacks(brand(v.burning * Math.floor(v.seconds)), "Brand")],
      ...brandRows((v) => brand(v.burning * Math.floor(v.seconds))),
    ],
    note: "Brand caps at 5 stacks and is lost when combat ends.",
  });

  define("pyromancer-ember-ward", {
    inputs: { maxHealth: true },
    scenario: (v) => `You set an enemy Burning and gain a Barrier worth 10% of your ${fmt(v.maxHealth)} Max Health, absorbing the next ${fmt(v.maxHealth * 0.1)} damage.`,
    steps: [["Trait effect", "Barrier", "10% × Max Health", (v) => `${fmt(v.maxHealth * 0.1)} Barrier`]],
  });

  define("pyromancer-wildfire", {
    inputs: { dot: dotInput, ticks: ["Ticks", 10, { step: 1 }] },
    scenario: (v) => `Your Burn ticks ${fmt(v.ticks)} times for ${fmt(v.dot)} damage each. With 20% more Damage Over Time, each tick deals ${fmt(v.dot * 1.2)}.`,
    steps: [
      ["Trait effect", "Damage per tick", "DoT × 120%", (v) => `${fmt(v.dot * 1.2)} damage`],
      ["Trait effect", "Total", "ticks × DoT × 120%", (v) => `${fmt(v.ticks * v.dot * 1.2)} damage (+${fmt(v.ticks * v.dot * 0.2)})`],
    ],
  });

  define("pyromancer-combustion", {
    inputs: { fire: fireInput },
    scenario: (v) => `Your attacks set an enemy Burning, and a Heat Burst immediately erupts on it for ${fmt(v.fire * 1.75)} Fire damage, without spending your Heat stacks.`,
    steps: [["Keyword: Heat", "Heat Burst damage", "175% × Base Fire damage", (v) => `${fmt(v.fire * 1.75)} Fire damage`]],
    note: "Assumes the trait's Heat Burst uses the standard 175% base Fire damage from the Heat keyword.",
  });

  define("pyromancer-heat-haze", {
    inputs: { spellHits: ["Spell hits with no enemy Nearby", 2, { step: 1 }], fire: fireInput },
    scenario: (v) => `Keeping enemies outside the Nearby radius of 6 units, you land ${fmt(v.spellHits)} Spell hits, each granting 2 Heat.`,
    steps: [
      ["Trait effect", "Heat gained", "min(5, 2 × Spell hits)", (v) => stacks(heat(2 * v.spellHits), "Heat")],
      ...heatRows((v) => heat(2 * v.spellHits)),
    ],
    note: "Nearby is a 6-unit radius. Heat caps at 5 stacks.",
  });

  define("pyromancer-stoke", {
    inputs: { damage: true, resistance: ["Enemy Damage Resistance (%)", 30, { max: 100 }] },
    scenario: (v) => `You set an enemy with ${fmt(v.resistance)}% Damage Resistance Burning. Vulnerability lowers it to ${fmt(Math.max(0, v.resistance - 15))}% until the Burn ends.`,
    steps: [
      ["Keyword: Vulnerability", "Enemy Damage Resistance", "resistance − 15%", (v) => `${fmt(Math.max(0, v.resistance - 15))}%`],
      ["Keyword: Vulnerability", "Your hit damage", "damage × (1 − reduced resistance)", (v) => `${fmt(v.damage * (1 - Math.max(0, v.resistance - 15) / 100))} damage instead of ${fmt(v.damage * (1 - v.resistance / 100))}`],
    ],
    note: "Lasts until the Burn ends instead of 8 seconds. Assumes the −15% is subtracted from the resistance percentage.",
  });

  define("pyromancer-bellows", {
    inputs: { skills: ["Skills used", 3, { step: 1 }], fire: fireInput },
    scenario: (v) => `You use ${fmt(v.skills)} Skills, each granting 1 Heat toward a Heat Burst on your next Spell hit.`,
    steps: [
      ["Trait effect", "Heat gained", "min(5, Skills)", (v) => stacks(heat(v.skills), "Heat")],
      ...heatRows((v) => heat(v.skills)),
    ],
  });

  define("pyromancer-phoenix-flame", {
    inputs: { burning: ["Burning enemies", 2, { step: 1 }], seconds: ["Seconds they burn", 10] },
    scenario: (v) => `${fmt(v.burning)} enemies burn for ${fmt(v.seconds)} seconds, each restoring 10 Focus to you every 5 seconds.`,
    steps: [
      ["Trait effect", "Focus restored", "enemies × ⌊seconds ÷ 5⌋ × 10", (v) => `${fmt(v.burning * Math.floor(v.seconds / 5) * 10)} Focus`],
    ],
    note: "Assumes each Burning enemy restores Focus separately.",
  });

  define("pyromancer-to-ashes-with-them", {
    inputs: { health: ["Enemy remaining Health", 150], burnDps: ["Burn damage per second", 40], fire: fireInput },
    scenario: (v) => `An enemy has ${fmt(v.health)} Health and your Burn deals ${fmt(v.burnDps)} per second. ${v.health <= v.burnDps * 5 ? "The Burn would kill it within 5 seconds, so it is executed now, restoring 25 Focus and unleashing a Heat Burst." : "The Burn would take longer than 5 seconds, so nothing happens yet."}`,
    steps: [
      ["Trait effect", "Burn damage in 5 seconds", "Burn per second × 5", (v) => `${fmt(v.burnDps * 5)} damage – ${v.health <= v.burnDps * 5 ? "executed" : "not executed"}`],
      ["Trait effect", "Focus restored", "25 Focus on execute", (v) => (v.health <= v.burnDps * 5 ? "25 Focus" : "0 Focus")],
      ["Keyword: Heat", "Heat Burst damage", "175% × Base Fire damage", (v) => (v.health <= v.burnDps * 5 ? `${fmt(1.75 * v.fire)} Fire damage` : "0 damage")],
    ],
  });

  define("pyromancer-everburn", {
    inputs: { buildup: ["Burn buildup applied (%)", 100], dot: dotInput },
    scenario: (v) => `You apply ${fmt(v.buildup)}% Burn buildup. Every full 20% grants 1 Brand, boosting Damage Over Time and Affliction Buildup.`,
    steps: [
      ["Trait effect", "Brand gained", "min(5, ⌊buildup ÷ 20%⌋)", (v) => stacks(brand(Math.floor(v.buildup / 20)), "Brand")],
      ...brandRows((v) => brand(Math.floor(v.buildup / 20))),
    ],
    note: "Brand caps at 5 stacks.",
  });

  define("pyromancer-watchfire", {
    inputs: { skills: ["Skills used", 5, { step: 1 }], dot: dotInput },
    scenario: (v) => `You use ${fmt(v.skills)} Skills, each adding 20% to your own Burn buildup. Reaching 100% sets you Burning, which grants Max Brand (5 stacks).`,
    steps: [
      ["Trait effect", "Your Burn buildup", "min(100%, Skills × 20%)", (v) => `${fmt(Math.min(100, v.skills * 20))}%${v.skills * 20 >= 100 ? " – you are Burning" : ""}`],
      ["Trait effect", "Brand gained", "Max Brand (5) once Burning", (v) => stacks(v.skills * 20 >= 100 ? 5 : 0, "Brand")],
      ...brandRows((v) => (v.skills * 20 >= 100 ? 5 : 0)),
    ],
    note: "Assumes you start Burning at 100% buildup.",
  });

  define("pyromancer-hellfire-rite", {
    inputs: { hits: ["Spell hits on non-Burning enemies", 1, { step: 1 }], burningHits: ["Spell hits on Burning enemies", 1, { step: 1 }], fire: fireInput },
    scenario: (v) => `You land ${fmt(v.hits)} Spell hits on fresh targets (1 Heat each) and ${fmt(v.burningHits)} on Burning enemies (3 Heat each).`,
    steps: [
      ["Trait effect", "Heat gained", "min(5, hits + 3 × Burning hits)", (v) => stacks(heat(v.hits + 3 * v.burningHits), "Heat")],
      ...heatRows((v) => heat(v.hits + 3 * v.burningHits)),
    ],
  });

  define("pyromancer-eternal-furnace", {
    inputs: { seconds: ["Seconds in combat without casting", 4], fire: fireInput },
    scenario: (v) => `You fight for ${fmt(v.seconds)} seconds without casting, gaining 1 Heat per second while your own Burn buildup climbs by 10% per second. Casting a Spell clears that buildup.`,
    steps: [
      ["Trait effect", "Heat gained", "min(5, ⌊seconds⌋)", (v) => stacks(heat(Math.floor(v.seconds)), "Heat")],
      ["Trait effect", "Your Burn buildup", "min(100%, ⌊seconds⌋ × 10%)", (v) => `${fmt(Math.min(100, Math.floor(v.seconds) * 10))}%${Math.floor(v.seconds) >= 10 ? " – you are Burning" : ""}`],
      ...heatRows((v) => heat(Math.floor(v.seconds))),
    ],
    note: "Spells remove all your buildup; you reach full buildup after 10 seconds without casting.",
  });

  define("pyromancer-pride-of-the-sun", {
    inputs: { current: ["Heat stacks", 10, { max: 10, step: 1 }], fire: fireInput, cost: ["Spell Focus Cost", 40] },
    scenario: (v) => `Max Heat rises to 10. At ${fmt(v.current)} Heat, each Spell above 5 stacks unleashes a Heat Burst while spending just 1 stack.`,
    steps: [
      ["Trait effect", "Heat Bursts before dropping to 5", "max(0, Heat − 5)", (v) => `${fmt(Math.max(0, v.current - 5))} Heat Bursts`],
      ["Trait effect", "Damage per Heat Burst", "175% × Base Fire damage", (v) => `${fmt(1.75 * v.fire)} Fire damage`],
      ["Trait effect", "Fire damage / Focus Cost at current Heat", "+4% / +2% per stack", (v) => `+${fmt(4 * v.current)}% Fire damage, Spell costs ${fmt(v.cost * (1 + 0.02 * v.current))} Focus`],
    ],
    note: "Assumes the per-stack Heat bonuses continue past 5 stacks.",
  });

  define("pyromancer-cinder-trail", {
    inputs: { fire: fireInput, seconds: ["Seconds an enemy stands in the trail", 4] },
    scenario: (v) => `At 5 Brand, your Burning enemies leave fire trails. An enemy standing in one for ${fmt(v.seconds)} seconds takes ${fmt(v.fire * 0.25)} Fire damage per second.`,
    steps: [
      ["Trait effect", "Damage per second", "25% × Base Fire damage", (v) => `${fmt(v.fire * 0.25)} Fire damage`],
      ["Trait effect", "Total", "⌊seconds⌋ × 25% × Base Fire damage", (v) => `${fmt(Math.floor(v.seconds) * v.fire * 0.25)} Fire damage`],
    ],
  });

  define("pyromancer-azurefire", {
    inputs: { burn: ["Burn damage per tick", 20], fireHit: ["Fire hit damage", 100] },
    scenario: (v) => `At Max Brand your Burn turns blue, dealing ${fmt(v.burn * 2)} per tick instead of ${fmt(v.burn)}. If you are Burning yourself, your ${fmt(v.fireHit)} Fire hits also deal 20% more.`,
    steps: [
      ["Trait effect", "Blue Burn per tick", "Burn × 200%", (v) => `${fmt(v.burn * 2)} damage`],
      ["Trait effect", "Fire hit while you are Burning", "Fire damage × 120%", (v) => `${fmt(v.fireHit * 1.2)} Fire damage`],
    ],
    note: "Max Brand's own +50% Damage Over Time is not included here.",
  });
}
