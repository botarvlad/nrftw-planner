import { fmt } from "./registry.js";

export default function register(define) {
  const stacks = (n, name) => `${fmt(n)} ${name} ${n === 1 ? "stack" : "stacks"}`;
  const retaliation = ["Base Retaliation damage", 100];
  const charged = (v) => `Charged Attack hit: ${fmt(v.damage)} damage; Parry: ${fmt(v.retaliation * 2.5)} Retaliation damage`;
  const counter = (n, v) => n >= 2 ? `Counterstrike ready: ${fmt(v.retaliation * 0.6)} Retaliation damage` : `${fmt(2 - n)} more Counterstrike needed`;

  define("fencer-probing-thrust", {
    inputs: { hits: ["Attack hits on one enemy", 3, { step: 1 }], damage: true, retaliation },
    scenario: (v) => `You land ${fmt(v.hits)} Attack hits on the same enemy, applying 1 Needle Thread each. At 5 stacks a Charged Attack hit or a Parry spends them all for a burst.`,
    steps: [
      ["Trait effect", "Needle Thread applied", "min(5, hits)", (v) => stacks(Math.min(5, v.hits), "Needle Thread")],
      ["Keyword: Needle Thread", "Payoff at 5 stacks", "100% base damage, or 250% base Retaliation on Parry", (v) => v.hits >= 5 ? charged(v) : `${fmt(5 - v.hits)} more hits needed`],
    ],
    note: "Needle Thread builds on one enemy at a time.",
  });

  define("fencer-keen-eye", {
    inputs: { window: ["Base Parry window (seconds, assumption)", 0.2] },
    scenario: (v) => `Your Parry window grows from ${fmt(v.window)} to ${fmt(v.window * 1.15)} seconds, so mistimed Parries succeed more often.`,
    steps: [["Trait effect", "Parry window", "window × 115%", (v) => `${fmt(v.window * 1.15)} seconds`]],
  });

  define("fencer-light-footwork", {
    inputs: { health: ["Current Health (%)", 95, { max: 100 }], regen: ["Base Stamina Regeneration (Stamina/s, assumption)", 20] },
    scenario: (v) => `You are at ${fmt(v.health)}% Health. ${v.health > 90 ? "That is above 90%, so" : "At 90% or less, so not now:"} Stamina Regeneration is 15% faster.`,
    steps: [["Trait effect", "Stamina Regeneration", "regen × 115% above 90% Health", (v) => `${fmt(v.health > 90 ? v.regen * 1.15 : v.regen)} Stamina per second`]],
  });

  define("fencer-slip-the-blade", {
    inputs: { dodges: ["Perfect Dodges", 2, { step: 1 }], retaliation },
    scenario: (v) => `You Perfect Dodge ${fmt(v.dodges)} ${v.dodges === 1 ? "time" : "times"}, each granting 1 Counterstrike. At 2 stacks, your next Attack made as an enemy's attack lands Parries it and strikes back.`,
    steps: [
      ["Trait effect", "Counterstrike gained", "min(2, Perfect Dodges)", (v) => stacks(Math.min(2, v.dodges), "Counterstrike")],
      ["Keyword: Counterstrike", "Payoff at 2 stacks", "60% × Base Retaliation damage", (v) => counter(Math.min(2, v.dodges), v)],
    ],
  });

  define("fencer-measured-reply", {
    inputs: { since: ["Seconds since you last hit an enemy", 2], retaliation },
    scenario: (v) => `You hit an enemy and Parry its counterattack ${fmt(v.since)} seconds later. ${v.since <= 4 ? "That is within 4 seconds, so" : "That is past 4 seconds, so not this time:"} the attacker's Needle Thread is filled to 5 stacks.`,
    steps: [
      ["Trait effect", "Attacker's Needle Thread", "filled to 5 within 4 s", (v) => v.since <= 4 ? stacks(5, "Needle Thread") : "unchanged"],
      ["Keyword: Needle Thread", "Next Parry spends all stacks", "250% × Base Retaliation damage", (v) => v.since <= 4 ? `${fmt(v.retaliation * 2.5)} Retaliation damage` : "no payoff yet"],
    ],
    note: "Whether the filling Parry also spends the stacks isn't stated; the payoff is shown for the next spend.",
  });

  define("fencer-stop-hit", {
    inputs: { hits: ["Perfect Charged Attack hits", 2, { step: 1 }], retaliation },
    scenario: (v) => `You land ${fmt(v.hits)} Perfect Charged Attack ${v.hits === 1 ? "hit" : "hits"}, each granting 1 Counterstrike. At 2 stacks your next Attack into an enemy's swing Parries it.`,
    steps: [
      ["Trait effect", "Counterstrike gained", "min(2, hits)", (v) => stacks(Math.min(2, v.hits), "Counterstrike")],
      ["Keyword: Counterstrike", "Payoff at 2 stacks", "60% × Base Retaliation damage", (v) => counter(Math.min(2, v.hits), v)],
    ],
  });

  define("fencer-cutting-reply", {
    inputs: { parries: ["Parries", 1, { step: 1 }], retaliation },
    scenario: (v) => `You Parry ${fmt(v.parries)} ${v.parries === 1 ? "attack" : "attacks"}; each one cuts the attacker for 80% base Retaliation damage.`,
    steps: [
      ["Trait effect", "Per Parry", "80% × Base Retaliation damage", (v) => `${fmt(v.retaliation * 0.8)} Retaliation damage`],
      ["Trait effect", "Total", "per Parry × Parries", (v) => `${fmt(v.retaliation * 0.8 * v.parries)} Retaliation damage`],
    ],
  });

  define("fencer-still-mind", {
    inputs: { maxFocus: true, parries: ["Parries", 1, { step: 1 }] },
    scenario: (v) => `With ${fmt(v.maxFocus)} Max Focus, each Parry restores ${fmt(v.maxFocus * 0.2)} Focus. You Parry ${fmt(v.parries)} ${v.parries === 1 ? "time" : "times"}.`,
    steps: [
      ["Trait effect", "Per Parry", "20% × Max Focus", (v) => `${fmt(v.maxFocus * 0.2)} Focus`],
      ["Trait effect", "Total restored", "per Parry × Parries (up to Max Focus)", (v) => `${fmt(Math.min(v.maxFocus, v.maxFocus * 0.2 * v.parries))} Focus`],
    ],
  });

  define("fencer-answering-steel", {
    inputs: { since: ["Seconds after the Parry", 1], damage: true, retaliation },
    scenario: (v) => `You Parry, then land your next hit ${fmt(v.since)} seconds later. ${v.since <= 2 ? "Within 2 seconds, so" : "Too late (over 2 seconds), so not this time:"} the target's Needle Thread is filled to 5 stacks, ready to be spent.`,
    steps: [
      ["Trait effect", "Target's Needle Thread", "filled to 5 within 2 s", (v) => v.since <= 2 ? stacks(5, "Needle Thread") : "unchanged"],
      ["Keyword: Needle Thread", "Spending the full stacks", "100% base damage, or 250% base Retaliation on Parry", (v) => v.since <= 2 ? charged(v) : "no payoff yet"],
    ],
  });

  define("fencer-unbroken-advance", {
    inputs: { hits: ["Attack hits within 5 s of a Parry", 2, { step: 1 }], start: ["Starting Needle Thread stacks", 0, { max: 5, step: 1 }], damage: true, retaliation },
    scenario: (v) => `After a Parry you land ${fmt(v.hits)} Attack hits within 5 seconds, each applying 3 Needle Thread instead of 1, starting from ${stacks(v.start, "Needle Thread")}.`,
    steps: [
      ["Trait effect", "Needle Thread on the target", "min(5, start + hits × 3)", (v) => stacks(Math.min(5, v.start + v.hits * 3), "Needle Thread")],
      ["Keyword: Needle Thread", "Payoff at 5 stacks", "100% base damage, or 250% base Retaliation on Parry", (v) => v.start + v.hits * 3 >= 5 ? charged(v) : `${fmt(5 - v.start - v.hits * 3)} more stacks needed`],
    ],
  });

  define("fencer-razor-s-edge", {
    inputs: { parries: ["Parries without being hit or Blocking", 2, { step: 1 }], damage: true, window: ["Base Parry window (seconds, assumption)", 0.2] },
    scenario: (v) => `You chain ${fmt(v.parries)} Parries without being hit or Blocking, each adding +10% Damage (max 3 stacks). The trade-off: your Parry window shrinks by 15%.`,
    steps: [
      ["Trait effect", "Damage stacks", "min(3, Parries)", (v) => `${fmt(Math.min(3, v.parries))} stacks (+${fmt(10 * Math.min(3, v.parries))}% Damage)`],
      ["Trait effect", "Hit damage", "damage × (1 + 10% × stacks)", (v) => `${fmt(v.damage * (1 + 0.1 * Math.min(3, v.parries)))} damage`],
      ["Trait effect", "Parry window", "window × 85%", (v) => `${fmt(v.window * 0.85)} seconds`],
    ],
    note: "Being hit or Blocking removes all stacks.",
  });

  define("fencer-time-thrust", {
    inputs: { parries: ["Parries", 1, { step: 1 }], retaliation },
    scenario: (v) => `You Parry ${fmt(v.parries)} ${v.parries === 1 ? "time" : "times"}; each grants 2 Counterstrike, so a single Parry fills it and your next Attack into an enemy swing Parries it.`,
    steps: [
      ["Trait effect", "Counterstrike gained", "min(2, Parries × 2)", (v) => stacks(Math.min(2, v.parries * 2), "Counterstrike")],
      ["Keyword: Counterstrike", "Payoff at 2 stacks", "60% × Base Retaliation damage", (v) => counter(Math.min(2, v.parries * 2), v)],
    ],
  });

  define("fencer-through-the-guard", {
    inputs: { damage: true, crit: ["Base Critical Damage (% of hit, assumption)", 150] },
    scenario: (v) => `After a Counterstrike, your next ${fmt(v.damage)}-damage hit is a guaranteed Critical Hit, and its Critical Damage is raised from ${fmt(v.crit)}% to ${fmt(v.crit + 100)}%.`,
    steps: [
      ["Trait effect", "Normal Critical Hit", "damage × Critical Damage", (v) => `${fmt(v.damage * v.crit / 100)} damage`],
      ["Trait effect", "Hit after a Counterstrike", "damage × (Critical Damage + 100%)", (v) => `${fmt(v.damage * (v.crit + 100) / 100)} damage`],
    ],
    note: "Assumes the +100% Critical Damage adds to the Critical Damage percentage; the base value is an assumption.",
  });

  define("fencer-runic-counter", {
    inputs: { retaliation },
    scenario: (v) => `Counterstrike now also triggers while you cast Spells, and instead of 60% it always deals 200% base Retaliation damage: ${fmt(v.retaliation * 2)} instead of ${fmt(v.retaliation * 0.6)}.`,
    steps: [
      ["Trait effect", "Counterstrike without the trait", "60% × Base Retaliation damage", (v) => `${fmt(v.retaliation * 0.6)} Retaliation damage`],
      ["Trait effect", "Counterstrike with the trait", "200% × Base Retaliation damage", (v) => `${fmt(v.retaliation * 2)} Retaliation damage`],
    ],
  });

  define("fencer-mortal-point", {
    inputs: { health: ["Enemy Health (%)", 15, { max: 100 }], retaliation },
    scenario: (v) => `Charged Attacks stop spending Needle Thread; only Parries do. You Parry an enemy at ${fmt(v.health)}% Health with full Needle Thread: ${v.health < 20 ? "below 20%, so it dies outright" : "not below 20%, so it survives"}. A boss would take 350% base Retaliation damage instead.`,
    steps: [
      ["Trait effect", "Normal enemy", "killed if Health < 20%", (v) => v.health < 20 ? "Killed" : "Not killed (Health at or above 20%)"],
      ["Trait effect", "Boss", "350% × Base Retaliation damage", (v) => `${fmt(v.retaliation * 3.5)} Retaliation damage`],
    ],
    note: "The text doesn't say what a Parry spend does to a normal enemy above 20%; Needle Thread's normal 250% Retaliation likely still applies.",
  });

  define("fencer-unbroken-flow", {
    inputs: { prior: ["Previous Needle Thread spends (without being hit or Blocking)", 2, { step: 1 }], damage: true, retaliation, apply: ["Needle Thread a hit normally applies", 1, { step: 1 }] },
    scenario: (v) => `You have already spent Needle Thread ${fmt(v.prior)} ${v.prior === 1 ? "time" : "times"} without being hit or Blocking, so your next spend has +${fmt(Math.min(150, 50 * v.prior))}% base Damage, and your hits apply ${fmt(v.apply * 2)} Needle Thread instead of ${fmt(v.apply)}.`,
    steps: [
      ["Trait effect", "Base Damage bonus", "min(150%, 50% × previous spends)", (v) => `+${fmt(Math.min(150, 50 * v.prior))}%`],
      ["Trait effect", "Charged Attack spend", "100% × base damage × (1 + bonus)", (v) => `${fmt(v.damage * (1 + Math.min(1.5, 0.5 * v.prior)))} damage`],
      ["Trait effect", "Parry spend", "250% × base Retaliation × (1 + bonus)", (v) => `${fmt(v.retaliation * 2.5 * (1 + Math.min(1.5, 0.5 * v.prior)))} Retaliation damage`],
      ["Trait effect", "Needle Thread applied per hit", "normal × 2", (v) => `${fmt(v.apply * 2)} stacks`],
    ],
    note: "Being hit or Blocking resets the bonus. Assumes the bonus multiplies the Needle Thread payoff's base damage.",
  });
}
