import { fmt } from "./registry.js";

export default function register(define) {
  const count = (n, name) => `${fmt(n)} ${name} ${n === 1 ? "stack" : "stacks"}`;
  const bombInput = { bomb: ["Base Bomb damage", 100] };
  const bombSteps = (bombs, formula) => [
    ["Trait effect", "Pocket Bombs attached", formula, (v) => `${fmt(bombs(v))} Pocket Bombs`],
    ["Keyword: Pocket Bomb", "Each explosion", "75% × Base Bomb damage", (v) => `${fmt(0.75 * v.bomb)} damage to enemies around it`],
    ["Keyword: Pocket Bomb", "All attached bombs (one at a time)", "bombs × 75% × Base Bomb damage", (v) => `${fmt(bombs(v) * 0.75 * v.bomb)} damage`],
  ];
  const savorBonus = (n) => Math.floor(n / 5) * 15;
  const savorSteps = (gain, formula) => {
    const total = (v) => Math.min(10, v.start + gain(v));
    return [
      ["Trait effect", "Savor after the gains", `min(10, starting stacks + ${formula})`, (v) => count(total(v), "Savor")],
      ["Keyword: Savor", "Eat Food at max stacks (10)", "+15% Crit Chance and Crit Damage per 5 stacks",
        (v) => (total(v) >= 10 ? `+${fmt(savorBonus(10))}% Critical Chance and +${fmt(savorBonus(10))}% Critical Damage` : `${fmt(10 - total(v))} more stacks needed to activate`)],
      ["Keyword: Savor", "Active duration", "stacks × 3 seconds", (v) => (total(v) >= 10 ? "up to 30 seconds (each stack lasts 3 seconds)" : "not active yet")],
    ];
  };
  const savorInputs = { start: ["Starting Savor stacks", 0, { max: 10, step: 1 }] };
  const savorNote = "Savor caps at 10; stacks are assumed to expire one at a time, 3 seconds each, once activated.";
  const withdrawal = ["Keyword: Withdrawal", "Incoming hit for 10 s (no Savor gain)", "incoming × (1 − (Resistance − 25%))",
    (v) => `${fmt(v.incoming * (1 - (v.resistance - 25) / 100))} damage (was ${fmt(v.incoming * (1 - v.resistance / 100))})`];
  const withdrawalInputs = { incoming: ["Incoming hit damage", 200], resistance: ["Current Damage Resistance (%)", 20, { max: 100 }] };
  const chance = (p, n) => `${fmt((1 - Math.pow(1 - p, n)) * 100)}%`;

  define("cutthroat-parting-gift", {
    inputs: { hits: ["Attack and Spell hits", 8, { step: 1 }], ...bombInput },
    scenario: (v) => `You land ${fmt(v.hits)} Attack or Spell hits. Each has a 25% chance to stick a Pocket Bomb on the target, so you expect about ${fmt(v.hits * 0.25)} bombs.`,
    steps: bombSteps((v) => v.hits * 0.25, "hits × 25% (expected)"),
    note: "Bomb counts are averages; actual procs vary.",
  });

  define("cutthroat-cherry-on-top", {
    inputs: { maxHealth: true },
    scenario: (v) => `You eat Food mid-fight and gain a Barrier of ${fmt(v.maxHealth * 0.15)}. Eating again while it is still up doesn't add a second Barrier.`,
    steps: [["Trait effect", "Barrier from Food", "15% × Max Health", (v) => `${fmt(v.maxHealth * 0.15)} Barrier`]],
    note: "This Barrier does not stack with itself.",
  });

  define("cutthroat-dead-man-s-drop", {
    inputs: { dodges: ["Perfect Dodges", 2, { step: 1 }], ...bombInput },
    scenario: (v) => `You Perfect Dodge ${fmt(v.dodges)} attacks, sticking 1 Pocket Bomb on the attacker each time.`,
    steps: bombSteps((v) => v.dodges, "Perfect Dodges × 1"),
  });

  define("cutthroat-liquid-courage", {
    inputs: { hits: ["Attack hits", 5, { step: 1 }], twoHanded: ["Two-handed weapon (1 = yes, 0 = no)", 0, { max: 1, step: 1 }], ...savorInputs },
    scenario: (v) => `You land ${fmt(v.hits)} Attack hits with a ${v.twoHanded ? "two-handed" : "one-handed"} weapon, gaining ${v.twoHanded ? 2 : 1} Savor per hit. At 10 Savor, eating Food activates it.`,
    steps: savorSteps((v) => v.hits * (v.twoHanded ? 2 : 1), "hits × (2 if two-handed, else 1)"),
    note: savorNote,
  });

  define("cutthroat-powder-keg", {
    inputs: { bombHits: ["Bomb hits", 2, { step: 1 }], aimed: ["Aimed Action hits", 2, { step: 1 }], ...bombInput },
    scenario: (v) => `Your thrown Bombs hit ${fmt(v.bombHits)} times and Aimed Actions hit ${fmt(v.aimed)} times; each hit attaches a Pocket Bomb.`,
    steps: bombSteps((v) => v.bombHits + v.aimed, "Bomb hits + Aimed Action hits"),
  });

  define("cutthroat-sleight-of-hand", {
    inputs: { used: ["Consumables used", 8, { step: 1 }] },
    scenario: (v) => `You use ${fmt(v.used)} consumables; each has a 25% chance not to be spent, so on average ${fmt(v.used * 0.25)} are saved.`,
    steps: [
      ["Trait effect", "Expected consumables saved", "uses × 25%", (v) => `${fmt(v.used * 0.25)} consumables`],
      ["Trait effect", "Expected uses from a stack", "stack ÷ (1 − 25%)", (v) => `${fmt(v.used / 0.75)} uses from ${fmt(v.used)} items`],
    ],
    note: "Averages; actual results vary.",
  });

  define("cutthroat-breaking-bread", {
    inputs: { food: ["Food consumed", 1, { step: 1 }], bombs: ["Bombs used", 2, { step: 1 }], ...savorInputs },
    scenario: (v) => `You throw ${fmt(v.bombs)} Bombs (3 Savor each) and eat Food ${fmt(v.food)} time(s) (5 Savor each).`,
    steps: savorSteps((v) => 5 * v.food + 3 * v.bombs, "5 × Food + 3 × Bombs"),
    note: `${savorNote} The Food that grants Savor may also be the Food that activates it once at 10.`,
  });

  define("cutthroat-on-the-house", {
    inputs: { spells: ["Spells cast", 10, { step: 1 }], cost: ["Focus cost per Spell", 30] },
    scenario: (v) => `You cast ${fmt(v.spells)} Spells costing ${fmt(v.cost)} Focus each. Each has a 20% chance to refund its cost, saving about ${fmt(v.spells * 0.2 * v.cost)} Focus.`,
    steps: [
      ["Trait effect", "Expected refunds", "Spells × 20%", (v) => `${fmt(v.spells * 0.2)} refunds`],
      ["Trait effect", "Expected Focus saved", "Spells × 20% × cost", (v) => `${fmt(v.spells * 0.2 * v.cost)} Focus`],
    ],
    note: "Averages; actual results vary.",
  });

  define("cutthroat-light-the-fuse", {
    inputs: { parries: ["Parries", 1, { step: 1 }], ...bombInput },
    scenario: (v) => `You Parry ${fmt(v.parries)} attack(s), sticking 3 Pocket Bombs on the attacker each time.`,
    steps: bombSteps((v) => 3 * v.parries, "3 × Parries"),
  });

  define("cutthroat-fool-s-fortune", {
    inputs: { hits: ["Attack hits", 10, { step: 1 }], twoHanded: ["Two-handed weapon (1 = yes, 0 = no)", 0, { max: 1, step: 1 }], maxHealth: true, ...bombInput },
    scenario: (v) => `You land ${fmt(v.hits)} Attack hits with a ${v.twoHanded ? "two-handed" : "one-handed"} weapon; each has a ${v.twoHanded ? 40 : 20}% chance to roll one random effect: 2 Pocket Bombs, 5 Savor, a Barrier, or a Pocket Bomb on yourself.`,
    steps: [
      ["Trait effect", "Expected random effects", "hits × (20% or 40% two-handed)", (v) => `${fmt(v.hits * (v.twoHanded ? 0.4 : 0.2))} effects`],
      ["Keyword: Pocket Bomb", "Outcome: 2 Pocket Bombs on the target", "2 × 75% × Base Bomb damage", (v) => `${fmt(1.5 * v.bomb)} damage`],
      ["Keyword: Savor", "Outcome: 5 Savor", "5 stacks (10 needed to activate)", () => "5 Savor stacks (+15% Crit Chance/Damage per 5 stacks once active)"],
      ["Trait effect", "Outcome: Barrier", "15% × Max Health", (v) => `${fmt(0.15 * v.maxHealth)} Barrier`],
      ["Trait effect", "Outcome: Pocket Bomb on you", "15% × Max Health", (v) => `${fmt(0.15 * v.maxHealth)} damage to you`],
    ],
    note: "The description doesn't give the probability of each individual outcome.",
  });

  define("cutthroat-devil-s-brew", {
    inputs: { ...savorInputs, ...withdrawalInputs },
    scenario: (v) => `You cast a Spell and gain 10 Savor, reaching ${count(Math.min(10, v.start + 10), "Savor")} — enough to activate with Food. But you also suffer Withdrawal for 10 seconds: no more Savor and lower Damage Resistance.`,
    steps: [...savorSteps(() => 10, "10"), withdrawal],
    note: `${savorNote} Withdrawal's −25% is assumed to subtract percentage points; further Spells during Withdrawal grant no Savor.`,
  });

  define("cutthroat-iron-stomach", {
    inputs: { blocks: ["Blocks", 3, { step: 1 }], active: ["Active Savor stacks", 10, { max: 10, step: 1 }], heal: ["Healing received", 200], incoming: ["Incoming hit damage", 200], resistance: ["Current Damage Resistance (%)", 10, { max: 90 }] },
    scenario: (v) => `Blocking ${fmt(v.blocks)} attacks gives ${fmt(2 * v.blocks)} Savor (max 10). With ${count(v.active, "Savor")} active, you get ${fmt(Math.floor(v.active / 5))} bonus tier(s): +${fmt(Math.floor(v.active / 5) * 10)}% Healing Efficiency and +${fmt(Math.floor(v.active / 5) * 5)}% Damage Resistance.`,
    steps: [
      ["Keyword: Savor", "Savor from blocks", "min(10, 2 × blocks)", (v) => count(Math.min(10, 2 * v.blocks), "Savor")],
      ["Trait effect", "Healing received", "heal × (1 + 10% × ⌊active ÷ 5⌋)", (v) => `${fmt(v.heal * (1 + 0.1 * Math.floor(v.active / 5)))} Health`],
      ["Trait effect", "Damage taken per hit", "incoming × (1 − (Resistance + 5% × ⌊active ÷ 5⌋))", (v) => `${fmt(v.incoming * (1 - (v.resistance + 5 * Math.floor(v.active / 5)) / 100))} damage`],
      ["Keyword: Savor", "Savor's own bonus while active", "+15% Crit Chance and Damage per 5 stacks", (v) => `+${fmt(savorBonus(v.active))}% Critical Chance and Critical Damage`],
    ],
    note: "Bonuses only count while Savor is active; resistance is assumed to add percentage points.",
  });

  define("cutthroat-addict", {
    inputs: { stacks: ["Savor stacks when activating", 5, { max: 10, step: 1 }], ...withdrawalInputs },
    scenario: (v) => `You eat Food at only ${count(v.stacks, "Savor")} and Savor activates anyway, keeping gains coming while active. When the last stack runs out, Withdrawal hits for 10 seconds.`,
    steps: [
      ["Keyword: Savor", "Bonus on activation", "⌊stacks ÷ 5⌋ × 15% Crit Chance and Crit Damage", (v) => `+${fmt(savorBonus(v.stacks))}% Critical Chance and Critical Damage`],
      ["Keyword: Savor", "Active time without new gains", "stacks × 3 seconds", (v) => `${fmt(v.stacks * 3)} seconds`],
      withdrawal,
    ],
    note: "Below 5 stacks Savor activates but gives no bonus tier. Stacks gained while active extend it.",
  });

  define("cutthroat-unstable-reaction", {
    inputs: { bombs: ["Pocket Bombs attached", 4, { step: 1 }], ...bombInput },
    scenario: (v) => `${fmt(v.bombs)} Pocket Bombs are stuck to an enemy. Each one explodes normally, then has a 50% chance to explode a second time, for about ${fmt(v.bombs * 1.5)} explosions.`,
    steps: [
      ["Trait effect", "Expected explosions", "bombs × 1.5", (v) => `${fmt(v.bombs * 1.5)} explosions`],
      ["Keyword: Pocket Bomb", "Expected damage", "bombs × 1.5 × 75% × Base Bomb damage", (v) => `${fmt(v.bombs * 1.5 * 0.75 * v.bomb)} damage (vs ${fmt(v.bombs * 0.75 * v.bomb)} without)`],
    ],
    note: "Averages; actual results vary.",
  });

  define("cutthroat-double-or-nothing", {
    inputs: { stacks: ["Savor stacks when activating", 10, { max: 10, step: 1 }], ...withdrawalInputs },
    scenario: (v) => `You activate Savor at ${count(v.stacks, "Savor")}. Heads: the stacks double to ${fmt(v.stacks * 2)}. Tails: you get Withdrawal instead.`,
    steps: [
      ["Trait effect: win (50%)", "Savor bonus after doubling", "⌊2 × stacks ÷ 5⌋ × 15%", (v) => `+${fmt(savorBonus(2 * v.stacks))}% Critical Chance and Critical Damage for ${fmt(v.stacks * 6)} seconds`],
      ["Trait effect: lose (50%)", "Savor bonus without doubling", "⌊stacks ÷ 5⌋ × 15%", (v) => `+${fmt(savorBonus(v.stacks))}% Critical Chance and Critical Damage`],
      withdrawal,
    ],
    note: "Doubled stacks are assumed to exceed the normal 10-stack cap. On a loss, Savor is assumed to still activate normally alongside Withdrawal.",
  });

  define("cutthroat-tainted-powder", {
    inputs: { hits: ["Bomb damage instances", 4, { step: 1 }], enemyHit: ["Enemy hit damage", 200], damage: true, resistance: ["Enemy Damage Resistance (%)", 20, { max: 100 }] },
    scenario: (v) => `Your bombs damage an enemy ${fmt(v.hits)} times. Each instance has a 25% chance to make it Weak and a separate 25% chance to make it Vulnerable (${chance(0.25, v.hits)} chance for each at least once).`,
    steps: [
      ["Keyword: Weak", "Enemy hit damage (10 s)", "enemy damage × (1 − 15%)", (v) => `${fmt(v.enemyHit * 0.85)} damage (was ${fmt(v.enemyHit)})`],
      ["Keyword: Vulnerability", "Your hit against it (8 s)", "damage × (1 − (Resistance − 15%))", (v) => `${fmt(v.damage * (1 - (v.resistance - 15) / 100))} damage (was ${fmt(v.damage * (1 - v.resistance / 100))})`],
      ["Trait effect", "Chance of each at least once", "1 − 0.75^instances", (v) => `${chance(0.25, v.hits)}`],
    ],
    note: "Vulnerability's −15% is assumed to subtract percentage points.",
  });
}
