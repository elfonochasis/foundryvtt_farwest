/** Experiencia, final de aventura y ascenso de rango (páginas 234 y 235). */
import { ATTRS, ATTR_OF, KF, nomAttr, nomSkill, RANK_KEYS, RANKS, SKILLS, t } from "./config.mjs";
import * as R from "./reglas.mjs";
import { aviso, campo, confirma, esc, lista, pregunta } from "./utiles.mjs";

/** «Aprende deprisa» y «Más bruto que un tocón» cambian el coste de las habilidades de un atributo. */
function ajuste(a, at) { let n = 0; for (const i of a.items.filter(q => q.type === "edge")) { const mio = !i.system.note || i.system.note.toLowerCase().includes(nomAttr(at).toLowerCase()); if (mio && i.system.key === "prodigy") n--; if (mio && i.system.key === "thickStump") n++; } return n; }
export function coste(a, k, spec = null) {
  const s = a.system; if (spec !== null) { const e = s.specs[spec], at = ATTR_OF[e.skill], total = (e.solo ? s.attrs[at] : s.total[e.skill]) + e.adds; return R.costeEspecialidad(total, ajuste(a, at)); }
  if (k === "kungfu") return R.costeAtributo(s.kungfu); if (ATTRS.includes(k)) return R.costeAtributo(s.attrs[k]); return R.costeHabilidad(s.total[k], ajuste(a, ATTR_OF[k]));
}
/** Compra un punto de habilidad, especialidad o atributo. */
export async function mejorar(a, k, spec = null) {
  const s = a.system, n = coste(a, k, spec), nombre = spec !== null ? s.specs[spec].name || nomSkill(s.specs[spec].skill) : nomSkill(k); if (s.xp < n) return void ui.notifications.warn(t("NotEnoughXP", { n, x: s.xp }));
  const antes = spec !== null ? s.specs[spec].adds : ATTRS.includes(k) ? s.attrs[k] : k === "kungfu" ? s.kungfu : s.total[k], attr = ATTRS.includes(k) || k === "kungfu";
  if (!(await confirma(t("Improve"), `${t("ImproveAsk", { n: esc(nombre), a: spec !== null ? R.bono(antes) : R.cod(antes), b: spec !== null ? R.bono(antes + 1) : R.cod(antes + 1), c: n })}${attr ? `<br><small>${t("OneAttrPerAdventure")}</small>` : ""}`))) return;
  const u = { "system.xp": s.xp - n }; if (spec !== null) { const l = a.toObject().system.specs; l[spec].adds++; u["system.specs"] = l; } else if (k === "kungfu") u["system.kungfu"] = s.kungfu + 1; else if (ATTRS.includes(k)) u[`system.attrs.${k}`] = s.attrs[k] + 1; else u[`system.adds.${k}`] = s.adds[k] + 1;
  await a.update(u); await aviso(a, t("Improve"), [t("ImproveDone", { n: esc(nombre), b: spec !== null ? R.bono(antes + 1) : R.cod(antes + 1) }), t("XPLeft", { n: a.system.xp })]); return revisaRango(a);
}
export async function nuevaEspecialidad(a) {
  const v = await pregunta({ titulo: t("NewSpec"), contenido: `<p>${t("NewSpecText")}</p>${campo(t("SkillLabel"), lista("k", Object.fromEntries(Object.values(SKILLS).flat().map(k => [k, `${nomSkill(k)} (${R.costeEspecialidad(a.system.total[k], ajuste(a, ATTR_OF[k]))} PX)`]).sort((x, y) => x[1].localeCompare(y[1]))), "scholar"))}${campo(t("Name"), `<input type="text" name="n">`)}` }); if (!v?.n) return;
  const c = R.costeEspecialidad(a.system.total[v.k], ajuste(a, ATTR_OF[v.k])); if (a.system.xp < c) return void ui.notifications.warn(t("NotEnoughXP", { n: c, x: a.system.xp })); return a.update({ "system.xp": a.system.xp - c, "system.specs": [...a.toObject().system.specs, { skill: v.k, name: v.n, adds: 1, solo: false }] });
}
/** ¿Llega al siguiente rango? Se ofrece; lo concede el Narrador. */
export const siguiente = a => { const i = RANK_KEYS.indexOf(a.system.rank), r = RANK_KEYS[i + 1]; return r && a.system.dice >= RANKS[r].dice ? r : null; };
export async function revisaRango(a) { const r = siguiente(a); if (r) await aviso(a, t("RankReady"), [t("RankReadyText", { n: a.name, r: t(`Rank.${r}`), d: a.system.dice })], { botones: [{ do: "ascender", uuid: a.uuid, icon: "fa-star", l: t("Promote", { r: t(`Rank.${r}`) }), for: "gm", cls: "fw-fuerte" }] }); }
export async function asciende(a) { const r = siguiente(a); if (!r) return; const antes = a.system.spirit.max; await a.update({ "system.rank": r }); await a.recalcula(); return aviso(a, t("RankUp"), [t("RankUpText", { n: a.name, r: t(`Rank.${r}`), a: antes, b: a.system.spirit.max }), t("ReviewStyles")]); }
/** Fin de la aventura: el Espíritu temporal que pase del permanente se vuelve experiencia. */
export async function finAventura(l) {
  const f = []; for (const a of l) { const e = a.system.spirit, x = Math.max(0, e.value - e.max); await a.update({ "system.spirit.value": e.max, "system.spirit.corrupt": Math.min(e.corrupt, e.max), "system.xp": a.system.xp + x }); for (const i of a.items.filter(q => q.type === "edge" && q.system.spent)) await i.update({ "system.spent": 0 }); f.push({ n: a.name, v: `+${x}`, c: t("XPShort") }); await revisaRango(a); } return f;
}
export const HACER = { ascender: d => asciende(fromUuidSync(d.uuid)) };
export { KF };
