import { fmt } from "./registry.js";

export default function register(define) {
  const stacks = (n, name) => `${fmt(n)} ${name} ${n === 1 ? "stack" : "stacks"}`;
  const dives = (kinship, damage) => kinship >= 8
    ? `${fmt(1.5 * damage)} damage (${fmt(0.75 * damage)} per dive, counts as Damage Over Time)`
    : `${fmt(8 - kinship)} more Kinship needed`;

  define("archer-kinship", {
    inputs: {
      basic: ["Basic Attack hits", 4, { step: 1 }],
      charged: ["Charged Attack hits", 2, { step: 1 }],
      damage: true,
    },
    scenario: (v) => `You land ${fmt(v.basic)} Basic Attacks and ${fmt(v.charged)} Charged Attacks. Each Basic hit adds 1 Kinship and each Charged hit adds 2; once Kinship reaches 8, Fletchy dives at your target twice.`,
    steps: [
      ["Trait effect", "Kinship built", "min(8, Basic hits + 2 × Charged hits)", (v) => stacks(Math.min(8, v.basic + 2 * v.charged), "Kinship")],
      ["Keyword: Kinship", "Fletchy's dives at 8 stacks", "2 dives × 75% × Base hit damage",
        (v) => dives(v.basic + 2 * v.charged, v.damage)],
    ],
  });

  define("archer-fleetfoot", {
    inputs: { speed: ["Base Movement Speed (units/s)", 5] },
    scenario: (v) => `You hit an enemy with an arrow. The hit grants Quick, so you reposition at ${fmt(v.speed * 1.2)} units/s instead of ${fmt(v.speed)} units/s.`,
    steps: [
      ["Trait effect", "Ranged Attack hit", "each hit grants Quick", () => "Quick active"],
      ["Keyword: Quick", "Movement Speed while Quick", "Base Movement Speed × 1.2", (v) => `${fmt(v.speed * 1.2)} units/s (+${fmt(v.speed * 0.2)} units/s)`],
    ],
    note: "Base Movement Speed is an assumption; Quick's duration is not stated.",
  });

  define("archer-ricochet", {
    inputs: {
      shots: ["Projectiles that hit", 3, { step: 1 }],
      damage: true,
      ricochet: ["Ricochet damage (% of the hit, assumed)", 100],
    },
    scenario: (v) => `You fire ${fmt(v.shots)} arrows into a pack. Each arrow that hits bounces once more to another enemy within the Nearby radius of 6 units.`,
    steps: [
      ["Trait effect", "Extra hits from Ricochet", "1 per projectile hit", (v) => `${fmt(v.shots)} extra hits`],
      ["Trait effect", "Ricochet damage dealt", "projectile hits × Base hit damage × Ricochet %", (v) => `${fmt(v.shots * v.damage * v.ricochet / 100)} damage`],
      ["Keyword: Nearby", "Ricochet range", "Nearby radius", () => "6 units from the first target"],
    ],
    note: "The description does not state a damage reduction for the bounce; adjust the Ricochet % input if it differs. Needs a second enemy within 6 units.",
  });

  define("archer-relentless-hunt", {
    inputs: {
      hits: ["Ranged Attack hits", 12, { step: 1 }],
      regen: ["Base Stamina Regeneration (Stamina/s)", 20],
    },
    scenario: (v) => `Over a fight you land ${fmt(v.hits)} Ranged Attack hits. Every 5th hit grants Fervor, boosting Stamina Regeneration for 10 seconds.`,
    steps: [
      ["Trait effect", "Fervor triggers", "⌊Ranged hits ÷ 5⌋", (v) => `${fmt(Math.floor(v.hits / 5))} times (${fmt(5 - (v.hits % 5))} more hits to the next)`],
      ["Keyword: Fervor", "Stamina Regeneration while active", "Base regen × 1.3", (v) => `${fmt(v.regen * 1.3)} Stamina/s`],
      ["Keyword: Fervor", "Extra Stamina per Fervor", "Base regen × 30% × 10 seconds", (v) => `${fmt(v.regen * 0.3 * 10)} Stamina`],
    ],
    note: "Base Stamina Regeneration is an assumption. Refreshing Fervor while active likely just resets its 10-second timer.",
  });

  define("archer-light-step", {
    inputs: {
      ranged: ["Ranged Attacks fired", 3, { step: 1 }],
      dodges: ["Dodges, each after a Ranged Attack", 2, { step: 1 }],
    },
    scenario: (v) => `You loose an arrow, then an enemy charges you. Your next Dodge comes out as a Quickstep. Across ${fmt(v.ranged)} shots and ${fmt(v.dodges)} Dodges, each shot primes one Quickstep.`,
    steps: [
      ["Trait effect", "Dodges that become Quicksteps", "min(Ranged Attacks, Dodges)", (v) => `${fmt(Math.min(v.ranged, v.dodges))} Quicksteps`],
    ],
    note: "Only the next Dodge after a Ranged Attack is converted; multiple shots do not bank extra Quicksteps.",
  });

  define("archer-feather-shot", {
    inputs: {
      normal: ["Ranged Attack hits (non-Perfect)", 4, { step: 1 }],
      perfect: ["Perfect Charged Attack hits", 1, { step: 1 }],
      damage: true,
    },
    scenario: (v) => `You land ${fmt(v.normal)} regular arrow hits and ${fmt(v.perfect)} Perfect Charged hits. Each Perfect counts as 3 hits, so every 3 counted hits throws a feather for 60% damage.`,
    steps: [
      ["Trait effect", "Counted hits", "regular hits + 3 × Perfect Charged hits", (v) => `${fmt(v.normal + 3 * v.perfect)} hits`],
      ["Trait effect", "Feathers thrown", "⌊counted hits ÷ 3⌋", (v) => `${fmt(Math.floor((v.normal + 3 * v.perfect) / 3))} feathers`],
      ["Trait effect", "Feather damage", "feathers × 60% × Base hit damage", (v) => `${fmt(Math.floor((v.normal + 3 * v.perfect) / 3) * 0.6 * v.damage)} damage (${fmt(0.6 * v.damage)} each)`],
    ],
  });

  define("archer-eagle-eye", {
    inputs: {
      window: ["Perfect Charged window (seconds)", 0.2],
      damage: true,
    },
    scenario: (v) => `In combat with no enemy Nearby (within 6 units), your Perfect Charged timing window widens from ${fmt(v.window)} s to ${fmt(v.window * 1.5)} s, and Perfect Charged Attacks always deal 10% more damage.`,
    steps: [
      ["Trait effect", "Perfect window with no enemy Nearby", "window × 1.5", (v) => `${fmt(v.window * 1.5)} seconds`],
      ["Trait effect", "Perfect Charged Attack damage", "Base hit damage × 1.1", (v) => `${fmt(v.damage * 1.1)} damage (+${fmt(v.damage * 0.1)})`],
      ["Keyword: Nearby", "Distance needed for the wider window", "no enemy within Nearby radius", () => "keep every enemy over 6 units away"],
    ],
    note: "The base Perfect Charged window is an assumption; the 10% damage bonus applies regardless of distance.",
  });

  define("archer-composure", {
    inputs: {
      seconds: ["Seconds in combat without being hit or Blocking", 8, { step: 1 }],
      crit: ["Base Critical Chance (%)", 5],
    },
    scenario: (v) => `You stay untouched for ${fmt(v.seconds)} seconds of combat, gaining 1 Razor each second. Getting hit, Blocking or leaving combat wipes it all.`,
    steps: [
      ["Trait effect", "Razor gained", "min(20, seconds × 1)", (v) => stacks(Math.min(20, Math.floor(v.seconds)), "Razor")],
      ["Keyword: Razor", "Critical Chance", "Base Crit + 1% × Razor stacks", (v) => `${fmt(v.crit + Math.min(20, Math.floor(v.seconds)))}%`],
      ["Keyword: Razor", "Time to reach max Razor", "20 stacks ÷ 1 per second", () => "20 seconds"],
    ],
    note: "Razor caps at 20 stacks. Gaining a stack every second keeps Razor's decay from starting.",
  });

  define("archer-perfect-precision", {
    inputs: {
      streak: ["Perfect Charged hits in a row", 2, { step: 1 }],
      crit: ["Base Critical Chance (%)", 5],
    },
    scenario: (v) => `You chain ${fmt(v.streak)} Perfect Charged Attack hits in a row. Each adds 15% Critical Chance, up to 45%; any other Attack hit resets the bonus.`,
    steps: [
      ["Trait effect", "Bonus Critical Chance", "min(45%, 15% × streak)", (v) => `+${fmt(Math.min(45, 15 * v.streak))}%`],
      ["Trait effect", "Total Critical Chance", "Base Crit + bonus", (v) => `${fmt(v.crit + Math.min(45, 15 * v.streak))}%`],
    ],
    note: "Max bonus is reached after 3 Perfect Charged hits in a row.",
  });

  define("archer-spirit-bond", {
    inputs: {
      focus: ["Focus spent", 100],
      start: ["Starting Kinship stacks", 0, { max: 8, step: 1 }],
      damage: true,
    },
    scenario: (v) => `You spend ${fmt(v.focus)} Focus on Spells. Every full 50 Focus spent grants 4 Kinship, pushing Fletchy toward a dive at 8 stacks.`,
    steps: [
      ["Trait effect", "Kinship gained", "⌊Focus spent ÷ 50⌋ × 4", (v) => stacks(Math.floor(v.focus / 50) * 4, "Kinship")],
      ["Keyword: Kinship", "Kinship total", "min(8, starting + gained)", (v) => stacks(Math.min(8, v.start + Math.floor(v.focus / 50) * 4), "Kinship")],
      ["Keyword: Kinship", "Fletchy's dives at 8 stacks", "2 dives × 75% × Base hit damage", (v) => dives(v.start + Math.floor(v.focus / 50) * 4, v.damage)],
    ],
  });

  define("archer-untouched", {
    inputs: {
      seconds: ["Seconds without being hit or Blocking", 10, { step: 1 }],
      hit: ["Incoming hit damage", 100],
    },
    scenario: (v) => `You keep your distance for ${fmt(v.seconds)} seconds. After 5 seconds you gain 10% Damage Resistance; after 10 seconds you gain Bastion instead. The next hit removes both.`,
    steps: [
      ["Trait effect", "Active bonus", "≥ 10 s: Bastion · ≥ 5 s: +10% Damage Resistance", (v) => v.seconds >= 10 ? "Bastion (+20% Damage Resistance)" : v.seconds >= 5 ? "+10% Damage Resistance" : `nothing yet (${fmt(5 - v.seconds)} more seconds)`],
      ["Keyword: Bastion", "Incoming hit after the bonus", "hit × (1 − resistance bonus)",
        (v) => `${fmt(v.hit * (1 - (v.seconds >= 10 ? 0.2 : v.seconds >= 5 ? 0.1 : 0)))} damage (instead of ${fmt(v.hit)})`],
    ],
    note: "Assumes the resistance bonus reduces incoming damage proportionally from your other resistances. Bastion normally lasts 8 seconds but this hit removes it.",
  });

  define("archer-razor-rain", {
    inputs: {
      hits: ["Ranged Attack hits before the Spell", 6, { step: 1 }],
      crit: ["Base Critical Chance (%)", 5],
      damage: true,
    },
    scenario: (v) => `You land ${fmt(v.hits)} arrows, each granting 2 Razor, then hit with a Spell. The Spell spends all Razor and rains feathers for 50% damage per 4 stacks spent.`,
    steps: [
      ["Trait effect", "Razor built", "min(20, 2 × Ranged hits)", (v) => stacks(Math.min(20, 2 * v.hits), "Razor")],
      ["Keyword: Razor", "Critical Chance before the Spell", "Base Crit + 1% × Razor", (v) => `${fmt(v.crit + Math.min(20, 2 * v.hits))}%`],
      ["Trait effect", "Feather rain on Spell hit", "⌊Razor ÷ 4⌋ × 50% × Base hit damage", (v) => `${fmt(Math.floor(Math.min(20, 2 * v.hits) / 4) * 0.5 * v.damage)} damage`],
    ],
    note: "Razor caps at 20 (max 250% damage from one rain). Leftover stacks under 4 are spent without dealing damage.",
  });

  define("archer-keep-distance", {
    inputs: {
      ranged: ["Ranged Attack hits", 3, { step: 1 }],
      aimed: ["Aimed Action hits", 1, { step: 1 }],
      damage: true,
    },
    scenario: (v) => `With no enemy Nearby (within 6 units) you land ${fmt(v.ranged)} Ranged Attack hits (2 Kinship each) and ${fmt(v.aimed)} Aimed Action hits (8 Kinship each).`,
    steps: [
      ["Trait effect", "Kinship gained", "min(8, 2 × Ranged + 8 × Aimed)", (v) => stacks(Math.min(8, 2 * v.ranged + 8 * v.aimed), "Kinship")],
      ["Keyword: Kinship", "Fletchy's dives at 8 stacks", "2 dives × 75% × Base hit damage", (v) => dives(2 * v.ranged + 8 * v.aimed, v.damage)],
      ["Keyword: Nearby", "Required spacing", "no enemy within Nearby radius", () => "every enemy over 6 units away"],
    ],
  });

  define("archer-talon-strike", {
    inputs: {
      damage: true,
      bomb: ["Base Bomb damage", 100],
    },
    scenario: (v) => `Kinship fills and Fletchy strikes once instead of diving twice, dealing ${fmt(0.75 * v.damage)} damage and attaching a Pocket Bomb that explodes for ${fmt(2.25 * v.bomb)} damage and Medium Poise Damage around the target.`,
    steps: [
      ["Trait effect", "Talon strike", "75% × Base hit damage", (v) => `${fmt(0.75 * v.damage)} damage`],
      ["Trait effect", "Pocket Bomb explosion", "225% × Base Bomb damage", (v) => `${fmt(2.25 * v.bomb)} damage + Medium Poise Damage`],
      ["Trait effect", "Total on the target", "strike + explosion", (v) => `${fmt(0.75 * v.damage + 2.25 * v.bomb)} damage (vs ${fmt(1.5 * v.damage)} from two normal dives)`],
    ],
  });

  define("archer-apex-predator", {
    inputs: {
      perfect: ["Perfect Charged hits during the buff", 2, { step: 1 }],
      crit: ["Base Critical Chance (%)", 5],
      windup: ["Charged Attack wind-up (seconds)", 1],
    },
    scenario: (v) => `Kinship fills and Fletchy empowers you instead of diving: you gain Tempo and +15% Critical Chance for 8 seconds, extended by 2 seconds for each of your ${fmt(v.perfect)} Perfect Charged hits.`,
    steps: [
      ["Trait effect", "Buff duration", "8 s + 2 s × Perfect Charged hits", (v) => `${fmt(8 + 2 * v.perfect)} seconds`],
      ["Trait effect", "Critical Chance", "Base Crit + 15%", (v) => `${fmt(v.crit + 15)}%`],
      ["Keyword: Tempo", "Next Charged Attack wind-up", "wind-up × 0.8", (v) => `${fmt(v.windup * 0.8)} seconds (−${fmt(v.windup * 0.2)} s)`],
    ],
  });

  define("archer-guardian-wing", {
    inputs: {
      maxHealth: true,
      calls: ["Kinship calls since the last trigger", 3, { step: 1 }],
      interval: ["Fletchy attack interval (seconds)", 2],
      hit: ["Incoming hit damage", 100],
    },
    scenario: (v) => `You drop to Low Health. Guardian Wing restores ${fmt(v.maxHealth * 0.2)} Health and grants Bastion for 20 seconds; ${fmt(v.calls)} Kinship calls have cut its 2-minute cooldown.`,
    steps: [
      ["Trait effect", "Fletchy attack interval", "interval ÷ 1.5", (v) => `${fmt(v.interval / 1.5)} seconds`],
      ["Trait effect", "Health restored", "20% × Max Health", (v) => `${fmt(v.maxHealth * 0.2)} Health`],
      ["Trait effect", "Remaining cooldown", "max(0, 120 s − 10 s × Kinship calls)", (v) => `${fmt(Math.max(0, 120 - 10 * v.calls))} seconds`],
      ["Keyword: Bastion", "Incoming hit while Bastion lasts (20 s)", "hit × (1 − 20%)", (v) => `${fmt(v.hit * 0.8)} damage (instead of ${fmt(v.hit)})`],
    ],
    note: "This Bastion lasts 20 seconds instead of the usual 8. Low Health threshold is not stated.",
  });
}
