import { fmt } from "./registry.js";

export default function register(define) {
  const stacks = (n, name) => `${fmt(n)} ${name} ${n === 1 ? "stack" : "stacks"}`;
  const razor = (n) => Math.min(20, n);
  const critInput = ["Base Critical Chance (%)", 5];
  const critDmgInput = ["Base Critical Damage bonus (%)", 50];
  const razorRow = (total) => ["Keyword: Razor", "Critical Chance", "base + 1% per stack", (v) => `${fmt(v.crit + total(v))}% Critical Chance`];
  const regenInput = ["Base Stamina Regeneration (per second)", 20];
  const fervorRows = (duration = () => 10) => [
    ["Keyword: Fervor", "Stamina Regeneration", "regen × 130%", (v) => `${fmt(v.regen * 1.3)} Stamina per second`],
    ["Keyword: Fervor", "Extra Stamina over its duration", "regen × 30% × duration", (v) => `${fmt(v.regen * 0.3 * duration(v))} Stamina over ${fmt(duration(v))} seconds`],
  ];

  define("rogue-relentless", {
    inputs: { front: ["Hits from the front", 3, { step: 1 }], behind: ["Hits from behind", 2, { step: 1 }], crit: critInput },
    scenario: (v) => `You land ${fmt(v.front)} hits from the front (2 Razor each) and ${fmt(v.behind)} from behind (4 Razor each), stacking Critical Chance.`,
    steps: [
      ["Trait effect", "Razor gained", "min(20, 2 × front + 4 × behind)", (v) => stacks(razor(2 * v.front + 4 * v.behind), "Razor")],
      razorRow((v) => razor(2 * v.front + 4 * v.behind)),
    ],
    note: "Razor caps at 20; after 2 seconds without gaining a stack it loses 1 stack every 0.6 seconds.",
  });

  define("rogue-blindside", {
    inputs: { crit: critInput, sneak: ["Sneak Attack damage", 100] },
    scenario: (v) => `You strike an unaware enemy from behind. The Rear or Sneak Attack has ${fmt(v.crit + 40)}% Critical Chance instead of ${fmt(v.crit)}%.`,
    steps: [
      ["Trait effect", "Critical Chance", "base + 40%", (v) => `${fmt(Math.min(100, v.crit + 40))}% Critical Chance`],
      ["Keyword: Sneak", "Extra Sneak damage", "Sneak Attack damage (50% for Projectiles)", (v) => `${fmt(v.sneak)} damage melee, ${fmt(v.sneak * 0.5)} damage with Projectiles`],
    ],
  });

  define("rogue-endless-dance", {
    inputs: { hits: ["Attack hits within 10 seconds", 4, { step: 1 }], regen: regenInput },
    scenario: (v) => `You land ${fmt(v.hits)} Attack hits within 10 seconds. ${v.hits >= 4 ? "That reaches 4, so you gain Fervor and your Stamina refills faster." : "You need 4 for Fervor."}`,
    steps: [
      ["Trait effect", "Fervor granted?", "hits ≥ 4", (v) => (v.hits >= 4 ? "Yes" : `No – ${fmt(4 - v.hits)} more hits needed`)],
      ...fervorRows(),
    ],
  });

  define("rogue-deep-cuts", {
    inputs: { damage: true, critDmg: critDmgInput },
    scenario: (v) => `Your ${fmt(v.damage)}-damage hit crits. With Critical Damage +20%, it deals ${fmt(v.damage * (1 + (v.critDmg + 20) / 100))} instead of ${fmt(v.damage * (1 + v.critDmg / 100))}.`,
    steps: [["Trait effect", "Critical Hit damage", "damage × (1 + Critical Damage bonus + 20%)", (v) => `${fmt(v.damage * (1 + (v.critDmg + 20) / 100))} damage`]],
    note: "Assumes Critical Damage bonuses add together.",
  });

  define("rogue-treacherous-blade", {
    inputs: { hits: ["Hits within 3 seconds of a Perfect Dodge", 3, { step: 1 }], crit: critInput },
    scenario: (v) => `Right after a Perfect Dodge you land ${fmt(v.hits)} hits within 3 seconds, each granting 5 Razor.`,
    steps: [
      ["Trait effect", "Razor gained", "min(20, 5 × hits)", (v) => stacks(razor(5 * v.hits), "Razor")],
      razorRow((v) => razor(5 * v.hits)),
    ],
  });

  define("rogue-fancy-footwork", {
    inputs: { maxStamina: true, regen: regenInput },
    scenario: (v) => `You Perfect Dodge a swing, instantly restoring ${fmt(v.maxStamina * 0.15)} Stamina and gaining Fervor for faster regeneration.`,
    steps: [
      ["Trait effect", "Stamina restored", "15% × Max Stamina", (v) => `${fmt(v.maxStamina * 0.15)} Stamina`],
      ...fervorRows(),
    ],
  });

  define("rogue-sharpened-evasion", {
    inputs: { window: ["Base Dodge window (seconds)", 0.2], dodges: ["Perfect Dodges", 2, { step: 1 }], crit: critInput },
    scenario: (v) => `Your Dodge window grows to ${fmt(v.window * 1.25)} seconds. You Perfect Dodge ${fmt(v.dodges)} times, gaining 3 Razor each.`,
    steps: [
      ["Trait effect", "Dodge window", "window × 125%", (v) => `${fmt(v.window * 1.25)} seconds`],
      ["Trait effect", "Razor gained", "min(20, 3 × Perfect Dodges)", (v) => stacks(razor(3 * v.dodges), "Razor")],
      razorRow((v) => razor(3 * v.dodges)),
    ],
  });

  define("rogue-blood-rush", {
    inputs: { hits: ["Attack hits during Fervor", 5, { step: 1 }], regen: regenInput },
    scenario: (v) => `An enemy notices you and you gain Fervor with Bleed Infusion. Landing ${fmt(v.hits)} Attack hits extends it to ${fmt(10 + v.hits)} seconds.`,
    steps: [
      ["Trait effect", "Fervor duration", "10 seconds + 1 per Attack hit", (v) => `${fmt(10 + v.hits)} seconds`],
      ...fervorRows((v) => 10 + v.hits),
    ],
    note: "Assumes each hit lands before Fervor expires. Bleed Infusion has no listed number.",
  });

  define("rogue-death-by-a-thousand-cuts", {
    inputs: { bleed: ["Target's Bleed buildup (%)", 100], bleedDamage: ["Base Bleed damage", 100], hits: ["Attack hits", 3, { step: 1 }] },
    scenario: (v) => `A Bleeding enemy has ${fmt(v.bleed)}% Bleed. Each of your ${fmt(v.hits)} Attack hits consumes 15% of it to deal 30% Bleed damage.`,
    steps: [
      ["Trait effect", "Damage per hit", "30% × Base Bleed damage", (v) => `${fmt(0.3 * v.bleedDamage)} Bleed damage`],
      ["Trait effect", "Total extra damage", "hits × 30% × Base Bleed damage", (v) => `${fmt(v.hits * 0.3 * v.bleedDamage)} Bleed damage`],
      ["Trait effect", "Bleed left", "Bleed × 85%^hits", (v) => `${fmt(v.bleed * 0.85 ** v.hits)}%`],
    ],
    note: "Assumes each hit consumes 15% of the remaining Bleed.",
  });

  define("rogue-ragged-cuts", {
    inputs: { damage: true, bleeding: ["Target Bleeding? (1 = yes, 0 = no)", 1, { max: 1, step: 1 }] },
    scenario: (v) => `After a Rune Attack, every Attack for 5 seconds gains the Bloodlust bonus: 25% faster and ${v.bleeding ? "50%" : "25%"} more damage against this ${v.bleeding ? "Bleeding" : "non-Bleeding"} enemy.`,
    steps: [
      ["Keyword: Bloodlust", "Attack damage", "damage × 125% (150% vs Bleeding)", (v) => `${fmt(v.damage * (v.bleeding ? 1.5 : 1.25))} damage`],
      ["Keyword: Bloodlust", "Attack Speed", "+25%", () => "+25% Attack Speed"],
    ],
    note: "Assumes the bonus is the Bloodlust damage and speed bonus, without unleashing stacks.",
  });

  define("rogue-lightfooted", {
    inputs: { load: ["Equipment load (%)", 45] },
    scenario: (v) => `Your equipment load is ${fmt(v.load)}%. ${v.load <= 50 ? "That's 50% or less, so your Dodge becomes a Quickstep." : "That's over 50%, so you keep your normal Dodge."}`,
    steps: [["Trait effect", "Dodge type", "Quickstep if load ≤ 50%", (v) => (v.load <= 50 ? "Quickstep" : "Normal Dodge")]],
  });

  define("rogue-adrenaline-spike", {
    inputs: { crits: ["Critical Hits", 8, { step: 1 }], cost: ["Spell Focus Cost", 40] },
    scenario: (v) => `You land ${fmt(v.crits)} Critical Hits, gaining Clarity every 4. Each Clarity makes your next Spell cheaper.`,
    steps: [
      ["Trait effect", "Clarity gained", "⌊Critical Hits ÷ 4⌋", (v) => `${fmt(Math.floor(v.crits / 4))} times`],
      ["Keyword: Clarity", "Next Spell Focus Cost", "Focus Cost × 75%", (v) => `${fmt(v.cost * 0.75)} Focus (saves ${fmt(v.cost * 0.25)} Focus)`],
    ],
  });

  define("rogue-over-the-edge", {
    inputs: { damage: true, critDmg: critDmgInput, attacks: ["Attacks during Maniac", 6, { step: 1 }] },
    scenario: (v) => `You reach 20 Razor and gain Maniac for 10 seconds: your ${fmt(v.attacks)} Attacks all crit and Razor stays at 20. When Maniac ends, all Razor is lost.`,
    steps: [
      ["Keyword: Maniac", "Damage per Attack", "damage × (1 + Critical Damage bonus)", (v) => `${fmt(v.damage * (1 + v.critDmg / 100))} damage`],
      ["Keyword: Maniac", "Total over Maniac", "Attacks × crit damage", (v) => `${fmt(v.attacks * v.damage * (1 + v.critDmg / 100))} damage`],
      ["Trait effect", "Razor", "20 during Maniac, 0 after", () => "20 stacks, then 0"],
    ],
  });

  define("rogue-cruel-verdict", {
    inputs: { spell: ["Spell damage", 150], critDmg: critDmgInput },
    scenario: (v) => `At 20 Razor you cast a Spell. It's a guaranteed Critical Hit, dealing ${fmt(v.spell * (1 + v.critDmg / 100))} instead of ${fmt(v.spell)}, and all Razor is spent.`,
    steps: [
      ["Trait effect", "Spell damage", "Spell damage × (1 + Critical Damage bonus)", (v) => `${fmt(v.spell * (1 + v.critDmg / 100))} damage`],
      ["Trait effect", "Razor spent", "all (20)", () => "20 stacks → 0"],
    ],
  });

  define("rogue-bleed-out", {
    inputs: { damage: true, critDmg: critDmgInput },
    scenario: (v) => `You crit a Bleeding enemy. Critical Damage rises by 50%, so it deals ${fmt(v.damage * (1 + (v.critDmg + 50) / 100))} instead of ${fmt(v.damage * (1 + v.critDmg / 100))}.`,
    steps: [["Trait effect", "Critical Hit vs Bleeding", "damage × (1 + Critical Damage bonus + 50%)", (v) => `${fmt(v.damage * (1 + (v.critDmg + 50) / 100))} damage`]],
    note: "Assumes Critical Damage bonuses add together.",
  });

  define("rogue-killing-rhythm", {
    inputs: { damage: true, critDmg: critDmgInput, razorStacks: ["Razor stacks", 20, { max: 20, step: 1 }] },
    scenario: (v) => `With ${fmt(v.razorStacks)} Razor, each Critical Hit spends 5 Razor for 40% more Critical Damage. You can empower ${fmt(Math.floor(v.razorStacks / 5))} Critical Hits in a row.`,
    steps: [
      ["Trait effect", "Empowered Critical Hits", "⌊Razor ÷ 5⌋", (v) => `${fmt(Math.floor(v.razorStacks / 5))} hits`],
      ["Trait effect", "Empowered Critical Hit damage", "damage × (1 + Critical Damage bonus + 40%)", (v) => `${fmt(v.damage * (1 + (v.critDmg + 40) / 100))} damage`],
    ],
    note: "Assumes Critical Damage bonuses add together.",
  });
}
