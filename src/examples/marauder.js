import { fmt } from "./registry.js";

export default function register(define) {
  const stacks = (n, name) => `${fmt(n)} ${name} ${n === 1 ? "stack" : "stacks"}`;
  const biteRows = (get) => [
    ["Keyword: Winter's Bite", "Next hit per stack", "damage × 1.2, Frost buildup × 1.5, gains Ice Infusion",
      (v) => get(v) > 0 ? `${fmt(v.damage * 1.2)} damage and ${fmt(v.buildup * 1.5)} Frost buildup` : "No Winter's Bite yet"],
    ["Keyword: Winter's Bite", "Extra damage across the empowered hits", "stacks × damage × 20%", (v) => `+${fmt(get(v) * v.damage * 0.2)} damage over ${fmt(get(v))} hits`],
  ];
  const biteInputs = { damage: true, buildup: ["Frost buildup per hit", 10] };
  const plateRows = (get, perStack = 3) => [
    ["Keyword: Frostplate", "Ice damage bonus", `stacks × ${perStack}%`, (v) => `+${fmt(get(v) * perStack)}% → ${fmt(v.ice * (1 + get(v) * perStack / 100))} Ice damage`],
    ["Keyword: Frostplate", "Damage Resistance bonus", "stacks × 5%", (v) => `+${fmt(get(v) * 5)}% → ${fmt(v.hit * Math.max(0, 1 - get(v) * 0.05))} damage taken from a ${fmt(v.hit)} hit`],
  ];
  const plateInputs = { ice: ["Ice damage hit", 100], hit: ["Incoming hit damage", 100] };
  const plateNote = "Frostplate caps at 6 stacks and being hit removes all of them.";
  const shardRows = (count) => [
    ["Keyword: Ice Shard", "Damage per Shard", "150% × base Ice damage", (v) => `${fmt(v.ice * 1.5)} Ice damage to the first enemy to step on it`],
    ["Keyword: Ice Shard", "All Shards triggered by enemies", "Shards × 150% × base Ice", (v) => `${fmt(count(v) * v.ice * 1.5)} Ice damage`],
    ["Keyword: Ice Shard", "Or collect them yourself", "Shards × 8 Focus", (v) => `${fmt(count(v) * 8)} Focus`],
  ];

  const glacial = (v) => Math.min(3, Math.floor(v.hits / 3));
  define("marauder-glacial-charge", {
    inputs: { hits: ["Basic Attack hits", 6, { step: 1 }], ...biteInputs },
    scenario: (v) => `You land ${fmt(v.hits)} Basic Attack hits. Every 3 hits grant 1 Winter's Bite, empowering a following hit with Ice Infusion and extra damage.`,
    steps: [["Trait effect", "Winter's Bite gained", "min(3, ⌊hits ÷ 3⌋)", (v) => stacks(glacial(v), "Winter's Bite")], ...biteRows(glacial)],
    note: "Winter's Bite caps at 3 stacks; each empowered hit spends one.",
  });

  define("marauder-rimeskin", {
    inputs: { regen: ["Base Stamina Regeneration (Stamina/s)", 20] },
    scenario: (v) => `An enemy hits you (or you Block its hit), granting Fervor. For the next 10 seconds your Stamina regenerates 30% faster than the base ${fmt(v.regen)} Stamina/s.`,
    steps: [
      ["Keyword: Fervor", "Stamina Regeneration", "base × 1.3", (v) => `${fmt(v.regen * 1.3)} Stamina per second`],
      ["Keyword: Fervor", "Extra Stamina over 10 seconds", "base × 30% × 10", (v) => `+${fmt(v.regen * 3)} Stamina`],
    ],
    note: "Base Stamina Regeneration is an assumption; set it to your own value.",
  });

  const rites = (v) => Math.min(6, v.spells * 3);
  define("marauder-frost-rites", {
    inputs: { spells: ["Spells cast", 2, { step: 1 }], ...plateInputs },
    scenario: (v) => `You cast ${fmt(v.spells)} Spell${v.spells === 1 ? "" : "s"}, gaining 3 Frostplate each — boosting your Ice damage and Damage Resistance until you are hit.`,
    steps: [["Trait effect", "Frostplate gained", "min(6, Spells × 3)", (v) => stacks(rites(v), "Frostplate")], ...plateRows(rites)],
    note: plateNote,
  });

  define("marauder-rime-shell", {
    inputs: { maxHealth: true, freezes: ["Enemies Frozen", 1, { step: 1 }] },
    scenario: (v) => `You Freeze ${fmt(v.freezes)} enem${v.freezes === 1 ? "y" : "ies"}. Each Freeze grants a Barrier of 10% of your ${fmt(v.maxHealth)} Max Health.`,
    steps: [
      ["Trait effect", "Barrier per Freeze", "10% × Max Health", (v) => `${fmt(v.maxHealth * 0.1)} Barrier`],
      ["Trait effect", "Barrier from all Freezes", "Freezes × 10% × Max Health", (v) => `${fmt(v.freezes * v.maxHealth * 0.1)} Barrier`],
    ],
    note: "Assumes Barriers from separate Freezes add together.",
  });

  define("marauder-king", {
    inputs: {},
    scenario: "King gives your weapon Ice Infusion, so your hits deal Ice damage and build Frost on enemies until they Freeze — setting up Shatter and the other Freeze-based Marauder traits.",
    steps: [],
    note: "The description gives no numbers; the infusion's strength depends on the weapon.",
  });

  const kingShards = (v) => Math.min(5, v.shatters * 3);
  define("marauder-winter-king", {
    inputs: { shatters: ["Enemies Shattered", 1, { step: 1 }], ice: ["Base Ice damage", 100] },
    scenario: (v) => `You Shatter ${fmt(v.shatters)} Frozen enem${v.shatters === 1 ? "y" : "ies"} with a Physical hit. Each Shatter drops 3 Ice Shards around the target, which hurt enemies that step on them or restore Focus if you walk over them.`,
    steps: [["Trait effect", "Ice Shards created", "min(5, Shatters × 3)", (v) => `${fmt(kingShards(v))} Ice Shards`], ...shardRows(kingShards)],
    note: "Max 5 Ice Shards at once; each lasts 30 seconds.",
  });

  const bulwark = (v) => Math.min(6, (v.dodges + v.blocks) * 2);
  define("marauder-frozen-bulwark", {
    inputs: { dodges: ["Perfect Dodges", 1, { step: 1 }], blocks: ["Attacks Blocked", 1, { step: 1 }], ...plateInputs },
    scenario: (v) => `You Perfect Dodge ${fmt(v.dodges)} time${v.dodges === 1 ? "" : "s"} and Block ${fmt(v.blocks)} attack${v.blocks === 1 ? "" : "s"}, gaining 2 Frostplate each.`,
    steps: [["Trait effect", "Frostplate gained", "min(6, (Perfect Dodges + Blocks) × 2)", (v) => stacks(bulwark(v), "Frostplate")], ...plateRows(bulwark)],
    note: plateNote,
  });

  const cold = (v) => Math.min(3, v.shatters * 3);
  define("marauder-cold-blood", {
    inputs: { shatters: ["Enemies Shattered", 1, { step: 1 }], ...biteInputs },
    scenario: (v) => `You Shatter ${fmt(v.shatters)} Frozen enem${v.shatters === 1 ? "y" : "ies"}, gaining 3 Winter's Bite each, so your next 3 hits are Ice-infused and hit harder.`,
    steps: [["Trait effect", "Winter's Bite gained", "min(3, Shatters × 3)", (v) => stacks(cold(v), "Winter's Bite")], ...biteRows(cold)],
  });

  const crown = (v) => Math.min(6, Math.floor(v.seconds / 2));
  define("marauder-rime-crown", {
    inputs: { seconds: ["Seconds in combat without being hit", 8, { step: 1 }], ...plateInputs },
    scenario: (v) => `Wearing the same armor material in every slot, you fight for ${fmt(v.seconds)} seconds without being hit, gaining 1 Frostplate every 2 seconds.`,
    steps: [["Trait effect", "Frostplate gained", "min(6, ⌊seconds ÷ 2⌋)", (v) => stacks(crown(v), "Frostplate")], ...plateRows(crown)],
    note: plateNote,
  });

  define("marauder-frostforged", {
    inputs: { charged: ["Charged Attacks", 3, { step: 1 }], ...biteInputs },
    scenario: (v) => `Every Charged Attack gets the Winter's Bite bonus for free. Over ${fmt(v.charged)} Charged Attacks you keep all your Winter's Bite stacks for other hits.`,
    steps: [
      ["Keyword: Winter's Bite", "Each Charged Attack", "damage × 1.2, Frost buildup × 1.5, Ice Infusion", (v) => `${fmt(v.damage * 1.2)} damage and ${fmt(v.buildup * 1.5)} Frost buildup`],
      ["Trait effect", "Extra damage over the Charged Attacks", "Charged × damage × 20%", (v) => `+${fmt(v.charged * v.damage * 0.2)} damage, 0 stacks spent`],
    ],
  });

  const wolf = (v) => Math.min(3, v.hits);
  define("marauder-wolf-of-winter", {
    inputs: { hits: ["Physical hits", 2, { step: 1 }], ...biteInputs },
    scenario: (v) => `With an un-infused weapon, you land ${fmt(v.hits)} Physical hit${v.hits === 1 ? "" : "s"}, each granting 1 Winter's Bite to empower a following hit.`,
    steps: [["Trait effect", "Winter's Bite gained", "min(3, Physical hits)", (v) => stacks(wolf(v), "Winter's Bite")], ...biteRows(wolf)],
    note: "Hits empowered by Winter's Bite gain Ice Infusion; whether those still count as Physical hits is not stated.",
  });

  define("marauder-avalanche", {
    inputs: { ice: ["Base Ice damage", 100], enemies: ["Other enemies around the Shattered one", 3, { step: 1 }] },
    scenario: (v) => `You Shatter a Frozen enemy with ${fmt(v.enemies)} other enemies standing around it. The Shatter bursts for 200% base Ice damage to each of them.`,
    steps: [
      ["Keyword: Shatter", "Burst per enemy", "200% × base Ice damage", (v) => `${fmt(v.ice * 2)} Ice damage`],
      ["Keyword: Shatter", "Burst total", "enemies × 200% × base Ice", (v) => `${fmt(v.enemies * v.ice * 2)} Ice damage`],
    ],
    note: "This is on top of Shatter's own extra damage to the Frozen target.",
  });

  const savage = (v) => Math.min(3, v.taken * 2);
  define("marauder-savage-winter", {
    inputs: { taken: ["Times hit", 1, { step: 1 }], damage: true },
    scenario: (v) => `You get hit ${fmt(v.taken)} time${v.taken === 1 ? "" : "s"}, gaining 2 Savagery each. Your Savagery bonus now adds Ice damage instead of Physical damage.`,
    steps: [
      ["Trait effect", "Savagery gained", "min(3, hits taken × 2)", (v) => stacks(savage(v), "Savagery")],
      ["Keyword: Savagery", "Bonus on a hit", "damage × stacks × 7% (as Ice)", (v) => `+${fmt(v.damage * savage(v) * 0.07)} Ice damage (${fmt(savage(v) * 7)}%)`],
      ["Keyword: Savagery", "Poise Defense at 3 stacks", "+10", (v) => savage(v) >= 3 ? "+10 Poise Defense" : "+0 Poise Defense (needs 3 stacks)"],
    ],
    note: "Savagery lasts 6 seconds, refreshed by Attack hits; max 3 stacks.",
  });

  const lost = (v) => Math.min(6, v.lost);
  define("marauder-shed-winter", {
    inputs: { lost: ["Frostplate stacks lost", 6, { max: 6, step: 1 }], ice: ["Base Ice damage", 100], enemies: ["Enemies around you", 2, { step: 1 }] },
    scenario: (v) => `You are hit while holding ${fmt(lost(v))} Frostplate and lose ${lost(v) === 1 ? "it" : "them all"}. Each stack lost blasts enemies around you, and 3 Ice Shards spawn at your feet.`,
    steps: [
      ["Trait effect", "Burst per enemy", "stacks lost × 50% × base Ice", (v) => `${fmt(lost(v) * v.ice * 0.5)} Ice damage`],
      ["Trait effect", "Burst total", "enemies × stacks lost × 50% × base Ice", (v) => `${fmt(v.enemies * lost(v) * v.ice * 0.5)} Ice damage`],
      ["Trait effect", "Ice Shards created", "3 (max 5 at once)", (v) => (lost(v) > 0 ? "3 Ice Shards" : "0 Ice Shards")],
      ...shardRows((v) => (lost(v) > 0 ? 3 : 0)),
    ],
  });

  const heartPct = (v) => Math.min(20, Math.min(6, v.plate) * 2);
  define("marauder-glacial-heart", {
    inputs: { maxHealth: true, plate: ["Frostplate stacks", 6, { max: 6, step: 1 }] },
    scenario: (v) => `You Shatter an enemy while holding ${fmt(v.plate)} Frostplate, gaining a Barrier of 2% of your ${fmt(v.maxHealth)} Max Health per stack.`,
    steps: [
      ["Trait effect", "Barrier %", "min(20%, stacks × 2%)", (v) => `${fmt(heartPct(v))}%`],
      ["Trait effect", "Barrier", "Max Health × Barrier %", (v) => `${fmt(v.maxHealth * heartPct(v) / 100)} Barrier`],
    ],
    note: "Frostplate normally caps at 6 stacks (12%); the 20% cap only matters if Max Frostplate is raised.",
  });

  const mantle = (v) => Math.min(6, v.plate);
  define("marauder-winter-s-mantle", {
    inputs: { plate: ["Frostplate stacks", 6, { max: 6, step: 1 }], ...plateInputs },
    scenario: (v) => `With ${fmt(mantle(v))} Frostplate, each stack boosts Ice damage by 4% on top of Frostplate's usual 3%, for 7% per stack.`,
    steps: [
      ["Trait effect", "Extra Ice damage from this trait", "stacks × 4%", (v) => `+${fmt(mantle(v) * 4)}%`],
      ...plateRows(mantle, 7),
    ],
    note: plateNote,
  });
}
