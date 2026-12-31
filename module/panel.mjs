/** El panel del Narrador: el grupo, los premios, los tratos, la escena, los peligros y los generadores. */
import { ID, KF, lee, DIFS, difDe, nomAttr, nomSkill, RUTA, SKILLS, t, tx, WOUNDS } from "./config.mjs";
import * as R from "./reglas.mjs";
import * as T from "./contenido/tablas.mjs";
import { FORTUNA } from "./contenido/gente.mjs";
import { finAventura, siguiente } from "./avance.mjs";
import { duelo } from "./combate.mjs";
import { descansa, peligro, ponNivel } from "./pelea.mjs";
import { probar } from "./tirada.mjs";
import { aviso, blancos, campo, casilla, confirma, delegar, deUuid, esc, fichas, GM, jugadores, lista, manda, mio, nD6, numero, persona, pintar, pregunta, publica } from "./utiles.mjs";
const { HandlebarsApplicationMixin, ApplicationV2 } = foundry.applications.api;

const uno = async () => nD6(1), quienes = (sel = null) => fichas("quien", Object.fromEntries(jugadores().map(a => [a.id, a.name])), sel ?? jugadores().map(a => a.id), { tipo: "checkbox" }), elegidos = v => (v.quien ?? []).map(i => game.actors.get(i)).filter(Boolean);
const habilidades = () => Object.fromEntries([...Object.keys(SKILLS).map(k => [k, nomAttr(k)]), ...[...Object.values(SKILLS).flat(), ...KF].map(k => [k, nomSkill(k)]).sort((a, b) => a[1].localeCompare(b[1]))]);
const nota = (titulo, lineas, susurro = true) => aviso(null, titulo, lineas, susurro ? { whisper: ChatMessage.getWhisperRecipients("GM").map(u => u.id) } : {});

/** Tira en una tabla de una columna y sigue sus subtiradas. */
async function enTabla(k) { const x = T.AVENTURA[k], n = await nD6(Number(x.dado[0])), f = x.f.find(([a, , , min]) => n >= (min ?? a) && n <= a) ?? x.f.find(([a]) => n <= a) ?? x.f.at(-1); return { l: tx(x.l), v: tx(f[1]), d: tx(f[2] ?? ""), n }; }
export async function aventura() {
  const l = []; for (const k of ["villain", "goal", "hook", "locale", "henchmen", "twist"]) { const r = await enTabla(k); l.push(`<b>${r.l}:</b> ${r.v}${r.d ? `. <small>${r.d}</small>` : ""}`); if (k === "twist" && r.n === 7) { const g = await enTabla("goal"); l.push(`<b>${t("HiddenGoal")}:</b> ${g.v}`); } if (k === "locale" && r.n === 2) { let g; do g = await enTabla("locale"); while (g.n === 2); l.push(`<b>${t("LairWhere")}:</b> ${g.v}`); } } return nota(t("Gen.adventure"), l);
}
const P2 = async tabla => { const a = await uno(), b = await uno(); return tabla[a - 1][b - 1]; };
/** Nombre de poblado: la estructura dice qué columnas se combinan. */
export async function nombrePoblado() {
  const orden = await P2(T.ESTRUCTURA), en = [], es = []; for (const c of orden) { if (c === "P") { en.push("___"); es.push("___"); continue; } const w = await P2(T.NOMBRES[c]); en.push(w[0]); es.push({ c, v: w[1] ?? w[0] }); }
  const ing = en.join(" "), esp = es.map(x => (typeof x === "string" ? x : x.v)).join(" · "); return { ing, esp };
}
export async function poblado() {
  const k = await P2(T.TABLA_POBLADO), [n, d, max] = T.POBLADOS[k], l = [`<b>${tx(n)}.</b> ${tx(d)}`]; if (k === "unusual") l.push(tx(T.INSOLITO[await P2(T.TABLA_INSOLITO)])); const cuantos = Math.max(0, max ?? 1), puntos = []; for (let i = 0; i < cuantos; i++) { const q = await P2(T.TABLA_INTERES); puntos.push(q === "specialist" ? `${tx(T.INTERES[q])}: ${tx(T.ESPECIALISTA[await uno() - 1])}` : tx(T.INTERES[q])); }
  if (puntos.length) l.push(`<b>${t("PointsOfInterest")}:</b> ${puntos.join("; ")}`); const nm = await nombrePoblado(); l.push(`<b>${t("Name")}:</b> ${nm.ing} <small>(${nm.esp})</small>`); return nota(t("Gen.settlement"), l);
}
export async function encuentro() { const [n, dado, sub] = T.ENCUENTROS[await P2(T.TABLA_ENCUENTRO)], l = [`<b>${tx(n)}</b>`]; if (dado) l.push(`${t("HowMany")}: ${await nD6(Number(dado[0]))} <small>(${dado.replace("d6", "D")})</small>`); if (sub) { const r = await uno(); l.push(tx(sub.find(([a]) => r <= a)?.[1] ?? "")); } return nota(t("Gen.encounter"), l); }
export async function fortuna() { return nota(t("Gen.fortune"), FORTUNA.map(([, x]) => tx(x))); }
export const GENERADORES = { adventure: aventura, settlement: poblado, encounter: encuentro, name: async () => { const n = await nombrePoblado(); return nota(t("Gen.name"), [`<strong class="fw-golpe">${n.ing}</strong>`, n.esp]); } };

/** Pide una tirada a los jugadores: cada cual pulsa el botón y tira con su personaje. */
export async function pedir() {
  const v = await pregunta({ titulo: t("AskRoll"), icono: "fa-solid fa-bullhorn", ok: t("Ask"), contenido: `${campo(t("SkillLabel"), lista("k", habilidades(), "wits"))}<div class="fw-linea">${campo(t("Difficulty"), lista("dif", { "": t("NoDifficulty"), ...Object.fromEntries(Object.entries(DIFS).map(([k, [, b]]) => [b, `${t(`Dif.${k}`)} (${b})`])) }, 15))}${casilla("oculta", t("HideDifficulty"))}</div>${campo(t("Reason"), `<input type="text" name="motivo">`)}${quienes()}` }); if (!v || !elegidos(v).length) return;
  const dif = v.dif === "" ? null : Number(v.dif), l = elegidos(v); return publica(null, await pintar("chat-nota", { titulo: v.motivo || t("AskRoll"), lineas: [`<strong class="fw-golpe">${nomSkill(v.k)}</strong>`, dif !== null && !v.oculta ? `${t(`Dif.${difDe(dif)}`)} (${dif})` : ""].filter(Boolean), botones: l.map(a => ({ accion: "tiraPedida", icon: "fa-dice", l: a.name, para: "owner", cls: "fw-fuerte", datos: JSON.stringify({ uuid: a.uuid, k: v.k, dif: v.oculta ? null : dif }) })) }), {});
}
/** Forzar un aspecto: Espíritu a cambio de un problema (página 130). */
export async function forzar(a = null) {
  const l = a ? [a] : jugadores().filter(x => x.system.aspects.some(y => y.text)); if (!l.length) return ui.notifications.warn(t("NoAspects")); const ops = Object.fromEntries(l.flatMap(x => x.system.aspects.map((y, i) => [`${x.id}.${i}`, `${x.name}: ${y.text}`]).filter(([, y]) => y)));
  const v = await pregunta({ titulo: t("Compel"), ok: t("Offer"), contenido: `<p>${t("CompelText")}</p>${campo(t("Aspect"), lista("x", ops, ""), "fw-ancho")}<div class="fw-linea">${campo(t("SpiritOffer"), numero("n", 1, { min: 1, max: 9 }))}</div>${campo(t("WhatHappens"), `<input type="text" name="que">`)}` }); if (!v?.x) return;
  const [id, i] = v.x.split("."), h = game.actors.get(id), asp = h.system.aspects[Number(i)].text; return aviso(h, t("CompelTitle", { n: asp }), [esc(v.que), t("CompelOffer", { n: v.n })], { botones: [{ do: "aceptaTrato", uuid: h.uuid, n: v.n, icon: "fa-handshake", l: t("AcceptDeal"), for: "owner", cls: "fw-fuerte" }, { do: "rechazaTrato", uuid: h.uuid, icon: "fa-ban", l: t("RefuseDeal"), for: "owner" }], flags: { trato: { u: h.uuid, n: v.n } } });
}
GM.trato = async ({ id, si }, user) => { const m = game.messages.get(id), x = m?.getFlag(ID, "trato"); if (!x || x.hecho) return null; const a = deUuid(x.u); if (!manda(user, a)) return null; if (si) await a.update({ "system.spirit.value": a.system.spirit.value + x.n }); await m.update({ content: await pintar("chat-nota", { titulo: t("Compel"), actor: a.name, lineas: [t(si ? "DealTaken" : "DealRefused", { a: a.name, n: x.n })] }), flags: { [ID]: { trato: { ...x, hecho: true } } } }); return true; };
export async function premiar() {
  const v = await pregunta({ titulo: t("Awards"), ok: t("Give"), icono: "fa-solid fa-star", contenido: `${campo(t("For"), lista("p", Object.fromEntries(T.PREMIOS.map(([k, s, d, l]) => [k, `${tx(l)} · ${s ? t("SpiritN", { n: s }) : t("DestinyN", { n: d })}`])), "obstacle"), "fw-ancho")}<div class="fw-linea">${campo(t("SpiritLabel"), numero("s", 1, { min: 0, max: 20 }))}${campo(t("Destiny"), numero("d", 0, { min: 0, max: 5 }))}</div>${quienes()}`, render: el => el.querySelector("[name=p]").addEventListener("change", e => { const p = T.PREMIOS.find(x => x[0] === e.target.value); el.querySelector("[name=s]").value = p[1]; el.querySelector("[name=d]").value = p[2]; }) }); if (!v) return;
  const l = elegidos(v); for (const a of l) await a.update({ "system.spirit.value": a.system.spirit.value + v.s, "system.destiny": a.system.destiny + v.d }); if (l.length) return aviso(null, t("Awards"), [`<b>${l.map(a => esc(a.name)).join(", ")}</b>`, [v.s ? t("SpiritN", { n: `+${v.s}` }) : "", v.d ? t("DestinyN", { n: `+${v.d}` }) : ""].filter(Boolean).join(" · "), tx(T.PREMIOS.find(x => x[0] === v.p)[3])]);
}
export async function peligros() {
  const l = blancos().map(b => b.actor).filter(persona), v = await pregunta({ titulo: t("Hazards"), ok: t("RollDamage"), icono: "fa-solid fa-burst", contenido: `${campo(t("Hazard"), lista("k", Object.fromEntries(T.PELIGROS.map(([k, n, p]) => [k, `${tx(n)} (${R.cod(p)})`])), "torch"), "fw-ancho")}${campo(t("OwnDamage"), `<input type="text" name="cod" placeholder="4D+1">`)}${l.length ? `<p>${t("OnTargets", { n: l.map(a => esc(a.name)).join(", ") })}</p>` : quienes([])}` }); if (!v) return;
  const x = T.PELIGROS.find(p => p[0] === v.k), q = l.length ? l : elegidos(v); if (!q.length) return ui.notifications.warn(t("SelectTargets")); return peligro(q, v.cod ? t("Hazard") : tx(x[1]), v.cod ? R.parse(v.cod) : x[2]);
}
async function cierraAventura() { const v = await pregunta({ titulo: t("EndAdventure"), contenido: `<p>${t("EndAdventureText")}</p>${quienes()}` }); if (!v) return; const f = await finAventura(elegidos(v)); if (f.length) return publica(null, await pintar("chat-nota", { titulo: t("EndAdventure"), tabla: f }), {}); }

let abierto = null;
export class Panel extends HandlebarsApplicationMixin(ApplicationV2) {
  static DEFAULT_OPTIONS = {
    id: "fw-panel", classes: [ID, "fw-hoja", "fw-panel"], position: { width: 720, height: 820 }, window: { title: "FW.Panel", icon: "fa-solid fa-star", resizable: true },
    actions: {
      pedir: () => pedir(), forzar: () => forzar(), premiar: () => premiar(), peligros: () => peligros(), duelo: () => duelo(), genera(ev, el) { return GENERADORES[el.dataset.k](); }, cierraAventura: () => cierraAventura(), fortuna: () => fortuna(),
      hoja(ev, el) { return deUuid(el.dataset.uuid)?.sheet.render({ force: true }); }, suma(ev, el) { const a = deUuid(el.dataset.uuid), k = el.dataset.k; return a.update({ [k]: Math.max(0, foundry.utils.getProperty(a, k) + Number(el.dataset.n)) }); },
      async descansar() { if (await confirma(t("RestMinute"), t("RestMinuteText"))) for (const a of jugadores()) await descansa(a); }, async quita(ev, el) { const l = lee("scene"); l.splice(Number(el.dataset.i), 1); return game.settings.set(ID, "scene", l); }, async pon() { const i = this.element.querySelector("[name=escena]"), v = i.value.trim(); if (v) await game.settings.set(ID, "scene", [...lee("scene"), v]); return this.render(); },
      async llena() { if (await confirma(t("NewAdventure"), t("NewAdventureText"))) for (const a of jugadores()) await a.update({ "system.spirit.value": Math.max(a.system.spirit.value, a.system.spirit.max) }); }
    }
  };
  static PARTS = { hoja: { template: `${RUTA}/templates/panel.hbs`, scrollable: [""] } };
  _onClose(o) { super._onClose(o); abierto = null; }
  async _onRender(c, o) { await super._onRender(c, o); this.element.querySelector("[name=escena]")?.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); this.element.querySelector("[data-action=pon]").click(); } }); }
  async _prepareContext() {
    return { grupo: jugadores().map(a => ({ uuid: a.uuid, n: a.name, img: a.img, r: t(`Rank.${a.system.rank}`), e: a.system.spirit, pct: Math.min(100, Math.round(a.system.spirit.value / Math.max(1, a.system.spirit.max) * 100)), d: a.system.destiny, xp: a.system.xp, h: t(`Wound.${WOUNDS[a.system.wound]}`), mal: a.system.wound > 1, w: a.system.wound, sube: siguiente(a) ? t(`Rank.${siguiente(a)}`) : "", asp: a.system.aspects.filter(x => x.text).map(x => x.text) })), escena: lee("scene").map((v, i) => ({ v, i })), gen: Object.keys(GENERADORES).map(k => ({ k, l: t(`Gen.${k}`) })) };
  }
}
export function abrirPanel() { if (!game.user.isGM) return ui.notifications.warn(t("GMOnly")); if (abierto) return abierto.bringToFront?.() ?? abierto.render({ force: true }); abierto = new Panel(); return abierto.render({ force: true }); }
export const refresca = foundry.utils.debounce(() => { if (abierto?.rendered) abierto.render(); }, 120);
export const HACER = {
  tiraPedida: (d, m, e) => probar(deUuid(d.uuid) ?? mio(), d.k, { dif: d.dif ?? undefined, rapido: e?.shiftKey }), aceptaTrato: (d, m) => delegar("trato", { id: m.id, si: true }), rechazaTrato: (d, m) => delegar("trato", { id: m.id, si: false })
};
export { ponNivel };
