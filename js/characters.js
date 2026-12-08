/**
 * characters.js
 * Roster data for every playable Demon Slayer fighter. Each entry sets the
 * colour palette used to draw the character, the fighting style, and small
 * stat modifiers. The Player class reads these values, so adding a new
 * character only means adding an entry here.
 */
const CHARACTERS = {
  tanjiro: {
    id: "tanjiro", name: "Tanjiro Kamado", archetype: "slayer", style: "Water Breathing",
    desc: "Checkered haori, Water Breathing. Balanced and reliable.",
    speed: 1.0, power: 1.0, maxHp: 200,
    palette: { body: "#2b8a57", haori: "#1f5c3a", accent: "#6ec8ff", hair: "#3a1f14", skin: "#f4d6b5", trail: "#6ec8ff" }
  },
  zenitsu: {
    id: "zenitsu", name: "Zenitsu Agatsuma", archetype: "slayer", style: "Thunder Breathing",
    desc: "Yellow lightning. Very fast dash, lighter hits.",
    speed: 1.2, power: 0.9, maxHp: 180,
    palette: { body: "#e8c547", haori: "#f2d64b", accent: "#fff3a0", hair: "#f4e28a", skin: "#f4d6b5", trail: "#fff07a" }
  },
  inosuke: {
    id: "inosuke", name: "Inosuke Hashibira", archetype: "slayer", style: "Beast Breathing",
    desc: "Boar mask, twin blades. Aggressive wild strikes.",
    speed: 1.1, power: 1.1, maxHp: 210,
    palette: { body: "#4a4f5c", haori: "#2a2f3a", accent: "#c7ccd6", hair: "#1c1c22", skin: "#d9b99a", trail: "#c7ccd6" }
  },
  giyu: {
    id: "giyu", name: "Giyu Tomioka", archetype: "slayer", style: "Water Breathing",
    desc: "Calm water master. Strong parries, precise combos.",
    speed: 1.0, power: 1.05, maxHp: 200,
    palette: { body: "#1f4e7a", haori: "#15314f", accent: "#8fd3ff", hair: "#1a1a24", skin: "#f1d7bb", trail: "#8fd3ff" }
  },
  shinobu: {
    id: "shinobu", name: "Shinobu Kocho", archetype: "slayer", style: "Insect Breathing",
    desc: "Poison insect strikes. Fast, low damage, lingering effects.",
    speed: 1.25, power: 0.85, maxHp: 170,
    palette: { body: "#8a3fa6", haori: "#5e2a73", accent: "#d9a6ff", hair: "#2a1734", skin: "#f5dcc4", trail: "#c88cff" }
  },
  rengoku: {
    id: "rengoku", name: "Kyojuro Rengoku", archetype: "slayer", style: "Flame Breathing",
    desc: "Blazing flame blade. Heavy hits and strong ultimate.",
    speed: 0.95, power: 1.25, maxHp: 220,
    palette: { body: "#c8452a", haori: "#e06a2a", accent: "#ffb347", hair: "#f2a33a", skin: "#f1d1ad", trail: "#ff8a3d" }
  },
  nezuko: {
    id: "nezuko", name: "Nezuko Kamado", archetype: "slayer", style: "Blood Demon Art",
    desc: "Bamboo muzzle, demon strength. Hits hard, heals on hit.",
    speed: 1.05, power: 1.1, maxHp: 190,
    palette: { body: "#e6a8c4", haori: "#c2517a", accent: "#ff9fc0", hair: "#2a1a1a", skin: "#f8e1d4", trail: "#ff9fc0" }
  },
  muzan: {
    id: "muzan", name: "Muzan Kibutsuji", archetype: "demon", style: "Blood Demon Art",
    desc: "Ancient demon lord. Regenerates, fires blood blades.",
    speed: 1.0, power: 1.15, maxHp: 240,
    palette: { body: "#2a0d14", haori: "#4a1020", accent: "#ff4d6d", hair: "#0c0508", skin: "#d8c7c9", trail: "#ff4d6d" }
  },
  akaza: {
    id: "akaza", name: "Akaza", archetype: "demon", style: "Blood Demon Art",
    desc: "Upper Rank Three. Relentless close-range combos.",
    speed: 1.15, power: 1.1, maxHp: 220,
    palette: { body: "#3a0a18", haori: "#5c1a2b", accent: "#ff6b8a", hair: "#0c0508", skin: "#cdb8bb", trail: "#ff6b8a" }
  },
  kokushibo: {
    id: "kokushibo", name: "Kokushibo", archetype: "demon", style: "Moon Breathing",
    desc: "Upper Rank One. Six eyes, long reach, cutting moon slashes.",
    speed: 1.05, power: 1.2, maxHp: 230,
    palette: { body: "#1a1528", haori: "#2e2545", accent: "#b6a8ff", hair: "#0a0814", skin: "#d6cde0", trail: "#b6a8ff" }
  }
};

/** Ordered list for building the roster grid. */
const ROSTER_ORDER = ["tanjiro", "zenitsu", "inosuke", "giyu", "shinobu",
                      "rengoku", "nezuko", "muzan", "akaza", "kokushibo"];

/** Lookup helper with a safe fallback. */
function getCharacter(id) {
  return CHARACTERS[id] || CHARACTERS.tanjiro;
}