// Genera assets/iconos/ a partir de game-icons.net (CC BY 3.0). Uso: node tools/iconos.mjs
import { createRequire } from "node:module";
import fs from "node:fs";
import * as C from "../module/config.mjs";
import { PACKS } from "./contenido.mjs";
const { icons } = createRequire(import.meta.url)("@iconify-json/game-icons/icons.json"), OUT = new URL("../assets/iconos/", import.meta.url).pathname, falta = [];
const glifo = (n, c) => { const i = icons[n]; if (!i) falta.push(n); return i?.body.replaceAll("currentColor", c).replaceAll("#fff", c) ?? ""; };
const suelto = n => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">${glifo(n, "#fff")}</svg>`;
/** Culote de cartucho: el aro del casquillo, su ranura y el dibujo donde iría el pistón. */
const culote = (n, a = "#d9a441", b = "#8a5a1c", c = "#160d0a") => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><circle cx="256" cy="256" r="254" fill="${b}"/><circle cx="256" cy="256" r="240" fill="${a}"/><circle cx="256" cy="256" r="206" fill="none" stroke="${b}" stroke-width="7"/><circle cx="256" cy="256" r="190" fill="${c}"/><g transform="translate(118 118) scale(.54)">${glifo(n, "#f4e4bd")}</g></svg>`;
const rojo = n => culote(n, "#b3211a", "#5e0f0b"), claro = n => culote(n, "#ead7ab", "#a98f5c"), negro = n => culote(n, "#4a342a", "#241612");
const M = {
  dado: claro("dice-six-faces-six"), origen: claro("horizon-road"), oficio: claro("anvil-impact"), ventaja: culote("ace"), defecto: rojo("cracked-mask"), "tk-hero": claro("cowboy-boot"), "tk-bastard": negro("cowled"), "tk-vehicle": negro("steam-locomotive"), "ar-peto": culote("leather-armor"), "ar-escudo": culote("round-shield"),
  "it-weapon": culote("revolver"), "it-armor": culote("leather-armor"), "it-gear": negro("knapsack"), "it-style": rojo("meditation"), "it-edge": culote("ace"), "it-background": claro("horizon-road"), "it-occupation": claro("anvil-impact"), "it-clan": rojo("flying-flag"), "it-device": negro("gears"),
  "kf-external": rojo("mailed-fist"), "kf-gateways": rojo("open-palm"), "kf-internal": rojo("meditation"), "kf-lightness": rojo("feather"),
  ...Object.fromEntries(Object.entries({ foxglove: "bell-shield", ironDragons: "railway", jadeFamily: "pan-flute", mariachi: "fox-head", preachers: "prayer-beads", rangers: "justice-star", twinEagle: "eagle-emblem", wanderingStars: "butterfly" }).map(([k, n]) => [`clan-${k}`, rojo(n)])),
  ...Object.fromEntries(Object.entries({ alligator: "croc-jaws", bear: "bear-head", bison: "bison", cattle: "bull-horns", dragon: "gecko", elephant: "elephant", grep: "gecko", horse: "horse-head", klinach: "ostrich", rattlesnake: "rattlesnake", steppeTiger: "tiger-head", thunderbird: "bird-claw", wolf: "wolf-head" }).map(([k, n]) => [`an-${k}`, negro(n)])),
  ...Object.fromEntries(Object.entries({ steamCycle: "gears", airship: "zeppelin", warDrudge: "mono-wheel-robot" }).map(([k, n]) => [`vh-${k}`, negro(n)])),
  ...Object.fromEntries(Object.entries({ firearm: "revolver", rifle: "winchester-rifle", escopeta: "sawed-off-shotgun", ametralladora: "minigun", canon: "cannon", rayo: "ray-gun", sword: "broadsword", sable: "katana", gancho: "hook-swords", short: "bowie-knife", garras: "claws", abanico: "handheld-fan", halberd: "sharp-halberd", stave: "bo", axe: "wood-axe", hacha: "battle-axe", pico: "war-pick", bludgeon: "flat-hammer", rope: "chained-arrow-heads", latigo: "whip", lazo: "lasso", meteoro: "flail", ranged: "thrown-knife", arco: "bow-arrow", bolas: "hunting-bolas", red: "fishing-net", estrella: "shuriken", cerbatana: "pan-flute", explosive: "fire-bomb", dinamita: "dynamite", polvora: "powder-bag", unarmed: "fist" }).map(([k, n]) => [`wp-${k}`, culote(n)])),
  ...Object.fromEntries(Object.entries({ comida: "sliced-bread", ropa: "leather-boot", casa: "candle-light", ocio: "guitar", campo: "camping-tent", herramientas: "claw-hammer", medicina: "medicines", animales: "animal-hide", silla: "saddle", techo: "house", balas: "bullets", engranaje: "gears" }).map(([k, n]) => [`eq-${k}`, negro(n)])),
  ...Object.fromEntries(Object.entries({ stunned: "knocked-out-stars", prone: "falling", held: "grab", blinded: "blindfold", paralyzed: "frozen-body", sealed: "padlock", mute: "mute", numb: "hand", raging: "enrage", feverish: "medical-thermometer", dizzy: "spiral-shell", burning: "flame", hidden: "hidden", covered: "barrel", unconscious: "coma", mortal: "bleeding-wound", dead: "tombstone" }).map(([k, n]) => [`fx-${k}`, suelto(n)]))
};
for (const [, n] of JSON.stringify(PACKS).matchAll(/assets\/iconos\/([\w-]+)\.svg/g)) if (!M[n]) falta.push(`sin asignar ${n}`); for (const k of Object.keys(C.EFFECTS)) if (!M[`fx-${k}`]) falta.push(`estado ${k}`);
if (falta.length) { console.error("No existen:", [...new Set(falta)].join(", ")); process.exit(1); }
fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true }); for (const [k, s] of Object.entries(M)) fs.writeFileSync(`${OUT}${k}.svg`, s); console.log(`${Object.keys(M).length} iconos`);
