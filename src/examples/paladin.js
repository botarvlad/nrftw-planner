import { fmt } from "./registry.js";

export default function register(define) {
  const stacks = (n, name) => `${fmt(n)} ${name} ${n === 1 ? "stack" : "stacks"}`;
  const conviction = (n) => Math.min(5, n);
  const radiant = (n) => Math.min(10, n);
  const fireInput = ["Base Fire damage", 100];
  const chargedInput = ["Charged Attack damage", 150];
  const windowInput = ["Base Perfect Charged Attack window (seconds)", 0.3, { min: 0.01 }];
  const radiantNote = "Radiant Fire is modelled as one 50% Fire pulse per stack, one stack per second (Max 10 stacks); it counts as Damage Over Time.";
  const convictionRows = (total) => [
    ["Keyword: Conviction", "Charged Attack damage", "Charged Attack damage × (1 + 5% × stacks)",
      (v) => `${fmt(v.charged * (1 + 0.05 * total(v)))} damage (+${fmt(5 * total(v))}%)`],
    ["Keyword: Conviction", "Perfect Charged Attack window", "base window × (1 + 5% × stacks)",
      (v) => `${fmt(v.window * (1 + 0.05 * total(v)))} seconds`],
  ];

  define("paladin-rite-of-embers", {
    inputs: {
      focusSpent: ["Focus spent on Spells", 75],
      damage: true,
      burn: ["Burn buildup per Attack hit (%)", 10],
    },
    scenario: (v) => `You spend ${fmt(v.focusSpent)} Focus on Spells. Every full 25 Focus grants 1 Zealot's Flame, and each stack turns your next Attack into a Fire-Infused hit with 20% more damage and 75% more Burn buildup.`,
    steps: [
      ["Trait effect", "Zealot's Flame gained", "min(3, ⌊Focus spent ÷ 25⌋)", (v) => stacks(Math.min(3, Math.floor(v.focusSpent / 25)), "Zealot's Flame")],
      ["Keyword: Zealot's Flame", "Empowered Attack damage", "Base hit damage × 120%", (v) => `${fmt(v.damage * 1.2)} damage (Fire Infusion)`],
      ["Keyword: Zealot's Flame", "Empowered Attack Burn buildup", "Burn buildup × 175%", (v) => `${fmt(v.burn * 1.75)}% Burn buildup`],
      ["Keyword: Zealot's Flame", "Attacks empowered", "1 Attack per stack", (v) => `${fmt(Math.min(3, Math.floor(v.focusSpent / 25)))} Attacks`],
    ],
    note: "Zealot's Flame caps at 3 stacks; Focus beyond 75 while capped is wasted.",
  });

  define("paladin-tempering-blows", {
    inputs: {
      hits: ["Hits taken normally", 2, { step: 1 }],
      windupHits: ["Hits taken while winding up a Charged Attack", 1, { step: 1 }],
      charged: chargedInput,
      window: windowInput,
    },
    scenario: (v) => `You take ${fmt(v.hits)} hits while fighting and ${fmt(v.windupHits)} while winding up a Charged Attack. Each normal hit grants 1 Conviction and each wind-up hit grants 2, boosting your Charged Attacks.`,
    steps: [
      ["Trait effect", "Conviction gained", "min(5, hits + 2 × wind-up hits)", (v) => stacks(conviction(v.hits + 2 * v.windupHits), "Conviction")],
      ...convictionRows((v) => conviction(v.hits + 2 * v.windupHits)),
    ],
    note: "Conviction caps at 5 stacks. Dodging (except Perfect Dodges) removes all stacks.",
  });

  define("paladin-forging-blows", {
    inputs: {
      chargedHits: ["Charged Attack hits", 2, { step: 1 }],
      perfectHits: ["Perfect Charged Attack hits", 1, { step: 1 }],
      charged: chargedInput,
      window: windowInput,
    },
    scenario: (v) => `You land ${fmt(v.chargedHits)} regular Charged Attack hits and ${fmt(v.perfectHits)} Perfect Charged Attack hits, earning 1 and 2 Conviction respectively, which makes each later Charged Attack stronger.`,
    steps: [
      ["Trait effect", "Conviction gained", "min(5, Charged hits + 2 × Perfect Charged hits)", (v) => stacks(conviction(v.chargedHits + 2 * v.perfectHits), "Conviction")],
      ...convictionRows((v) => conviction(v.chargedHits + 2 * v.perfectHits)),
    ],
    note: "Conviction caps at 5 stacks.",
  });

  define("paladin-ward-of-embers", {
    inputs: {
      resistance: ["Current Damage Resistance (%)", 20, { max: 80 }],
      hit: ["Incoming hit damage", 200],
    },
    scenario: (v) => `You set an enemy Burning and gain Bastion: for 8 seconds your Damage Resistance rises from ${fmt(v.resistance)}% to ${fmt(v.resistance + 20)}%, so a ${fmt(v.hit)}-damage hit hurts less.`,
    steps: [
      ["Keyword: Bastion", "Damage Resistance", "current + 20%", (v) => `${fmt(v.resistance + 20)}% Damage Resistance`],
      ["Keyword: Bastion", "Damage taken from the hit", "hit × (1 − Damage Resistance)", (v) => `${fmt(v.hit * (1 - (v.resistance + 20) / 100))} damage instead of ${fmt(v.hit * (1 - v.resistance / 100))}`],
      ["Keyword: Bastion", "Duration", "8 seconds", () => "8 seconds"],
    ],
    note: "Assumes the +20% is added to your Damage Resistance percentage.",
  });

  define("paladin-counterweight", {
    inputs: {
      charged: chargedInput,
      poise: ["Charged Attack Poise Damage", 50],
    },
    scenario: (v) => `An enemy hits you mid-swing on a ${fmt(v.charged)}-damage Charged Attack. You tank it, and the swing lands harder: 25% more damage and 50% more Poise Damage.`,
    steps: [
      ["Trait effect", "Charged Attack damage", "damage × 125%", (v) => `${fmt(v.charged * 1.25)} damage`],
      ["Trait effect", "Charged Attack Poise Damage", "Poise Damage × 150%", (v) => `${fmt(v.poise * 1.5)} Poise Damage`],
    ],
  });

  define("paladin-stoke-the-flames", {
    inputs: {
      hits: ["Regular hits", 4, { step: 1 }],
      chargedHits: ["Charged Attack hits", 1, { step: 1 }],
      fire: fireInput,
    },
    scenario: (v) => `You land ${fmt(v.hits)} regular hits and ${fmt(v.chargedHits)} Charged Attack hits (each counting as 3). Every 3 counted hits grant 1 Radiant Fire, which scorches enemies within 2.5 units.`,
    steps: [
      ["Trait effect", "Counted hits", "regular hits + 3 × Charged hits", (v) => `${fmt(v.hits + 3 * v.chargedHits)} hits`],
      ["Trait effect", "Radiant Fire gained", "min(10, ⌊counted hits ÷ 3⌋)", (v) => stacks(radiant(Math.floor((v.hits + 3 * v.chargedHits) / 3)), "Radiant Fire")],
      ["Keyword: Radiant Fire", "Fire damage from those stacks", "stacks × 50% × Base Fire damage", (v) => `${fmt(radiant(Math.floor((v.hits + 3 * v.chargedHits) / 3)) * 0.5 * v.fire)} Fire damage per enemy within 2.5 units`],
    ],
    note: radiantNote,
  });

  define("paladin-mercy-of-embers", {
    inputs: {
      burns: ["Enemies set Burning", 2, { step: 1 }],
      maxHealth: true,
    },
    scenario: (v) => `You set ${fmt(v.burns)} enemies Burning, gaining 1 Mend for each. With ${fmt(v.maxHealth)} Max Health, each Mend tick heals ${fmt(v.maxHealth * 0.05)} Health every 2 seconds.`,
    steps: [
      ["Trait effect", "Mend gained", "min(9, enemies Burned)", (v) => stacks(Math.min(9, v.burns), "Mend")],
      ["Keyword: Mend", "Heal per tick", "5% × Max Health", (v) => `${fmt(v.maxHealth * 0.05)} Health every 2 seconds`],
      ["Keyword: Mend", "Total healing", "stacks × 5% × Max Health over stacks × 2 seconds", (v) => `${fmt(Math.min(9, v.burns) * v.maxHealth * 0.05)} Health over ${fmt(Math.min(9, v.burns) * 2)} seconds`],
    ],
    note: "Mend caps at 9 stacks; modelled as one 5% heal per stack, one every 2 seconds.",
  });

  define("paladin-oath-of-embers", {
    inputs: {},
    scenario: "Your weapon permanently gains Fire Infusion: every Attack you swing deals Fire damage and builds Burn on enemies, which feeds your other Burn-based Paladin traits like Ward of Embers and Mercy of Embers.",
    steps: [],
    note: "The description gives no numbers; Fire Infusion's damage depends on your weapon.",
  });

  define("paladin-zealous-cadence", {
    inputs: { windup: ["Charged Attack Wind-up Duration (seconds)", 1.2] },
    scenario: (v) => `You Perfect Dodge an attack and gain Tempo, so your next Charged Attack winds up in ${fmt(v.windup * 0.8)} seconds instead of ${fmt(v.windup)}.`,
    steps: [
      ["Keyword: Tempo", "Next Charged Attack Wind-up Duration", "Wind-up × 80%", (v) => `${fmt(v.windup * 0.8)} seconds (${fmt(v.windup * 0.2)} seconds faster)`],
    ],
    note: "Tempo applies to your next Charged Attack only.",
  });

  define("paladin-incandescence", {
    inputs: {
      perfectHits: ["Perfect Charged Attack hits", 2, { step: 1 }],
      fire: fireInput,
    },
    scenario: (v) => `You land ${fmt(v.perfectHits)} Perfect Charged Attack hits on an enemy you just Blocked, gaining 2 Radiant Fire each. Against that enemy Radiant Fire deals 12.5% more damage for 3 seconds.`,
    steps: [
      ["Trait effect", "Radiant Fire gained", "min(10, 2 × Perfect Charged hits)", (v) => stacks(radiant(2 * v.perfectHits), "Radiant Fire")],
      ["Keyword: Radiant Fire", "Pulse damage (normal)", "50% × Base Fire damage", (v) => `${fmt(0.5 * v.fire)} Fire damage`],
      ["Keyword: Radiant Fire", "Pulse damage vs Blocked/hit-by enemy", "50% × Base Fire damage × 112.5%", (v) => `${fmt(0.5 * v.fire * 1.125)} Fire damage`],
      ["Keyword: Radiant Fire", "Total vs that enemy", "stacks × boosted pulse", (v) => `${fmt(radiant(2 * v.perfectHits) * 0.5 * v.fire * 1.125)} Fire damage`],
    ],
    note: `${radiantNote} The 12.5% bonus only applies within 3 seconds of Blocking or being hit by that enemy.`,
  });

  define("paladin-afterglow", {
    inputs: {
      maxHealth: true,
      healed: ["Health healed", 450],
      fire: fireInput,
    },
    scenario: (v) => `With ${fmt(v.maxHealth)} Max Health, every ${fmt(v.maxHealth * 0.2)} Health healed grants 1 Radiant Fire. Healing ${fmt(v.healed)} Health turns into burning damage around you.`,
    steps: [
      ["Trait effect", "Radiant Fire gained", "min(10, ⌊healed ÷ (20% × Max Health)⌋)", (v) => stacks(radiant(Math.floor(v.healed / (v.maxHealth * 0.2))), "Radiant Fire")],
      ["Keyword: Radiant Fire", "Fire damage from those stacks", "stacks × 50% × Base Fire damage", (v) => `${fmt(radiant(Math.floor(v.healed / (v.maxHealth * 0.2))) * 0.5 * v.fire)} Fire damage per enemy within 2.5 units`],
    ],
    note: `Only full 20% thresholds count. ${radiantNote}`,
  });

  define("paladin-zealous-grace", {
    inputs: {
      actions: ["Perfect Dodges and Blocks", 2, { step: 1 }],
      current: ["Conviction before a regular Dodge", 5, { max: 5, step: 1 }],
      charged: chargedInput,
      window: windowInput,
    },
    scenario: (v) => `You Perfect Dodge or Block ${fmt(v.actions)} times, gaining 2 Conviction each. Later a regular Dodge at ${fmt(v.current)} Conviction only strips 2 stacks instead of all of them.`,
    steps: [
      ["Trait effect", "Conviction gained", "min(5, 2 × Perfect Dodges/Blocks)", (v) => stacks(conviction(2 * v.actions), "Conviction")],
      ...convictionRows((v) => conviction(2 * v.actions)),
      ["Trait effect: regular Dodge", "Conviction kept", "max(0, current − 2) instead of 0", (v) => stacks(Math.max(0, v.current - 2), "Conviction")],
      ["Keyword: Conviction", "Charged damage after the Dodge", "Charged damage × (1 + 5% × kept stacks)", (v) => `${fmt(v.charged * (1 + 0.05 * Math.max(0, v.current - 2)))} damage`],
    ],
    note: "Conviction caps at 5 stacks.",
  });

  define("paladin-everglow", {
    inputs: {
      gained: ["Radiant Fire stacks gained", 6, { step: 1 }],
      fire: fireInput,
      maxHealth: true,
    },
    scenario: (v) => `You build ${fmt(v.gained)} Radiant Fire stacks. Radiant Fire now waits until 3 stacks, then flares across 6 units for 100% Fire damage and grants Mend to you and allies inside.`,
    steps: [
      ["Trait effect", "Activations", "⌊stacks ÷ 3⌋", (v) => `${fmt(Math.floor(Math.min(10, v.gained) / 3))} activations`],
      ["Trait effect", "Damage per activation", "100% × Base Fire damage (6-unit radius)", (v) => `${fmt(v.fire)} Fire damage (vs ${fmt(v.fire * 0.5)} normally)`],
      ["Keyword: Mend", "Heal per Mend tick", "5% × Max Health every 2 seconds", (v) => `${fmt(v.maxHealth * 0.05)} Health`],
      ["Keyword: Mend", "Healing from all activations", "activations × 5% × Max Health", (v) => `${fmt(Math.floor(Math.min(10, v.gained) / 3) * v.maxHealth * 0.05)} Health`],
    ],
    note: "Assumes each activation grants 1 Mend (healing 5% Max Health) and that Radiant Fire stacks cap at 10.",
  });

  define("paladin-final-ember", {
    inputs: {
      held: ["Radiant Fire stacks held", 8, { max: 10, step: 1 }],
      fire: fireInput,
    },
    scenario: (v) => `You hold ${fmt(v.held)} Radiant Fire stacks, refreshing their 10-second timer each time you gain one. A Rune Attack then unleashes all of them at once instead of pulsing one per second.`,
    steps: [
      ["Trait effect", "Stacks unleashed by the Rune Attack", "all held stacks", (v) => stacks(v.held, "Radiant Fire")],
      ["Keyword: Radiant Fire", "Normal value of those stacks", "stacks × 50% × Base Fire damage", (v) => `${fmt(v.held * 0.5 * v.fire)} Fire damage (baseline before the trait's per-stack bonus)`],
    ],
    note: "The trait says unleashed stacks deal more damage per stack but gives no figure, so only the normal 50% per stack baseline is shown. Stacks expire if 10 seconds pass without gaining one.",
  });

  define("paladin-ascend-to-grace", {
    inputs: {
      window: windowInput,
      spellCost: ["Spell Focus Cost", 40],
    },
    scenario: (v) => `At 5 Conviction your Perfect Charged Attack window grows by 50% instead of 25% (${fmt(v.window * 1.5)} s instead of ${fmt(v.window * 1.25)} s), and each Perfect Charged Attack grants Clarity for a cheaper Spell.`,
    steps: [
      ["Trait effect", "Perfect Charged Attack window", "base window × 150%", (v) => `${fmt(v.window * 1.5)} seconds (vs ${fmt(v.window * 1.25)} seconds)`],
      ["Keyword: Clarity", "Next Spell Focus Cost", "Focus Cost × 75%", (v) => `${fmt(v.spellCost * 0.75)} Focus (saves ${fmt(v.spellCost * 0.25)} Focus)`],
    ],
    note: "Only while at Max Conviction (5 stacks).",
  });

  define("paladin-hammerfall", {
    inputs: {
      physical: ["Base Physical damage", 100],
      charged: chargedInput,
    },
    scenario: (v) => `At 5 Conviction you land a Perfect Charged Attack: all 5 Conviction are spent and a shockwave hits enemies around the impact for ${fmt(v.physical * 1.5)} Physical damage.`,
    steps: [
      ["Trait effect", "Shockwave damage", "150% × Base Physical damage", (v) => `${fmt(v.physical * 1.5)} Physical damage`],
      ["Trait effect", "Conviction spent", "all stacks (5)", () => "5 stacks → 0"],
      ["Trait effect", "Next Charged Attack after spending", "Charged damage × (1 + 5% × 0)", (v) => `${fmt(v.charged)} damage (was ${fmt(v.charged * 1.25)} at 5 Conviction)`],
    ],
    note: "Only triggers while at Max Conviction (5 stacks).",
  });
}
