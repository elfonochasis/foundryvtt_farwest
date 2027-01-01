/** Identificadores, vocabulario y tablas cortas que usa el motor. Los textos viven en lang/. */
export const ID = "farwest";
export const RUTA = `systems/${ID}`;
export const t = (k, d) => (d ? game.i18n.format(`FW.${k}`, d) : game.i18n.localize(`FW.${k}`));
export const esES = () => String(game.i18n.lang ?? "es").startsWith("es");
/** Elige idioma en los datos bilingües [español, inglés] de las tablas del manual. */
/** Hash del texto español de un par [español, inglés]: su clave es «FW.Par.<hash>» en lang/*.json. */
const hashPar = s => { let h = 0x811c9dc5; for (const c of s) { h ^= c.codePointAt(0); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(36); };
const parTraducido = p => { const k = `FW.Par.${hashPar(p[0])}`; return globalThis.game?.i18n?.has?.(k, false) ? game.i18n.localize(k) : null; };
export const tx = v => (Array.isArray(v) && parTraducido(v)) || (Array.isArray(v) ? v[esES() ? 0 : 1] : v ?? "");
export const icono = n => `${RUTA}/assets/iconos/${n}.svg`;
export const lee = k => game.settings.get(ID, k);

export const ATTRS = ["reflexes", "strength", "wits", "toughness", "presence", "knack"];
/** Habilidades por atributo (página 23). */
export const SKILLS = {
  reflexes: ["athletics", "contortion", "dodge", "gunplay", "melee", "riding", "sleight", "stealth", "throwing"],
  strength: ["brawling", "climbing", "jumping", "lifting", "running", "swimming"],
  wits: ["artist", "bureaucracy", "business", "gambling", "hide", "investigation", "medicine", "navigation", "scholar", "search", "streetwise", "survival", "tracking"],
  toughness: ["resistance", "stamina"],
  presence: ["animals", "bargain", "charm", "command", "con", "disguise", "intimidation", "persuasion", "willpower"],
  knack: ["artillery", "cog", "craft", "demolitions", "driving", "lockpicking", "repair", "traps"]
};
export const ATTR_OF = Object.fromEntries(Object.entries(SKILLS).flatMap(([a, l]) => l.map(k => [k, a])));
export const KF = ["external", "gateways", "internal", "lightness"];
export const nomAttr = k => t(`Attr.${k}`);
export const nomSkill = k => (ATTRS.includes(k) || k === "kungfu" ? nomAttr(k) : t(`Skill.${k}`));

/** Rangos (página 16) y umbral de dados totales para subir (página 235). */
export const RANKS = {
  novice: { attrs: 18, amax: 5, skills: 7, smax: 2, forms: 1, mult: 1, aspects: 0, dice: 25, gadgets: 2 },
  initiate: { attrs: 23, amax: 5, skills: 15, smax: 3, forms: 3, mult: 2, aspects: 1, dice: 38, gadgets: 3 },
  master: { attrs: 28, amax: 6, skills: 30, smax: 5, forms: 5, mult: 3, aspects: 2, dice: 58, gadgets: 4 },
  legend: { attrs: 33, amax: 7, skills: 45, smax: 99, forms: 7, mult: 4, aspects: 3, dice: 78, gadgets: 5 }
};
export const RANK_KEYS = Object.keys(RANKS);
/** Dificultades (página 135). El número propuesto es el que usan las tablas de armas: Fácil (10), Moderada (15). */
export const DIFS = { veryEasy: [1, 5], easy: [6, 10], moderate: [11, 15], difficult: [16, 20], veryDifficult: [21, 25], heroic: [26, 30] };
export const difDe = n => Object.entries(DIFS).find(([, [, b]]) => n <= b)?.[0] ?? "heroic";
/** Niveles de herida, de ileso a muerto (páginas 151 y 152). */
export const WOUNDS = ["healthy", "stunned", "wounded", "twice", "incapacitated", "mortal", "killed"];
export const WOUND_PEN = [0, 0, -1, -2, 0, 0, 0];
export const RANGES = { point: -5, short: 0, medium: 5, long: 10 };
export const COVERS = { none: 0, quarter: 1, half: 2, three: 4 };
export const SIGHT = { clear: 0, lightSmoke: 1, thickSmoke: 2, veryThick: 4, poorLight: 1, moonlit: 2, darkness: 4 };
/** Opciones de combate (página 145): dados que suman a la dificultad y al daño. `solo` limita el tipo de ataque. */
export const OPTIONS = {
  none: {}, fullAuto: { dif: -2, dmg: 2, solo: "auto", def: -2 }, sweepRanged: { dif: -2, dmg: -3, solo: "auto" }, allOut: { dif: -2, dmg: 1, solo: "close" },
  grab: { dif: 2, grapple: true, solo: "close" }, lunge: { dif: 1, dmg: -1, solo: "close" }, knockdown: { dif: 2, sin: true, solo: "close" }, push: { dif: 1, sin: true, solo: "close" },
  sweepClose: { dif: -2, dmg: -3, solo: "close" }, tackle: { dif: 1, grapple: true, solo: "close" }, disarm: { dif: 1, sin: true, w: "disarm" }, entangle: { sin: true, w: "entangle" }, knockout: { dif: 1, mitad: true, solo: "close" },
  called: { dif: 1, dmg: 1 }, calledSmall: { dif: 4, dmg: 1 }, calledTiny: { dif: 8, dmg: 1 }
};
/** Localizaciones (página 148): [dados a la dificultad, suma al daño]. */
export const LOCS = { none: [0, 0], head: [1, 12], heart: [4, 12], chest: [0, 0], arm: [1, -2], leg: [1, -1], hand: [4, -2] };
export const WEAPON_TYPES = ["firearm", "sword", "short", "halberd", "stave", "axe", "bludgeon", "rope", "ranged", "explosive", "unarmed"];
export const SKILL_BY_TYPE = { firearm: "gunplay", ranged: "throwing", explosive: "throwing", unarmed: "brawling" };
export const VIRTUES = ["altruism", "justice", "individualism", "loyalty", "courage", "truthfulness", "wealth", "glory"];
export const SPEEDS = { cautious: 0.5, cruise: 1, high: 2, allOut: 4 };
export const TERRAINS = ["veryEasy", "easy", "moderate", "difficult", "veryDifficult", "heroic"];
/** Daño por choque según la velocidad: personaje (página 139) y vehículo (página 141). */
export const COLLISION = { hero: { cautious: 1, cruise: 2, high: 3, allOut: 4 }, vehicle: { cautious: 2, cruise: 4, high: 6, allOut: 10 } };
/** Estados propios para las fichas. */
export const EFFECTS = {
  stunned: "stun", prone: "prone", held: "held", blinded: "blind", paralyzed: "paralyzed", sealed: "sealed", mute: "mute", numb: "numb", raging: "raging", feverish: "fever", dizzy: "dizzy", burning: "burning", hidden: "hidden", covered: "covered", unconscious: "unconscious", mortal: "mortal", dead: "dead"
};
export const VEHICLE_MARKS = ["veryLight", "light", "heavy", "severe", "destroyed"];
