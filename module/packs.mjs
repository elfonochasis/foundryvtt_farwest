/** Lectura de los compendios por clave, en el idioma de cada cual. */
import { ID, esES } from "./config.mjs";
let cache = null;
export const lengua = () => (esES() ? "es" : "en");
async function indice() {
  if (cache) return cache; const m = new Map(), suf = `-${lengua()}`;
  for (const p of game.packs.filter(p => p.metadata.packageName === ID && p.metadata.type === "Item" && p.metadata.name.endsWith(suf))) for (const d of await p.getDocuments()) if (d.system.key) m.set(`${d.type}.${d.system.key}`, d);
  return (cache = m);
}
export async function porTipo(tipo) { return [...(await indice()).values()].filter(d => d.type === tipo).sort((a, b) => a.name.localeCompare(b.name, game.i18n.lang)); }
/** Copias para crear dentro de un actor. Cada pedido es «tipo.clave». */
export async function copias(l) {
  const ind = await indice();
  return l.map(k => { const d = ind.get(k); if (!d) return null; const o = d.toObject(); for (const q of ["_id", "folder", "sort", "ownership"]) delete o[q]; o._stats = { compendiumSource: d.uuid }; return o; }).filter(Boolean);
}
export const abrirPack = n => game.packs.get(`${ID}.${n}-${lengua()}`)?.render({ force: true });
