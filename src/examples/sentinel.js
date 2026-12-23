import { fmt } from "./registry.js";

export default function register(define) {
  const stacks = (n, name) => `${fmt(n)} ${name} ${n === 1 ? "stack" : "stacks"}`;
  const vigilBlock = (vigil, maxHealth, hit) => Math.min(vigil * 0.005 * maxHealth, hit * 0.5);
  const vigilRow = (getVigil) => ["Keyword: Vigil", "Damage prevented on the next hit", "min(stacks × 0.5% × Max Health, 50% × hit)",
    (v) => { const cut = vigilBlock(getVigil(v), v.maxHealth, v.incoming); return `${fmt(cut)} damage prevented (${fmt(v.incoming - cut)} taken instead of ${fmt(v.incoming)})`; }];
  const fortressRows = (seconds) => [
    ["Trait effect", "Fortress duration", `${seconds} seconds`, () => `${seconds} seconds of Fortress`],
    ["Keyword: Fortress", "Barrier per second (you and allies inside)", "6% × Max Health", (v) => `${fmt(v.maxHealth * 0.06)} Barrier per second`],
    ["Keyword: Fortress", `Barrier after ${seconds} seconds inside`, `min(30%, ${seconds} × 6%) × Max Health`, (v) => `${fmt(v.maxHealth * Math.min(0.3, seconds * 0.06))} Barrier`],
  ];

  define("sentinel-warden-s-reach", {
    inputs: {
      hits: ["Attack hits landed", 6, { step: 1 }],
      focusGain: ["Focus gained per hit without Spirit Blades", 10],
      range: ["Base Attack Range (units)", 3],
    },
    scenario: (v) => `You land ${fmt(v.hits)} Attack hits in a row. Every 2nd hit summons a Spirit Blade (max 3), each one raising Focus Gain by 7% while all your Attacks reach 50% farther and count as Ranged Attacks.`,
    steps: [
      ["Trait effect", "Spirit Blades gained", "min(3, ⌊hits ÷ 2⌋)", (v) => stacks(Math.min(3, Math.floor(v.hits / 2)), "Spirit Blade")],
      ["Keyword: Spirit Blade", "Focus gained per hit", "Focus per hit × (1 + 7% × stacks)", (v) => `${fmt(v.focusGain * (1 + 0.07 * Math.min(3, Math.floor(v.hits / 2))))} Focus per hit`],
      ["Keyword: Spirit Blade", "Attack Range while any Spirit Blade is active", "Base range × 1.5", (v) => `${fmt(v.range * 1.5)} units`],
    ],
    note: "Spirit Blades last 7 seconds and cap at 3 stacks.",
  });

  define("sentinel-unbroken-watch", {
    inputs: { armor: ["Current Armor", 200] },
    scenario: (v) => `Wearing gear that totals ${fmt(v.armor)} Armor, this trait raises your Armor by 15%, to ${fmt(v.armor * 1.15)}.`,
    steps: [["Trait effect", "Armor", "Armor × 1.15", (v) => `${fmt(v.armor * 1.15)} Armor (+${fmt(v.armor * 0.15)})`]],
  });

  define("sentinel-tireless-watch", {
    inputs: { maxHealth: true, seconds: ["Seconds in combat", 10] },
    scenario: (v) => `During a ${fmt(v.seconds)}-second fight you passively heal 1% of your ${fmt(v.maxHealth)} Max Health every second.`,
    steps: [
      ["Trait effect", "Healing per second", "1% × Max Health", (v) => `${fmt(v.maxHealth * 0.01)} Health per second`],
      ["Trait effect", "Total healing in combat", "1% × Max Health × seconds", (v) => `${fmt(v.maxHealth * 0.01 * v.seconds)} Health`],
    ],
    note: "Only applies while in combat; healing cannot exceed missing Health.",
  });

  define("sentinel-holdfast", {
    inputs: { maxHealth: true },
    scenario: (v) => `You Stagger an enemy, and a Fortress forms around you for 3 seconds. Standing inside, you and your allies gain ${fmt(v.maxHealth * 0.06)} Barrier every second.`,
    steps: fortressRows(3),
  });

  define("sentinel-trade-blows", {
    inputs: {
      maxHealth: true,
      hitsTaken: ["Times you are hit", 2, { step: 1 }],
      parries: ["Parries", 1, { step: 1 }],
      incoming: ["Damage of the next incoming hit", 200],
    },
    scenario: (v) => `You take ${fmt(v.hitsTaken)} hits and land ${fmt(v.parries)} Parry. Each hit grants 2 Vigil and each Parry 6 (max 8), and every Vigil stack shaves 0.5% of Max Health off the next hit you take.`,
    steps: [
      ["Trait effect", "Vigil gained", "min(8, 2 × hits taken + 6 × Parries)", (v) => stacks(Math.min(8, 2 * v.hitsTaken + 6 * v.parries), "Vigil")],
      vigilRow((v) => Math.min(8, 2 * v.hitsTaken + 6 * v.parries)),
    ],
    note: "Vigil caps at 8 stacks and loses 1 stack every 6 seconds without hitting an enemy.",
  });

  define("sentinel-iron-burden", {
    inputs: { maxHealth: true, weight: ["Equipped Weight", 90] },
    scenario: (v) => `At ${fmt(v.weight)} Weight, every full 30 Weight adds 3% Max Health (up to 15%), turning ${fmt(v.maxHealth)} Max Health into ${fmt(v.maxHealth * (1 + Math.min(15, Math.floor(v.weight / 30) * 3) / 100))}.`,
    steps: [
      ["Trait effect", "Max Health bonus", "min(15%, ⌊Weight ÷ 30⌋ × 3%)", (v) => `${fmt(Math.min(15, Math.floor(v.weight / 30) * 3))}%`],
      ["Trait effect", "New Max Health", "Max Health × (1 + bonus)", (v) => `${fmt(v.maxHealth * (1 + Math.min(15, Math.floor(v.weight / 30) * 3) / 100))} Max Health`],
    ],
    note: "The 15% cap is reached at 150 Weight.",
  });

  define("sentinel-standfast", {
    inputs: { maxHealth: true },
    scenario: (v) => `You Parry an attack and a Fortress forms for 5 seconds; staying inside, you and allies gain ${fmt(v.maxHealth * 0.06)} Barrier each second until the 30% cap.`,
    steps: fortressRows(5),
  });

  define("sentinel-long-vigil", {
    inputs: {
      maxHealth: true,
      spells: ["Spells cast", 3, { step: 1 }],
      incoming: ["Damage of the next incoming hit", 200],
    },
    scenario: (v) => `You cast ${fmt(v.spells)} Spells, each granting 2 Vigil, so the next hit you take is reduced by 0.5% of Max Health per Vigil stack.`,
    steps: [
      ["Trait effect", "Vigil gained", "min(8, 2 × Spells)", (v) => stacks(Math.min(8, 2 * v.spells), "Vigil")],
      vigilRow((v) => Math.min(8, 2 * v.spells)),
    ],
    note: "Vigil caps at 8 stacks and loses 1 stack every 6 seconds without hitting an enemy.",
  });

  define("sentinel-oathspear", {
    inputs: { maxHealth: true },
    scenario: (v) => `You cast a Spell that costs 100 Focus, creating a Fortress for 6 seconds. Inside it you gain ${fmt(v.maxHealth * 0.06)} Barrier per second, hitting the 30% cap after 5 seconds.`,
    steps: fortressRows(6),
    note: "6 seconds × 6% would be 36%, but Fortress Barrier caps at 30% of Max Health.",
  });

  define("sentinel-spirit-reserve", {
    inputs: {
      focus: ["Current Focus", 150],
      blades: ["Spirit Blades you would otherwise have", 1, { max: 3, step: 1 }],
      focusGain: ["Focus gained per hit without Spirit Blades", 10],
    },
    scenario: (v) => `Your Focus sits at ${fmt(v.focus)} and you have ${fmt(v.blades)} Spirit Blade of your own. ${v.focus > 125 ? "Because Focus is above 125, you are topped up to 3 Spirit Blades." : "Focus is not above 125, so the floor of 3 Spirit Blades does not apply."}`,
    steps: [
      ["Trait effect", "Spirit Blades active", "Focus > 125 ? max(3, current) : current", (v) => stacks(v.focus > 125 ? 3 : v.blades, "Spirit Blade")],
      ["Keyword: Spirit Blade", "Focus gained per hit", "Focus per hit × (1 + 7% × stacks)", (v) => `${fmt(v.focusGain * (1 + 0.07 * (v.focus > 125 ? 3 : v.blades)))} Focus per hit`],
    ],
    note: "Spirit Blades also give +50% Attack Range and make Attacks count as Ranged Attacks.",
  });

  define("sentinel-wall-of-iron", {
    inputs: {
      maxHealth: true,
      weight: ["Equipped Weight", 150],
      incoming: ["Damage of the next incoming hit", 200],
    },
    scenario: (v) => `You are at ${fmt(v.weight)} Weight. ${v.weight >= 140 ? "Since that is 140 or more, the first hit you take fills you to Max Vigil (8 stacks), cushioning the hits that follow." : "That is below 140, so being hit does not grant Max Vigil."}`,
    steps: [
      ["Trait effect", "Vigil after being hit", "Weight ≥ 140 ? 8 : 0", (v) => stacks(v.weight >= 140 ? 8 : 0, "Vigil")],
      vigilRow((v) => (v.weight >= 140 ? 8 : 0)),
    ],
    note: "Vigil caps at 8 stacks; reduction is capped at 50% of the hit.",
  });

  define("sentinel-unfelled", {
    inputs: { maxHealth: true, incoming: ["Damage of the big hit", 300] },
    scenario: (v) => `A ${fmt(v.incoming)}-damage hit lands. ${v.incoming > v.maxHealth * 0.2 ? `That is more than 20% of your Max Health (${fmt(v.maxHealth * 0.2)}), so it is spread over 4 seconds and you gain 1 Mend.` : `That is not more than 20% of your Max Health (${fmt(v.maxHealth * 0.2)}), so it lands normally.`}`,
    steps: [
      ["Trait effect", "Threshold", "20% × Max Health", (v) => `${fmt(v.maxHealth * 0.2)} damage`],
      ["Trait effect", "Damage taken per second", "hit ÷ 4 seconds (if above threshold)", (v) => (v.incoming > v.maxHealth * 0.2 ? `${fmt(v.incoming / 4)} damage per second for 4 seconds` : `${fmt(v.incoming)} damage at once`)],
      ["Keyword: Mend", "Healing from 1 Mend stack", "5% × Max Health every 2 seconds", (v) => (v.incoming > v.maxHealth * 0.2 ? `${fmt(v.maxHealth * 0.05)} Health every 2 seconds (${fmt(v.maxHealth * 0.1)} over the 4-second spread)` : "0 Health (no Mend gained)")],
    ],
    note: "Mend duration is not listed; the 4-second total assumes it lasts at least that long.",
  });

  define("sentinel-hold-the-line", {
    inputs: { maxHealth: true, incoming: ["Damage of the next incoming hit", 200] },
    scenario: (v) => `You Stagger an enemy and instantly reach Max Vigil (8 stacks), so its next ${fmt(v.incoming)}-damage swing is cut by up to ${fmt(v.maxHealth * 0.04)}.`,
    steps: [
      ["Trait effect", "Vigil after the Stagger", "Max Vigil", () => stacks(8, "Vigil")],
      vigilRow(() => 8),
    ],
    note: "Vigil loses 1 stack every 6 seconds without hitting an enemy.",
  });

  define("sentinel-the-last-bastion", {
    inputs: {
      maxHealth: true,
      damage: true,
      seconds: ["Seconds enemies stay inside the Fortress", 5],
      enemies: ["Enemies inside", 2, { step: 1 }],
      incoming: ["Incoming hit while inside", 100],
    },
    scenario: (v) => `A Fortress forms with ${fmt(v.enemies)} enemies inside for ${fmt(v.seconds)} seconds. Everyone on your side gains Bastion, and each enemy takes 30% base damage every second on top of the usual Fortress Barrier.`,
    steps: [
      ["Trait effect", "Damage per enemy per second", "30% × base damage", (v) => `${fmt(v.damage * 0.3)} damage`],
      ["Trait effect", "Total damage to all enemies", "30% × base damage × seconds × enemies", (v) => `${fmt(v.damage * 0.3 * Math.floor(v.seconds) * v.enemies)} damage`],
      ["Keyword: Bastion", "Incoming hit with +20% Damage Resistance", "hit × (1 − 20%)", (v) => `${fmt(v.incoming * 0.8)} damage taken instead of ${fmt(v.incoming)} (lasts 8 seconds)`],
      ["Keyword: Fortress", "Barrier over the same time", "min(30%, seconds × 6%) × Max Health", (v) => `${fmt(v.maxHealth * Math.min(0.3, Math.floor(v.seconds) * 0.06))} Barrier`],
    ],
    note: "Only whole seconds tick. Bastion is modeled as 20% less damage taken (assumes no other resistance).",
  });

  define("sentinel-living-steel", {
    inputs: { maxHealth: true, allies: ["Allies Nearby", 2, { step: 1 }] },
    scenario: (v) => `At 8 Vigil you Parry: all Vigil is spent and you plus ${fmt(v.allies)} allies within the Nearby radius (6 units) are each healed for 20% of Max Health.`,
    steps: [
      ["Trait effect", "Heal per target", "20% × Max Health", (v) => `${fmt(v.maxHealth * 0.2)} Health`],
      ["Keyword: Nearby", "Total healing (you + allies within 6 units)", "20% × Max Health × (1 + allies)", (v) => `${fmt(v.maxHealth * 0.2 * (1 + v.allies))} Health`],
      ["Trait effect", "Vigil after the Parry", "all spent", () => "0 Vigil stacks"],
    ],
    note: "Uses your Max Health for every target; allies may heal based on their own Max Health.",
  });

  define("sentinel-twin-spirit", {
    inputs: { damage: true, basics: ["Basic Attack hits within 8 seconds", 6, { step: 1 }] },
    scenario: (v) => `With 3 Spirit Blades you cast a 100-Focus Spell. For the next 8 seconds your ${fmt(v.basics)} Basic Attacks each strike a second time for 30% damage, then all Spirit Blades vanish.`,
    steps: [
      ["Trait effect", "Echo damage per Basic Attack", "30% × hit damage", (v) => `${fmt(v.damage * 0.3)} damage`],
      ["Trait effect", "Total bonus damage", "Basic hits × 30% × hit damage", (v) => `${fmt(v.basics * v.damage * 0.3)} damage`],
      ["Trait effect", "Afterwards", "Spirit Blades lost", () => "0 Spirit Blades (−21% Focus Gain bonus)"],
    ],
  });
}
