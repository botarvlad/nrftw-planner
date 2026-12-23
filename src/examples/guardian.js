import { fmt } from "./registry.js";

export default function register(define) {
  const stacks = (n, name) => `${fmt(n)} ${name} ${n === 1 ? "stack" : "stacks"}`;
  const poise = ["Base Poise damage of your Attack", 100];
  const retaliation = ["Base Retaliation damage", 100];
  const aegisStrike = (n, v) => n >= 4 ? `Aegis Strike: Critical Hit with ${fmt(v.poise * 1.25)} Poise damage (from ${fmt(v.poise)})` : `${fmt(4 - n)} more Aegis needed`;

  define("guardian-steady-cadence", {
    inputs: { hits: ["Attack hits", 4, { step: 1 }], poise },
    scenario: (v) => `You land ${fmt(v.hits)} Attack hits, each granting 1 Aegis. At 4 Aegis your next Attack becomes an Aegis Strike.`,
    steps: [
      ["Trait effect", "Aegis gained", "min(4, hits)", (v) => stacks(Math.min(4, v.hits), "Aegis")],
      ["Keyword: Aegis", "Next Attack at 4 stacks", "Critical Hit, Poise damage × 125%", (v) => aegisStrike(Math.min(4, v.hits), v)],
    ],
  });

  define("guardian-consecrated-mail", {
    inputs: { maxHealth: true, seconds: ["Seconds elapsed", 6] },
    scenario: (v) => `With ${fmt(v.maxHealth)} Max Health you gain ${fmt(v.maxHealth * 0.01)} Barrier every second. After ${fmt(v.seconds)} seconds you hold a Barrier capped at ${fmt(v.maxHealth * 0.1)}.`,
    steps: [["Trait effect", "Barrier", "min(10%, 1% × ⌊seconds⌋) × Max Health", (v) => `${fmt(Math.min(0.1, 0.01 * Math.floor(v.seconds)) * v.maxHealth)} Barrier`]],
    note: "Assumes the Barrier isn't damaged in between.",
  });

  define("guardian-hallowed-guard", {
    inputs: { through: ["Damage you'd take from a blocked hit", 50] },
    scenario: (v) => `An enemy hit gets through your Block for ${fmt(v.through)} damage; Hallowed Guard cuts it by 20% to ${fmt(v.through * 0.8)}.`,
    steps: [["Trait effect", "Damage taken", "blocked damage × 80%", (v) => `${fmt(v.through * 0.8)} damage`]],
  });

  define("guardian-suppress", {
    inputs: { damage: true },
    scenario: (v) => `Your ${fmt(v.damage)}-damage Attack Interrupts an enemy mid-swing and deals an extra ${fmt(v.damage * 0.3)} base damage.`,
    steps: [
      ["Trait effect", "Extra damage", "30% × Base hit damage", (v) => `${fmt(v.damage * 0.3)} damage`],
      ["Trait effect", "Total for the Interrupting hit", "Base hit damage × 130%", (v) => `${fmt(v.damage * 1.3)} damage`],
    ],
  });

  define("guardian-aegis-charge", {
    inputs: { blocks: ["Blocks", 1, { step: 1 }], start: ["Starting Aegis stacks", 2, { max: 4, step: 1 }], poise },
    scenario: (v) => `You Block ${fmt(v.blocks)} ${v.blocks === 1 ? "attack" : "attacks"} while holding ${stacks(v.start, "Aegis")}; each Block adds 2 Aegis toward an Aegis Strike.`,
    steps: [
      ["Trait effect", "Aegis after Blocking", "min(4, start + Blocks × 2)", (v) => stacks(Math.min(4, v.start + v.blocks * 2), "Aegis")],
      ["Keyword: Aegis", "Next Attack at 4 stacks", "Critical Hit, Poise damage × 125%", (v) => aegisStrike(Math.min(4, v.start + v.blocks * 2), v)],
    ],
  });

  define("guardian-magnificent-sword", {
    inputs: { damage: true, crit: ["Base Critical Damage (% of hit, assumption)", 150] },
    scenario: (v) => `At full Health, your Critical Hits with a ${fmt(v.damage)}-damage attack deal ${fmt(v.crit + 30)}% instead of ${fmt(v.crit)}%.`,
    steps: [
      ["Trait effect", "Critical Hit normally", "damage × Critical Damage", (v) => `${fmt(v.damage * v.crit / 100)} damage`],
      ["Trait effect", "Critical Hit at full Health", "damage × (Critical Damage + 30%)", (v) => `${fmt(v.damage * (v.crit + 30) / 100)} damage`],
    ],
    note: "Assumes the +30% adds to the Critical Damage percentage; the base value is an assumption.",
  });

  define("guardian-answering-blow", {
    inputs: { since: ["Seconds since the Block, Parry or Perfect Dodge", 2], poise },
    scenario: (v) => `You Block, then land a Charged Attack ${fmt(v.since)} seconds later. ${v.since <= 4 ? "Within 4 seconds, so it" : "After 4 seconds, so it no longer"} becomes an Aegis Strike.`,
    steps: [
      ["Trait effect", "Charged Attack within 4 s", "becomes an Aegis Strike", (v) => v.since <= 4 ? "Aegis Strike" : "Normal Charged Attack"],
      ["Keyword: Aegis", "Aegis Strike", "Critical Hit, Poise damage × 125%", (v) => v.since <= 4 ? `Critical Hit with ${fmt(v.poise * 1.25)} Poise damage` : `${fmt(v.poise)} Poise damage, no Critical Hit`],
    ],
    note: "Doesn't spend or need Aegis stacks.",
  });

  const retributionGained = (v, threshold, grant) =>
    Math.min(15 - v.startingStacks, Math.floor((v.hit * 100) / (v.maxHealth * threshold)) * grant);
  const retributionDamage = (v, threshold, grant) =>
    `${fmt((v.startingStacks + retributionGained(v, threshold, grant)) * v.retaliation / 10)} Retaliation damage`;

  define("guardian-take-the-weight", {
    inputs: {
      maxHealth: true,
      hit: ["Damage blocked or parried", 100],
      startingStacks: ["Starting Retribution stacks", 0, { max: 15, step: 1 }],
      retaliation: ["Base Retaliation damage", 100],
    },
    scenario: (v) => `With ${fmt(v.maxHealth)} Max Health, a Block counts every ${fmt(v.maxHealth * 0.04)} damage blocked and a Parry every ${fmt(v.maxHealth * 0.02)}. Blocking a ${fmt(v.hit)}-damage hit therefore builds Retribution, which your next Attack hit unleashes as Retaliation damage.`,
    steps: [
      ["Trait effect: Block", "Retribution gained", "min(15 − current, ⌊damage ÷ (4% × Max Health)⌋ × 1)",
        (v) => stacks(retributionGained(v, 4, 1), "Retribution")],
      ["Keyword: Retribution", "Next Attack hit after the Block", "total stacks × 10% × Base Retaliation damage",
        (v) => retributionDamage(v, 4, 1)],
      ["Trait effect: Parry", "Retribution gained", "min(15 − current, ⌊damage ÷ (2% × Max Health)⌋ × 2)",
        (v) => stacks(retributionGained(v, 2, 2), "Retribution")],
      ["Keyword: Retribution", "Next Attack hit after the Parry", "total stacks × 10% × Base Retaliation damage",
        (v) => retributionDamage(v, 2, 2)],
    ],
    note: "Block and Parry are alternative outcomes for the same hit. Only complete thresholds count, and Retribution caps at 15 stacks.",
  });

  define("guardian-smite-the-fallen", {
    inputs: { health: ["Current Health (%)", 100, { max: 100 }], basic: ["Normal Attack hits", 1, { step: 1 }], charged: ["Charged Attack hits", 0, { step: 1 }], perfect: ["Perfect Charged Attack hits", 1, { step: 1 }], poise },
    scenario: (v) => `At ${fmt(v.health)}% Health you land ${fmt(v.basic)} normal, ${fmt(v.charged)} Charged and ${fmt(v.perfect)} Perfect Charged hits. ${v.health >= 100 ? "At full Health they grant 1, 2 and 3 Aegis each." : "Not at full Health, so no Aegis is granted."}`,
    steps: [
      ["Trait effect", "Aegis gained", "min(4, normal + 2 × Charged + 3 × Perfect Charged) at full Health", (v) => stacks(v.health >= 100 ? Math.min(4, v.basic + 2 * v.charged + 3 * v.perfect) : 0, "Aegis")],
      ["Keyword: Aegis", "Next Attack at 4 stacks", "Critical Hit, Poise damage × 125%", (v) => aegisStrike(v.health >= 100 ? Math.min(4, v.basic + 2 * v.charged + 3 * v.perfect) : 0, v)],
    ],
  });

  define("guardian-holy-step", {
    inputs: { maxHealth: true, dodges: ["Perfect Dodges", 2, { step: 1 }] },
    scenario: (v) => `You Perfect Dodge ${fmt(v.dodges)} ${v.dodges === 1 ? "time" : "times"}, gaining 1 Mend each. With ${fmt(v.maxHealth)} Max Health, Mend heals ${fmt(v.maxHealth * 0.05)} Health every 2 seconds.`,
    steps: [
      ["Trait effect", "Mend gained", "min(9, Perfect Dodges)", (v) => stacks(Math.min(9, v.dodges), "Mend")],
      ["Keyword: Mend", "Heal per tick", "5% × Max Health every 2 seconds", (v) => `${fmt(v.maxHealth * 0.05)} Health`],
      ["Keyword: Mend", "Total if each stack is one tick", "stacks × 5% × Max Health over stacks × 2 s", (v) => `${fmt(Math.min(9, v.dodges) * v.maxHealth * 0.05)} Health over ${fmt(Math.min(9, v.dodges) * 2)} seconds`],
    ],
    note: "Mend's stack consumption isn't spelled out; the total assumes each stack provides one 2-second heal.",
  });

  define("guardian-sworn-shield", {
    inputs: { parries: ["Parries with a shield", 1, { step: 1 }], start: ["Starting Aegis stacks", 0, { max: 4, step: 1 }], poise },
    scenario: (v) => `With a shield equipped you Parry ${fmt(v.parries)} ${v.parries === 1 ? "time" : "times"}; each Parry grants 4 Aegis, enough to fill it and make your next Attack an Aegis Strike.`,
    steps: [
      ["Trait effect", "Aegis after Parrying", "min(4, start + Parries × 4)", (v) => stacks(Math.min(4, v.start + v.parries * 4), "Aegis")],
      ["Keyword: Aegis", "Next Attack at 4 stacks", "Critical Hit, Poise damage × 125%", (v) => aegisStrike(Math.min(4, v.start + v.parries * 4), v)],
    ],
  });

  define("guardian-guardian-angel", {
    inputs: { maxHealth: true },
    scenario: (v) => `With ${fmt(v.maxHealth)} Max Health, dropping to Low Health wraps you in a ${fmt(v.maxHealth * 0.5)} Barrier that lasts until combat ends.`,
    steps: [
      ["Trait effect", "Barrier", "50% × Max Health", (v) => `${fmt(v.maxHealth * 0.5)} Barrier`],
      ["Trait effect", "Cooldown", "3 minutes", () => "180 seconds"],
    ],
    note: "Triggers once every 3 minutes.",
  });

  define("guardian-shield-doctrine", {
    inputs: { maxHealth: true, startingStacks: ["Starting Retribution stacks", 0, { max: 15, step: 1 }], retaliation },
    scenario: (v) => `You Block one attack. With a Light Shield you get 50 Focus back; with a Medium Shield a ${fmt(v.maxHealth * 0.1)} Barrier; with a Great Shield 5 Retribution, unleashed by your next Attack hit.`,
    steps: [
      ["Trait effect: Light Shield", "Focus restored", "50 Focus per eligible Block", () => "50 Focus"],
      ["Trait effect: Medium Shield", "Barrier granted", "10% × Max Health", (v) => `${fmt(v.maxHealth * 0.1)} Barrier`],
      ["Trait effect: Great Shield", "Retribution after one Block", "min(15, starting stacks + 5)", (v) => stacks(Math.min(15, v.startingStacks + 5), "Retribution")],
      ["Keyword: Retribution", "Next Attack hit", "total stacks × 10% × Base Retaliation damage", (v) => `${fmt(Math.min(15, v.startingStacks + 5) * 0.1 * v.retaliation)} Retaliation damage`],
    ],
    note: "Compares one eligible Block per shield type. The Light and Medium Shield effects each apply once every 10 seconds; a Great Shield also lets you move while Blocking.",
  });

  define("guardian-divine-repulse", {
    inputs: { aegis: ["Current Aegis stacks", 4, { max: 4, step: 1 }], retaliation },
    scenario: (v) => `You Parry while holding ${stacks(v.aegis, "Aegis")}. ${v.aegis >= 4 ? "At 4 or more, the attacker is Knocked Down and" : "Below 4, so nothing extra happens; at 4 it would be Knocked Down and"} takes 100% base Retaliation damage.`,
    steps: [["Trait effect", "Parry at 4+ Aegis", "Knock Down + 100% × Base Retaliation damage", (v) => v.aegis >= 4 ? `Knocked Down, ${fmt(v.retaliation)} Retaliation damage` : `${fmt(4 - v.aegis)} more Aegis needed`]],
  });

  define("guardian-divine-retribution", {
    inputs: { stacks: ["Retribution stacks", 15, { max: 15, step: 1 }], retaliation: ["Base Lightning Retaliation damage", 100] },
    scenario: (v) => `You hold ${stacks(v.stacks, "Retribution")}. Attacks no longer unleash it; your next Spell hit does, calling a lightning bolt for 15% Retaliation damage per stack instead of 10%.`,
    steps: [
      ["Trait effect", "Bolt damage", "stacks × 15% × Base Retaliation damage", (v) => `${fmt(v.stacks * 0.15 * v.retaliation)} Lightning Retaliation damage`],
      ["Trait effect", "Normal Retribution for comparison", "stacks × 10% × Base Retaliation damage", (v) => `${fmt(v.stacks * 0.1 * v.retaliation)} Retaliation damage`],
    ],
    note: "The description reads \"Lightning V Retaliation damage\"; modeled as Lightning Retaliation damage.",
  });

  define("guardian-hallowed-bulwark", {
    inputs: { maxHealth: true, stacks: ["Retribution stacks unleashed", 15, { max: 15, step: 1 }], retaliation },
    scenario: (v) => `You unleash ${stacks(v.stacks, "Retribution")}. ${v.stacks >= 15 ? "That's the full 15, so you and allies within 5 units each gain" : "Fewer than 15, so no Barrier; at 15 you and allies within 5 units would gain"} a ${fmt(v.maxHealth * 0.15)} Barrier.`,
    steps: [
      ["Trait effect", "Barrier (you and allies within 5 units)", "15% × Max Health at 15 stacks", (v) => v.stacks >= 15 ? `${fmt(v.maxHealth * 0.15)} Barrier each` : "No Barrier"],
      ["Trait effect", "Retribution damage", "stacks × 10% × Base Retaliation damage", (v) => `${fmt(v.stacks * 0.1 * v.retaliation)} Retaliation damage`],
    ],
    note: "Allies' Barrier is computed from your Max Health.",
  });
}
