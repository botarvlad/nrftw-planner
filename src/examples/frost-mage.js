import { fmt } from "./registry.js";

export default function register(define) {
  const stacks = (n, name) => `${fmt(n)} ${name} ${n === 1 ? "stack" : "stacks"}`;
  const ice = ["Base Ice damage", 100];
  const shards = (n) => `${fmt(n)} Ice ${n === 1 ? "Shard" : "Shards"}`;
  const shardPay = (n, v) => `${fmt(n * v.ice * 1.5)} Ice damage if enemies trigger all (${fmt(v.ice * 1.5)} each), or ${fmt(n * 8)} Focus if you walk over them`;
  const blackIce = (n, v) => `Focus Gain +${fmt(15 * n)}% (${fmt(v.gain)} → ${fmt(v.gain * (1 + 0.15 * n))} Focus); +${fmt(10 * n)}% Frost buildup per second to enemies on it`;
  const gain = ["Focus gained from an action (base)", 20];

  define("frost-mage-shatter-into-pieces", {
    inputs: { buildup: ["Frost buildup applied (%)", 120], ice },
    scenario: (v) => `Your spells apply ${fmt(v.buildup)}% Frost buildup to an enemy. Every full 50% leaves an Ice Shard near it, waiting to explode under the next enemy that walks over it.`,
    steps: [
      ["Trait effect", "Ice Shards created", "min(5, ⌊buildup ÷ 50%⌋)", (v) => shards(Math.min(5, Math.floor(v.buildup / 50)))],
      ["Keyword: Ice Shard", "Payoff", "150% × Base Ice damage each, or 8 Focus each", (v) => shardPay(Math.min(5, Math.floor(v.buildup / 50)), v)],
    ],
    note: "Max 5 Ice Shards at once; each lasts 30 seconds.",
  });

  define("frost-mage-veil-of-rime", {
    inputs: { maxHealth: true, hits: ["Skill hits with no enemy Nearby", 2, { step: 1 }] },
    scenario: (v) => `With ${fmt(v.maxHealth)} Max Health and no enemy Nearby (within 6 units), you land ${fmt(v.hits)} Skill hits, each adding a ${fmt(v.maxHealth * 0.03)} Barrier, up to ${fmt(v.maxHealth * 0.1)}.`,
    steps: [
      ["Trait effect", "Barrier", "min(10%, hits × 3%) × Max Health", (v) => `${fmt(Math.min(0.1, v.hits * 0.03) * v.maxHealth)} Barrier`],
      ["Keyword: Nearby", "Enemy-free radius", "6 units", () => "6 units"],
    ],
  });

  define("frost-mage-stillness", {
    inputs: { per: ["Affliction Buildup per hit (%)", 20, { min: 1 }] },
    scenario: (v) => `A spell that normally applies ${fmt(v.per)}% Affliction Buildup now applies ${fmt(v.per * 1.25)}%, so you fill an enemy's affliction bar in fewer hits.`,
    steps: [
      ["Trait effect", "Buildup per hit", "buildup × 125%", (v) => `${fmt(v.per * 1.25)}%`],
      ["Trait effect", "Hits to reach 100%", "⌈100 ÷ buildup⌉ before → after", (v) => `${fmt(Math.ceil(100 / Math.max(1, v.per)))} → ${fmt(Math.ceil(100 / Math.max(1, v.per * 1.25)))} hits`],
    ],
  });

  define("frost-mage-glacial-echo", {
    inputs: { hits: ["Spell hits on Frozen enemies", 1, { step: 1 }], ice },
    scenario: (v) => `You land ${fmt(v.hits)} Spell ${v.hits === 1 ? "hit" : "hits"} on a Frozen enemy, each scattering 3 Ice Shards near it.`,
    steps: [
      ["Trait effect", "Ice Shards created", "min(5, hits × 3)", (v) => shards(Math.min(5, v.hits * 3))],
      ["Keyword: Ice Shard", "Payoff", "150% × Base Ice damage each, or 8 Focus each", (v) => shardPay(Math.min(5, v.hits * 3), v)],
    ],
    note: "Max 5 Ice Shards at once; each lasts 30 seconds.",
  });

  define("frost-mage-frost-trail", {
    inputs: { dodges: ["Perfect Dodges", 1, { step: 1 }], ice },
    scenario: (v) => `You Perfect Dodge ${fmt(v.dodges)} ${v.dodges === 1 ? "time" : "times"}, dropping 2 Ice Shards around you each time — traps for chasing enemies or Focus pickups for you.`,
    steps: [
      ["Trait effect", "Ice Shards created", "min(5, dodges × 2)", (v) => shards(Math.min(5, v.dodges * 2))],
      ["Keyword: Ice Shard", "Payoff", "150% × Base Ice damage each, or 8 Focus each", (v) => shardPay(Math.min(5, v.dodges * 2), v)],
    ],
    note: "Max 5 Ice Shards at once; each lasts 30 seconds.",
  });

  define("frost-mage-creeping-frost", {
    inputs: { freezes: ["Enemies Frozen", 1, { step: 1 }], gain },
    scenario: (v) => `You Freeze ${fmt(v.freezes)} ${v.freezes === 1 ? "enemy" : "enemies"}, each creating 1 Black Ice stack beneath you that boosts your Focus Gain and chills enemies standing on it.`,
    steps: [
      ["Trait effect", "Black Ice", "min(3, freezes)", (v) => stacks(Math.min(3, v.freezes), "Black Ice")],
      ["Keyword: Black Ice", "While standing on it", "15% Focus Gain and 10% Frost buildup/s per stack", (v) => blackIce(Math.min(3, v.freezes), v)],
    ],
    note: "Black Ice lasts 20 seconds. Max 3 stacks.",
  });

  define("frost-mage-winter-s-calm", {
    inputs: { freezes: ["Enemies Frozen", 1, { step: 1 }], maxFocus: true },
    scenario: (v) => `You Freeze ${fmt(v.freezes)} ${v.freezes === 1 ? "enemy" : "enemies"} and restore 25 Focus each time, up to your ${fmt(v.maxFocus)} Max Focus.`,
    steps: [["Trait effect", "Focus restored", "min(Max Focus, freezes × 25)", (v) => `${fmt(Math.min(v.maxFocus, v.freezes * 25))} Focus`]],
  });

  define("frost-mage-cold-discipline", {
    inputs: { maxFocus: true },
    scenario: (v) => `With ${fmt(v.maxFocus)} Max Focus you have ${fmt(Math.floor(v.maxFocus / 75))} full 75-Focus ${Math.floor(v.maxFocus / 75) === 1 ? "block" : "blocks"}, each adding 5% Damage Resistance.`,
    steps: [["Trait effect", "Damage Resistance", "⌊Max Focus ÷ 75⌋ × 5%", (v) => `+${fmt(Math.floor(v.maxFocus / 75) * 5)}%`]],
    note: "Only complete 75-Focus increments count.",
  });

  define("frost-mage-no-rest-in-winter", {
    inputs: { cost: ["Spell Focus Cost", 60], casts: ["Casts", 1, { step: 1 }], gain },
    scenario: (v) => `You cast a ${fmt(v.cost)}-Focus Spell ${fmt(v.casts)} ${v.casts === 1 ? "time" : "times"}. ${v.cost >= 50 ? "It costs 50 or more, so each cast" : "It costs under 50, so it does not"} create 1 Black Ice beneath you.`,
    steps: [
      ["Trait effect", "Black Ice", "min(3, casts) if cost ≥ 50", (v) => stacks(v.cost >= 50 ? Math.min(3, v.casts) : 0, "Black Ice")],
      ["Keyword: Black Ice", "While standing on it", "15% Focus Gain and 10% Frost buildup/s per stack", (v) => blackIce(v.cost >= 50 ? Math.min(3, v.casts) : 0, v)],
    ],
    note: "Black Ice lasts 20 seconds. Max 3 stacks.",
  });

  define("frost-mage-shardstorm", {
    inputs: { buildup: ["Frost buildup applied (%)", 100], hits: ["Spell hits", 1, { step: 1 }], ice },
    scenario: (v) => `Your ${fmt(v.hits)} Spell ${v.hits === 1 ? "hit applies" : "hits apply"} ${fmt(v.buildup)}% Frost buildup in total. Every full 33% makes an Ice Shard, and each Spell hit adds one more.`,
    steps: [
      ["Trait effect", "Ice Shards created", "min(5, ⌊buildup ÷ 33%⌋ + Spell hits)", (v) => shards(Math.min(5, Math.floor(v.buildup / 33) + v.hits))],
      ["Keyword: Ice Shard", "Payoff", "150% × Base Ice damage each, or 8 Focus each", (v) => shardPay(Math.min(5, Math.floor(v.buildup / 33) + v.hits), v)],
    ],
    note: "Max 5 Ice Shards at once; each lasts 30 seconds.",
  });

  define("frost-mage-glacier-hoard", {
    inputs: { cost: ["Spell base Focus Cost", 40], casts: ["Casts", 2, { step: 1 }], ice },
    scenario: (v) => `Your ${fmt(v.cost)}-Focus Spell now costs ${fmt(v.cost * 1.1)}. Casting it ${fmt(v.casts)} ${v.casts === 1 ? "time" : "times"} spends ${fmt(v.cost * 1.1 * v.casts)} Focus, and every 25 spent drops an Ice Shard around you.`,
    steps: [
      ["Trait effect", "Spell Focus Cost", "cost × 110%", (v) => `${fmt(v.cost * 1.1)} Focus`],
      ["Trait effect", "Ice Shards created", "min(5, ⌊total spent ÷ 25⌋)", (v) => shards(Math.min(5, Math.floor(v.cost * 1.1 * v.casts / 25)))],
      ["Keyword: Ice Shard", "Payoff", "150% × Base Ice damage each, or 8 Focus each", (v) => shardPay(Math.min(5, Math.floor(v.cost * 1.1 * v.casts / 25)), v)],
    ],
    note: "Assumes Focus spent accumulates across casts. Max 5 Ice Shards at once.",
  });

  define("frost-mage-heart-of-winter", {
    inputs: { hit: ["Incoming hit damage", 200], focus: ["Current Focus", 100], gain },
    scenario: (v) => `A ${fmt(v.hit)}-damage hit lands while you have ${fmt(v.focus)} Focus. Your Focus soaks up to 25% of it; the rest hits your Health. In exchange, all Focus Gain is 20% lower.`,
    steps: [
      ["Trait effect", "Absorbed by Focus", "min(Focus, 25% × hit)", (v) => `${fmt(Math.min(v.focus, v.hit * 0.25))} damage (costs that much Focus)`],
      ["Trait effect", "Health damage taken", "hit − absorbed", (v) => `${fmt(v.hit - Math.min(v.focus, v.hit * 0.25))} damage`],
      ["Trait effect", "Focus Gain", "gain × 80%", (v) => `${fmt(v.gain * 0.8)} Focus`],
    ],
    note: "Assumes 1 Focus is drained per point of damage absorbed.",
  });

  define("frost-mage-eternal-winter", {
    inputs: { seconds: ["Seconds in combat without being hit", 10], gain },
    scenario: (v) => `You stay untouched in combat for ${fmt(v.seconds)} seconds, growing 1 Black Ice beneath you every 4 seconds. One hit would remove it all.`,
    steps: [
      ["Trait effect", "Black Ice", "min(3, ⌊seconds ÷ 4⌋)", (v) => stacks(Math.min(3, Math.floor(v.seconds / 4)), "Black Ice")],
      ["Keyword: Black Ice", "While standing on it", "15% Focus Gain and 10% Frost buildup/s per stack", (v) => blackIce(Math.min(3, Math.floor(v.seconds / 4)), v)],
    ],
    note: "Black Ice lasts 20 seconds and caps at 3 stacks; being hit removes all of it.",
  });

  define("frost-mage-rime-harvest", {
    inputs: { consumed: ["Ice Shards consumed", 3, { step: 1 }], start: ["Starting Frostplate stacks", 0, { max: 6, step: 1 }], ice },
    scenario: (v) => `You walk over ${fmt(v.consumed)} of your Ice Shards, restoring ${fmt(v.consumed * 8)} Focus and gaining 1 Frostplate per Shard.`,
    steps: [
      ["Trait effect", "Frostplate", "min(6, start + Shards consumed)", (v) => stacks(Math.min(6, v.start + v.consumed), "Frostplate")],
      ["Keyword: Frostplate", "Bonuses", "+3% Ice damage, +5% Damage Resistance per stack", (v) => { const n = Math.min(6, v.start + v.consumed); return `+${fmt(3 * n)}% Ice damage (${fmt(v.ice)} → ${fmt(v.ice * (1 + 0.03 * n))}), +${fmt(5 * n)}% Damage Resistance`; }],
      ["Keyword: Ice Shard", "Focus from consuming", "8 Focus × Shards", (v) => `${fmt(v.consumed * 8)} Focus`],
    ],
    note: "Being hit removes all Frostplate stacks.",
  });

  define("frost-mage-frostburst", {
    inputs: { triggered: ["Ice Shards stepped on by enemies", 2, { step: 1 }], ice },
    scenario: (v) => `${fmt(v.triggered)} of your Ice Shards are stepped on by enemies. Each now erupts in a bigger explosion for 225% base Ice damage to every enemy caught in it.`,
    steps: [
      ["Trait effect", "Per explosion, per enemy hit", "225% × Base Ice damage", (v) => `${fmt(v.ice * 2.25)} Ice damage`],
      ["Trait effect", "All explosions on one enemy", "per explosion × Shards", (v) => `${fmt(v.ice * 2.25 * v.triggered)} Ice damage`],
    ],
    note: "Replaces the normal 150% single-target Ice Shard damage.",
  });

  define("frost-mage-thin-ice", {
    inputs: { black: ["Black Ice stacks", 3, { max: 3, step: 1 }], seconds: ["Seconds an enemy stays on it", 5], ice },
    scenario: (v) => `An enemy stands on your ${stacks(v.black, "Black Ice")} for ${fmt(v.seconds)} seconds, taking 20% Ice damage per stack every second.`,
    steps: [
      ["Trait effect", "Per second", "20% × Base Ice damage × stacks", (v) => `${fmt(v.ice * 0.2 * v.black)} Ice damage`],
      ["Trait effect", "Total", "per second × seconds", (v) => `${fmt(v.ice * 0.2 * v.black * v.seconds)} Ice damage`],
    ],
    note: "Black Ice lasts 20 seconds. Max 3 stacks.",
  });
}
