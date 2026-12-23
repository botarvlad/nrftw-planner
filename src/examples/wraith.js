import { fmt } from "./registry.js";

export default function register(define) {
  const stacks = (n, name) => `${fmt(n)} ${name} ${n === 1 ? "stack" : "stacks"}`;
  const mirageRows = (count) => [
    ["Keyword: Mirage", "Blinks available (4 stacks each)", "⌊stacks ÷ 4⌋", (v) => `${fmt(Math.floor(count(v) / 4))} ${Math.floor(count(v) / 4) === 1 ? "Blink" : "Blinks"}`],
    ["Keyword: Mirage", "Blink path damage", "Blinks × 50% Physical damage", (v) => `${fmt(Math.floor(count(v) / 4) * v.damage * 0.5)} Physical damage`],
  ];
  const afterRow = (label, times) => ["Keyword: Afterimage", label, "hit × 25% (on-hit effects trigger again)",
    (v) => `${fmt(times(v) * v.damage * 0.25)} extra damage`];

  const rhythm = (v) => Math.min(8, v.hits + Math.floor(v.hits / 3));
  define("wraith-spectral-rhythm", {
    inputs: { hits: ["Attack hits (in full 3-hit chains)", 3, { step: 1 }], damage: true },
    scenario: (v) => `You land ${fmt(v.hits)} Attack hits; each grants 1 Mirage and every 3rd hit of a chain grants 2. At 4 Mirage your Dodge becomes a damaging Blink.`,
    steps: [
      ["Trait effect", "Mirage gained", "min(8, hits + ⌊hits ÷ 3⌋)", (v) => stacks(rhythm(v), "Mirage")],
      ...mirageRows(rhythm),
    ],
  });

  define("wraith-dread-step", {
    inputs: { enemyHit: ["Attacker's hit damage", 100] },
    scenario: (v) => `You Perfect Dodge an attacker, making it Weak for 10 seconds: its ${fmt(v.enemyHit)}-damage attacks now deal ${fmt(v.enemyHit * 0.85)}.`,
    steps: [["Keyword: Weak", "Attacker's hit while Weak", "hit × (1 − 15%)", (v) => `${fmt(v.enemyHit * 0.85)} damage for 10 seconds`]],
  });

  define("wraith-light-touch", {
    inputs: { weight: ["Equipped Weight", 50], crit: ["Base Critical Chance (%)", 10] },
    scenario: (v) => `At ${fmt(v.weight)} Weight ${v.weight < 65 ? "(below 65)" : "(not below 65, so no bonus)"} your Critical Chance goes from ${fmt(v.crit)}% to ${fmt(v.weight < 65 ? v.crit + 20 : v.crit)}%.`,
    steps: [["Trait effect", "Critical Chance", "Weight < 65 ? base + 20% : base", (v) => `${fmt(v.weight < 65 ? v.crit + 20 : v.crit)}%`]],
    note: "The stray \"8\" in the description is ignored; the 20% is modeled as added percentage points.",
  });

  define("wraith-unburdened", {
    inputs: { maxHealth: true, health: ["Current Health", 950], damage: true },
    scenario: (v) => `At ${fmt(v.health)} of ${fmt(v.maxHealth)} Health ${v.health > v.maxHealth * 0.9 ? "(above 90%)" : "(not above 90%, so no bonus)"}, your ${fmt(v.damage)}-damage hit deals ${fmt(v.health > v.maxHealth * 0.9 ? v.damage * 1.1 : v.damage)}.`,
    steps: [
      ["Trait effect", "Health threshold", "90% × Max Health", (v) => `above ${fmt(v.maxHealth * 0.9)} Health`],
      ["Trait effect", "Hit damage", "Health > 90% ? hit × 1.1 : hit", (v) => `${fmt(v.health > v.maxHealth * 0.9 ? v.damage * 1.1 : v.damage)} damage`],
    ],
  });

  const tithe = (v) => Math.min(8, Math.floor(v.spent / 25) * 2);
  define("wraith-spirit-tithe", {
    inputs: { spent: ["Focus spent", 100], damage: true },
    scenario: (v) => `You spend ${fmt(v.spent)} Focus; every 25 grants 2 Mirage, charging up Blinks.`,
    steps: [
      ["Trait effect", "Mirage gained", "min(8, ⌊Focus spent ÷ 25⌋ × 2)", (v) => stacks(tithe(v), "Mirage")],
      ...mirageRows(tithe),
    ],
  });

  define("wraith-shade-riposte", {
    inputs: { parries: ["Parries", 1, { step: 1 }], damage: true },
    scenario: (v) => `You Parry ${fmt(v.parries)} time${v.parries === 1 ? "" : "s"}, gaining ${fmt(v.parries * 3)} Afterimage, so your next ${fmt(v.parries * 3)} hits each strike again for 25% damage.`,
    steps: [
      ["Trait effect", "Afterimage gained", "Parries × 3", (v) => stacks(v.parries * 3, "Afterimage")],
      afterRow("Echo damage over those hits", (v) => v.parries * 3),
    ],
    note: "Assumes each Afterimage stack is consumed by one hit.",
  });

  define("wraith-ghost-tempo", {
    inputs: { hits: ["Attack hits", 8, { step: 1 }], damage: true },
    scenario: (v) => `You land ${fmt(v.hits)} Attack hits; every 4th grants an Afterimage, making a following hit echo for 25% damage.`,
    steps: [
      ["Trait effect", "Afterimage gained", "⌊hits ÷ 4⌋", (v) => stacks(Math.floor(v.hits / 4), "Afterimage")],
      afterRow("Echo damage", (v) => Math.floor(v.hits / 4)),
    ],
  });

  const riposte = (v) => Math.min(8, v.parries * 8);
  define("wraith-vanishing-riposte", {
    inputs: { parries: ["Parries", 1, { step: 1 }], damage: true },
    scenario: (v) => `You Parry ${fmt(v.parries)} time${v.parries === 1 ? "" : "s"} (projectiles are deflected too), gaining 8 Mirage each — enough for two Blinks.`,
    steps: [
      ["Trait effect", "Mirage gained", "min(8, Parries × 8)", (v) => stacks(riposte(v), "Mirage")],
      ...mirageRows(riposte),
    ],
  });

  define("wraith-shade-rite", {
    inputs: { cost: ["Spell Focus Cost", 100], damage: true },
    scenario: (v) => `You cast a ${fmt(v.cost)}-Focus Spell. ${v.cost >= 100 ? "Since it costs 100 or more, you gain Afterimage for 6 seconds, so your next hit strikes again." : "It costs less than 100, so no Afterimage."}`,
    steps: [
      ["Trait effect", "Afterimage granted", "Focus Cost ≥ 100 ? 6 seconds : none", (v) => (v.cost >= 100 ? "Afterimage for 6 seconds" : "0 seconds (no Afterimage)")],
      afterRow("Echo on your next hit", (v) => (v.cost >= 100 ? 1 : 0)),
    ],
    note: "\"IOO\" in the source text is read as 100.",
  });

  define("wraith-spirit-veil", {
    inputs: { spent: ["Focus spent", 100], damage: true, focusGain: ["Focus gained per hit", 10] },
    scenario: (v) => `You spend ${fmt(v.spent)} Focus, triggering Afterimage ${fmt(Math.floor(v.spent / 50))} time(s) for 3 seconds each. If you then get hit, your Focus Gain drops by 25% for 5 seconds.`,
    steps: [
      ["Trait effect", "Afterimage triggers", "⌊Focus spent ÷ 50⌋ × 3 seconds", (v) => `${fmt(Math.floor(v.spent / 50))} × 3 seconds of Afterimage`],
      afterRow("Echo damage (one hit per trigger)", (v) => Math.floor(v.spent / 50)),
      ["Trait effect", "Focus per hit after being hit", "Focus Gain × 0.75 for 5 seconds", (v) => `${fmt(v.focusGain * 0.75)} Focus per hit`],
    ],
  });

  define("wraith-vanishing-act", {
    inputs: { damage: true, fight: ["Fight length (seconds), casting whenever possible", 20] },
    scenario: (v) => `You cast a Skill and instantly gain 8 Mirage (two Blinks' worth), then can't gain Mirage for 8 seconds. Over a ${fmt(v.fight)}-second fight that is up to ${fmt(Math.ceil(v.fight / 8))} bursts.`,
    steps: [
      ["Trait effect", "Mirage per cast", "8 (then 8-second lockout)", () => stacks(8, "Mirage")],
      ...mirageRows(() => 8),
      ["Trait effect", "Mirage bursts in the fight", "⌈fight ÷ 8⌉", (v) => `${fmt(Math.ceil(v.fight / 8))} bursts (${fmt(Math.ceil(v.fight / 8) * 8)} Mirage)`],
    ],
    note: "The lockout blocks all Mirage gain, including from other traits.",
  });

  const dance = (v) => Math.min(8, v.dodges * 4);
  define("wraith-ghost-dance", {
    inputs: { dodges: ["Perfect Dodges", 1, { step: 1 }], damage: true },
    scenario: (v) => `You Perfect Dodge ${fmt(v.dodges)} time${v.dodges === 1 ? "" : "s"}, gaining 4 Mirage each and Afterimage for 3 seconds, so your counter-hit echoes.`,
    steps: [
      ["Trait effect", "Mirage gained", "min(8, Perfect Dodges × 4)", (v) => stacks(dance(v), "Mirage")],
      ...mirageRows(dance),
      afterRow("Echo on your counter-hit", () => 1),
    ],
  });

  define("wraith-smoke-image", {
    inputs: { mirage: ["Current Mirage", 8, { max: 8, step: 1 }], damage: true },
    scenario: (v) => `With ${fmt(v.mirage)} Mirage you Dodge. ${v.mirage >= 8 ? "That triggers a Blink (spending 4), and within 2 seconds you can follow with a free Blink." : "Mirage only activates at 8 stacks now, so this is a normal Dodge."}`,
    steps: [
      ["Trait effect", "Blinks performed", "Mirage = 8 ? 1 + 1 free : 0", (v) => `${v.mirage >= 8 ? 2 : 0} Blinks`],
      ["Trait effect", "Blink path damage", "Blinks × 50% Physical damage", (v) => `${fmt((v.mirage >= 8 ? 2 : 0) * v.damage * 0.5)} Physical damage`],
      ["Trait effect", "Mirage left", "8 − 4", (v) => stacks(v.mirage >= 8 ? 4 : v.mirage, "Mirage")],
    ],
    note: "Assumes the free Blink costs no Mirage and deals the normal 50% path damage.",
  });

  define("wraith-echoing-steps", {
    inputs: { blinks: ["Blinks", 2, { step: 1 }], damage: true },
    scenario: (v) => `You Blink ${fmt(v.blinks)} times, each granting Afterimage for 3 seconds so the next hit after each Blink echoes.`,
    steps: [
      ["Trait effect", "Afterimage windows", "Blinks × 3 seconds", (v) => `${fmt(v.blinks)} × 3 seconds of Afterimage`],
      afterRow("Echo damage (one hit after each Blink)", (v) => v.blinks),
    ],
  });

  define("wraith-phantom-guard", {
    inputs: { mirage: ["Current Mirage", 4, { max: 8, step: 1 }], incoming: ["Incoming hit damage", 200] },
    scenario: (v) => `With ${fmt(v.mirage)} Mirage you get hit. ${v.mirage >= 4 ? "All Mirage is spent, you Blink behind the attacker and the hit deals 20% less damage." : "You need 4 or more Mirage, so the hit lands normally."}`,
    steps: [
      ["Trait effect", "Damage taken", "Mirage ≥ 4 ? hit × 0.8 : hit", (v) => `${fmt(v.mirage >= 4 ? v.incoming * 0.8 : v.incoming)} damage`],
      ["Trait effect", "Mirage left", "Mirage ≥ 4 ? 0 : unchanged", (v) => stacks(v.mirage >= 4 ? 0 : v.mirage, "Mirage")],
    ],
  });

  define("wraith-ember-wake", {
    inputs: { blinks: ["Blinks", 2, { step: 1 }], enemies: ["Enemies within 3 units of the start", 2, { step: 1 }], damage: ["Fire damage (100% base)", 100] },
    scenario: (v) => `You Blink ${fmt(v.blinks)} times out of a crowd of ${fmt(v.enemies)} enemies; each Blink leaves a fire burst at the starting point.`,
    steps: [
      ["Trait effect", "Fire burst per enemy", "100% Fire damage", (v) => `${fmt(v.damage)} Fire damage`],
      ["Trait effect", "Total burst damage", "Blinks × enemies × 100%", (v) => `${fmt(v.blinks * v.enemies * v.damage)} Fire damage`],
    ],
  });
}
