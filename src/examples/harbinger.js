import { fmt } from "./registry.js";

export default function register(define) {
  const stacks = (n, name) => `${fmt(n)} ${name} ${n === 1 ? "stack" : "stacks"}`;
  const twoHanded = ["Two-handed weapon? (1 = yes, 0 = no)", 0, { max: 1, step: 1 }];
  const pestPct = (n) => 5 + 2 * Math.floor(n / 10);
  const pestTick = (n, base, mult = 1) => base * pestPct(n) / 100 * mult;
  const pestRow = (get, cap = 150, mult = 1, extra = "") => ["Keyword: Pestilence", `Plague damage per second at those stacks${extra}`,
    `Base hit damage × (5% + 2% × ⌊stacks ÷ 10⌋)${mult !== 1 ? ` × ${mult}` : ""}`,
    (v) => {
      const n = Math.min(cap, get(v));
      return n > 0 ? `${fmt(pestTick(n, v.damage, mult))} damage/s (${fmt(pestPct(n) * mult)}%) to enemies within 4 units, ${fmt(pestTick(n, v.damage, mult) * 4)} damage over its 4-second duration` : "No Pestilence yet";
    }];
  const soulRows = (get) => [
    ["Keyword: Soul", "Next Charged Attack hit (spends 50)", "Damage × 1.2, heal 5% × Max Health",
      (v) => Math.min(100, get(v)) >= 50 ? `${fmt(v.damage * 1.2)} damage and ${fmt(v.maxHealth * 0.05)} Health healed` : `${fmt(50 - Math.min(100, get(v)))} more Soul needed`],
    ["Keyword: Soul", "Or next Spell hit (spends 100)", "Spell damage × 1.2, heal 15% × Max Health",
      (v) => Math.min(100, get(v)) >= 100 ? `${fmt(v.damage * 1.2)} damage and ${fmt(v.maxHealth * 0.15)} Health healed` : `${fmt(100 - Math.min(100, get(v)))} more Soul needed`],
  ];

  const putrescence = (v) => Math.min(150, v.hits * (v.twoHanded ? 20 : 10) + v.charged * (v.twoHanded ? 30 : 15));
  define("harbinger-putrescence", {
    inputs: { hits: ["Basic/other Attack hits", 3, { step: 1 }], charged: ["Charged Attack hits", 1, { step: 1 }], twoHanded, damage: true },
    scenario: (v) => `You land ${fmt(v.hits)} normal hits and ${fmt(v.charged)} Charged Attack hits with a ${v.twoHanded ? "two-handed" : "one-handed"} weapon. Each hit adds ${v.twoHanded ? 20 : 10} Pestilence (${v.twoHanded ? 30 : 15} for Charged), which then poisons the air around you.`,
    steps: [
      ["Trait effect", "Pestilence gained", "min(150, hits × 10 + Charged × 15) — doubled with a two-handed weapon", (v) => stacks(putrescence(v), "Pestilence")],
      pestRow(putrescence),
    ],
    note: "Pestilence caps at 150 stacks and lasts 4 seconds, refreshed by gaining a stack or hitting with an attack.",
  });

  define("harbinger-grave-debt", {
    inputs: { taken: ["Damage taken from the attacker", 200], hits: ["Your hits on that attacker within 3 s", 3, { step: 1 }] },
    scenario: (v) => `An enemy hits you for ${fmt(v.taken)} damage. During the next 3 seconds you strike it back ${fmt(v.hits)} times, and each hit heals you for 30% of the damage you took.`,
    steps: [
      ["Trait effect", "Heal per hit", "30% × damage taken", (v) => `${fmt(v.taken * 0.3)} Health`],
      ["Trait effect", "Total healed", "hits × 30% × damage taken", (v) => `${fmt(v.hits * v.taken * 0.3)} Health`],
    ],
    note: "Modelled as each hit healing 30% of the damage taken (plain reading). Only hits within 3 seconds count; healing cannot exceed missing Health.",
  });

  define("harbinger-last-rites", {
    inputs: { maxHealth: true, kills: ["Fatalities performed", 2, { step: 1 }] },
    scenario: (v) => `You perform ${fmt(v.kills)} Fatalities in a fight. Each one heals 15% of your ${fmt(v.maxHealth)} Max Health.`,
    steps: [
      ["Trait effect", "Heal per Fatality", "15% × Max Health", (v) => `${fmt(v.maxHealth * 0.15)} Health`],
      ["Trait effect", "Total healed", "Fatalities × 15% × Max Health", (v) => `${fmt(v.kills * v.maxHealth * 0.15)} Health`],
    ],
  });

  define("harbinger-grave-thirst", {
    inputs: { damage: true, hits: ["Hits landed", 5, { step: 1 }], base: ["Existing Lifesteal (%)", 0] },
    scenario: (v) => `Grave Thirst grants Vampirism, adding 10% Lifesteal. Landing ${fmt(v.hits)} hits of ${fmt(v.damage)} damage now heals you for part of the damage dealt.`,
    steps: [
      ["Keyword: Vampirism", "Lifesteal", "existing Lifesteal + 10%", (v) => `${fmt(v.base + 10)}%`],
      ["Keyword: Vampirism", "Extra healing from Vampirism", "hits × damage × 10%", (v) => `${fmt(v.hits * v.damage * 0.1)} Health`],
      ["Keyword: Vampirism", "Total Lifesteal healing", "hits × damage × (existing + 10%)", (v) => `${fmt(v.hits * v.damage * (v.base + 10) / 100)} Health`],
    ],
    note: "Assumes Lifesteal heals the stated percentage of damage dealt and stacks additively.",
  });

  define("harbinger-vigor-mortis", {
    inputs: {},
    scenario: "Vigor Mortis gives your weapon Plague Infusion, so your hits deal Plague damage and build Infection on enemies — useful for traits such as Reap What You Sow that consume Infection.",
    steps: [],
    note: "The description gives no numbers; the infusion's strength depends on the weapon.",
  });

  const hunger = (v) => Math.min(100, v.start + 10 * v.attacks);
  define("harbinger-grave-hunger", {
    inputs: { maxHealth: true, damage: true, attacks: ["Basic/Charged Attacks", 5, { step: 1 }], start: ["Starting Soul", 0, { max: 100, step: 1 }] },
    scenario: (v) => `You swing ${fmt(v.attacks)} Basic or Charged Attacks. Each grants 10 Soul but costs ${fmt(v.maxHealth * 0.02)} Health (2% of ${fmt(v.maxHealth)} Max Health), and the Soul then powers a healing Charged Attack or Spell.`,
    steps: [
      ["Trait effect", "Soul after the attacks", "min(100, starting + 10 × attacks)", (v) => stacks(hunger(v), "Soul")],
      ["Trait effect", "Health paid", "attacks × 2% × Max Health", (v) => `${fmt(v.attacks * v.maxHealth * 0.02)} Health`],
      ...soulRows(hunger),
    ],
    note: "Soul caps at 100 stacks.",
  });

  const morti = (v) => Math.min(100, Math.floor(v.lost) * 2);
  define("harbinger-mortification", {
    inputs: { maxHealth: true, damage: true, lost: ["Max Health lost (%)", 30, { max: 100 }] },
    scenario: (v) => `A big hit takes ${fmt(v.lost)}% of your ${fmt(v.maxHealth)} Max Health (${fmt(v.maxHealth * v.lost / 100)} Health). Every full 1% lost grants 2 Soul.`,
    steps: [
      ["Trait effect", "Soul gained", "min(100, ⌊% lost⌋ × 2)", (v) => stacks(morti(v), "Soul")],
      ...soulRows(morti),
    ],
    note: "Only whole percentages count; Soul caps at 100 stacks.",
  });

  const watch = (v) => Math.min(100, v.kills * 50);
  define("harbinger-deathwatch", {
    inputs: { maxHealth: true, damage: true, kills: ["Fatalities performed", 1, { step: 1 }] },
    scenario: (v) => `You perform ${fmt(v.kills)} Fatalit${v.kills === 1 ? "y" : "ies"}, gaining 50 Soul each, then cash the Soul in on your next Charged Attack or Spell.`,
    steps: [["Trait effect", "Soul gained", "min(100, Fatalities × 50)", (v) => stacks(watch(v), "Soul")], ...soulRows(watch)],
  });

  const carrion = (v) => Math.min(150, v.start + 5 * Math.floor(v.seconds));
  define("harbinger-carrion-air", {
    inputs: { seconds: ["Seconds with an enemy Nearby", 6, { step: 1 }], start: ["Starting Pestilence", 0, { max: 150, step: 1 }], damage: true },
    scenario: (v) => `An enemy stays Nearby (within 6 units) for ${fmt(v.seconds)} seconds. Every second you gain 5 Pestilence, which damages everything within 4 units of you.`,
    steps: [["Trait effect", "Pestilence after the wait", "min(150, starting + 5 × seconds)", (v) => stacks(carrion(v), "Pestilence")], pestRow(carrion)],
    note: "Nearby is a 6-unit radius; Pestilence caps at 150 stacks.",
  });

  const fester = (v) => Math.min(150, v.start + 40 * v.perfect);
  define("harbinger-festering", {
    inputs: { perfect: ["Perfect Charged Attack hits", 2, { step: 1 }], start: ["Starting Pestilence", 0, { max: 150, step: 1 }], damage: true },
    scenario: (v) => `You land ${fmt(v.perfect)} Perfect Charged Attack hits, each granting 40 Pestilence that then deals Plague damage around you.`,
    steps: [["Trait effect", "Pestilence after the hits", "min(150, starting + 40 × Perfect hits)", (v) => stacks(fester(v), "Pestilence")], pestRow(fester)],
  });

  const wind = (v) => Math.min(150, Math.floor(v.focus / 10) * 10);
  define("harbinger-plague-wind", {
    inputs: { focus: ["Focus spent", 40], maxHealth: true, damage: true },
    scenario: (v) => `You spend ${fmt(v.focus)} Focus on Spells. Every full 10 Focus spent grants 10 Pestilence but costs 1% of your ${fmt(v.maxHealth)} Max Health.`,
    steps: [
      ["Trait effect", "Pestilence gained", "min(150, ⌊Focus ÷ 10⌋ × 10)", (v) => stacks(wind(v), "Pestilence")],
      ["Trait effect", "Health paid", "⌊Focus ÷ 10⌋ × 1% × Max Health", (v) => `${fmt(Math.floor(v.focus / 10) * v.maxHealth * 0.01)} Health`],
      pestRow(wind),
    ],
  });

  const harrow = (v) => Math.min(100, v.start + 8 * Math.floor(v.seconds));
  define("harbinger-harrowing", {
    inputs: { seconds: ["Seconds in combat below 70% Health", 5, { step: 1 }], start: ["Starting Soul", 0, { max: 100, step: 1 }], maxHealth: true, damage: true, hit: ["Incoming hit damage", 100] },
    scenario: (v) => `You fight below ${fmt(v.maxHealth * 0.7)} Health (70% of Max) for ${fmt(v.seconds)} seconds, gaining 8 Soul per second. Your Soul stacks also raise your Damage Resistance by 0.2% each.`,
    steps: [
      ["Trait effect", "Soul gained", "min(100, starting + 8 × seconds)", (v) => stacks(harrow(v), "Soul")],
      ["Trait effect", "Damage Resistance bonus", "Soul × 0.2% (0.2%–20%)", (v) => `+${fmt(harrow(v) * 0.2)}% Damage Resistance`],
      ["Trait effect", "Incoming hit after the bonus", "hit × (1 − bonus)", (v) => `${fmt(v.hit * (1 - harrow(v) * 0.002))} damage taken`],
      ...soulRows(harrow),
    ],
    note: "Assumes the 0.2%–20% range scales linearly over 1–100 Soul. Spending Soul lowers the resistance again.",
  });

  const reap = (v) => Math.min(100, v.start + 100 * v.infected);
  define("harbinger-reap-what-you-sow", {
    inputs: { infected: ["Infected enemies hit by the Spell", 1, { step: 1 }], start: ["Starting Soul", 0, { max: 100, step: 1 }], maxHealth: true, damage: ["Spell hit damage", 100] },
    scenario: (v) => `Your Spell hits ${fmt(v.infected)} Infected enem${v.infected === 1 ? "y" : "ies"}, consuming all their Infection. Each consumed enemy grants 100 Soul, enough for your next Spell hit to spend it.`,
    steps: [["Trait effect", "Soul gained", "min(100, starting + 100 × Infected enemies consumed)", (v) => stacks(reap(v), "Soul")], ...soulRows(reap)],
  });

  const shroud = (v) => Math.min(200, v.stacks);
  define("harbinger-reaper-s-shroud", {
    inputs: { stacks: ["Pestilence stacks", 100, { max: 200, step: 1 }], enemy: ["Enemy Max Health", 2000, { min: 1 }], damage: true },
    scenario: (v) => `Max Pestilence rises from 150 to 200. At ${fmt(shroud(v))} stacks, Pestilence executes any enemy below ${fmt(Math.floor(shroud(v) / 20))}% Health — for a ${fmt(v.enemy)}-Health enemy that is ${fmt(v.enemy * Math.floor(shroud(v) / 20) / 100)} Health.`,
    steps: [
      ["Trait effect", "Max Pestilence", "150 + 50", () => "200 stacks"],
      ["Trait effect", "Execute threshold", "⌊stacks ÷ 20⌋ × 1%", (v) => `${fmt(Math.floor(shroud(v) / 20))}% Health`],
      ["Trait effect", "Execute below", "enemy Max Health × threshold", (v) => `${fmt(v.enemy * Math.floor(shroud(v) / 20) / 100)} Health`],
      pestRow(shroud, 200),
    ],
  });

  const feedStacks = (v) => Math.min(150, v.stacks);
  define("harbinger-feed-it-with-my-own-flesh", {
    inputs: { stacks: ["Pestilence stacks", 50, { max: 150, step: 1 }], damage: true, seconds: ["Seconds with an enemy Nearby", 10, { step: 1 }], maxHealth: true, health: ["Current Health", 800, { min: 1 }] },
    scenario: (v) => `With ${fmt(feedStacks(v))} Pestilence and an enemy Nearby for ${fmt(v.seconds)} seconds, your Pestilence never fades and hits 50% harder, but drains ${fmt(v.maxHealth * 0.01)} Health per second.`,
    steps: [
      pestRow(feedStacks, 150, 1.5, " (+50%)"),
      ["Trait effect", "Pestilence damage over the time Nearby", "damage/s × 1.5 × seconds", (v) => `${fmt(pestTick(feedStacks(v), v.damage, 1.5) * v.seconds)} damage`],
      ["Trait effect", "Health drained", "min(Current Health − 1, 1% × Max Health × seconds)", (v) => `${fmt(Math.max(0, Math.min(v.health - 1, v.maxHealth * 0.01 * v.seconds)))} Health (cannot kill you)`],
    ],
    note: "Nearby is a 6-unit radius. Assumes the drain stops at 1 Health since it cannot kill you.",
  });

  define("harbinger-wasting-plague", {
    inputs: { damage: true, hits: ["Hits landed", 5, { step: 1 }], base: ["Existing Lifesteal (%)", 0], enemyHit: ["Enemy hit damage", 100], stacks: ["Pestilence stacks", 100, { max: 150, step: 1 }] },
    scenario: (v) => v.stacks >= 100
      ? `At ${fmt(v.stacks)} Pestilence (100 or more), your ${fmt(v.hits)} hits of ${fmt(v.damage)} damage gain 15% extra Lifesteal and apply Weak, so the enemy's ${fmt(v.enemyHit)}-damage attacks are weakened.`
      : `At ${fmt(v.stacks)} Pestilence the trait is inactive — you need 100 or more for extra Lifesteal and for hits to apply Weak.`,
    steps: [
      ["Trait effect", "Lifesteal", "existing + 15% (at 100+ Pestilence)", (v) => `${fmt(v.base + (v.stacks >= 100 ? 15 : 0))}%`],
      ["Trait effect", "Lifesteal healing", "hits × damage × Lifesteal", (v) => `${fmt(v.hits * v.damage * (v.base + (v.stacks >= 100 ? 15 : 0)) / 100)} Health`],
      ["Keyword: Weak", "Enemy hit while Weak (10 s)", "enemy damage × (1 − 15%)", (v) => v.stacks >= 100 ? `${fmt(v.enemyHit * 0.85)} damage` : `${fmt(v.enemyHit)} damage (Weak not applied)`],
    ],
  });
}
