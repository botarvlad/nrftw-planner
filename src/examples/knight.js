import { fmt } from "./registry.js";

export default function register(define) {
  const stacks = (n, name) => `${fmt(n)} ${name} ${n === 1 ? "stack" : "stacks"}`;
  const twoHanded = ["Two-handed weapon? (1 = yes, 0 = no)", 0, { max: 1, step: 1 }];
  const hit = ["Incoming hit damage", 100];
  const baseDR = ["Existing Damage Resistance (%)", 0, { max: 100 }];
  const taken = (v, bonus) => `${fmt(v.hit * Math.max(0, 1 - (v.baseDR + bonus) / 100))} damage taken (was ${fmt(v.hit * Math.max(0, 1 - v.baseDR / 100))})`;
  const unyRow = (get, max = 6, pct = 25) => ["Keyword: Unyielding", `At ${max} stacks: next Attack or Parry attempt`, `${pct}% × Max Health Barrier for 8 seconds`,
    (v) => get(v) >= max ? `${fmt(v.maxHealth * pct / 100)} Barrier for 8 seconds` : `${fmt(max - get(v))} more Unyielding needed`];
  const bastionRows = (duration = 8) => [
    ["Keyword: Bastion", "Damage Resistance", "existing + 20%", (v) => `${fmt(v.baseDR + 20)}% for ${duration} seconds`],
    ["Keyword: Bastion", "Incoming hit while Bastion lasts", "hit × (1 − (existing + 20%))", (v) => taken(v, 20)],
  ];
  const drNote = "Assumes Damage Resistance bonuses add together and reduce incoming damage by that percentage.";

  const edge = (v) => Math.min(6, v.start + v.hits * (v.twoHanded ? 2 : 1));
  define("knight-long-edge", {
    inputs: { hits: ["Attack hits", 4, { step: 1 }], twoHanded, start: ["Starting Unyielding", 0, { max: 6, step: 1 }], maxHealth: true },
    scenario: (v) => `You land ${fmt(v.hits)} Attack hits with a ${v.twoHanded ? "two-handed" : "one-handed"} weapon, gaining ${v.twoHanded ? 2 : 1} Unyielding each. At 6 stacks your next Attack or Parry attempt turns them into a big Barrier.`,
    steps: [["Trait effect", "Unyielding gained", "min(6, starting + hits × 1 (2 two-handed))", (v) => stacks(edge(v), "Unyielding")], unyRow(edge)],
    note: "Unyielding caps at 6 and gains no stacks while its Barrier lasts.",
  });

  define("knight-unbreakable", {
    inputs: { hit, baseDR },
    scenario: (v) => `An enemy hits you for ${fmt(v.hit)} damage. Unbreakable adds 10% Damage Resistance, so you take less from every hit.`,
    steps: [
      ["Trait effect", "Damage Resistance", "existing + 10%", (v) => `${fmt(v.baseDR + 10)}%`],
      ["Trait effect", "Incoming hit", "hit × (1 − Damage Resistance)", (v) => taken(v, 10)],
    ],
    note: drNote,
  });

  define("knight-second-wind", {
    inputs: { maxHealth: true },
    scenario: (v) => `You drop to Low Health. Second Wind heals ${fmt(v.maxHealth * 0.25)} Health (25% of ${fmt(v.maxHealth)} Max Health) over 3 seconds, then can't trigger again for 60 seconds.`,
    steps: [
      ["Trait effect", "Total heal", "25% × Max Health", (v) => `${fmt(v.maxHealth * 0.25)} Health over 3 seconds`],
      ["Trait effect", "Heal per second", "total ÷ 3", (v) => `${fmt(v.maxHealth * 0.25 / 3)} Health per second`],
    ],
    note: "60-second cooldown.",
  });

  define("knight-pike-breaker", {
    inputs: { hit, baseDR },
    scenario: (v) => `You are fighting 2 or more enemies at once, so you gain Bastion (+20% Damage Resistance). A ${fmt(v.hit)}-damage hit is softened while it lasts.`,
    steps: bastionRows(),
    note: `Bastion is kept up while the condition holds. ${drNote}`,
  });

  define("knight-dig-in", {
    inputs: { hit, baseDR },
    scenario: (v) => `You run out of Stamina and become Overexerted. Dig in grants Bastion, so the ${fmt(v.hit)}-damage hit you're about to take is reduced while you recover.`,
    steps: bastionRows(),
    note: drNote,
  });

  define("knight-answering-cut", {
    inputs: { damage: ["Charged Attack damage", 150] },
    scenario: (v) => `Your Charged Attack normally deals ${fmt(v.damage)} damage. Answering Cut increases it by 10%.`,
    steps: [["Trait effect", "Charged Attack damage", "damage × 1.1", (v) => `${fmt(v.damage * 1.1)} damage (+${fmt(v.damage * 0.1)})`]],
  });

  const plate = (v) => Math.min(10, Math.floor(v.weight / 30) * 2);
  define("knight-heavy-plate", {
    inputs: { weight: ["Equipped Weight", 75], hit, baseDR },
    scenario: (v) => `Your gear weighs ${fmt(v.weight)}. Every full 30 Weight adds 2% Damage Resistance (max 10%), reducing a ${fmt(v.hit)}-damage hit.`,
    steps: [
      ["Trait effect", "Damage Resistance bonus", "min(10%, ⌊Weight ÷ 30⌋ × 2%)", (v) => `+${fmt(plate(v))}%`],
      ["Trait effect", "Incoming hit", "hit × (1 − Damage Resistance)", (v) => taken(v, plate(v))],
    ],
    note: `Max bonus reached at 150 Weight. ${drNote}`,
  });

  const cross = (v) => Math.min(6, v.start + 6 * v.parries);
  define("knight-crossguard", {
    inputs: { parries: ["Successful Parries", 1, { step: 1 }], start: ["Starting Unyielding", 0, { max: 6, step: 1 }], maxHealth: true, hit, baseDR },
    scenario: (v) => `You attempt a Parry, gaining Bastion for 2 seconds. Landing ${fmt(v.parries)} Parr${v.parries === 1 ? "y" : "ies"} grants 6 Unyielding each — a full bar, ready to unleash on your next Attack or Parry attempt.`,
    steps: [
      ...bastionRows(2),
      ["Trait effect", "Unyielding gained", "min(6, starting + 6 × Parries)", (v) => stacks(cross(v), "Unyielding")],
      unyRow(cross),
    ],
    note: "The Bastion from a Parry attempt lasts 2 seconds instead of the usual 8.",
  });

  const murder = (v) => Math.min(6, v.start + v.charged * (v.twoHanded ? 2 : 1));
  define("knight-murder-stroke", {
    inputs: { charged: ["Charged Attack hits", 3, { step: 1 }], twoHanded, start: ["Starting Unyielding", 0, { max: 6, step: 1 }], maxHealth: true, damage: ["Charged Attack damage", 150] },
    scenario: (v) => `You land ${fmt(v.charged)} Charged Attack hits (${v.twoHanded ? 2 : 1} Unyielding each). Once Unyielding is unleashed, your next Charged Attack deals 10% more damage.`,
    steps: [
      ["Trait effect", "Unyielding gained", "min(6, starting + Charged hits × 1 (2 two-handed))", (v) => stacks(murder(v), "Unyielding")],
      unyRow(murder),
      ["Trait effect", "Next Charged Attack after unleashing", "damage × 1.1", (v) => `${fmt(v.damage * 1.1)} damage`],
    ],
  });

  define("knight-full-swing", {
    inputs: { maxHealth: true, hit },
    scenario: (v) => `You start a Charged Attack and gain a ${fmt(v.maxHealth * 0.15)} Barrier (15% of ${fmt(v.maxHealth)} Max Health). An enemy hit of ${fmt(v.hit)} damage during the swing hits the Barrier first.`,
    steps: [
      ["Trait effect", "Barrier", "15% × Max Health", (v) => `${fmt(v.maxHealth * 0.15)} Barrier until the attack ends`],
      ["Trait effect", "Health lost from the hit", "max(0, hit − Barrier)", (v) => `${fmt(Math.max(0, v.hit - v.maxHealth * 0.15))} Health lost`],
    ],
  });

  define("knight-groundbreaker", {
    inputs: { damage: ["Charged Attack damage", 150], enemies: ["Enemies around the impact", 3, { step: 1 }], windup: ["Normal wind-up time (s)", 1] },
    scenario: (v) => `Your ${fmt(v.damage)}-damage Charged Attack lands and sends out a shockwave hitting ${fmt(v.enemies)} enemies around the impact, but the swing takes longer to wind up.`,
    steps: [
      ["Trait effect", "Shockwave per enemy", "60% × hit damage (Physical)", (v) => `${fmt(v.damage * 0.6)} Physical damage`],
      ["Trait effect", "Shockwave total", "enemies × 60% × damage", (v) => `${fmt(v.enemies * v.damage * 0.6)} Physical damage`],
      ["Trait effect", "Wind-up time", "normal × 1.33", (v) => `${fmt(v.windup * 1.33)} seconds`],
    ],
    note: "Assumes the 60% is based on the Charged Attack's damage.",
  });

  const will = (v) => Math.floor(v.missing / 10) * 3;
  define("knight-iron-will", {
    inputs: { maxHealth: true, missing: ["Max Health missing (%)", 40, { max: 100 }], hit, baseDR },
    scenario: (v) => `You are missing ${fmt(v.missing)}% of your ${fmt(v.maxHealth)} Max Health (${fmt(v.maxHealth * v.missing / 100)} Health). Every full 10% missing adds 3% Damage Resistance.`,
    steps: [
      ["Trait effect", "Damage Resistance bonus", "⌊% missing ÷ 10⌋ × 3%", (v) => `+${fmt(will(v))}%`],
      ["Trait effect", "Incoming hit", "hit × (1 − Damage Resistance)", (v) => taken(v, will(v))],
    ],
    note: drNote,
  });

  const harness = (v) => Math.min(6, Math.floor(v.seconds / 4));
  define("knight-complete-harness", {
    inputs: { maxHealth: true, seconds: ["Seconds in combat", 12, { step: 1 }] },
    scenario: (v) => `Wearing full Plate, every Barrier you gain is 20% larger. In combat for ${fmt(v.seconds)} seconds you also gain 1 Unyielding every 4 seconds.`,
    steps: [
      ["Trait effect", "Unyielding gained", "min(6, ⌊seconds ÷ 4⌋)", (v) => stacks(harness(v), "Unyielding")],
      ["Keyword: Unyielding", "Unyielding Barrier with +20% Barrier gain", "25% × Max Health × 1.2", (v) => harness(v) >= 6 ? `${fmt(v.maxHealth * 0.25 * 1.2)} Barrier for 8 seconds` : `${fmt(6 - harness(v))} more Unyielding needed (Barrier would be ${fmt(v.maxHealth * 0.3)})`],
    ],
    note: "Timed stacks pause while the Unyielding Barrier lasts.",
  });

  define("knight-juggernaut", {
    inputs: { damage: true, hits: ["Attack hits during the Barrier", 4, { step: 1 }] },
    scenario: (v) => `You unleash Unyielding and gain its Barrier. While it lasts (up to 8 seconds), your ${fmt(v.hits)} Attack hits deal 20% more damage.`,
    steps: [
      ["Trait effect", "Damage per hit", "damage × 1.2", (v) => `${fmt(v.damage * 1.2)} damage`],
      ["Trait effect", "Extra damage over the hits", "hits × damage × 20%", (v) => `+${fmt(v.hits * v.damage * 0.2)} damage`],
    ],
    note: "The bonus ends early if the Barrier is depleted.",
  });

  define("knight-rebuke", {
    inputs: { damage: true, enemies: ["Enemies hit by the shockwave", 2, { step: 1 }] },
    scenario: (v) => `At 6 Unyielding you attempt a Parry, unleashing the stacks and a shockwave that hits ${fmt(v.enemies)} enemies for 100% damage plus Light Poise Damage.`,
    steps: [
      ["Trait effect", "Shockwave per enemy", "100% × Base hit damage", (v) => `${fmt(v.damage)} damage + Light Poise Damage`],
      ["Trait effect", "Shockwave total", "enemies × damage", (v) => `${fmt(v.damage * v.enemies)} damage`],
    ],
    note: "The description reads \"IOO%\", modelled as 100%.",
  });

  define("knight-colossus", {
    inputs: { maxHealth: true, absorbed: ["Damage absorbed by the Barrier", 200] },
    scenario: (v) => `Unyielding now needs 8 stacks but its Barrier is ${fmt(v.maxHealth * 0.3)} (30% of Max Health). It absorbs ${fmt(v.absorbed)} damage before expiring; if any Barrier is left, you heal ${fmt(v.maxHealth * 0.1)}.`,
    steps: [
      ["Trait effect", "Max Unyielding", "6 + 2", () => "8 stacks"],
      ["Trait effect", "Unyielding Barrier", "30% × Max Health", (v) => `${fmt(v.maxHealth * 0.3)} Barrier`],
      ["Trait effect", "Barrier left when it ends", "max(0, Barrier − absorbed)", (v) => `${fmt(Math.max(0, v.maxHealth * 0.3 - v.absorbed))} Barrier`],
      ["Trait effect", "Heal on expiry", "10% × Max Health if Barrier left", (v) => v.maxHealth * 0.3 - v.absorbed > 0 ? `${fmt(v.maxHealth * 0.1)} Health` : "0 Health (Barrier was broken)"],
    ],
  });
}
