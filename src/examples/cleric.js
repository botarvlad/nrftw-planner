import { fmt } from "./registry.js";

export default function register(define) {
  const count = (n, name) => `${fmt(n)} ${name} ${n === 1 ? "stack" : "stacks"}`;
  const sanctuaryShare = (n) => (n >= 10 ? 0.5 : n >= 5 ? 0.2 : 0);
  const sanctuaryInputs = { start: ["Starting Sanctuary stacks", 0, { max: 10, step: 1 }], maxFocus: true, efficiency: ["Healing Efficiency bonus (%)", 0] };
  const sanctuarySteps = (gain, formula) => {
    const total = (v) => Math.min(10, v.start + gain(v));
    return [
      ["Trait effect", "Sanctuary after the gains", `min(10, starting stacks + ${formula})`, (v) => count(total(v), "Sanctuary")],
      ["Keyword: Sanctuary", "Heal from your next Spell", "20% (5–9 stacks) or 50% (10 stacks) × Max Focus × (1 + Healing Efficiency)",
        (v) => sanctuaryShare(total(v)) ? `${fmt(sanctuaryShare(total(v)) * v.maxFocus * (1 + v.efficiency / 100))} Health over 5 seconds (${fmt(sanctuaryShare(total(v)) * v.maxFocus * (1 + v.efficiency / 100) / 5)}/s)` : `${fmt(5 - total(v))} more stacks needed`],
    ];
  };
  const litanySteps = (gain, formula) => [
    ["Trait effect", "Litany after the gains", `min(5, ${formula})`, (v) => count(Math.min(5, gain(v)), "Litany")],
    ["Keyword: Litany", "Barrier on reaching Low Health", "stacks × 6% × Max Health", (v) => `${fmt(Math.min(5, gain(v)) * 0.06 * v.maxHealth)} Barrier`],
    ["Keyword: Nearby", "Allies affected", "within 6 units", () => "everyone within 6 units also gains the same Litany stacks"],
  ];
  const radiantSteps = (gain, formula) => [
    ["Trait effect", "Radiant Fire after the gains", `min(10, ${formula})`, (v) => count(Math.min(10, gain(v)), "Radiant Fire")],
    ["Keyword: Radiant Fire", "Fire damage per second (2.5 units)", "stacks × 50% × Base hit damage", (v) => `${fmt(Math.min(10, gain(v)) * 0.5 * v.damage)} Fire damage per second`],
    ["Keyword: Radiant Fire", "Over the observed time", "per second × seconds", (v) => `${fmt(Math.min(10, gain(v)) * 0.5 * v.damage * v.seconds)} Fire damage (Damage Over Time)`],
  ];

  define("cleric-offering", {
    inputs: { basic: ["Basic Attack hits", 4, { step: 1 }], charged: ["Charged Attack hits", 1, { step: 1 }], ...sanctuaryInputs },
    scenario: (v) => `You land ${fmt(v.basic)} Basic Attacks (1 Sanctuary each) and ${fmt(v.charged)} Charged Attacks (2 each). Your next Spell spends the stacks (5+ needed) to create a healing area.`,
    steps: sanctuarySteps((v) => v.basic + 2 * v.charged, "Basic + 2 × Charged"),
    note: "Sanctuary caps at 10; the 50% heal needs exactly 10 stacks.",
  });

  define("cleric-toll", {
    inputs: { heal: ["Healing received", 200] },
    scenario: (v) => `A heal that would normally restore ${fmt(v.heal)} Health restores ${fmt(v.heal * 1.15)} with Healing Efficiency increased by 15%.`,
    steps: [["Trait effect", "Healing received", "heal × 1.15", (v) => `${fmt(v.heal * 1.15)} Health (+${fmt(v.heal * 0.15)})`]],
  });

  define("cleric-measured-blows", {
    inputs: { spells: ["Spells cast", 2, { step: 1 }], maxHealth: true, seconds: ["Seconds observed", 10] },
    scenario: (v) => `You cast ${fmt(v.spells)} Spells; each grants 2 Mend to you and every Nearby ally within 6 units, which keeps healing 5% Max Health per stack every 2 seconds.`,
    steps: [
      ["Trait effect", "Mend gained", "min(9, 2 × Spells)", (v) => count(Math.min(9, 2 * v.spells), "Mend")],
      ["Keyword: Mend", "Heal per tick (every 2 s)", "stacks × 5% × Max Health", (v) => `${fmt(Math.min(9, 2 * v.spells) * 0.05 * v.maxHealth)} Health`],
      ["Keyword: Mend", "Healing over the observed time", "⌊seconds ÷ 2⌋ × heal per tick", (v) => `${fmt(Math.floor(v.seconds / 2) * Math.min(9, 2 * v.spells) * 0.05 * v.maxHealth)} Health`],
      ["Keyword: Nearby", "Allies affected", "within 6 units", () => "each Nearby ally gets the same Mend stacks (scaled by their own Max Health)"],
    ],
    note: "Mend's duration isn't stated; the stacks are assumed to persist for the observed time. Max 9 stacks.",
  });

  define("cleric-overflow", {
    inputs: { maxHealth: true, missing: ["Missing Health", 50], heal: ["Healing received", 200] },
    scenario: (v) => `You are missing ${fmt(v.missing)} Health and receive a ${fmt(v.heal)} heal. The excess ${fmt(Math.max(0, v.heal - v.missing))} becomes a Barrier, capped at 10% of Max Health (${fmt(v.maxHealth * 0.1)}).`,
    steps: [
      ["Trait effect", "Excess healing", "max(0, heal − missing Health)", (v) => `${fmt(Math.max(0, v.heal - v.missing))} Health`],
      ["Trait effect", "Barrier gained", "min(excess, 10% × Max Health)", (v) => `${fmt(Math.min(Math.max(0, v.heal - v.missing), v.maxHealth * 0.1))} Barrier`],
    ],
  });

  define("cleric-war-chant", {
    inputs: { regen: ["Base Stamina Regeneration (Stamina/s)", 20] },
    scenario: (v) => `A Charged Attack hit grants Fervor to you and Nearby allies (within 6 units): Stamina Regeneration rises from ${fmt(v.regen)} to ${fmt(v.regen * 1.3)} per second for 10 seconds.`,
    steps: [
      ["Keyword: Fervor", "Boosted Stamina Regeneration", "regen × 1.3", (v) => `${fmt(v.regen * 1.3)} Stamina per second`],
      ["Keyword: Fervor", "Extra Stamina over 10 s", "regen × 30% × 10 s", (v) => `${fmt(v.regen * 3)} Stamina`],
      ["Keyword: Nearby", "Allies affected", "within 6 units", () => "all allies within 6 units gain Fervor too"],
    ],
    note: "Base Stamina Regeneration is an assumed value; assumes continuous regeneration for the full 10 seconds.",
  });

  define("cleric-warding-verse", {
    inputs: { blocks: ["Blocks", 1, { step: 1 }], parries: ["Parries", 1, { step: 1 }], maxHealth: true },
    scenario: (v) => `You block ${fmt(v.blocks)} attacks (1 Litany each) and Parry ${fmt(v.parries)} (2 each), sharing the stacks with Nearby allies. When anyone drops to Low Health, their Litany becomes a Barrier.`,
    steps: litanySteps((v) => v.blocks + 2 * v.parries, "Blocks + 2 × Parries"),
  });

  define("cleric-wellspring", {
    inputs: { heal: ["Healing received", 200] },
    scenario: (v) => `You are healed for ${fmt(v.heal)} Health, which also restores ${fmt(v.heal * 0.1)} Focus.`,
    steps: [["Trait effect", "Focus restored", "10% × healing", (v) => `${fmt(v.heal * 0.1)} Focus`]],
  });

  define("cleric-tithe", {
    inputs: { focus: ["Focus spent", 125], ...sanctuaryInputs },
    scenario: (v) => `You spend ${fmt(v.focus)} Focus on Spells; every full 25 Focus grants 1 Sanctuary (${fmt(Math.floor(v.focus / 25))} here), ready for your next Spell to cash in.`,
    steps: sanctuarySteps((v) => Math.floor(v.focus / 25), "⌊Focus ÷ 25⌋"),
  });

  define("cleric-refrain", {
    inputs: { dodges: ["Perfect Dodges", 2, { step: 1 }], maxHealth: true },
    scenario: (v) => `You Perfect Dodge ${fmt(v.dodges)} attacks, giving 2 Litany each to you and Nearby allies. If someone then reaches Low Health, the stacks turn into a Barrier.`,
    steps: litanySteps((v) => 2 * v.dodges, "2 × Perfect Dodges"),
  });

  define("cleric-open-hand", {
    inputs: { focus: ["Focus spent", 100], cost: ["Next Spell's Focus cost", 40] },
    scenario: (v) => `After spending ${fmt(v.focus)} Focus, you and Nearby allies gain Clarity ${fmt(Math.floor(v.focus / 100))} time(s), so a ${fmt(v.cost)}-Focus Spell costs only ${fmt(v.cost * 0.75)}.`,
    steps: [
      ["Trait effect", "Clarity triggers", "⌊Focus spent ÷ 100⌋", (v) => `${fmt(Math.floor(v.focus / 100))} Clarity grants`],
      ["Keyword: Clarity", "Next Spell cost", "cost × (1 − 25%)", (v) => `${fmt(v.cost * 0.75)} Focus (saves ${fmt(v.cost * 0.25)})`],
      ["Keyword: Nearby", "Allies affected", "within 6 units", () => "allies within 6 units also get Clarity"],
    ],
    note: "Clarity only affects the next Spell; repeated grants are assumed not to stack.",
  });

  define("cleric-devotion", {
    inputs: { focus: ["Focus spent", 100], damage: true, seconds: ["Seconds enemies stay in range", 5] },
    scenario: (v) => `You spend ${fmt(v.focus)} Focus, gaining 1 Radiant Fire per 25 Focus. Enemies within 2.5 units of you then burn every second.`,
    steps: radiantSteps((v) => Math.floor(v.focus / 25), "⌊Focus ÷ 25⌋"),
    note: "Radiant Fire is assumed to deal 50% per stack; its duration isn't stated, so the observed time is an assumption.",
  });

  define("cleric-stand-fast", {
    inputs: { incoming: ["Incoming hit damage", 200], resistance: ["Current Damage Resistance (%)", 10, { max: 80 }] },
    scenario: (v) => `You Perfect Dodge, giving you and Nearby allies Bastion for 8 seconds: Damage Resistance goes from ${fmt(v.resistance)}% to ${fmt(v.resistance + 20)}%, so a ${fmt(v.incoming)}-damage hit lands for less.`,
    steps: [
      ["Keyword: Bastion", "Damage taken per hit (8 s)", "incoming × (1 − (Resistance + 20%))", (v) => `${fmt(v.incoming * (1 - (v.resistance + 20) / 100))} damage (was ${fmt(v.incoming * (1 - v.resistance / 100))})`],
      ["Keyword: Nearby", "Allies affected", "within 6 units", () => "allies within 6 units also gain Bastion"],
    ],
    note: "The +20% Damage Resistance is assumed to add percentage points.",
  });

  define("cleric-trial-by-fire", {
    inputs: { blocks: ["Blocks", 2, { step: 1 }], parries: ["Parries", 1, { step: 1 }], damage: true, seconds: ["Seconds enemies stay in range", 5] },
    scenario: (v) => `You block ${fmt(v.blocks)} attacks (1 Radiant Fire each) and Parry ${fmt(v.parries)} (3 each), igniting enemies within 2.5 units of you.`,
    steps: radiantSteps((v) => v.blocks + 3 * v.parries, "Blocks + 3 × Parries"),
    note: "Radiant Fire is assumed to deal 50% per stack; its duration isn't stated, so the observed time is an assumption.",
  });

  define("cleric-living-shrine", {
    inputs: { stacks: ["Sanctuary stacks spent", 10, { min: 5, max: 10, step: 1 }], maxFocus: true, efficiency: ["Healing Efficiency bonus (%)", 0] },
    scenario: (v) => `Your Spell spends ${count(v.stacks, "Sanctuary")}. Instead of a fixed area, the Sanctuary follows you and heals ${v.stacks >= 10 ? "60%" : "25%"} of your Max Focus as Health over 5 seconds.`,
    steps: [
      ["Trait effect", "Total heal", "25% (5–9 stacks) or 60% (10 stacks) × Max Focus × (1 + Healing Efficiency)", (v) => `${fmt((v.stacks >= 10 ? 0.6 : 0.25) * v.maxFocus * (1 + v.efficiency / 100))} Health over 5 seconds`],
      ["Trait effect", "Compared to normal Sanctuary", "20% / 50% × Max Focus", (v) => `${fmt((v.stacks >= 10 ? 0.5 : 0.2) * v.maxFocus * (1 + v.efficiency / 100))} Health normally`],
    ],
    note: "Sanctuary still needs 5+ stacks; Healing Efficiency scaling comes from the Sanctuary keyword.",
  });

  define("cleric-anathema", {
    inputs: { stacks: ["Radiant Fire stacks", 5, { max: 10, step: 1 }], damage: true, duration: ["Base Radiant Fire duration (s)", 5] },
    scenario: (v) => `With ${count(v.stacks, "Radiant Fire")}, the fire becomes a constant aura around you dealing 25% more damage, and lasts ${fmt(2 * v.stacks)} seconds longer.`,
    steps: [
      ["Trait effect", "Damage per second", "stacks × 50% × 1.25 × Base hit damage", (v) => `${fmt(v.stacks * 0.625 * v.damage)} Fire damage per second`],
      ["Trait effect", "Duration", "base duration + 2 s × stacks", (v) => `${fmt(v.duration + 2 * v.stacks)} seconds`],
      ["Trait effect", "Total over the duration", "per second × duration", (v) => `${fmt(v.stacks * 0.625 * v.damage * (v.duration + 2 * v.stacks))} Fire damage`],
    ],
    note: "Base Radiant Fire duration isn't stated; the input is an assumption. 50% per stack is assumed.",
  });

  define("cleric-aegis-chant", {
    inputs: { stacks: ["Litany stacks", 5, { max: 5, step: 1 }], maxHealth: true, allies: ["Nearby allies", 2, { step: 1 }] },
    scenario: (v) => `You hold ${count(v.stacks, "Litany")}. ${v.stacks >= 5 ? "At max stacks, Blocking an attack" : "Reaching Low Health"} spends them for a Barrier of 9% Max Health per stack, and ${fmt(v.allies)} Nearby allies (within 6 units) receive the Barrier too.`,
    steps: [
      ["Trait effect", "Your Barrier", "stacks × 9% × Max Health", (v) => `${fmt(v.stacks * 0.09 * v.maxHealth)} Barrier (normally ${fmt(v.stacks * 0.06 * v.maxHealth)})`],
      ["Keyword: Nearby", "Barrier shared with allies", "allies × same Barrier", (v) => `${fmt(v.allies)} allies each gain a Barrier (${fmt(v.allies * v.stacks * 0.09 * v.maxHealth)} total if they share your Max Health)`],
    ],
    note: "Allies' Barrier is assumed to use your Max Health.",
  });
}
