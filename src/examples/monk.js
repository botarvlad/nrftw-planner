import { fmt } from "./registry.js";

export default function register(define) {
  const stacks = (n, name) => `${fmt(n)} ${name} ${n === 1 ? "stack" : "stacks"}`;
  const comboRow = (get) => ["Keyword: Combo", "At 6 stacks: next Attack hit unleashes Force Palm", "125% × Base hit damage in a cone",
    (v) => get(v) >= 6 ? `${fmt(v.damage * 1.25)} damage` : `${fmt(6 - get(v))} more Combo needed`];
  const cadenceRow = (get) => ["Keyword: Cadence", "Next Skill's Stamina Cost", "cost × (1 − 25% × stacks)",
    (v) => `${fmt(v.cost * Math.max(0, 1 - 0.25 * get(v)))} Stamina (was ${fmt(v.cost)})`];
  const cost = ["Skill Stamina Cost", 40];

  const fist = (v) => Math.min(6, v.hits * 2);
  define("monk-way-of-the-fist", {
    inputs: { hits: ["Attack hits", 3, { step: 1 }], damage: true },
    scenario: (v) => `You land ${fmt(v.hits)} Attack hits without being hit, gaining 2 Combo each. At 6 Combo your next Attack hit unleashes Force Palm.`,
    steps: [["Trait effect", "Combo gained", "min(6, hits × 2)", (v) => stacks(fist(v), "Combo")], comboRow(fist)],
    note: "Being hit removes 3 Combo; max 6 stacks.",
  });

  define("monk-second-breath", {
    inputs: { maxStamina: true, dodges: ["Perfect Dodges", 1, { step: 1 }], parries: ["Parries", 1, { step: 1 }] },
    scenario: (v) => `In one exchange you Perfect Dodge ${fmt(v.dodges)} time${v.dodges === 1 ? "" : "s"} and Parry ${fmt(v.parries)} time${v.parries === 1 ? "" : "s"}, each restoring 20 Stamina.`,
    steps: [["Trait effect", "Stamina restored", "(Perfect Dodges + Parries) × 20", (v) => `${fmt((v.dodges + v.parries) * 20)} Stamina (${fmt(Math.min(100, (v.dodges + v.parries) * 20 / v.maxStamina * 100))}% of Max Stamina, capped at max)`]],
  });

  define("monk-one-two", {
    inputs: { skill: ["Skill damage", 200] },
    scenario: (v) => `You finish a full Basic Attack chain, then use a Skill that normally deals ${fmt(v.skill)} damage. One-Two boosts it by 50%.`,
    steps: [["Trait effect", "Skill damage", "damage × 1.5", (v) => `${fmt(v.skill * 1.5)} damage (+${fmt(v.skill * 0.5)})`]],
    note: "The description reads \"has 4 Damage increased by 50%\"; the stray \"4\" is treated as a glitch.",
  });

  const formPct = (v) => Math.min(10, v.hits * 2);
  define("monk-unbroken-form", {
    inputs: { maxHealth: true, hits: ["Attack hits in combat", 3, { step: 1 }] },
    scenario: (v) => `In combat you land ${fmt(v.hits)} Attack hits, each adding a Barrier of 2% of your ${fmt(v.maxHealth)} Max Health, up to 10%.`,
    steps: [
      ["Trait effect", "Barrier per hit", "2% × Max Health", (v) => `${fmt(v.maxHealth * 0.02)} Barrier`],
      ["Trait effect", "Barrier after the hits", "min(10%, hits × 2%) × Max Health", (v) => `${fmt(v.maxHealth * formPct(v) / 100)} Barrier (${fmt(formPct(v))}%)`],
    ],
  });

  const flow = (v) => Math.min(6, v.hits * (2 + v.other));
  define("monk-counterflow", {
    inputs: { hits: ["Attack hits within 3 s of a Perfect Dodge", 2, { step: 1 }], other: ["Combo per hit from other traits", 2, { step: 1 }], damage: true },
    scenario: (v) => `You Perfect Dodge, then land ${fmt(v.hits)} Attack hits within 3 seconds. Each gains 2 extra Combo on top of the ${fmt(v.other)} from other traits (e.g. Way of the Fist).`,
    steps: [
      ["Trait effect", "Extra Combo from Counterflow", "hits × 2", (v) => `+${fmt(v.hits * 2)} Combo`],
      ["Trait effect", "Combo after the hits", "min(6, hits × (2 + other))", (v) => stacks(flow(v), "Combo")],
      comboRow(flow),
    ],
  });

  const cad = (v) => Math.min(4, v.hits);
  define("monk-cadence", {
    inputs: { hits: ["Attack hits", 4, { step: 1 }], cost },
    scenario: (v) => `You land ${fmt(v.hits)} Attack hits, gaining 1 Cadence each, then use a Skill that costs ${fmt(v.cost)} Stamina. Cadence makes it cheaper.`,
    steps: [["Trait effect", "Cadence gained", "min(4, hits)", (v) => stacks(cad(v), "Cadence")], cadenceRow(cad)],
    note: "Cadence caps at 4 stacks (free Skill); Skill hits spend all stacks.",
  });

  define("monk-rushing-water", {
    inputs: { duration: ["Normal Attack duration (s)", 1, { min: 0.1 }] },
    scenario: (v) => `After casting a Spell, your next 2 Attacks swing 20% faster. An Attack that normally takes ${fmt(v.duration)} seconds finishes sooner.`,
    steps: [
      ["Trait effect", "Attack duration", "normal ÷ 1.2", (v) => `${fmt(v.duration / 1.2)} seconds each`],
      ["Trait effect", "Time saved over 2 Attacks", "2 × (normal − normal ÷ 1.2)", (v) => `${fmt(2 * (v.duration - v.duration / 1.2))} seconds`],
    ],
    note: "Assumes +20% Attack Speed divides attack duration by 1.2.",
  });

  const palm = (v) => Math.min(4, v.parries * 4);
  define("monk-open-palm", {
    inputs: { parries: ["Parries", 1, { step: 1 }], cost },
    scenario: (v) => `You Parry ${fmt(v.parries)} time${v.parries === 1 ? "" : "s"}, gaining 4 Cadence each — enough to make your next Skill cost no Stamina.`,
    steps: [["Trait effect", "Cadence gained", "min(4, Parries × 4)", (v) => stacks(palm(v), "Cadence")], cadenceRow(palm)],
  });

  const walker = (v) => (v.weight < 60 ? Math.min(4, v.hits) : 0);
  define("monk-wind-walker", {
    inputs: { weight: ["Equipped Weight", 45], hits: ["Attack hits", 3, { step: 1 }], cost },
    scenario: (v) => v.weight < 60
      ? `Your gear weighs ${fmt(v.weight)} (below 60), so your ${fmt(v.hits)} Attack hits each grant 1 Cadence for a cheaper next Skill.`
      : `Your gear weighs ${fmt(v.weight)}, which is not below 60, so Wind Walker grants no Cadence.`,
    steps: [["Trait effect", "Cadence gained", "Weight < 60 ? min(4, hits) : 0", (v) => stacks(walker(v), "Cadence")], cadenceRow(walker)],
  });

  const forms = (v) => Math.min(6, (v.attacks + v.skills + v.spells) * 2);
  define("monk-master-of-forms", {
    inputs: { attacks: ["Attack hits", 1, { step: 1 }], skills: ["Skill hits", 1, { step: 1 }], spells: ["Spell hits", 1, { step: 1 }], damage: true },
    scenario: (v) => `You land ${fmt(v.attacks)} Attack, ${fmt(v.skills)} Skill and ${fmt(v.spells)} Spell hits without being hit. Each grants 2 Combo — but a single enemy hit would wipe all your Combo.`,
    steps: [["Trait effect", "Combo gained", "min(6, (Attack + Skill + Spell hits) × 2)", (v) => stacks(forms(v), "Combo")], comboRow(forms)],
    note: "Being hit removes all Combo (instead of the usual 3).",
  });

  const still = (v) => Math.min(6, v.parries * 6);
  define("monk-still-water", {
    inputs: { parries: ["Parries", 1, { step: 1 }], damage: true },
    scenario: (v) => `You Parry ${fmt(v.parries)} time${v.parries === 1 ? "" : "s"}, gaining 6 Combo each — instantly full, so your next Attack hit unleashes Force Palm.`,
    steps: [["Trait effect", "Combo gained", "min(6, Parries × 6)", (v) => stacks(still(v), "Combo")], comboRow(still)],
  });

  const chain = (v) => Math.min(15, v.hits * 3);
  define("monk-unbroken-chain", {
    inputs: { hits: ["Skill/Spell hits without being hit", 3, { step: 1 }], damage: true },
    scenario: (v) => `In combat you land ${fmt(v.hits)} Skill or Spell hits without getting hit. Each adds 3% damage, up to 15%, until an enemy hits you.`,
    steps: [
      ["Trait effect", "Damage bonus", "min(15%, hits × 3%)", (v) => `+${fmt(chain(v))}%`],
      ["Trait effect", "Next hit damage", "damage × (1 + bonus)", (v) => `${fmt(v.damage * (1 + chain(v) / 100))} damage`],
    ],
    note: "Max bonus after 5 hits; being hit resets it.",
  });

  define("monk-hand-of-the-tiger", {
    inputs: { skill: ["Skill damage", 200], crit: ["Base Critical Damage bonus (%)", 50] },
    scenario: (v) => `You spend 4 Cadence on a Skill dealing ${fmt(v.skill)} damage. It becomes a guaranteed Critical Hit with 100% extra Critical Damage on top of your ${fmt(v.crit)}%.`,
    steps: [
      ["Trait effect", "Critical Damage bonus", "base + 100%", (v) => `${fmt(v.crit + 100)}%`],
      ["Trait effect", "Skill hit", "damage × (1 + Critical Damage bonus)", (v) => `${fmt(v.skill * (1 + (v.crit + 100) / 100))} damage (vs ${fmt(v.skill)})`],
    ],
    note: "Base Critical Damage bonus is an assumption; set it to your own value. Spending 4 Cadence also makes the Skill cost no Stamina.",
  });

  define("monk-hand-of-thunder", {
    inputs: { damage: true, enemies: ["Enemies hit by the echo", 2, { step: 1 }] },
    scenario: (v) => `You unleash Force Palm (125% damage = ${fmt(v.damage * 1.25)}). Your next Skill hit unleashes it again at 60% damage, hitting ${fmt(v.enemies)} enemies.`,
    steps: [
      ["Trait effect", "Echo Force Palm per enemy", "60% × Base hit damage", (v) => `${fmt(v.damage * 0.6)} damage`],
      ["Trait effect", "Echo total", "enemies × 60% × damage", (v) => `${fmt(v.enemies * v.damage * 0.6)} damage`],
    ],
    note: "Assumes the 60% is of base hit damage, like Force Palm's own 125%.",
  });

  const fury = (v) => Math.min(120, v.row * 40);
  define("monk-hand-of-fury", {
    inputs: { row: ["Force Palms in a row", 3, { step: 1 }], damage: true },
    scenario: (v) => `You chain ${fmt(v.row)} Force Palms without getting hit. Each one in a row adds 40% damage, up to 120%.`,
    steps: [
      ["Trait effect", "Damage bonus", "min(120%, Force Palms × 40%)", (v) => `+${fmt(fury(v))}%`],
      ["Trait effect", "Force Palm damage", "125% × damage × (1 + bonus)", (v) => `${fmt(v.damage * 1.25 * (1 + fury(v) / 100))} damage`],
    ],
    note: "Assumes the Nth Force Palm in a row gets N × 40%. Being hit resets the bonus.",
  });

  const elem = (v) => Math.min(24, v.palms * 6);
  define("monk-hand-of-the-elements", {
    inputs: { palms: ["Force Palms unleashed", 2, { step: 1 }], damage: ["Elemental damage per hit", 100] },
    scenario: (v) => `Combo now unleashes Force Palm on Skill hits. After ${fmt(v.palms)} Force Palms you have cycled through ${fmt(v.palms)} element Infusion${v.palms === 1 ? "" : "s"} and gained Elemental damage.`,
    steps: [
      ["Trait effect", "Elemental damage bonus", "min(24%, Force Palms × 6%)", (v) => `+${fmt(elem(v))}%`],
      ["Trait effect", "Elemental hit", "damage × (1 + bonus)", (v) => `${fmt(v.damage * (1 + elem(v) / 100))} damage`],
    ],
    note: "The element order is not given in the description.",
  });
}
