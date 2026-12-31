/** Kung fu: tiradas propias de cada estilo y cómo se aprenden (páginas 56 a 79). */
import { DIFS, ID, nomSkill, t, tx } from "./config.mjs";
import * as R from "./reglas.mjs";
import { ENSENANZA } from "./contenido/estilos.mjs";
import { base, daTemporal, estado, EXTRAS, guarda, marcas, paga, temporal, tirar } from "./tirada.mjs";
import { curaNatural, herir, marca, ponEstado, ponNivel } from "./pelea.mjs";
import { actorDe, aviso, blancos, campo, casilla, delegar, deUuid, esc, GM, lista, manda, nD6, numero, pregunta } from "./utiles.mjs";

const num = k => DIFS[k]?.[1] ?? 15;
/** Usa un estilo desde la hoja: lo activa o lanza su tirada. */
export async function usarEstilo(i, { blanco = null, rapido = false } = {}) {
  const a = i.actor, acts = i.system.ops.filter(o => o.o === "act"); if (a.system.closed) return void ui.notifications.warn(t("NoSpiritKungFu")); if (i.system.studying && !(await paga(a, i.system.cost))) return;
  if (!acts.length) return i.update({ "system.active": !i.system.active });
  const o = acts[0], k = i.system.skill, b = blanco ? { actor: blanco, name: blanco.name, uuid: blanco.uuid, token: "" } : blancos()[0] ?? null; if (a.system.kfTotal[k] <= 0) return void ui.notifications.warn(t("NoKungFuSkill", { n: nomSkill(k) }));
  if (o.gasta) { const n = Math.max(1, blancos().length); if (!(await paga(a, o.gasta * n))) return; }
  if (o.auto) { if (o.quita) { await marca(a, o.quita, false); return aviso(a, i.name, [t("StandUp")]); } const { peligro } = await import("./pelea.mjs"), l = blancos().map(x => x.actor); if (!l.length) return void ui.notifications.warn(t("SelectTargets")); for (const x of l) if (o.fx) await ponEstado(x, o.fx, a.uuid); await aviso(a, i.name, [i.resumen]); return peligro(l, i.name, o.p); }
  if (o.cura) return curar(a, i, o, b?.actor); const datos = { estilo: i.id, vs: o.vs ?? "", blanco: b ? { uuid: b.uuid, token: b.token, name: b.name } : null }; let dif = o.dif;
  if (o.terreno) { const v = await pregunta({ titulo: i.name, contenido: campo(t("TerrainDice"), numero("n", 3, { min: 1, max: 12 })) }); if (!v) return; dif = (await (await import("./utiles.mjs")).tira(R.formula(v.n, 0, 0))).total; }
  return tirar(a, { k, titulo: i.name, sub: o.l ? tx(o.l) : o.vs ? t("OpposedBy", { n: nomSkill(o.vs) }) : "", dif: o.vs ? null : dif, tipo: "estilo", datos }, { rapido });
}
EXTRAS.estilo = (s, a) => {
  const i = a?.items?.get?.(s.datos.estilo), o = i?.system.ops.find(x => x.o === "act"); if (!o) return {}; const l = [], b = [], gana = o.vs ? s.datos.opuesto && s.rp >= 1 : s.exito;
  if (o.vs && s.datos.opuesto) l.push(t("OpposedResult", { n: s.datos.blanco?.name ?? "", v: s.datos.opuesto })); if (gana) { if (o.tabla) l.push(`<strong class="fw-golpe">${tx(R.fila(o.tabla, s.rp) ?? o.tabla[0][1])}</strong>`); if (o.ok) l.push(`<strong class="fw-golpe">${tx(o.ok)}</strong>`); }
  if (o.vs && !s.datos.opuesto) b.push({ do: "oponer", icon: "fa-hand", l: t("OpposeWith", { n: nomSkill(o.vs) }), for: s.datos.blanco ? "target" : "todos", cls: "fw-fuerte" });
  if (gana && !s.datos.hecho && (o.fx || o.dano || o.on || o.regala || o.limpia || o.quita || ["puma", "nineHeavens", "divinePortal"].includes(i.system.key) || i.system.ops.some(x => x.o === "nodmg"))) b.push({ do: "estilo", icon: "fa-check", l: t("ApplyResult"), for: "author", cls: "fw-fuerte" });
  if (s.datos.hecho) l.push(`<em>${t("Applied")}</em>`); return { lineas: l, botones: b };
};
export const HACER = {
  async oponer(d, m, e) {
    const s = estado(m), { mio } = await import("./utiles.mjs"), x = s.datos.blanco ? actorDe(s.datos.blanco) : mio(); if (!x || s.datos.opuesto) return; const i = deUuid(s.a).items.get(s.datos.estilo), k = i.system.ops.find(o => o.o === "act").vs, r = await tirar(x, { k, tags: marcas(k), titulo: nomSkill(k), sub: i.name, tipo: "resistir", libre: true, sinPena: false }, { rapido: e?.shiftKey }); if (!r) return;
    s.datos.blanco ??= { uuid: x.uuid, token: "", name: x.name }; s.datos.opuesto = r.getFlag(ID, "s").total; s.dif = s.datos.opuesto; s.rp = s.total - s.dif; s.exito = s.rp >= 0; return guarda(m, s);
  },
  async estilo(d, m) {
    const s = estado(m), a = deUuid(s.a), i = a.items.get(s.datos.estilo), o = i.system.ops.find(x => x.o === "act"), x = s.datos.blanco ? actorDe(s.datos.blanco) : null, fx = o.fx ?? i.system.ops.find(y => y.o === "nodmg")?.fx; if (s.datos.hecho) return; s.datos.hecho = true;
    if (o.on) await i.update({ "system.active": true }); if (fx && x) await ponEstado(x, fx, a.uuid); if (o.quita) await marca(a, o.quita, false); if (i.system.key === "nineHeavens") await temporal(a, { l: i.name, w: "any", p: 12 }); if (i.system.key === "divinePortal" && x) await daTemporal(x, { l: i.name, w: "any", p: 6 });
    if (o.limpia && x) for (const q of ["sealed", "mute", "feverish", "dizzy", "raging", "numb", "paralyzed"]) if (x.isOwner) await marca(x, q, false); if (o.dano === "fijo" && x) { const { peligro } = await import("./pelea.mjs"); await peligro([x], i.name, o.p); } if (o.dano === "skill" && x) { const { peligro } = await import("./pelea.mjs"); await peligro([x], i.name, a.system.kfTotal[i.system.skill] + o.p); }
    if (o.regala && x) { const v = await pregunta({ titulo: i.name, contenido: campo(t("SpiritToGive"), numero("n", 1, { min: 1, max: a.system.spirit.clean })) }); if (v?.n && await paga(a, Math.min(v.n, a.system.spirit.clean))) await (x.isOwner ? x.update({ "system.spirit.value": x.system.spirit.value + v.n }) : delegar("regala", { uuid: x.uuid, n: v.n, de: a.uuid })); }
    if (i.system.key === "puma") { const n = R.fila([[0, 5], [9, 10], [21, 15]], s.rp); s.datos.nota = t("MoveNow", { n: a.system.move + n }); } return guarda(m, s);
  }
};
GM.regala = ({ uuid, n, de }, user) => { const x = deUuid(uuid); return x?.type === "hero" && manda(user, deUuid(de)) ? x.update({ "system.spirit.value": x.system.spirit.value + Math.max(0, Math.min(99, Math.trunc(n))) }).then(() => true) : null; };
/** Espíritu Curativo y Transferencia Celestial (páginas 69 y 70). */
async function curar(a, i, o, otro) {
  const x = o.cura === "self" ? a : otro; if (!x) return void ui.notifications.warn(t("SelectPatient")); const w = x.system.wound; if (o.cura === "self" && w === 5 && !x.system.stable) { if (await paga(a, 1)) await a.update({ "system.stable": true }); return aviso(a, i.name, [t("Stabilized", { n: a.name })]); }
  if (w < 2 || w > 5) return void ui.notifications.info(t("NothingToHeal", { n: x.name })); if (i.system.used) return void ui.notifications.warn(t("OncePerDay")); await i.update({ "system.used": true });
  const m = await tirar(a, { k: i.system.skill, titulo: i.name, sub: x.name, dif: { 2: 10, 3: 10, 4: 15, 5: 20 }[w], tipo: "estiloCura", datos: { p: x.uuid } }); return m;
}
EXTRAS.estiloCura = s => ({ botones: s.exito && (s.datos.n ?? 0) < 2 ? [{ do: "curaKf", icon: "fa-heart-pulse", l: t("HealingRoll", { n: (s.datos.n ?? 0) + 1 }), for: "author", cls: "fw-fuerte" }] : [], lineas: s.exito ? [t("TwoHealing")] : [] });
HACER.curaKf = async (d, m) => { const s = estado(m), x = deUuid(s.datos.p); if ((s.datos.n ?? 0) >= 2) return; if (!x.isOwner) { await delegar("curaKf", { id: m.id }); return; } await curaNatural(x, { bonus: Math.max(1, s.rp) }); s.datos.n = (s.datos.n ?? 0) + 1; return guarda(m, s); };
GM.curaKf = async ({ id }, user) => { const m = game.messages.get(id), s = m && estado(m); if (s?.tipo !== "estiloCura" || !s.exito || (s.datos.n ?? 0) >= 2 || !manda(user, deUuid(s.a))) return null; await curaNatural(deUuid(s.datos.p), { bonus: Math.max(1, s.rp) }); s.datos.n = (s.datos.n ?? 0) + 1; await guarda(m, s); return true; };

/** ¿Cumple los requisitos que se pueden comprobar? */
export function requisitos(a, s) {
  const f = [], RK = ["novice", "initiate", "master", "legend"], limpio = a.system.spirit.max - (s.corrupt ? 0 : a.system.spirit.corruptPerm); if (s.clan && a.system.clan !== s.clan) f.push(t("ReqClan")); if (s.rankMin && RK.indexOf(a.system.rank) < RK.indexOf(s.rankMin)) f.push(t("ReqRank", { n: t(`Rank.${s.rankMin}`) })); if (a.system.kfTotal[s.skill] <= 0) f.push(t("ReqSkill", { n: nomSkill(s.skill) }));
  const pide = { essence: "restoration", endlessHorizon: "balance", fivePoint: "transference", monkeyStaff: "monkeyFury", weaponStride: "balance", viper: "rattlesnake" }[s.key]; if (pide && !a.items.some(i => i.type === "style" && i.system.key === pide)) f.push(t("ReqStyle")); return { faltan: f, limpio };
}
/** Aprende un estilo: gratis al crear, con maestro, con un manual o sin tirada. */
export async function aprender(a, doc) {
  const o = doc.toObject ? doc.toObject() : foundry.utils.deepClone(doc), s = o.system, rq = requisitos(a, s), libres = a.items.filter(i => i.type === "style" && i.system.paid === 0 && !i.system.studying).length, prod = a.items.some(i => i.type === "edge" && i.system.key === "prodigy" && /kung/i.test(i.system.note)), bruto = a.items.some(i => i.type === "edge" && i.system.key === "thickStump" && /kung/i.test(i.system.note)); delete o._id;
  const v = await pregunta({ titulo: t("LearnStyle", { n: o.name }), ancho: 540, contenido: `<p>${esc(s.prereq || t("NoPrereq"))}</p>${rq.faltan.length ? `<p class="fw-aviso">${rq.faltan.join(" ")}</p>` : ""}${campo(t("HowLearn"), lista("modo", { free: t("LearnFree", { n: libres }), teacher: t("LearnTeacher", { d: t(`Dif.${s.dif1}`), n: s.cost }), manual: t("LearnManual", { d: t(`Dif.${s.dif2}`), n: s.cost * 2 }), paid: t("LearnPaid", { n: s.cost }) }, a.system.created ? (bruto ? "manual" : "teacher") : "free"), "fw-ancho")}<div class="fw-linea">${campo(t("TeacherKungFu"), `<input type="text" name="maestro" value="5D">`)}</div><p class="fw-chico">${t("LearnHelp", { n: s.cost * 5 })}</p>` });
  if (!v) return null; const modo = prod && v.modo === "manual" ? "teacher" : v.modo, doble = v.modo === "manual" ? 2 : 1, coste = s.cost * doble;
  if (modo === "free") { o.system.paid = 0; return (await a.createEmbeddedDocuments("Item", [o]))[0]; } if (rq.limpio < coste) return void ui.notifications.warn(t("NotEnoughPermanent", { n: coste }));
  if (modo === "paid") { o.system.paid = coste; return (await a.createEmbeddedDocuments("Item", [o]))[0]; }
  if (modo === "manual") { o.system.studying = true; o.system.days = s.cost * 5; const [i] = await a.createEmbeddedDocuments("Item", [o]); await aviso(a, i.name, [t("StudyText", { n: s.cost * 5, c: s.cost })]); return i; }
  const p = R.parse(v.maestro) || 9, r = await (await import("./utiles.mjs")).tira(R.formula(R.dados(p), 0, R.resto(p))), rp = r.total - num(s.dif1), bien = rp >= 0, tiempo = bien ? tx(R.fila(ENSENANZA, rp)) : "";
  return tirar(a, { k: "kungfu", tags: ["learn"], titulo: t("LearnStyle", { n: o.name }), sub: bien ? t("TeacherOk", { n: r.total, d: tiempo }) : t("TeacherFail", { n: r.total }), dif: num(bien ? s.dif1 : s.dif2), tipo: "aprender", libre: true, datos: { item: o, coste } });
}
EXTRAS.aprender = s => ({ botones: s.exito && !s.datos.hecho ? [{ do: "aprendido", icon: "fa-scroll", l: t("PayLearn", { n: s.datos.coste }), for: "owner", cls: "fw-fuerte" }] : [], lineas: s.datos.hecho ? [`<em>${t("Learned")}</em>`] : [] });
HACER.aprendido = async (d, m) => { const s = estado(m), a = deUuid(s.a); if (s.datos.hecho) return; if (s.datos.itemId) await a.items.get(s.datos.itemId)?.update({ "system.studying": false, "system.paid": s.datos.coste, "system.tries": 0 }); else { const o = s.datos.item; o.system.paid = s.datos.coste; await a.createEmbeddedDocuments("Item", [o]); } s.datos.hecho = true; return guarda(m, s); };
/** Tirada para fijar un estilo estudiado en un manual, tras usarlo con éxito: +5 por cada intento anterior (página 59). */
export async function fijarEstilo(i) { const a = i.actor, n = i.system.tries; await i.update({ "system.tries": n + 1 }); return tirar(a, { k: "kungfu", tags: ["learn"], titulo: t("LearnStyle", { n: i.name }), sub: t("ManualTry", { n: n + 1 }), dif: num(i.system.dif2), tipo: "aprender", libre: true, mods: n ? [{ l: t("EarlierTries"), p: 0, f: 5 * n, on: true }] : [], datos: { itemId: i.id, coste: i.system.cost * 2 } }); }
export { base, casilla, herir, nD6, ponNivel };
