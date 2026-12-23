import { fmt } from "./registry.js";

export default function register(define) {
  const MAX = 8;
  const stacks = (n) => `${fmt(n)} Carapace ${n === 1 ? "stack" : "stacks"}`;
  const carapaceInputs = { start: ["Starting Carapace stacks", 0, { max: MAX, step: 1 }], maxHealth: true, retaliation: ["Base Retaliation damage", 100] };
  const total = (v, gain) => Math.min(MAX, v.start + gain);
  // Shared follow-through for traits that build Carapace.
  const carapaceSteps = (gain, formula) => [
    ["Trait effect", "Carapace after the gains", `min(8, starting stacks + ${formula})`, (v) => stacks(total(v, gain(v)))],
    ["Keyword: Carapace", "At max stacks (8)", "10% × Max Health Barrier + Uninterruptible",
      (v) => total(v, gain(v)) >= MAX ? `${fmt(v.maxHealth * 0.1)} Barrier and Uninterruptible` : `${fmt(MAX - total(v, gain(v)))} more stacks needed for the ${fmt(v.maxHealth * 0.1)} Barrier`],
    ["Keyword: Carapace", "Next time you are hit", "unleash all stacks: 150% × Base Retaliation damage",
      (v) => total(v, gain(v)) > 0 ? `${fmt(1.5 * v.retaliation)} Retaliation damage ring (spends ${stacks(total(v, gain(v)))})` : "nothing to unleash (0 stacks)"],
  ];
  const carapaceNote = "Carapace caps at 8 stacks. The 150% ring is modelled as one Retaliation hit per unleash, regardless of stack count.";

  define("brute-bristleback", {
    inputs: { basic: ["Basic Attack hits", 3, { step: 1 }], charged: ["Charged Attack hits", 1, { step: 1 }], ...carapaceInputs },
    scenario: (v) => `You land ${fmt(v.basic)} Basic Attacks (1 Carapace each) and ${fmt(v.charged)} Charged Attacks (2 Carapace each), starting from ${stacks(v.start)}. Reaching 8 Carapace gives a Barrier, and the next hit you take unleashes the spikes.`,
    steps: carapaceSteps((v) => v.basic + 2 * v.charged, "Basic hits + 2 × Charged hits"),
    note: carapaceNote,
  });

  define("brute-thick-skin", {
    inputs: { hits: ["Hits taken", 3, { step: 1 }], retaliation: ["Base Retaliation damage", 100], incoming: ["Incoming hit damage", 200], resistance: ["Current Damage Resistance (%)", 10, { max: 95 }] },
    scenario: (v) => `An enemy hits you ${fmt(v.hits)} times for ${fmt(v.incoming)} damage each. Every hit lashes back at the attacker for 30% of your base Retaliation damage, and your Damage Resistance rises from ${fmt(v.resistance)}% to ${fmt(v.resistance + 5)}%.`,
    steps: [
      ["Trait effect", "Retaliation per hit taken", "30% × Base Retaliation damage", (v) => `${fmt(0.3 * v.retaliation)} Retaliation damage`],
      ["Trait effect", "Retaliation over all hits", "hits × 30% × Base Retaliation damage", (v) => `${fmt(v.hits * 0.3 * v.retaliation)} Retaliation damage`],
      ["Trait effect", "Damage taken per hit", "incoming × (1 − (Resistance + 5%))",
        (v) => `${fmt(v.incoming * (1 - Math.min(100, v.resistance + 5) / 100))} damage (was ${fmt(v.incoming * (1 - v.resistance / 100))})`],
    ],
    note: "The +5% Damage Resistance is assumed to add 5 percentage points to your current resistance.",
  });

  define("brute-weighted-quills", {
    inputs: { weight: ["Equipment Weight", 60], retaliation: ["Base Retaliation damage", 100] },
    scenario: (v) => `Wearing ${fmt(v.weight)} Weight, you have ${fmt(Math.floor(v.weight / 30))} full blocks of 30 Weight, so every Retaliation hit (thorns, Carapace spikes, etc.) deals ${fmt(Math.floor(v.weight / 30) * 5)}% more damage.`,
    steps: [
      ["Trait effect", "Retaliation bonus", "⌊Weight ÷ 30⌋ × 5%", (v) => `+${fmt(Math.floor(v.weight / 30) * 5)}%`],
      ["Trait effect", "Retaliation hit", "Base Retaliation × (1 + bonus)", (v) => `${fmt(v.retaliation * (1 + Math.floor(v.weight / 30) * 0.05))} Retaliation damage`],
    ],
    note: "Only complete 30-Weight steps count.",
  });

  define("brute-turtle-up", {
    inputs: { blocks: ["Attacks blocked", 2, { step: 1 }], ...carapaceInputs },
    scenario: (v) => `You block ${fmt(v.blocks)} attacks (2 Carapace each), then an enemy hits you. That hit unleashes the stored Carapace as spikes, and Turtle Up immediately grants 2 fresh Carapace for being hit.`,
    steps: [
      ...carapaceSteps((v) => 2 * v.blocks, "2 × blocks"),
      ["Trait effect", "Carapace after being hit", "unleash, then + 2", () => stacks(2)],
    ],
    note: `${carapaceNote} The order (unleash first, then gain 2) is assumed.`,
  });

  define("brute-old-scores", {
    inputs: { hits: ["Attack hits on an enemy that hit you in the last 6 s", 2, { step: 1 }], ...carapaceInputs },
    scenario: (v) => `An enemy strikes you (or you Block/Parry it), and within 6 seconds you hit it back ${fmt(v.hits)} times. Each of those revenge hits grants 4 Carapace.`,
    steps: carapaceSteps((v) => 4 * v.hits, "4 × qualifying hits"),
    note: `${carapaceNote} Hits against enemies that have not hit you in the last 6 seconds grant nothing.`,
  });

  define("brute-slow-growth", {
    inputs: { seconds: ["Seconds in combat", 12], ...carapaceInputs },
    scenario: (v) => `You spend ${fmt(v.seconds)} seconds in combat without being hit. Every 3 seconds you passively gain 1 Carapace, reaching max (8) after ${fmt(3 * (MAX - v.start))} seconds from ${stacks(v.start)}.`,
    steps: carapaceSteps((v) => Math.floor(v.seconds / 3), "⌊seconds ÷ 3⌋"),
    note: carapaceNote,
  });

  define("brute-hardened-shell", {
    inputs: { dodges: ["Perfect Dodges", 2, { step: 1 }], ...carapaceInputs, barrier: ["Other Barrier received", 100] },
    scenario: (v) => `You Perfect Dodge ${fmt(v.dodges)} attacks, gaining 4 Carapace each. All Barrier you gain is 15% larger, including the Carapace max-stack Barrier (${fmt(v.maxHealth * 0.1)} → ${fmt(v.maxHealth * 0.1 * 1.15)}).`,
    steps: [
      ...carapaceSteps((v) => 4 * v.dodges, "4 × Perfect Dodges"),
      ["Trait effect", "Carapace Barrier with +15%", "10% × Max Health × 1.15", (v) => `${fmt(v.maxHealth * 0.115)} Barrier`],
      ["Trait effect", "Other Barrier with +15%", "Barrier × 1.15", (v) => `${fmt(v.barrier * 1.15)} Barrier`],
    ],
    note: carapaceNote,
  });

  define("brute-quillward", {
    inputs: { focus: ["Focus spent", 75], ...carapaceInputs },
    scenario: (v) => `You spend ${fmt(v.focus)} Focus on Spells. Each full 25 Focus spent grants 2 Carapace, so you gain ${fmt(Math.floor(v.focus / 25) * 2)} before the cap.`,
    steps: carapaceSteps((v) => Math.floor(v.focus / 25) * 2, "⌊Focus ÷ 25⌋ × 2"),
    note: carapaceNote,
  });

  define("brute-spite", {
    inputs: { parries: ["Parries", 1, { step: 1 }], ...carapaceInputs },
    scenario: (v) => `You Parry ${fmt(v.parries)} attack(s). Each Parry grants 8 Carapace (a full stack from zero) and hits the attacker for 60% of your base Retaliation damage.`,
    steps: [
      ["Trait effect", "Retaliation from Parries", "Parries × 60% × Base Retaliation", (v) => `${fmt(v.parries * 0.6 * v.retaliation)} Retaliation damage`],
      ...carapaceSteps((v) => 8 * v.parries, "8 × Parries"),
    ],
    note: carapaceNote,
  });

  define("brute-hard-knocks", {
    inputs: { interrupts: ["Enemies Interrupted", 2, { step: 1 }], perfect: ["Perfect Charged Attack hits", 1, { step: 1 }], ...carapaceInputs },
    scenario: (v) => `You Interrupt ${fmt(v.interrupts)} enemies (1 Carapace each) and land ${fmt(v.perfect)} Perfect Charged Attacks (3 Carapace each).`,
    steps: carapaceSteps((v) => v.interrupts + 3 * v.perfect, "Interrupts + 3 × Perfect Charged hits"),
    note: carapaceNote,
  });

  define("brute-pincushion", {
    inputs: { hits: ["Hits taken", 3, { step: 1 }], retaliation: ["Base Retaliation damage", 100] },
    scenario: (v) => `An enemy hits you ${fmt(v.hits)} times. Every hit you take deals 60% of your base Retaliation damage back to that attacker.`,
    steps: [
      ["Trait effect", "Retaliation per hit taken", "60% × Base Retaliation", (v) => `${fmt(0.6 * v.retaliation)} Retaliation damage`],
      ["Trait effect", "Total Retaliation", "hits × 60% × Base Retaliation", (v) => `${fmt(v.hits * 0.6 * v.retaliation)} Retaliation damage`],
    ],
  });

  define("brute-vengeful-hide", {
    inputs: { blocks: ["Blocks with a Great Shield", 2, { step: 1 }], ...carapaceInputs },
    scenario: (v) => `With a Great Shield raised, you block ${fmt(v.blocks)} attacks. Each block grants 3 Carapace and hits the attacker for 20% of your base Retaliation damage.`,
    steps: [
      ["Trait effect", "Retaliation from blocks", "blocks × 20% × Base Retaliation", (v) => `${fmt(v.blocks * 0.2 * v.retaliation)} Retaliation damage`],
      ...carapaceSteps((v) => 3 * v.blocks, "3 × blocks"),
    ],
    note: `${carapaceNote} Blocks with other shield types do not count.`,
  });

  define("brute-brittle-shell", {
    inputs: { maxHealth: true, damage: true, retaliation: ["Base Retaliation damage", 100] },
    scenario: (v) => `Your Max Carapace drops from 8 to 4, so you hit max stacks (and the ${fmt(v.maxHealth * 0.1)} Barrier) twice as fast. When a hit unleashes Carapace, enemies caught in it also take 60% damage on top of the spike Retaliation.`,
    steps: [
      ["Trait effect", "Max Carapace", "8 − 4", () => "4 Carapace stacks"],
      ["Trait effect", "Extra unleash damage", "60% × Base hit damage", (v) => `${fmt(0.6 * v.damage)} damage per enemy hit`],
      ["Keyword: Carapace", "Spike ring on unleash", "150% × Base Retaliation", (v) => `${fmt(1.5 * v.retaliation)} Retaliation damage`],
      ["Keyword: Carapace", "Barrier at the new max (4)", "10% × Max Health", (v) => `${fmt(0.1 * v.maxHealth)} Barrier`],
    ],
    note: "\"Deals 60% damage\" is modelled as an extra hit of 60% of your base hit damage alongside the usual 150% Retaliation spikes.",
  });

  define("brute-thornwake", {
    inputs: { maxHealth: true, unleashes: ["Carapace unleashes", 1, { step: 1 }], enemyHit: ["Enemy hit damage", 200] },
    scenario: (v) => `You get hit and unleash Carapace ${fmt(v.unleashes)} time(s). Every enemy hit by the spikes becomes Weak, and you gain a Barrier of 5% Max Health per unleash, capped at 10% (${fmt(v.maxHealth * 0.1)}).`,
    steps: [
      ["Trait effect", "Barrier gained", "min(10%, unleashes × 5%) × Max Health", (v) => `${fmt(Math.min(0.1, v.unleashes * 0.05) * v.maxHealth)} Barrier`],
      ["Keyword: Weak", "Weakened enemy's hit (10 s)", "enemy damage × (1 − 15%)", (v) => `${fmt(v.enemyHit * 0.85)} damage (was ${fmt(v.enemyHit)})`],
    ],
    note: "Weak lasts 10 seconds; the Barrier cap applies to the Barrier from this trait.",
  });

  define("brute-skewer", {
    inputs: { retaliation: ["Base Retaliation damage", 100] },
    scenario: (v) => `At 8 Carapace you block an attack: the stacks launch forward for ${fmt(2 * v.retaliation)} Retaliation damage. If you Parry instead, they deal ${fmt(3 * v.retaliation)}. Getting hit no longer unleashes Carapace, so you keep the max-stack Barrier.`,
    steps: [
      ["Trait effect: Block", "Forward Carapace unleash", "200% × Base Retaliation", (v) => `${fmt(2 * v.retaliation)} Retaliation damage`],
      ["Trait effect: Parry", "Forward Carapace unleash", "300% × Base Retaliation", (v) => `${fmt(3 * v.retaliation)} Retaliation damage`],
      ["Trait effect", "Normal unleash when hit (replaced)", "150% × Base Retaliation → 0", (v) => `${fmt(1.5 * v.retaliation)} → 0 damage`],
    ],
    note: "Only works at Max Carapace (8 stacks); Block and Parry are alternative outcomes.",
  });

  define("brute-stoneshell", {
    inputs: { start: ["Current Carapace stacks", 8, { max: MAX, step: 1 }], maxHealth: true, retaliation: ["Base Retaliation damage", 100], seconds: ["Seconds at max stacks", 5] },
    scenario: (v) => `With ${stacks(v.start)}, each hit you take deals ${fmt(0.05 * v.start * v.retaliation)} Retaliation damage to the attacker and your Carapace stays put. At 8 stacks you also gain 2% Max Health as Barrier every second, up to 10%.`,
    steps: [
      ["Trait effect", "Retaliation per hit taken", "5% × stacks × Base Retaliation", (v) => `${fmt(0.05 * v.start * v.retaliation)} Retaliation damage`],
      ["Trait effect", "Barrier from max stacks", "min(10%, 2% × ⌊seconds⌋) × Max Health",
        (v) => v.start >= MAX ? `${fmt(Math.min(0.1, 0.02 * Math.floor(v.seconds)) * v.maxHealth)} Barrier` : "0 Barrier (needs 8 Carapace)"],
      ["Keyword: Carapace", "Unleash when hit", "disabled", () => "0 damage (stacks are kept)"],
    ],
    note: "Barrier ticks once per full second at max stacks, capped at 10% of Max Health.",
  });
}
