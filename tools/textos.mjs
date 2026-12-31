// Genera lang/es.json y lang/en.json a partir de tools/textos.tsv (clave|español|inglés). Uso: node tools/textos.mjs
import fs from "node:fs";
const TIPOS = { Actor: { hero: ["Héroe", "Hero"], bastard: ["Sin rango", "Unranked"], vehicle: ["Vehículo", "Vehicle"] }, Item: { weapon: ["Arma", "Weapon"], armor: ["Armadura", "Armor"], gear: ["Objeto", "Gear"], style: ["Estilo de kung fu", "Kung fu style"], edge: ["Ventaja o defecto", "Edge or Flaw"], background: ["Origen", "Background"], occupation: ["Oficio", "Occupation"], clan: ["Clan", "Clan"], device: ["Ingenio", "Device"] } };
["es", "en"].forEach((l, i) => {
  const o = {}; for (const f of fs.readFileSync("tools/textos.tsv", "utf8").trim().split("\n")) { const p = f.split("|"); if (p.length !== 3) throw new Error(`Línea mal formada: ${f}`); const r = p[0].split("."), u = r.pop(); let a = o; for (const k of r) a = a[k] ??= {}; if (typeof a !== "object" || a[u] !== undefined) throw new Error(`Clave repetida o rota: ${p[0]}`); a[u] = p[i + 1]; }
  fs.writeFileSync(`lang/${l}.json`, `${JSON.stringify({ TYPES: Object.fromEntries(Object.entries(TIPOS).map(([d, x]) => [d, Object.fromEntries(Object.entries(x).map(([k, v]) => [k, v[i]]))])), FW: o }, null, 1)}\n`);
});
