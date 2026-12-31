/** Iniciativa, asaltos y el duelo (páginas 132, 141, 148 y 149). */
import { ID, lee, SKILL_BY_TYPE, t } from "./config.mjs";
import * as R from "./reglas.mjs";
import { base, estado, EXTRAS, modificadores, pintaTarjeta, probar, resuelve, tirar } from "./tirada.mjs";
import { atacar, marca, ponNivel } from "./pelea.mjs";
import { aviso, blancos, boton, campo, delegar, deUuid, esc, GM, lista, manda, nD6, numero, persona, pintar, pregunta, publica, tira } from "./utiles.mjs";

/** Código de iniciativa de un personaje con sus estilos, armas y ventajas. */
export function iniciativa(a, { dados = 0, fijo = 0 } = {}) {
  let { p } = base(a, "wits"), min = 0, f = fijo; if (a.type === "hero") {
    for (const i of a.items.filter(q => q.type === "style" && q.system.active)) for (const o of i.system.ops) { const k = a.system.kfTotal[i.system.skill]; if (o.o === "init") { if (o.modo === "use") p = k; if (o.modo === "add") p += k; if (o.modo === "fix") { p += o.p ?? 0; f += o.f ?? 0; } if (o.modo === "min") min = 3 * R.dados(a.system.attrs.wits); } }
    for (const m of [...modificadores(a, ["init"]), ...a.items.filter(i => i.type === "weapon" && i.system.equipped).flatMap(w => modificadores(a, ["init"], w).filter(m => m.l.startsWith(w.name)))]) if (m.on) { p += m.p; f += m.f; }
  } return { p: Math.max(1, p + 3 * dados), f, min };
}
export async function tiraIniciativa(a, o = {}) { const { p, f, min } = iniciativa(a, o), n = Math.max(1, R.dados(p)), fx = R.resto(p) + f, r = await tira(R.formula(n, o.salvajes ?? 0, fx)); return { r, total: Math.max(min, r.total), codigo: `${n}D${fx ? R.signo(fx) : ""}` }; }

export class FWCombat extends Combat {
  async rollInitiative(ids) {
    const l = [].concat(ids).map(i => this.combatants.get(i)).filter(c => c?.isOwner && c.actor && persona(c.actor)); if (!l.length) return this;
    if (!game.user.isGM) { await delegar("iniciativa", { id: this.id, ids: l.map(c => c.id) }); return this; } return this.reparte(l);
  }
  async rollAll() { return this.rollInitiative(this.combatants.filter(c => c.initiative === null).map(c => c.id)); }
  async rollNPC() { return this.rollInitiative(this.combatants.filter(c => c.initiative === null && c.isNPC).map(c => c.id)); }
  /** Tira para cada uno; los iguales sin rango comparten tirada, como permite el manual. Solo el director. */
  async reparte(l, { nuevo = false } = {}) {
    const grupo = new Map(), ups = [], filas = [], actual = this.combatant?.id;
    for (const c of l) { const a = c.actor, g = a.type === "bastard" && lee("groupInitiative") ? `g${c.actorId}` : c.id; if (!grupo.has(g)) { const x = await tiraIniciativa(a); grupo.set(g, x); if (!c.hidden) filas.push({ n: c.name, v: x.total, c: x.codigo }); } ups.push({ _id: c.id, initiative: grupo.get(g).total + R.dados(base(a, "wits").p) / 100 }); }
    await this.updateEmbeddedDocuments("Combatant", ups, { turnEvents: false }); if (this.started && actual && this.turn !== null) { const i = nuevo ? Math.max(0, this.turns.findIndex(c => !c.defeated)) : this.turns.findIndex(c => c.id === actual); if (i >= 0 && i !== this.turn) await this.update({ turn: i }, { turnEvents: false }); }
    if (filas.length) await publica(null, await pintar("chat-nota", { titulo: this.round ? t("InitiativeRound", { n: this.round }) : t("Initiative"), tabla: filas.sort((a, b) => b.v - a.v) }), {}, { rolls: [...grupo.values()].map(x => x.r) }); return this;
  }
  async startCombat() { if (game.user.isGM && lee("initiative") !== "manual") await this.rollAll(); return super.startCombat(); }
  async _onStartRound(ctx) { await super._onStartRound?.(ctx); await empiezaAsalto(this); }
}
/** Al empezar un asalto se renuevan acciones, se pasan los aturdimientos y se juega la vida quien se muere. */
export async function empiezaAsalto(c) {
  const vistos = new Set(); for (const x of c.combatants) { const a = x.actor; if (!a || !persona(a) || vistos.has(a.uuid)) continue; vistos.add(a.uuid); const s = a.system, u = {}; if (s.done || s.actions > 1) Object.assign(u, { "system.done": 0, "system.actions": 1 });
    if (s.stunRounds > 0) { u["system.stunRounds"] = s.stunRounds - 1; if (s.stunRounds === 1) await marca(a, "stunned", false); } if (Object.keys(u).length) await a.update(u);
    if (c.round > 1 && s.wound === 5 && !s.stable && lee("automate")) { const n = s.mortalRounds + 1, r = await nD6(2); await a.update({ "system.mortalRounds": n }); if (r < n) { await ponNivel(a, 6); await aviso(a, t("Wound.killed"), [t("DiesText", { n: a.name, r, m: n })], { tono: "mal" }); } else await aviso(a, t("Wound.mortal"), [t("HoldsOn", { n: a.name, r, m: n })], { tono: "mal" }); } }
  for (const a of game.actors.filter(q => q.type === "vehicle" && q.system.veryLight > 0)) await a.update({ "system.veryLight": a.system.veryLight - 1 });
  if (c.round > 1 && lee("initiative") === "round") await c.reparte(c.combatants.filter(x => !x.defeated && x.actor && persona(x.actor)), { nuevo: true });
}
GM.iniciativa = ({ id, ids }, user) => { const c = game.combats.get(id); return c?.reparte([].concat(ids).map(i => c.combatants.get(i)).filter(x => x && manda(user, x.actor))).then(() => true); };

/* ------------------------------------------------ Duelo ------------------------------------------------ */
/** Reta a los blancos marcados: miradas, y luego desenfundar (página 149). */
export async function duelo(l = null) {
  l ??= [...new Map([...(canvas.tokens?.controlled ?? []).map(x => x.actor), ...blancos().map(b => b.actor)].filter(persona).map(a => [a.uuid, a])).values()]; if (l.length < 2) return void ui.notifications.warn(t("DuelNeeds"));
  const s = { tipo: "duelo", fase: "mirada", asalto: 1, p: l.map(a => ({ u: a.uuid, n: a.name, img: a.img, banco: 0, ult: null, ini: null, menos: 0 })) }; return publica(null, await pintaDuelo(s), { duelo: s });
}
const pintaDuelo = s => {
  const falta = s.p.filter(x => (s.fase === "mirada" ? x.ult === null : x.ini === null)), ord = [...s.p].sort((a, b) => (s.fase === "fin" ? b.ini - a.ini : 0));
  return pintar("chat-duelo", { fase: t(`Duel.${s.fase}`, { n: s.asalto }), p: ord.map(x => ({ ...x, n: x.n, banco: x.banco, v: s.fase === "mirada" ? x.ult ?? "" : s.fase === "fin" || x.ini !== null ? x.ini ?? "" : "", primero: s.fase === "fin" && x === ord[0], pierde: s.fase === "decide" && x.u === s.pierde, botones: [...(s.fase === "mirada" && x.ult === null ? [{ do: "mirar", u: x.u, uuid: x.u, icon: "fa-eye", l: t("StareDown"), for: "owner" }] : []), ...(s.fase === "decide" && x.u === s.pierde ? [{ do: "seguir", u: x.u, uuid: x.u, icon: "fa-eye", l: t("KeepStaring"), for: "owner" }, { do: "desenfundar", u: x.u, uuid: x.u, icon: "fa-gun", l: t("Draw"), for: "owner", cls: "fw-fuerte" }] : []), ...(s.fase === "saca" && x.ini === null ? [{ do: "sacar", u: x.u, uuid: x.u, icon: "fa-gun", l: t("QuickDraw"), for: "owner", cls: "fw-fuerte" }] : []), ...(s.fase === "fin" && !x.hecho ? [{ do: "disparar", u: x.u, uuid: x.u, icon: "fa-crosshairs", l: t("Shoot"), for: "owner", cls: "fw-fuerte" }] : [])].map(boton) })), nota: s.fase === "decide" ? t("LoserChooses", { n: s.p.find(x => x.u === s.pierde)?.n }) : falta.length && s.fase !== "fin" ? t("Waiting", { n: falta.map(x => x.n).join(", ") }) : "" });
};
const guardaDuelo = async (m, s) => m.update({ content: await pintaDuelo(s), flags: { [ID]: { duelo: s } } });
/** Todas las decisiones del duelo pasan por el director, para que dos a la vez no se pisen. */
GM.duelo = async ({ id, que, u, v = {} }, user) => {
  const m = game.messages.get(id), s = foundry.utils.deepClone(m?.getFlag(ID, "duelo")), x = s?.p.find(q => q.u === u), a = deUuid(u); if (!x || !manda(user, a)) return null; const n = Math.trunc(Number(v.n) || 0);
  if (que === "mirar" && s.fase === "mirada" && x.ult === null) { x.ult = n; if (s.p.every(q => q.ult !== null)) { const o = [...s.p].sort((p, q) => q.ult - p.ult); if (o[0].ult > o[1].ult) o[0].banco += o[0].ult - o[1].ult; s.pierde = o.at(-1).u; s.fase = "decide"; } }
  else if (que === "seguir" && s.fase === "decide" && s.pierde === u) { s.fase = "mirada"; s.asalto++; for (const q of s.p) q.ult = null; } else if (que === "desenfundar" && s.fase === "decide" && s.pierde === u) s.fase = "saca";
  else if (que === "sacar" && s.fase === "saca" && x.ini === null) { x.ini = n; x.menos = Math.max(0, Math.trunc(Number(v.menos) || 0)); if (s.p.every(q => q.ini !== null)) { s.fase = "fin"; const o = [...s.p].sort((p, q) => q.ini - p.ini); s.ventaja = { u: o[0].u, n: o[0].ini - o[1].ini }; } } else if (que === "hecho") x.hecho = true; else return null;
  await guardaDuelo(m, s); return true;
};
const enDuelo = (m, que, u, v) => delegar("duelo", { id: m.id, que, u, v });
const armaDe = a => a.items?.find?.(i => i.type === "weapon" && i.system.equipped && i.system.wtype === "firearm") ?? a.items?.find?.(i => i.type === "weapon" && i.system.equipped) ?? null;
export const HACER = {
  async mirar(d, m, e) { const r = await probar(deUuid(d.u), "intimidation", { libre: true, sub: t("StareDown"), rapido: e?.shiftKey }); return r && enDuelo(m, "mirar", d.u, { n: r.getFlag(ID, "s").total }); },
  seguir: (d, m) => enDuelo(m, "seguir", d.u), desenfundar: (d, m) => enDuelo(m, "desenfundar", d.u),
  async sacar(d, m) {
    const a = deUuid(d.u), w = armaDe(a), k = w ? w.system.skill || SKILL_BY_TYPE[w.system.wtype] || "melee" : "brawling", tope = Math.max(0, R.dados(base(a, k).p) - 1), x = m.getFlag(ID, "duelo").p.find(q => q.u === d.u), v = await pregunta({ titulo: t("QuickDraw"), contenido: `<p>${t("QuickDrawText", { n: tope, b: x.banco })}</p>${campo(t("DiceToInitiative"), numero("n", Math.ceil(tope / 2), { min: 0, max: tope }))}${a.type === "hero" && a.system.spirit.clean ? campo(t("WildDice"), numero("e", 0, { min: 0, max: Math.min(a.system.spirit.clean, lee("maxSpirit")) })) : ""}` }); if (!v) return;
    if (v.e) { const { paga } = await import("./tirada.mjs"); if (!(await paga(a, v.e))) return; } const r = await tiraIniciativa(a, { dados: v.n, fijo: x.banco, salvajes: v.e ?? 0 }); await aviso(a, t("QuickDraw"), [`<strong class="fw-golpe">${r.total}</strong>`, r.codigo], { rolls: [r.r] }); return enDuelo(m, "sacar", d.u, { n: r.total, menos: v.n });
  },
  async disparar(d, m) {
    const s = m.getFlag(ID, "duelo"), a = deUuid(d.u), x = s.p.find(q => q.u === d.u), otros = s.p.filter(q => q.u !== d.u); let o = otros[0]; if (otros.length > 1) { const v = await pregunta({ titulo: t("Shoot"), contenido: campo(t("Target"), lista("o", Object.fromEntries(otros.map(q => [q.u, esc(q.n)])), otros[0].u)) }); if (!v) return; o = otros.find(q => q.u === v.o); }
    const b = deUuid(o.u), f = b.getActiveTokens?.()[0], r = await atacar(a, armaDe(a), { pre: { blancos: [{ uuid: b.uuid, token: f?.document?.uuid ?? "", name: b.name, actor: b, obj: f }], mods: [...(x.menos ? [{ l: t("QuickDraw"), p: -3 * x.menos, f: 0, on: true }] : []), ...(s.ventaja?.u === d.u && s.ventaja.n ? [{ l: t("DuelEdge"), p: 0, f: s.ventaja.n, on: true }] : [])] } }); return r && enDuelo(m, "hecho", d.u);
  }
};
export { estado, EXTRAS, pintaTarjeta, resuelve, tirar };
