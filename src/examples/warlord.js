import { fmt } from "./registry.js";

export default function register(define) {
  const stacks = (n, name) => `${fmt(n)} ${name} ${n === 1 ? "stack" : "stacks"}`;
  const blobs = (n) => `${fmt(n)} Blood ${n === 1 ? "Blob" : "Blobs"}`;
  const serrationRows = (count) => [
    ["Keyword: Serration", "Damage bonus", "stacks × 2.5%", (v) => `+${fmt(count(v) * 2.5)}% damage (${fmt(v.damage * (1 + count(v) * 0.025))} per ${fmt(v.damage)}-damage hit)`],
    ["Keyword: Serration", "Next Rune Attack hit rips out", "⌊stacks ÷ 2⌋ Blood Blobs", (v) => `${blobs(Math.floor(count(v) / 2))} (each heals ${fmt(v.maxHealth * 0.04)} Health)`],
  ];
  const lustRows = (count) => [
    ["Keyword: Bloodlust", "Unleash at max (4) stacks", "stacks = 4 ?", (v) => (count(v) >= 4 ? "Next Attack unleashes Bloodlust (+25% Attack Speed)" : `${fmt(4 - count(v))} more Bloodlust needed`)],
    ["Keyword: Bloodlust", "Unleashing Attack damage", "hit × 1.25 (× 1.5 vs Bleeding)", (v) => `${fmt(v.damage * (v.bleeding ? 1.5 : 1.25))} damage`],
  ];
  const twoHand = ["Two-handed weapon (1 = yes, 0 = no)", 0, { max: 1, step: 1 }];
  const bleeding = ["Target is Bleeding (1 = yes, 0 = no)", 1, { max: 1, step: 1 }];

  define("warlord-hack", {
    inputs: { hits: ["Attack hits", 3, { step: 1 }], twoHanded: twoHand, damage: true, bleeding },
    scenario: (v) => `You land ${fmt(v.hits)} Attack hits with a ${v.twoHanded ? "two-handed" : "one-handed"} weapon, gaining ${v.twoHanded ? 2 : 1} Bloodlust each. At 4 Bloodlust your next Attack unleashes it for extra Bleed damage and makes enemies Bleed.`,
    steps: [
      ["Trait effect", "Bloodlust gained", "min(4, hits × (1 or 2 two-handed))", (v) => stacks(Math.min(4, v.hits * (v.twoHanded ? 2 : 1)), "Bloodlust")],
      ...lustRows((v) => Math.min(4, v.hits * (v.twoHanded ? 2 : 1))),
    ],
  });

  const coag = (v) => Math.min(8, Math.floor(v.lost / Math.max(0.01, v.maxHealth * 0.1)) * 2);
  define("warlord-coagulate", {
    inputs: { maxHealth: true, lost: ["Health lost", 350], damage: true },
    scenario: (v) => `You lose ${fmt(v.lost)} Health. Every ${fmt(v.maxHealth * 0.1)} lost (10% of Max Health) grants 2 Serration, boosting your damage and loading your next Rune Attack with Blood Blobs.`,
    steps: [
      ["Trait effect", "Serration gained", "min(8, ⌊Health lost ÷ (10% × Max Health)⌋ × 2)", (v) => stacks(coag(v), "Serration")],
      ...serrationRows(coag),
    ],
  });

  define("warlord-blood-drinker", {
    inputs: { lifesteal: ["Base Lifesteal (%)", 5], damage: ["Damage dealt to a Bleeding enemy", 200] },
    scenario: (v) => `Against a Bleeding enemy your Lifesteal rises from ${fmt(v.lifesteal)}% to ${fmt(v.lifesteal + 10)}%, so a ${fmt(v.damage)}-damage hit heals more.`,
    steps: [
      ["Trait effect", "Lifesteal vs Bleeding", "base + 10%", (v) => `${fmt(v.lifesteal + 10)}%`],
      ["Trait effect", "Healing from the hit", "damage × Lifesteal", (v) => `${fmt(v.damage * (v.lifesteal + 10) / 100)} Health (was ${fmt(v.damage * v.lifesteal / 100)})`],
    ],
    note: "The 10% is modeled as added percentage points of Lifesteal.",
  });

  const firstCut = (v) => Math.min(8, Math.floor(v.bleed / 50));
  define("warlord-first-cut", {
    inputs: { maxHealth: true, bleed: ["Bleed buildup applied (%)", 150], damage: true },
    scenario: (v) => `You apply ${fmt(v.bleed)}% Bleed buildup; every full 50% grants 1 Serration.`,
    steps: [
      ["Trait effect", "Serration gained", "min(8, ⌊Bleed buildup ÷ 50%⌋)", (v) => stacks(firstCut(v), "Serration")],
      ...serrationRows(firstCut),
    ],
  });

  define("warlord-bloodiron", {
    inputs: {},
    scenario: "You gain Bleed Infusion: your weapon is infused with Bleed, so its hits build Bleed on enemies — letting traits like Blood Drinker and Reckless Butcher (which need Bleeding targets) switch on without a Bleed weapon.",
    steps: [],
    note: "The trait text gives no numbers; Bleed buildup depends on the Infusion.",
  });

  define("warlord-blood-rain", {
    inputs: { maxHealth: true, runeHits: ["Rune Attack hits", 1, { step: 1 }], serration: ["Current Serration", 0, { max: 8, step: 1 }] },
    scenario: (v) => `Your Rune Attack lands ${fmt(v.runeHits)} ${v.runeHits === 1 ? "hit" : "hits"}, ripping out ${fmt(v.runeHits * 2)} extra Blood Blobs; picking each one up heals and grants Serration.`,
    steps: [
      ["Trait effect", "Blood Blobs ripped out", "Rune Attack hits × 2", (v) => blobs(v.runeHits * 2)],
      ["Keyword: Blood Blob", "Healing from picking them up", "Blobs × 4% × Max Health", (v) => `${fmt(v.runeHits * 2 * v.maxHealth * 0.04)} Health`],
      ["Keyword: Blood Blob", "Serration after pickup", "min(8, current + Blobs)", (v) => stacks(Math.min(8, v.serration + v.runeHits * 2), "Serration")],
    ],
  });

  define("warlord-reckless-butcher", {
    inputs: { damage: true },
    scenario: (v) => `Your ${fmt(v.damage)}-damage hit lands on a Bleeding enemy and deals ${fmt(v.damage * 1.1)} instead.`,
    steps: [["Trait effect", "Damage vs Bleeding", "hit × 1.1", (v) => `${fmt(v.damage * 1.1)} damage`]],
  });

  const gutting = (v) => Math.min(8, v.dodges * 2);
  define("warlord-gutting-step", {
    inputs: { maxHealth: true, dodges: ["Perfect Dodges", 2, { step: 1 }], damage: true },
    scenario: (v) => `You Perfect Dodge ${fmt(v.dodges)} times, gaining 2 Serration each.`,
    steps: [
      ["Trait effect", "Serration gained", "min(8, Perfect Dodges × 2)", (v) => stacks(gutting(v), "Serration")],
      ...serrationRows(gutting),
    ],
  });

  define("warlord-tear-them-apart", {
    inputs: { maxHealth: true, damage: ["Charged Attack damage", 150], bleeding },
    scenario: (v) => `Every Charged Attack now carries the Bloodlust bonus without needing 4 stacks, but costs ${fmt(v.maxHealth * 0.2)} Health (20% of Max Health).`,
    steps: [
      ["Keyword: Bloodlust", "Charged Attack damage", "hit × 1.25 (× 1.5 vs Bleeding)", (v) => `${fmt(v.damage * (v.bleeding ? 1.5 : 1.25))} damage, +25% Attack Speed`],
      ["Trait effect", "Health cost per Charged Attack", "20% × Max Health", (v) => `${fmt(v.maxHealth * 0.2)} Health`],
    ],
    note: "Assumes the Bloodlust bonus is the +25% Attack Speed and +25%/+50% damage from the keyword.",
  });

  define("warlord-blood-offering", {
    inputs: { maxHealth: true, runeAttacks: ["Rune Attacks used", 3, { step: 1 }], damage: true },
    scenario: (v) => `You use ${fmt(v.runeAttacks)} Rune Attacks, each granting 2 Serration and costing ${fmt(v.maxHealth * 0.05)} Health. Serration is only spent once it reaches 8.`,
    steps: [
      ["Trait effect", "Serration gained", "min(8, Rune Attacks × 2)", (v) => stacks(Math.min(8, v.runeAttacks * 2), "Serration")],
      ["Trait effect", "Health paid", "Rune Attacks × 5% × Max Health", (v) => `${fmt(v.runeAttacks * v.maxHealth * 0.05)} Health`],
      ["Keyword: Serration", "Damage bonus", "stacks × 2.5%", (v) => `+${fmt(Math.min(8, v.runeAttacks * 2) * 2.5)}% damage`],
      ["Keyword: Serration", "Rune Attack hit at max stacks", "8 stacks ÷ 2 = 4 Blood Blobs", (v) => (v.runeAttacks * 2 >= 8 ? `${blobs(4)} (${fmt(4 * v.maxHealth * 0.04)} Health if all picked up)` : "Not at 8 stacks yet — nothing spent")],
    ],
  });

  const mob = (v) => Math.min(4, (v.hits + v.parries + v.dodges) * (v.twoHanded ? 2 : 1));
  define("warlord-master-of-battle", {
    inputs: { hits: ["Attack and Rune Attack hits", 1, { step: 1 }], parries: ["Parries", 1, { step: 1 }], dodges: ["Perfect Dodges", 1, { step: 1 }], twoHanded: twoHand, damage: true, bleeding },
    scenario: (v) => `You land ${fmt(v.hits)} hit, ${fmt(v.parries)} Parry and ${fmt(v.dodges)} Perfect Dodge, each granting ${v.twoHanded ? 2 : 1} Bloodlust — but taking a hit would wipe it all.`,
    steps: [
      ["Trait effect", "Bloodlust gained", "min(4, actions × (1 or 2 two-handed))", (v) => stacks(mob(v), "Bloodlust")],
      ...lustRows(mob),
      ["Trait effect", "After being hit", "all removed", () => stacks(0, "Bloodlust")],
    ],
  });

  const debt = (v) => Math.min(8, v.dodges * 3 + v.parries * 4);
  define("warlord-blood-debt", {
    inputs: { maxHealth: true, dodges: ["Perfect Dodges", 1, { step: 1 }], parries: ["Parries", 1, { step: 1 }], bleedBuildup: ["Your current Bleed buildup (%)", 20, { max: 100 }], damage: true },
    scenario: (v) => `You Perfect Dodge ${fmt(v.dodges)} time and Parry ${fmt(v.parries)} time for Serration. If you are hit, 50% is added to your own Bleed buildup.`,
    steps: [
      ["Trait effect", "Serration gained", "min(8, Perfect Dodges × 3 + Parries × 4)", (v) => stacks(debt(v), "Serration")],
      ...serrationRows(debt),
      ["Trait effect", "Your Bleed buildup after being hit", "current + 50%", (v) => `${fmt(Math.min(100, v.bleedBuildup + 50))}%${v.bleedBuildup + 50 >= 100 ? " (you start Bleeding)" : ""}`],
    ],
  });

  define("warlord-choice-cuts", {
    inputs: { maxHealth: true, spent: ["Serration spent by the Rune Attack hit", 8, { max: 8, step: 1 }], staminaRegen: ["Stamina Regeneration (per second)", 20], spellCost: ["Next Spell Focus Cost", 100] },
    scenario: (v) => `Your Rune Attack hit spends ${fmt(v.spent)} Serration, ripping out ${fmt(Math.floor(v.spent / 4))} Blood Blobs of random size: Small heals 4%, Medium 6% + Fervor, Large 8% + Clarity.`,
    steps: [
      ["Trait effect", "Blood Blobs ripped out", "⌊Serration spent ÷ 4⌋", (v) => blobs(Math.floor(v.spent / 4))],
      ["Trait effect", "Healing per Blob", "Small 4% / Medium 6% / Large 8% × Max Health", (v) => `${fmt(v.maxHealth * 0.04)} / ${fmt(v.maxHealth * 0.06)} / ${fmt(v.maxHealth * 0.08)} Health`],
      ["Trait effect", "Total healing range", "Blobs × 4% … Blobs × 8%", (v) => `${fmt(Math.floor(v.spent / 4) * v.maxHealth * 0.04)}–${fmt(Math.floor(v.spent / 4) * v.maxHealth * 0.08)} Health`],
      ["Keyword: Fervor", "Stamina Regeneration (Medium Blob)", "regen × 1.3 for 10 seconds", (v) => `${fmt(v.staminaRegen * 1.3)} Stamina per second`],
      ["Keyword: Clarity", "Next Spell Focus Cost (Large Blob)", "cost × 0.75", (v) => `${fmt(v.spellCost * 0.75)} Focus`],
    ],
    note: "Each Blob still grants 1 Serration on pickup.",
  });

  define("warlord-gut-rip", {
    inputs: { maxHealth: true, serration: ["Current Serration", 0, { max: 8, step: 1 }] },
    scenario: (v) => `You hit 4 Bloodlust and unleash it; the blow also rips out 2 Blood Blobs, worth ${fmt(v.maxHealth * 0.08)} Health if you grab both.`,
    steps: [
      ["Trait effect", "Blood Blobs ripped out", "2 per unleash", () => blobs(2)],
      ["Keyword: Blood Blob", "Healing from both", "2 × 4% × Max Health", (v) => `${fmt(v.maxHealth * 0.08)} Health`],
      ["Keyword: Blood Blob", "Serration after pickup", "min(8, current + 2)", (v) => stacks(Math.min(8, v.serration + 2), "Serration")],
    ],
  });

  define("warlord-butcher-s-verdict", {
    inputs: { damage: ["Rune Attack damage", 150], bleeding },
    scenario: (v) => `Right after unleashing Bloodlust, you fire a Rune Attack within 5 seconds and it also gets the Bloodlust bonus, hitting for ${fmt(v.damage * (v.bleeding ? 1.5 : 1.25))} instead of ${fmt(v.damage)}.`,
    steps: [["Trait effect", "Rune Attack damage", "hit × 1.25 (× 1.5 vs Bleeding)", (v) => `${fmt(v.damage * (v.bleeding ? 1.5 : 1.25))} damage, +25% Attack Speed`]],
    note: "Assumes the Bloodlust bonus is the keyword's +25% Attack Speed and +25%/+50% damage.",
  });

  define("warlord-red-rupture", {
    inputs: { maxHealth: true, bleedDamage: ["Base Bleed damage", 100], blobs: ["Blood Blobs ripped out", 2, { step: 1 }], enemies: ["Enemies within 3 units", 2, { step: 1 }] },
    scenario: (v) => `You rip out ${fmt(v.blobs)} Blood Blobs; 1 second after landing each one explodes, hitting ${fmt(v.enemies)} enemies within 3 units and healing you automatically.`,
    steps: [
      ["Trait effect", "Damage per explosion per enemy", "50% × base Bleed damage", (v) => `${fmt(v.bleedDamage * 0.5)} Bleed damage`],
      ["Trait effect", "Total explosion damage", "Blobs × enemies × 50%", (v) => `${fmt(v.blobs * v.enemies * v.bleedDamage * 0.5)} Bleed damage`],
      ["Trait effect", "Healing", "Blobs × 4% × Max Health", (v) => `${fmt(v.blobs * v.maxHealth * 0.04)} Health`],
    ],
    note: "Blobs can no longer be picked up, so they no longer grant Serration.",
  });
}
