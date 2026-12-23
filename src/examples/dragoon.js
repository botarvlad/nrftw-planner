import { fmt } from "./registry.js";

export default function register(define) {
  const stacks = (n, name) => `${fmt(n)} ${name} ${n === 1 ? "stack" : "stacks"}`;
  const range = ["Base Basic Attack range (units, assumption)", 3];
  const dodgeCost = ["Base Dodge Stamina Cost", 20];
  const reach = (v) => `${fmt(v.range * 1.5)} units (from ${fmt(v.range)}); Attacks count as Ranged Attacks`;
  const slipCost = (v, n) => `${fmt(v.dodgeCost * (1 - 0.05 * n))} Stamina per Dodge (−${fmt(5 * n)}%)`;

  define("dragoon-spear-s-reach", {
    inputs: { distance: ["Distance to target on the Rune Attack (units)", 8], range },
    scenario: (v) => `You land a Rune Attack from ${fmt(v.distance)} units away. ${v.distance >= 6 ? "That is at least 6 units, so you gain" : "That is closer than 6 units, so only an Aimed Action hit would grant"} Spear's Reach, stretching your Basic Attacks until a Block, Parry or hit ends it.`,
    steps: [
      ["Trait effect", "Rune Attack qualifies", "distance ≥ 6 units", (v) => v.distance >= 6 ? "Yes — Spear's Reach granted" : `No — ${fmt(6 - v.distance)} more units needed`],
      ["Keyword: Spear's Reach", "Basic Attack range", "Base range × 150%", reach],
    ],
    note: "Aimed Action hits grant Spear's Reach at any distance. A Block, a Parry or being hit ends it.",
  });

  define("dragoon-windstep", {
    inputs: { dodges: ["Perfect Dodges", 1, { step: 1 }], dodgeCost },
    scenario: (v) => `You Perfect Dodge ${fmt(v.dodges)} ${v.dodges === 1 ? "time" : "times"} in quick succession, each granting 3 Slipstream, which makes your next Dodges cheaper.`,
    steps: [
      ["Trait effect", "Slipstream gained", "min(6, Perfect Dodges × 3)", (v) => stacks(Math.min(6, v.dodges * 3), "Slipstream")],
      ["Keyword: Slipstream", "Next Dodge cost", "Dodge cost × (1 − 5% × stacks)", (v) => slipCost(v, Math.min(6, v.dodges * 3))],
    ],
    note: "Slipstream lasts 6 seconds, refreshed by gaining a stack. Max 6 stacks.",
  });

  define("dragoon-thunder-veil", {
    inputs: { range },
    scenario: (v) => `While you walk between fights you hold Spear's Reach, so your opening Basic Attack reaches ${fmt(v.range * 1.5)} units and is imbued with Lightning Infusion.`,
    steps: [
      ["Trait effect", "Out of combat", "Spear's Reach + Lightning Infusion", () => "Spear's Reach active with Lightning Infusion"],
      ["Keyword: Spear's Reach", "Basic Attack range", "Base range × 150%", reach],
    ],
    note: "Lightning Infusion has no number in the text. Spear's Reach still ends on a Block, a Parry or being hit.",
  });

  define("dragoon-wind-shear", {
    inputs: { hits: ["Ranged Attack hits", 4, { step: 1 }], dodgeCost, damage: true, crit: ["Critical Hit multiplier (%, assumption)", 150] },
    scenario: (v) => `You land ${fmt(v.hits)} Ranged Attack hits. Each adds 1 Slipstream; every time you reach 6 stacks they are all spent to grant Aegis Strike, turning your next hit into a Critical Hit.`,
    steps: [
      ["Trait effect", "Aegis Strikes granted", "⌊hits ÷ 6⌋", (v) => `${fmt(Math.floor(v.hits / 6))} Aegis Strike`],
      ["Keyword: Slipstream", "Slipstream left afterwards", "hits mod 6", (v) => `${stacks(v.hits % 6, "Slipstream")} → ${slipCost(v, v.hits % 6)}`],
      ["Keyword: Aegis Strike", "Next hit as a Critical Hit", "Base hit damage × Critical multiplier", (v) => v.hits >= 6 ? `${fmt(v.damage * v.crit / 100)} damage` : `${fmt(6 - v.hits)} more Ranged hits needed`],
    ],
    note: "The Critical Hit multiplier is an assumption; Aegis Strike only says the next hit becomes a Critical Hit.",
  });

  define("dragoon-stormborne", {
    inputs: { hits: ["Aimed Action hits", 1, { step: 1 }], max: ["Max Stormlances", 2, { step: 1 }] },
    scenario: (v) => `You land ${fmt(v.hits)} Aimed Action ${v.hits === 1 ? "hit" : "hits"}, each creating 2 Stormlance spears (Max ${fmt(v.max)}). If an Aimed Action kills, you instantly fill to Max Stormlances, ready to launch through the next target.`,
    steps: [
      ["Trait effect", "Stormlances from hits", "min(Max Stormlances, hits × 2)", (v) => `${fmt(Math.min(v.max, v.hits * 2))} Stormlances`],
      ["Trait effect", "Stormlances after an Aimed kill", "Max Stormlances", (v) => `${fmt(v.max)} Stormlances`],
      ["Keyword: Stormlance", "Launched by next Rune Attack or Aimed Action hit", "all current Stormlances", (v) => `${fmt(v.max)} Stormlances launched through the target (each lasts 10 seconds)`],
    ],
    note: "Stormlance damage isn't stated. Base Max Stormlances is 2; other traits can raise it.",
  });

  define("dragoon-failsafe-landing", {
    inputs: { window: ["Base Dodge window (seconds, assumption)", 0.2], range },
    scenario: (v) => `Your Dodge window grows from ${fmt(v.window)} to ${fmt(v.window * 1.25)} seconds, making Perfect Dodges easier; each Perfect Dodge then grants Spear's Reach for a longer follow-up poke.`,
    steps: [
      ["Trait effect", "Dodge window", "Base window × 125%", (v) => `${fmt(v.window * 1.25)} seconds`],
      ["Keyword: Spear's Reach", "Basic Attack range after a Perfect Dodge", "Base range × 150%", reach],
    ],
  });

  define("dragoon-tailwind", {
    inputs: { rune: ["Rune Attacks", 2, { step: 1 }], hitsTaken: ["Times hit afterwards", 0, { step: 1 }], cost: ["Stamina Cost of another action", 30], dodgeCost },
    scenario: (v) => `You cast ${fmt(v.rune)} Rune ${v.rune === 1 ? "Attack" : "Attacks"} (3 Slipstream each) and are then hit ${fmt(v.hitsTaken)} ${v.hitsTaken === 1 ? "time" : "times"} (−3 each). Remaining Slipstream cuts both your Dodge cost and your other actions' Stamina Cost.`,
    steps: [
      ["Trait effect", "Slipstream held", "max(0, min(6, Rune Attacks × 3) − hits × 3)", (v) => stacks(Math.max(0, Math.min(6, v.rune * 3) - v.hitsTaken * 3), "Slipstream")],
      ["Trait effect", "Other action Stamina Cost", "cost × (1 − 2% × stacks)", (v) => { const n = Math.max(0, Math.min(6, v.rune * 3) - v.hitsTaken * 3); return `${fmt(v.cost * (1 - 0.02 * n))} Stamina (−${fmt(2 * n)}%)`; }],
      ["Keyword: Slipstream", "Dodge cost", "Dodge cost × (1 − 5% × stacks)", (v) => slipCost(v, Math.max(0, Math.min(6, v.rune * 3) - v.hitsTaken * 3))],
    ],
    note: "Assumes the hits land after the Rune Attacks. Slipstream lasts 6 seconds, refreshed by gaining a stack.",
  });

  define("dragoon-aiming-discipline", {
    inputs: { attacks: ["Attack hits", 3, { step: 1 }], special: ["Rune Attack / Aimed Action hits", 1, { step: 1 }], damage: ["Aimed Action damage", 100] },
    scenario: (v) => `You land ${fmt(v.attacks)} Attack hits (2 Aim each) and ${fmt(v.special)} Rune/Aimed hits (4 Aim each). At 10 Aim all stacks are spent and your next Aimed Action deals double damage.`,
    steps: [
      ["Trait effect", "Aim built", "min(10, Attack hits × 2 + Rune/Aimed hits × 4)", (v) => stacks(Math.min(10, v.attacks * 2 + v.special * 4), "Aim")],
      ["Keyword: Aim", "Next Aimed Action at 10 stacks", "Aimed Action damage × 200%", (v) => v.attacks * 2 + v.special * 4 >= 10 ? `${fmt(v.damage * 2)} damage` : `${fmt(10 - v.attacks * 2 - v.special * 4)} more Aim needed`],
    ],
  });

  define("dragoon-feint-and-counter", {
    inputs: { current: ["Current Stormlances", 0, { max: 3, step: 1 }] },
    scenario: (v) => `Your Max Stormlances rises from 2 to 3. You Perfect Dodge holding ${fmt(v.current)} Stormlance and your next hit within 3 seconds creates 2 more, ready to be launched by a Rune Attack or Aimed Action.`,
    steps: [
      ["Trait effect", "Max Stormlances", "2 + 1", () => "3 Stormlances"],
      ["Trait effect", "Stormlances after the follow-up hit", "min(3, current + 2)", (v) => `${fmt(Math.min(3, v.current + 2))} Stormlances`],
      ["Keyword: Stormlance", "Launched by next Rune Attack or Aimed Action hit", "all current Stormlances", (v) => `${fmt(Math.min(3, v.current + 2))} Stormlances launched (each lasts 10 seconds)`],
    ],
    note: "Assumes no other trait changes Max Stormlances.",
  });

  define("dragoon-studied-kill", {
    inputs: { quiet: ["Seconds with no enemy within 6 units", 3], damage: ["Aimed Action damage", 100], cost: ["Aimed Action Focus Cost", 50], lance: ["Stormlance damage (assumption)", 50] },
    scenario: (v) => `You keep every enemy out of Nearby range (6 units) for ${fmt(v.quiet)} seconds. ${v.quiet >= 2 ? "That passes the 2-second mark, so" : "Under 2 seconds, so not yet:"} your Aimed Actions and Stormlances hit 15% harder and cost 10% less Focus.`,
    steps: [
      ["Trait effect", "Aimed Action damage", "damage × 115% (after 2 s)", (v) => `${fmt(v.quiet >= 2 ? v.damage * 1.15 : v.damage)} damage`],
      ["Trait effect", "Aimed Action Focus Cost", "cost × 90% (after 2 s)", (v) => `${fmt(v.quiet >= 2 ? v.cost * 0.9 : v.cost)} Focus`],
      ["Trait effect", "Stormlance damage (counts as Aimed Action)", "Stormlance damage × 115%", (v) => `${fmt(v.quiet >= 2 ? v.lance * 1.15 : v.lance)} damage`],
      ["Keyword: Nearby", "Enemy-free radius", "6 units", () => "6 units"],
    ],
    note: "Stormlances don't create new Stormlances while this trait is active.",
  });

  define("dragoon-death-from-above", {
    inputs: { cost: ["Spell Focus Cost", 100], max: ["Max Stormlances", 2, { step: 1 }], damage: ["Base Lightning damage", 100] },
    scenario: (v) => `You hit with a ${fmt(v.cost)}-Focus Spell. ${v.cost >= 100 ? "It qualifies, so" : "It costs under 100, so nothing happens; at 100 Focus"} a delayed strike lands on the target for 100% base Lightning damage per Max Stormlance (${fmt(v.max)}).`,
    steps: [
      ["Trait effect", "Delayed strike", "100% × Base Lightning damage × Max Stormlances", (v) => v.cost >= 100 ? `${fmt(v.damage * v.max)} Lightning damage` : "No strike (Focus Cost below 100)"],
      ["Keyword: Stormlance", "Max Stormlances counted", "Max Stormlances", (v) => `${fmt(v.max)} Stormlances`],
    ],
    note: "Text says \"Focus Cost of 100\"; costs above 100 are treated as qualifying.",
  });

  define("dragoon-slipstream-reversal", {
    inputs: { seconds: ["Seconds in combat with no enemy Nearby", 6], basics: ["Basic Attacks afterwards", 1, { step: 1 }], dodgeCost, range },
    scenario: (v) => `You stay in combat with no enemy Nearby (6 units) for ${fmt(v.seconds)} seconds, gaining 1 Slipstream every 2 seconds. Then ${fmt(v.basics)} Basic ${v.basics === 1 ? "Attack spends" : "Attacks spend"} 3 Slipstream each to grant Spear's Reach.`,
    steps: [
      ["Trait effect", "Slipstream gained", "min(6, ⌊seconds ÷ 2⌋)", (v) => stacks(Math.min(6, Math.floor(v.seconds / 2)), "Slipstream")],
      ["Trait effect", "Spear's Reach activations", "min(Basic Attacks, ⌊stacks ÷ 3⌋)", (v) => `${fmt(Math.min(v.basics, Math.floor(Math.min(6, Math.floor(v.seconds / 2)) / 3)))} grants`],
      ["Keyword: Slipstream", "Left after spending", "stacks − 3 × activations", (v) => { const s = Math.min(6, Math.floor(v.seconds / 2)); const n = s - 3 * Math.min(v.basics, Math.floor(s / 3)); return `${stacks(n, "Slipstream")} → ${slipCost(v, n)}`; }],
      ["Keyword: Spear's Reach", "Basic Attack range", "Base range × 150%", reach],
      ["Keyword: Nearby", "Enemy-free radius", "6 units", () => "6 units"],
    ],
    note: "Assumes 1 Slipstream per 2-second tick. Slipstream lasts 6 seconds, refreshed by gaining a stack.",
  });

  define("dragoon-distance-discipline", {
    inputs: { damage: ["Aimed Action damage", 100], max: ["Max Stormlances before", 2, { step: 1 }] },
    scenario: (v) => `Your Max Stormlances goes from ${fmt(v.max)} to ${fmt(v.max + 1)}. An Aimed Action that normally deals ${fmt(v.damage)} damage can deal up to 30% more, depending on distance.`,
    steps: [
      ["Trait effect", "Max Stormlances", "Max + 1", (v) => `${fmt(v.max + 1)} Stormlances`],
      ["Trait effect", "Aimed Action damage at the full bonus", "damage × 1.30", (v) => `${fmt(v.damage * 1.3)} damage`],
    ],
    note: "The description doesn't give the distance curve or the distance needed for the full bonus.",
  });

  define("dragoon-measured-thrust", {
    inputs: { current: ["Current Stormlances", 1, { step: 1 }], max: ["Max Stormlances", 2, { step: 1 }] },
    scenario: (v) => `You Parry while holding Spear's Reach and ${fmt(v.current)} Stormlance. Spear's Reach stays, 2 Stormlances are created, and every Stormlance you hold launches at the attacker.`,
    steps: [
      ["Trait effect", "Stormlances after the Parry creates 2", "min(Max, current + 2)", (v) => `${fmt(Math.min(v.max, v.current + 2))} Stormlances`],
      ["Keyword: Stormlance", "Launched at the attacker", "all current Stormlances", (v) => `${fmt(Math.min(v.max, v.current + 2))} Stormlances launched`],
      ["Trait effect", "Spear's Reach", "not removed by Parries", () => "Spear's Reach kept"],
    ],
    note: "Stormlance damage isn't stated.",
  });

  define("dragoon-skybreaker", {
    inputs: { slip: ["Current Slipstream stacks", 4, { max: 6, step: 1 }], damage: ["Ranged Attack / Aimed Action damage", 100] },
    scenario: (v) => `You hold ${stacks(v.slip, "Slipstream")}. Your next Ranged Attack or Aimed Action gets +${fmt(5 * v.slip)}% Damage and spends all of them.`,
    steps: [
      ["Trait effect", "Damage bonus", "5% × Slipstream stacks", (v) => `+${fmt(5 * v.slip)}%`],
      ["Trait effect", "Empowered hit", "damage × (1 + 5% × stacks)", (v) => `${fmt(v.damage * (1 + 0.05 * v.slip))} damage`],
      ["Trait effect", "Slipstream afterwards", "0", () => "0 stacks"],
    ],
    note: "Slipstream caps at 6 stacks, so the bonus caps at +30%.",
  });

  define("dragoon-slipstream-recovery", {
    inputs: { slip: ["Current Slipstream stacks", 6, { max: 6, step: 1 }], regen: ["Base Stamina Regeneration (Stamina/s, assumption)", 20] },
    scenario: (v) => `You hold ${stacks(v.slip, "Slipstream")}. ${v.slip >= 6 ? "That is Max Slipstream, so" : "Below Max Slipstream (6), so not yet:"} Stamina Regeneration rises by 50%.`,
    steps: [
      ["Trait effect", "Stamina Regeneration", "regen × 150% at 6 stacks", (v) => `${fmt(v.slip >= 6 ? v.regen * 1.5 : v.regen)} Stamina per second`],
    ],
  });
}
