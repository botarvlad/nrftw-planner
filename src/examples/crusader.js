import { fmt } from "./registry.js";

export default function register(define) {
  const count = (n, name) => `${fmt(n)} ${name} ${n === 1 ? "stack" : "stacks"}`;
  const struck = (seconds, label) => [
    ["Keyword: Struck Earth", `${label} damage per second`, "75% × Base hit damage", (v) => `${fmt(0.75 * v.damage)} Lightning damage per second`],
    ["Keyword: Struck Earth", `${label} total if an enemy stays inside`, "75% × Base hit damage × duration", (v) => `${fmt(0.75 * v.damage * seconds(v))} Lightning damage over ${fmt(seconds(v))} seconds (Damage Over Time)`],
  ];
  const arc = (gain, formula) => [
    ["Trait effect", "Arc Charges available", `min(5, ${formula})`, (v) => count(Math.min(5, gain(v)), "Arc Charge")],
    ["Keyword: Arc Charge", "Next Attack hit after a pickup", "Base hit damage × (1 + Critical Damage bonus)", (v) => `${fmt(v.damage * (1 + v.critDamage / 100))} damage Critical Hit`],
    ["Keyword: Arc Charge", "If every Charge is picked up", "Charges × Critical Hit", (v) => `${fmt(Math.min(5, gain(v)))} Critical Hits (${fmt(Math.min(5, gain(v)) * v.damage * (1 + v.critDamage / 100))} damage total)`],
  ];
  const arcInputs = { damage: true, critDamage: ["Critical Damage bonus (%)", 50] };

  define("crusader-circuit-breaker", {
    inputs: { interrupts: ["Interrupts", 1, { step: 1 }], staggers: ["Staggers", 1, { step: 1 }], damage: true, shock: ["Base Shock buildup per hit", 20] },
    scenario: (v) => `You Interrupt ${fmt(v.interrupts)} enemy(s) (1 Stormstrike each) and Stagger ${fmt(v.staggers)} (2 each). Each stack empowers one following hit with Lightning Infusion, +20% damage and +75% Shock buildup.`,
    steps: [
      ["Trait effect", "Stormstrike gained", "min(3, Interrupts + 2 × Staggers)", (v) => count(Math.min(3, v.interrupts + 2 * v.staggers), "Stormstrike")],
      ["Keyword: Stormstrike", "Empowered hit damage", "Base hit damage × 1.2", (v) => `${fmt(v.damage * 1.2)} damage (Lightning Infusion)`],
      ["Keyword: Stormstrike", "Empowered Shock buildup", "Shock buildup × 1.75", (v) => `${fmt(v.shock * 1.75)} Shock buildup`],
      ["Keyword: Stormstrike", "Extra damage across all stacks", "stacks × 20% × Base hit damage", (v) => `${fmt(Math.min(3, v.interrupts + 2 * v.staggers) * 0.2 * v.damage)} extra damage`],
    ],
    note: "Stormstrike caps at 3; each stack is assumed to be consumed by one hit. Base Shock buildup is an assumed value.",
  });

  define("crusader-break-their-will", {
    inputs: { enemyHit: ["Enemy hit damage", 200] },
    scenario: (v) => `You Stagger or Knock Down an enemy and it becomes Weak for 10 seconds: its ${fmt(v.enemyHit)}-damage swings now deal ${fmt(v.enemyHit * 0.85)}.`,
    steps: [["Keyword: Weak", "Enemy hit damage (10 s)", "enemy damage × (1 − 15%)", (v) => `${fmt(v.enemyHit * 0.85)} damage (−${fmt(v.enemyHit * 0.15)})`]],
  });

  define("crusader-penitent-s-breath", {
    inputs: { maxStamina: true, current: ["Current Stamina", 40], staggers: ["Staggers", 1, { step: 1 }] },
    scenario: (v) => `At ${fmt(v.current)} Stamina you Stagger ${fmt(v.staggers)} enemy(s), restoring ${fmt(v.maxStamina * 0.5)} Stamina each; the total may exceed your Max Stamina of ${fmt(v.maxStamina)}.`,
    steps: [
      ["Trait effect", "Stamina restored", "Staggers × 50% × Max Stamina", (v) => `${fmt(v.staggers * 0.5 * v.maxStamina)} Stamina`],
      ["Trait effect", "Stamina afterward", "current + restored (no cap)", (v) => `${fmt(v.current + v.staggers * 0.5 * v.maxStamina)} Stamina`],
    ],
  });

  define("crusader-divine-conduit", {
    inputs: { hits: ["Spell hits", 3, { step: 1 }], ...arcInputs },
    scenario: (v) => `Your Spells hit ${fmt(v.hits)} times, dropping 1 Arc Charge near the target each time. Walking over a Charge makes your next Attack hit a Critical Hit.`,
    steps: arc((v) => v.hits, "Spell hits"),
    note: "Max 5 Arc Charges. Critical Damage bonus is an assumed value.",
  });

  define("crusader-storm-infusion", {
    inputs: {},
    scenario: "You gain Lightning Infusion: your weapon hits now carry Lightning, so they build up Shock on enemies — handy for triggering Shock-based traits such as Consecrated Ground.",
    steps: [],
    note: "The trait states no numbers; damage depends on the Lightning Infusion rules.",
  });

  define("crusader-martyr-s-answer", {
    inputs: { hits: ["Hits taken or blocked", 3, { step: 1 }] },
    scenario: (v) => `You take or block ${fmt(v.hits)} hits. Each qualifying hit restores 1 to 25 Focus based on its damage.`,
    steps: [["Trait effect", "Total Focus restored before the Focus cap", "hits × 1 to hits × 25", (v) => `${fmt(v.hits)} to ${fmt(v.hits * 25)} Focus`]],
    note: "The description doesn't give the damage-to-Focus formula, so this shows the possible range, not an exact result.",
  });

  define("crusader-judgement", {
    inputs: { damage: true, resistance: ["Enemy Damage Resistance (%)", 20, { max: 100 }] },
    scenario: (v) => `You Stagger an enemy with ${fmt(v.resistance)}% Damage Resistance, applying Vulnerability for 8 seconds. Its resistance drops to ${fmt(v.resistance - 15)}%, so your ${fmt(v.damage)}-damage hits land harder.`,
    steps: [
      ["Keyword: Vulnerability", "Your hit against it (8 s)", "damage × (1 − (Resistance − 15%))", (v) => `${fmt(v.damage * (1 - (v.resistance - 15) / 100))} damage (was ${fmt(v.damage * (1 - v.resistance / 100))})`],
    ],
    note: "The −15% is assumed to subtract percentage points from the enemy's resistance.",
  });

  define("crusader-consecrated-ground", {
    inputs: { damage: true, shocks: ["Shocks applied", 1, { step: 1 }] },
    scenario: (v) => `You Shock an enemy ${fmt(v.shocks)} time(s). Each creates Struck Earth beneath it for 3 seconds; creating another extends the active one, so the field lasts ${fmt(3 * v.shocks)} seconds.`,
    steps: struck((v) => 3 * v.shocks, "Struck Earth"),
    note: "Extensions are assumed to add the full 3 seconds each.",
  });

  define("crusader-divine-endurance", {
    inputs: { maxStamina: true, weight: ["Equipment Weight", 60] },
    scenario: (v) => `Carrying ${fmt(v.weight)} Equipment Weight grants ${fmt(Math.floor(v.weight / 3))} extra Max Stamina, raising it from ${fmt(v.maxStamina)} to ${fmt(v.maxStamina + Math.floor(v.weight / 3))}.`,
    steps: [
      ["Trait effect", "Bonus Max Stamina", "⌊Weight ÷ 3⌋", (v) => `+${fmt(Math.floor(v.weight / 3))} Max Stamina`],
      ["Trait effect", "New Max Stamina", "Max Stamina + bonus", (v) => `${fmt(v.maxStamina + Math.floor(v.weight / 3))} Stamina`],
    ],
    note: "Only complete 3-Weight steps count.",
  });

  define("crusader-hallowed-ground", {
    inputs: { damage: true },
    scenario: (v) => `You Stagger an enemy and Struck Earth forms for 6 seconds, zapping anything inside for ${fmt(0.75 * v.damage)} Lightning damage every second.`,
    steps: struck(() => 6, "Struck Earth"),
  });

  define("crusader-purge-the-wicked", {
    inputs: { damage: true, poise: ["Enemy Poise Damage taken (%)", 80, { max: 100 }] },
    scenario: (v) => `An enemy is at ${fmt(v.poise)}% Poise Damage. ${v.poise >= 75 ? "Your next hit Staggers it outright" : "It needs 75% before your hits Stagger it"}, and each Stagger creates Struck Earth for 2 seconds.`,
    steps: [
      ["Trait effect", "Does the next hit Stagger?", "Poise Damage ≥ 75%", (v) => (v.poise >= 75 ? "Yes — Stagger" : `No — ${fmt(75 - v.poise)}% more Poise Damage needed`)],
      ...struck(() => 2, "Struck Earth"),
    ],
  });

  define("crusader-herald-of-the-storm", {
    inputs: { staggers: ["Staggers", 1, { step: 1 }], ...arcInputs },
    scenario: (v) => `You Stagger ${fmt(v.staggers)} enemy(s), spawning 3 Arc Charges around each. Picking them up turns your next Attack hits into Critical Hits.`,
    steps: arc((v) => 3 * v.staggers, "3 × Staggers"),
    note: "Max 5 Arc Charges. Critical Damage bonus is an assumed value.",
  });

  define("crusader-storm-forged-harness", {
    inputs: { matched: ["Same material in every armor slot (1 = yes, 0 = no)", 1, { max: 1, step: 1 }], interrupts: ["Interrupts", 2, { step: 1 }], damage: true },
    scenario: (v) => `${v.matched ? "Wearing a matching armor set" : "Wearing mixed armor"}, you Interrupt ${fmt(v.interrupts)} enemy(s). ${v.matched ? `Each creates Struck Earth for 2 seconds (${fmt(2 * v.interrupts)} seconds total with extensions).` : "Nothing happens until every slot matches."}`,
    steps: struck((v) => (v.matched ? 2 * v.interrupts : 0), "Struck Earth"),
    note: "Extensions are assumed to add the full 2 seconds each.",
  });

  define("crusader-battle-hymn", {
    inputs: { duration: ["Struck Earth base duration (s)", 3], cost: ["Ally's next Spell Focus cost", 40], seconds: ["Seconds an ally stays inside", 20] },
    scenario: (v) => `A ${fmt(v.duration)}-second Struck Earth now lasts ${fmt(v.duration + 2)} seconds. Allies standing in it gain Clarity at most once every 10 seconds, making their next ${fmt(v.cost)}-Focus Spell cost ${fmt(v.cost * 0.75)}.`,
    steps: [
      ["Trait effect", "Struck Earth duration", "base + 2 s", (v) => `${fmt(v.duration + 2)} seconds`],
      ["Trait effect", "Clarity grants per ally", "1 + ⌊time inside ÷ 10⌋ (limited by field time)", (v) => `${fmt(1 + Math.floor(Math.min(v.seconds, v.duration + 2) / 10))} Clarity grants`],
      ["Keyword: Clarity", "Next Spell cost", "cost × (1 − 25%)", (v) => `${fmt(v.cost * 0.75)} Focus (saves ${fmt(v.cost * 0.25)})`],
    ],
    note: "Time inside is limited by the field's duration unless it is extended.",
  });

  define("crusader-smiting-ground", {
    inputs: { damage: true, duration: ["Struck Earth base duration (s)", 6] },
    scenario: (v) => `A Struck Earth that normally lasts ${fmt(v.duration)} seconds now lasts ${fmt(v.duration / 2)}, but covers more ground and hits for 150% Lightning damage every second instead of 75%.`,
    steps: [
      ["Trait effect", "Damage per second", "150% × Base hit damage", (v) => `${fmt(1.5 * v.damage)} Lightning damage per second`],
      ["Trait effect", "Duration", "base ÷ 2", (v) => `${fmt(v.duration / 2)} seconds`],
      ["Trait effect", "Total vs normal Struck Earth", "150% × ½ duration vs 75% × duration", (v) => `${fmt(1.5 * v.damage * v.duration / 2)} vs ${fmt(0.75 * v.damage * v.duration)} Lightning damage (same total, faster)`],
    ],
  });

  define("crusader-living-lightning", {
    inputs: { pickups: ["Arc Charges picked up", 3, { step: 1 }], damage: ["Base Lightning hit damage", 100], seconds: ["Seconds observed", 12] },
    scenario: (v) => `You pick up ${fmt(v.pickups)} Arc Charges, gaining ${count(Math.min(5, v.pickups), "Living Lightning")}. Your Lightning damage rises, and every 4 seconds each stack zaps Nearby enemies within 6 units.`,
    steps: [
      ["Trait effect", "Living Lightning stacks", "min(5, pickups)", (v) => count(Math.min(5, v.pickups), "Living Lightning")],
      ["Trait effect", "Your Lightning hit", "damage × (1 + 5% × stacks)", (v) => `${fmt(v.damage * (1 + 0.05 * Math.min(5, v.pickups)))} Lightning damage`],
      ["Keyword: Nearby", "Pulse every 4 s to each Nearby enemy", "stacks × 45% × damage", (v) => `${fmt(Math.min(5, v.pickups) * 0.45 * v.damage)} Lightning damage`],
      ["Keyword: Nearby", "Over the observed time", "⌊seconds ÷ 4⌋ × pulse", (v) => `${fmt(Math.floor(v.seconds / 4) * Math.min(5, v.pickups) * 0.45 * v.damage)} Lightning damage per enemy`],
    ],
    note: "Max 5 stacks; each Arc Charge pickup also makes your next Attack hit a Critical Hit. Whether the +5% applies to the pulses is not modelled.",
  });
}
