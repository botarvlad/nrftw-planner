import { fmt } from "./registry.js";

export default function register(define) {
  const sneakInputs = {
    damage: true,
    sneak: ["Sneak Attack damage", 100],
  };

  define("assassin-stakeout", {
    inputs: {},
    scenario: () => "You crouch behind a crate and hold still while a patrol passes. Stakeout grants Sixth Sense, so you can see where each guard is looking and time your move to slip past.",
    steps: [
      ["Keyword: Sixth Sense", "While still and Crouching or Sidling", "grants Sixth Sense", () => "enemy sight cones revealed"],
    ],
    note: "No numbers: the effect lasts while you stay still.",
  });

  define("assassin-sentence", {
    inputs: {
      ...sneakInputs,
      backstab: ["Backstab Damage", 300],
    },
    scenario: (v) => `With ${fmt(v.backstab)} Backstab Damage, every Sneak Attack gains ${fmt(v.backstab * 0.25)} extra damage (${fmt(v.backstab * 0.12)} if Ranged), and a Sneak Backstab on an unaware enemy hits for 50% more.`,
    steps: [
      ["Trait effect", "Melee Sneak Attack bonus", "25% × Backstab Damage", (v) => `+${fmt(v.backstab * 0.25)} damage`],
      ["Keyword: Sneak", "Melee Sneak Attack total", "hit + Sneak damage + bonus", (v) => `${fmt(v.damage + v.sneak + v.backstab * 0.25)} damage`],
      ["Trait effect", "Ranged Sneak Attack bonus", "12% × Backstab Damage", (v) => `+${fmt(v.backstab * 0.12)} damage`],
      ["Keyword: Sneak", "Ranged Sneak Attack total", "hit + 50% × Sneak damage + bonus", (v) => `${fmt(v.damage + v.sneak * 0.5 + v.backstab * 0.12)} damage`],
      ["Trait effect", "Sneak Backstab out of combat", "Backstab Damage × 1.5", (v) => `${fmt(v.backstab * 1.5)} damage`],
    ],
  });

  define("assassin-vanish", {
    inputs: sneakInputs,
    scenario: (v) => `Mid-fight you back off until no enemy is Nearby (within 6 units). After 2 seconds you become Cloaked, and your first hit lands as a Sneak Attack for ${fmt(v.damage + v.sneak)} damage.`,
    steps: [
      ["Trait effect", "Time to Cloaked in combat", "2 s with no enemy within 6 units", () => "2 seconds"],
      ["Keyword: Nearby", "Distance to keep", "Nearby radius", () => "over 6 units from every enemy"],
      ["Keyword: Cloaked", "First melee hit becomes a Sneak Attack", "hit + Sneak damage", (v) => `${fmt(v.damage + v.sneak)} damage`],
      ["Keyword: Sneak", "If the first hit is a projectile", "hit + 50% × Sneak damage", (v) => `${fmt(v.damage + v.sneak * 0.5)} damage`],
    ],
    note: "Out of combat, Sidling grants Cloaked instead. Cloaked breaks on that first hit.",
  });

  define("assassin-veiled-presence", {
    inputs: {
      speed: ["Base crouching Movement Speed (units/s)", 2],
      search: ["Normal enemy search time (seconds)", 20],
    },
    scenario: (v) => `You crouch-walk away from a suspicious guard at ${fmt(v.speed * 1.5)} units/s without making any noise. The guard gives up searching after ${fmt(v.search / 2)} seconds instead of ${fmt(v.search)}.`,
    steps: [
      ["Trait effect", "Crouching Movement Speed", "speed × 1.5", (v) => `${fmt(v.speed * 1.5)} units/s`],
      ["Trait effect", "Enemy search time", "search time ÷ 2 (100% faster)", (v) => `${fmt(v.search / 2)} seconds`],
    ],
    note: "Base crouch speed and search time are assumptions.",
  });

  define("assassin-killing-intent", {
    inputs: {
      damage: true,
      backstab: ["Backstab Damage (before this trait)", 300],
    },
    scenario: (v) => `Your Backstab Damage rises from ${fmt(v.backstab)} to ${fmt(v.backstab * 1.15)}, and every hit from behind deals an extra ${fmt(v.backstab * 1.15 * 0.05)} damage.`,
    steps: [
      ["Trait effect", "Backstab Damage", "Backstab × 1.15", (v) => `${fmt(v.backstab * 1.15)} damage`],
      ["Trait effect", "Rear Attack bonus", "5% × boosted Backstab Damage", (v) => `+${fmt(v.backstab * 1.15 * 0.05)} damage`],
      ["Trait effect", "Rear Attack total", "hit + bonus", (v) => `${fmt(v.damage + v.backstab * 1.15 * 0.05)} damage`],
    ],
    note: "Assumes the Rear Attack bonus uses the already-boosted Backstab Damage.",
  });

  define("assassin-loophole", {
    inputs: {
      ...sneakInputs,
      resist: ["Enemy Damage Resistance (%)", 20, { max: 100 }],
    },
    scenario: (v) => `You open with a Ranged Sneak Attack, applying Vulnerability to a guard. A second guard walks over; you melee Sneak Attack the marked target, consuming Vulnerability for 30% more damage.`,
    steps: [
      ["Keyword: Sneak", "Ranged Sneak Attack", "hit + 50% × Sneak damage", (v) => `${fmt(v.damage + v.sneak * 0.5)} damage`],
      ["Keyword: Vulnerability", "Enemy Damage Resistance for 8 s", "max(0, resistance − 15)", (v) => `${fmt(Math.max(0, v.resist - 15))}% (from ${fmt(v.resist)}%)`],
      ["Trait effect", "Melee Sneak Attack consuming Vulnerability", "(hit + Sneak damage) × 1.3", (v) => `${fmt((v.damage + v.sneak) * 1.3)} damage`],
    ],
    note: "Vulnerability's 15% is treated as percentage points. Consuming it ends the resistance reduction.",
  });

  define("assassin-mistrial", {
    inputs: { speed: ["Base Movement Speed (units/s)", 5] },
    scenario: (v) => `A guard notices you and you gain Quick, running at ${fmt(v.speed * 1.2)} units/s. Later, your Cloaked breaks on a Sneak Attack and you get Quick for 2 seconds to escape.`,
    steps: [
      ["Keyword: Quick", "Movement Speed while Quick", "speed × 1.2", (v) => `${fmt(v.speed * 1.2)} units/s`],
      ["Keyword: Cloaked", "After losing Cloaked", "Quick for 2 seconds", (v) => `+${fmt(v.speed * 0.2 * 2)} units of extra distance`],
      ["Keyword: Sneak", "Typical way Cloaked is lost", "first hit becomes a Sneak Attack", () => "Quick for 2 seconds after that hit"],
    ],
    note: "Duration of the Quick from being noticed is not stated.",
  });

  define("assassin-echo", {
    inputs: { notice: ["Normal time for an enemy to notice you (seconds)", 2] },
    scenario: (v) => `While Sidling, you knock on the wall. For 10 seconds an echo draws guards; they ignore other noises and take ${fmt(v.notice * 2)} seconds to notice you instead of ${fmt(v.notice)}.`,
    steps: [
      ["Trait effect", "Echo duration", "fixed", () => "10 seconds"],
      ["Trait effect", "Time to notice you", "notice time ÷ 0.5 (50% slower)", (v) => `${fmt(v.notice * 2)} seconds`],
    ],
    note: "\"50% slower\" is modelled as half the noticing rate (double the time).",
  });

  define("assassin-apparition", {
    inputs: sneakInputs,
    scenario: (v) => `A guard spots you, but within 3 seconds you strike and it still counts as a Sneak Attack for ${fmt(v.damage + v.sneak)} damage. In combat, breaking line of sight for 0.5 seconds makes you Cloaked again.`,
    steps: [
      ["Trait effect", "Window after being noticed", "next Attack within 3 s", () => "3 seconds"],
      ["Keyword: Sneak", "That Attack as a Sneak Attack", "hit + Sneak damage", (v) => `${fmt(v.damage + v.sneak)} damage`],
      ["Keyword: Cloaked", "Time unseen to gain Cloaked", "0.5 s with no enemy seeing you", () => "0.5 seconds, then the next hit is another Sneak Attack"],
    ],
  });

  define("assassin-restitution", {
    inputs: {
      focus: ["Current Focus", 80],
      backstab: ["Backstab Damage", 300],
    },
    scenario: (v) => `You Backstab with ${fmt(v.focus)} Focus. It spends ${fmt(Math.min(100, v.focus))} Focus for +${fmt(Math.min(100, v.focus) * 0.5)}% damage, and the kill refunds part of it.`,
    steps: [
      ["Trait effect", "Focus spent", "min(100, current Focus)", (v) => `${fmt(Math.min(100, v.focus))} Focus`],
      ["Trait effect", "Backstab damage", "Backstab × (1 + 50% × spent ÷ 100)", (v) => `${fmt(v.backstab * (1 + 0.5 * Math.min(100, v.focus) / 100))} damage`],
      ["Trait effect", "Refund on kill (in combat)", "50% × spent", (v) => `${fmt(Math.min(100, v.focus) * 0.5)} Focus`],
      ["Trait effect", "Refund on kill (out of combat)", "100% × spent", (v) => `${fmt(Math.min(100, v.focus))} Focus`],
    ],
    note: "Assumes the bonus scales linearly with Focus spent (100 Focus = +50%).",
  });

  define("assassin-death-warrant", {
    inputs: { stagger: ["Stagger needed to Backstab an Elite (poise points)", 100] },
    scenario: (v) => `An Elite is unaware of you, so you Backstab it immediately without Staggering it. Once in combat, you only need to deal ${fmt(v.stagger * 0.5)} Stagger instead of ${fmt(v.stagger)}.`,
    steps: [
      ["Trait effect", "Out of combat", "no Stagger needed", () => "0 Stagger"],
      ["Trait effect", "In combat", "50% × full Stagger", (v) => `${fmt(v.stagger * 0.5)} Stagger`],
    ],
    note: "Applies to Elites and Giants. The Stagger amount is an assumption.",
  });

  define("assassin-intangible", {
    inputs: sneakInputs,
    scenario: (v) => `You Perfect Dodge an attack and become Cloaked. Your counterattack lands as a Sneak Attack for ${fmt(v.damage + v.sneak)} damage.`,
    steps: [
      ["Keyword: Cloaked", "After a Perfect Dodge", "gain Cloaked", () => "Cloaked until your next hit"],
      ["Keyword: Sneak", "Counter hit as a Sneak Attack", "hit + Sneak damage", (v) => `${fmt(v.damage + v.sneak)} damage`],
    ],
  });

  define("assassin-ghost-story", {
    inputs: {},
    scenario: () => "Before a fight starts you are Cloaked, and while Cloaked you also have Sixth Sense, so you can see every guard's line of sight as you line up your opening strike.",
    steps: [
      ["Trait effect", "Out of combat", "gain Cloaked", () => "Cloaked; first hit becomes a Sneak Attack"],
      ["Keyword: Sixth Sense", "While Cloaked", "gain Sixth Sense", () => "enemy sight revealed"],
    ],
  });

  define("assassin-through-the-veil", {
    inputs: {
      ...sneakInputs,
      backstab: ["Backstab Damage", 300],
    },
    scenario: (v) => `While Cloaked you Basic Attack and blink to the target for 25 Focus. The hit deals an extra ${fmt(v.backstab * 0.15)} damage on top of its Sneak Attack bonus.`,
    steps: [
      ["Trait effect", "Blink Focus Cost", "Basic 25 · Charged 50", () => "25 Focus (Basic) / 50 Focus (Charged)"],
      ["Trait effect", "Extra damage", "15% × Backstab Damage", (v) => `+${fmt(v.backstab * 0.15)} damage`],
      ["Trait effect", "Blink hit total", "hit + Sneak damage + extra", (v) => `${fmt(v.damage + v.sneak + v.backstab * 0.15)} damage`],
    ],
    note: "Being Cloaked makes the blink hit a Sneak Attack, which breaks Cloaked.",
  });

  define("assassin-phantom-limb", {
    inputs: { backstab: ["Sneak Backstab damage", 450] },
    scenario: (v) => `You Sneak Backstab a guard for ${fmt(v.backstab)} damage. A shadow appears and Backstabs another enemy within the Nearby radius of 6 units.`,
    steps: [
      ["Trait effect", "Shadow Backstab", "same Backstab on a second enemy (assumed)", (v) => `${fmt(v.backstab)} damage`],
      ["Trait effect", "Total across both enemies", "2 × Backstab", (v) => `${fmt(v.backstab * 2)} damage`],
      ["Keyword: Nearby", "Shadow range", "Nearby radius", () => "second enemy within 6 units"],
    ],
    note: "The shadow's damage is not stated; assumed equal to your Backstab.",
  });

  define("assassin-bad-omen", {
    inputs: {
      ...sneakInputs,
      cost: ["Rune Attack Focus Cost", 40],
    },
    scenario: (v) => `While Cloaked you start a Rune Attack. Cloaked holds, so the Rune hit becomes a Sneak Attack, but it costs ${fmt(v.cost * 1.25)} Focus instead of ${fmt(v.cost)}.`,
    steps: [
      ["Trait effect", "Rune Attack Focus Cost while Cloaked", "cost × 1.25", (v) => `${fmt(v.cost * 1.25)} Focus`],
      ["Trait effect", "Rune hit as a Sneak Attack", "hit + Sneak damage", (v) => `${fmt(v.damage + v.sneak)} damage`],
    ],
    note: "Rune hits that are projectiles get only 50% of Sneak Attack damage.",
  });
}
