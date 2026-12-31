// Comprueba que existe todo lo que se cita: manifiesto, plantillas, iconos, textos en los dos idiomas, acciones y botones.
import fs from "node:fs";
import Handlebars from "handlebars";
import * as C from "../module/config.mjs";
import { PACKS, documentos } from "./contenido.mjs";
const { EFFECTS } = C, ITEMS_T = { weapon: 1, armor: 1, gear: 1, style: 1, edge: 1, background: 1, occupation: 1, clan: 1, device: 1 };
const lee = f => fs.readFileSync(f, "utf8"), m = JSON.parse(lee("system.json")), faltan = [...m.esmodules, ...m.styles, ...m.languages.map(l => l.path), m.license].filter(f => !fs.existsSync(f));
for (const p of m.packs) if (!PACKS.some(x => x.name === p.name && x.type === p.type)) faltan.push(`compendio ${p.name}`); if (m.packs.length !== PACKS.length) faltan.push("compendios sin declarar");
const texto = d => fs.readdirSync(d, { withFileTypes: true }).map(e => (e.isDirectory() ? texto(`${d}/${e.name}`) : lee(`${d}/${e.name}`))).join("\n"), js = texto("module") + lee("farwest.mjs"), propio = js.replace(lee("module/soporte.mjs"), ""), hbs = texto("templates"), docs = PACKS.flatMap(documentos);
for (const [, t] of js.matchAll(/templates\/([\w-]+)\.hbs/g)) if (!fs.existsSync(`templates/${t}.hbs`)) faltan.push(`plantilla ${t}`); for (const [, t] of hbs.matchAll(/templates\/([\w-]+)\.hbs/g)) if (!fs.existsSync(`templates/${t}.hbs`)) faltan.push(`parcial ${t}`);
const iconos = new Set([...JSON.stringify(docs).matchAll(/assets\/iconos\/([\w-]+)\.svg/g)].map(x => x[1])); for (const [, i] of js.matchAll(/icono\("([\w-]+)"\)/g)) iconos.add(i); for (const k of Object.keys(EFFECTS)) iconos.add(`fx-${k}`); for (const k of Object.keys(ITEMS_T)) iconos.add(`it-${k}`); for (const k of ["hero", "bastard", "vehicle"]) iconos.add(`tk-${k}`);
for (const i of iconos) if (!i.startsWith("fa-") && !fs.existsSync(`assets/iconos/${i}.svg`)) faltan.push(`icono ${i}`);
for (const [, u] of lee("styles/farwest.css").matchAll(/url\("\.\.\/([^"]+)"\)/g)) if (!fs.existsSync(u)) faltan.push(u);
for (const t of fs.readdirSync("templates")) Handlebars.precompile(lee(`templates/${t}`));
for (const [, a] of hbs.matchAll(/data-action="(\w+)"/g)) if (!new RegExp(`\\b${a}\\b\\s*[(,}]`).test(js)) faltan.push(`acción ${a}`);
const hacer = ["tirada", "pelea", "kungfu", "viaje", "combate", "avance", "panel"].map(f => lee(`module/${f}.mjs`)).join("\n"); for (const [, a] of js.matchAll(/\bdo: "(\w+)"/g)) if (!new RegExp(`(?:^|[\\s{,.])(?:async )?${a}\\s*(?:[:(]| = )`, "m").test(hacer)) faltan.push(`botón ${a}`);
// Textos: cada clave citada en el código o las plantillas existe en los dos idiomas.
const claves = new Set([...lee("tools/textos.tsv").trim().split("\n").map(f => f.split("|")[0])]), citadas = new Set([...hbs.matchAll(/FW\.([\w.]+)/g), ...propio.matchAll(/"FW\.([\w.]+)"/g), ...propio.matchAll(/(?<![\w.])t\("([\w.]+)"/g)].map(x => x[1]));
for (const [x] of propio.matchAll(/(?<![\w.])t\((?:[^()"]|"[^"]*")*\?(?:[^()"]|"[^"]*")*[,)]/g)) for (const [, k] of x.split("?").slice(1).join("?").matchAll(/"([A-Z][\w.]*)"/g)) citadas.add(k);
for (const [, k, q] of propio.matchAll(/mal\("\w+", (?:[^,]*\? )?"(\w+)"(?: : "(\w+)")?/g)) { citadas.add(`Fix.${k}`); if (q) citadas.add(`Fix.${q}`); }
const de = (p, l) => l.forEach(k => citadas.add(`${p}.${k}`)); de("Attr", [...C.ATTRS, "kungfu"]); de("AttrText", [...C.ATTRS, "kungfu"]); de("Skill", [...Object.values(C.SKILLS).flat(), ...C.KF]); de("Effect", Object.keys(EFFECTS)); de("Option", Object.keys(C.OPTIONS)); de("Loc", Object.keys(C.LOCS)); de("Cov", [...Object.keys(C.COVERS), "full"]); de("Sight", Object.keys(C.SIGHT)); de("WType", C.WEAPON_TYPES); de("Dif", Object.keys(C.DIFS)); de("Wound", C.WOUNDS); de("Virtue", C.VIRTUES); de("VirtueText", C.VIRTUES); de("Speed", Object.keys(C.SPEEDS)); de("VDamage", C.VEHICLE_MARKS); de("VDamageText", C.VEHICLE_MARKS); de("Rank", C.RANK_KEYS); de("RankText", C.RANK_KEYS);
for (const k of citadas) if (!claves.has(k) && ![...claves].some(c => c.startsWith(`${k}.`)) && !k.endsWith(".")) faltan.push(`texto ${k}`);
for (const l of ["es", "en"]) { const s = JSON.stringify(JSON.parse(lee(`lang/${l}.json`))); if (!s.includes('"FW"')) faltan.push(`lang/${l}`); }
const sobran = [...claves].filter(k => !citadas.has(k) && !/^(Set|Fail|FailText|VFailText|Quality|Duel|Gen|Do|DoTip|Step|Fix|Sub|Cat|Med|Post|AspectKind|ManeuverText|WoundText|WoundShort|Range|Asp)/.test(k) && !js.includes(`"${k}"`)); if (sobran.length) console.log("Textos sin uso:", sobran.join(", "));
if (faltan.length) { console.error("Faltan:", [...new Set(faltan)].join(", ")); process.exit(1); } console.log(`Todo en orden: ${docs.length} documentos, ${iconos.size} iconos, ${claves.size} textos en dos idiomas`);
