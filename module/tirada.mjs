/**
 * La tirada D6Plus (páginas 127 a 137): dados, Dado Salvaje, Espíritu, aspectos, Destino, Joss y dificultad.
 * Todo pasa por `tirar`. El estado vive en la bandera `s` del mensaje y la tarjeta se pinta siempre a partir de él.
 */
import { ATTRS, ATTR_OF, DIFS, difDe, ID, KF, lee, nomAttr, nomSkill, t, tx } from "./config.mjs";
import * as R from "./reglas.mjs";
import { actorDe, boton, campo, caras, casilla, delegar, deUuid, esc, GM, lista, manda, numero, pintar, pregunta, publica, repinta, retrato, tira } from "./utiles.mjs";

/** Puntos de una habilidad, atributo o habilidad de kung fu, y de dónde salen. */
export function base(a, k) {
  const s = a.system;
  if (a.type === "bastard") {
    const n = s.notable.find(x => x.skill === k), at = ATTR_OF[k] ?? k; if (n) return { p: n.p, partes: [{ l: n.label || nomSkill(k), p: n.p }], entrenada: true };
    const v = s.animal ? (s.attrs[at] || (at === "presence" || k === "willpower" ? s.ornery : 0) || 3) : s.average; return { p: v, partes: [{ l: s.animal ? nomAttr(at) : t("Average"), p: v }], entrenada: true };
  }
  if (KF.includes(k)) return { p: s.kfTotal[k], partes: [{ l: nomSkill(k), p: s.kf[k] }, ...a.items.filter(i => i.type === "style" && i.system.skill === k && !i.system.studying).map(i => ({ l: i.name, p: i.system.bonus }))], entrenada: s.kfTotal[k] > 0 };
  if (k === "kungfu") return { p: s.kungfu, partes: [{ l: nomAttr("kungfu"), p: s.kungfu }], entrenada: true };
  if (ATTRS.includes(k)) return { p: s.attrs[k], partes: [{ l: nomAttr(k), p: s.attrs[k] }], entrenada: true };
  const at = ATTR_OF[k]; return { p: s.total[k], partes: [{ l: nomAttr(at), p: s.attrs[at] }, ...(s.adds[k] ? [{ l: nomSkill(k), p: s.adds[k] }] : [])], entrenada: s.adds[k] > 0 };
}
/** Etiquetas de una habilidad, para saber qué modificadores le tocan. */
export const marcas = k => (ATTR_OF[k] ? [`skill:${k}`, `attr:${ATTR_OF[k]}`] : ATTRS.includes(k) ? [`attr:${k}`] : KF.includes(k) ? [`kf:${k}`, "kf"] : [k]);
const toca = (w, tags) => String(w).split(",").some(x => tags.includes(x.trim()));
const MENTE = ["attr:reflexes"];

/** Modificadores que un personaje lleva encima para una tirada con esas etiquetas. Los condicionales vienen sin marcar. */
export function modificadores(a, tags, arma = null) {
  const l = [], s = a.system, pon = (m, de) => { if (toca(m.w, tags)) l.push({ l: m.cond ? `${de}: ${m.cond}` : de, p: m.p, f: m.f, on: !m.cond, ajeno: true }); };
  if (a.type !== "hero") { for (const m of arma?.system?.mods ?? []) pon(m, arma.name); return l; }
  for (const i of a.items) {
    if (["edge", "clan"].includes(i.type) || (["gear", "device"].includes(i.type) && i.system.equipped)) for (const m of i.system.mods) pon(m, i.name);
    if (i.type === "clan" && i.system.skills.some(k => tags.includes(`skill:${k}`))) l.push({ l: i.name, p: 0, f: i.system.bonus, on: true });
    if (i.type === "edge" && i.system.key === "toughNails" && tags.includes("soak")) l.push({ l: i.name, p: Math.min(3, i.system.value), f: 0, on: true });
    if (i.type === "edge" && i.system.key === "wrasslin" && tags.includes("grapple")) l.push({ l: i.name, p: Math.min(3, i.system.value), f: 0, on: true });
    if (i.type === "style" && !i.system.studying) for (const o of i.system.ops) if (o.o === "add" && /^(skill:|hold|escape)/.test(o.a) && toca(o.a, tags)) l.push({ l: i.name, p: s.kfTotal[i.system.skill], f: 0, on: i.system.active || o.a === "skill:jumping" });
  }
  for (const m of arma?.system?.mods ?? []) pon(m, arma.name);
  if (tags.some(x => MENTE.includes(x)) && !tags.includes("soak") && (s.armorPenP || s.armorPenF)) l.push({ l: t("ArmorPenalty"), p: 3 * s.armorPenP, f: s.armorPenF, on: true });
  for (const [n, x] of (a.getFlag(ID, "temp") ?? []).entries()) if (toca(x.w, tags) || x.w === "any") l.push({ l: x.l, p: x.p ?? 0, f: x.f ?? 0, on: true, temp: n });
  return l;
}
/** Bonificación o penalización de una sola vez, que se gasta en la siguiente tirada que le toque. */
export const temporal = (a, x) => a.setFlag(ID, "temp", [...(a.getFlag(ID, "temp") ?? []), x]);
GM.temp = ({ uuid, x }, user) => { const a = deUuid(uuid); return a && x && typeof x.l === "string" ? temporal(a, { l: x.l.slice(0, 80), w: String(x.w), p: Math.max(-30, Math.min(30, Number(x.p) || 0)), f: Math.max(-60, Math.min(60, Number(x.f) || 0)) }).then(() => true) : null; };
export const daTemporal = (a, x) => (a.isOwner ? temporal(a, x) : delegar("temp", { uuid: a.uuid, x }));

/** Juguete de la Fortuna (página 51). */
const mala = a => a.items?.find?.(i => i.type === "edge" && i.system.key === "fortunesFool")?.system.value ?? 0;
const postura = (a, tags) => a.items?.find?.(i => i.type === "style" && !i.system.studying && i.system.ops.some(o => o.o === "stance" && (tags.includes(`attr:${o.a}`) || (o.a === "toughness" && tags.includes("soak")))));
/** Aspectos que se pueden invocar: los propios, el clan, los de la escena y los de otros héroes. */
export function aspectos(a) {
  const o = {}; for (const x of a.system.aspects ?? []) if (x.text) o[x.text] = x.kind === "negative" ? `${x.text} (${t("AspectKind.negative")})` : x.text;
  const c = a.items?.find?.(i => i.type === "clan"); if (c) o[c.name] = `${t("Allegiance")}: ${c.name}`;
  for (const x of lee("scene") ?? []) o[x] = `${t("Scene")}: ${x}`;
  for (const b of game.actors.filter(q => q !== a && q.type === "hero" && q.hasPlayerOwner)) for (const x of b.system.aspects) if (x.text) o[`${b.name}: ${x.text}`] = `${b.name}: ${x.text}`;
  return o;
}
/** Penalización por acciones: declaradas en la hoja o las que ya lleves este asalto. */
export const enCombate = a => !!game.combat?.started && game.combat.combatants.some(c => c.actor === a || c.actorId === a.id);
export const accion = (a, q) => (q.libre ? 1 : enCombate(a) ? Math.max(a.system.actions ?? 1, (a.system.done ?? 0) + 1) : 1);

/**
 * q: { k, tags, titulo, sub, p, partes, dif, mods, libre, sinPena, sinDialogo, datos, tipo, arma, panel, espiritu }
 * panel: { html, calcula(valores) → { p, partes, mods, dif, difL, nota, datos } } añade campos propios (ataque, defensa, daño).
 */
export async function tirar(a, q, { rapido = false } = {}) {
  if (a.system.wound >= 4 && !q.sinPena) return void ui.notifications.warn(t("CantAct", { n: a.name, e: t(`Wound.${["", "", "", "", "incapacitated", "mortal", "killed"][a.system.wound]}`) }));
  if (a.statuses?.has("paralyzed") && !q.sinPena) return void ui.notifications.warn(t("CantAct", { n: a.name, e: t("Effect.paralyzed") }));
  const tags = q.tags ?? marcas(q.k), sacada = q.k ? base(a, q.k) : { p: 0, partes: [], entrenada: true }, heroe = a.type === "hero", cerrado = a.statuses?.has("sealed"), puede = heroe && !cerrado && q.espiritu !== false;
  const pena = q.sinPena ? 0 : a.system.dicePen ?? 0, libreP = heroe ? a.system.spirit.clean : 0, tope = Math.min(libreP, lee("maxSpirit")), actual = accion(a, q), fijos = [...modificadores(a, tags, q.arma), ...(q.mods ?? [])], asp = puede ? aspectos(a) : {}, dobla = heroe ? postura(a, tags) : null;
  const calcula = v => {
    const x = q.panel?.calcula?.(v) ?? {}, r = { p: x.p ?? q.p ?? sacada.p, partes: x.partes ?? q.partes ?? sacada.partes, mods: [], dif: null, difL: "", nota: x.nota ?? "", datos: x.datos };
    const lista = [...fijos.map((m, i) => ({ ...m, on: v[`m${i}`] ?? m.on })), ...(x.mods ?? []).map(m => ({ on: true, ...m }))]; r.mods = lista.filter(m => m.on && (m.p || m.f));
    if (v.extraF) r.mods.push({ l: t("Situation"), p: 0, f: v.extraF }); if (v.prep) r.mods.push({ l: t("Preparing"), p: 3 * v.prep, f: 0 });
    const n = Math.max(1, v.acciones ?? actual); if (n > 1 && !q.libre) r.mods.push({ l: t("MultiAction", { n }), p: -3 * (n - 1), f: 0 }); if (pena) r.mods.push({ l: t("InjuryPenalty"), p: 3 * pena, f: 0 });
    if (v.sinEntrenar && !sacada.entrenada) r.sinE = v.sinEntrenar; const dif = x.dif !== undefined ? x.dif : v.dif === "" || v.dif === undefined ? q.dif ?? null : v.dif === "n" ? v.difN : Number(v.dif); r.dif = dif === null || Number.isNaN(dif) ? null : dif + (r.sinE ?? 0); r.difL = x.difL ?? (r.dif === null ? "" : t(`Dif.${difDe(r.dif)}`));
    const propio = r.p + r.mods.filter(m => !m.ajeno).reduce((s, m) => s + m.p, 0), ajeno = r.mods.filter(m => m.ajeno).reduce((s, m) => s + m.p, 0), total = v.destino ? 2 * propio + ajeno : propio + ajeno;
    r.n = R.dados(total); r.f = R.resto(total) + r.mods.reduce((s, m) => s + m.f, 0); r.total = total; return r;
  };
  let v = { acciones: actual, espiritu: 0, extraF: 0, dif: q.dif ?? "" }; for (const [i, m] of fijos.entries()) v[`m${i}`] = m.on;
  const unDif = !q.panel?.sinDif && q.tipo !== "dano";
  if (!rapido && !q.sinDialogo) {
    const usaN = q.dif !== undefined && q.dif !== null && !Object.values(DIFS).some(([, b]) => b === q.dif), html = [
      `<p class="fw-previa" data-previa aria-live="polite"></p>`, q.panel?.html ?? "",
      unDif ? `<div class="fw-linea">${campo(t("Difficulty"), lista("dif", { "": t("NoDifficulty"), ...Object.fromEntries(Object.entries(DIFS).map(([k, [, b]]) => [b, `${t(`Dif.${k}`)} (${b})`])), n: t("ExactNumber") }, usaN ? "n" : q.dif ?? ""))}${campo(t("Number"), numero("difN", q.dif ?? 10, { min: 0 }), "fw-difn")}</div>` : "",
      !sacada.entrenada && unDif && !a.system.animal ? campo(t("Untrained"), numero("sinEntrenar", 0, { min: 0 })) : "",
      fijos.length ? `<fieldset class="fw-mods"><legend>${t("Modifiers")}</legend>${fijos.map((m, i) => casilla(`m${i}`, `${esc(m.l)} <b>${[m.p ? R.bono(m.p) : "", m.f ? R.signo(m.f) : ""].filter(Boolean).join(" ")}</b>`, m.on)).join("")}</fieldset>` : "",
      `<div class="fw-linea">${q.libre ? "" : campo(t("ActionsRound"), numero("acciones", actual, { min: 1, max: 9 }))}${campo(t("ExtraModifier"), numero("extraF", 0))}${unDif && !enCombate(a) ? campo(t("Preparing"), lista("prep", { 0: "—", 1: "+1D (×2)", 2: "+2D (×4)", 3: "+3D (×8)" }, 0)) : ""}</div>`,
      puede ? `<fieldset class="fw-esp"><legend>${t("SpiritLeft", { n: a.system.spirit.value })}</legend><div class="fw-linea">${campo(dobla ? t("WildDiceStance", { n: dobla.name }) : t("WildDice"), numero("espiritu", 0, { min: 0, max: Math.max(0, tope) }))}${Object.keys(asp).length && a.system.spirit.value > 0 ? campo(t("TagAspect"), lista("aspecto", { "": "—", ...asp }, "")) : ""}</div>${a.system.destiny > 0 && q.tipo !== "iniciativa" ? casilla("destino", t("UseDestiny", { n: a.system.destiny })) : ""}</fieldset>` : cerrado ? `<p class="fw-aviso">${t("SpiritSealed")}</p>` : ""
    ].join("");
    const r = await pregunta({ titulo: q.titulo, contenido: html, ok: t("Roll"), icono: "fa-solid fa-dice", ancho: q.panel ? 560 : 480, render: el => {
      const form = el.querySelector("form") ?? el.closest("form") ?? el, leeV = () => { const o = {}; for (const e of form.elements) if (e.name) o[e.name] = e.type === "checkbox" ? e.checked : e.type === "number" ? Number(e.value) || 0 : e.type === "radio" ? (e.checked ? e.value : o[e.name]) : e.value; o.prep = Number(o.prep) || 0; return o; };
      const pinta = () => {
        const w = leeV(), x = calcula(w), sal = (w.espiritu || 0) * (dobla ? 2 : 1) + (w.aspecto ? 2 : 0), n = w.destino ? 0 : sal; q.panel?.pinta?.(form, w, x);
        form.querySelector("[data-previa]").innerHTML = `<b>${x.n > 0 ? `${x.n}D${x.f ? R.signo(x.f).replace("−", "−") : ""}` : t("NoDice")}</b>${n ? ` <i>+${n} ${t("Wild")}</i>` : ""}${x.dif !== null ? `<span>${t("Against", { n: x.dif })} ${x.difL ? `(${x.difL})` : ""}</span>` : ""}${x.nota ? `<small>${x.nota}</small>` : ""}`;
        const d = form.querySelector(".fw-difn"); if (d) d.hidden = w.dif !== "n"; const asp = form.querySelector("[name=aspecto]"), esp = form.querySelector("[name=espiritu]"), des = form.querySelector("[name=destino]"); if (esp) { esp.disabled = !!w.aspecto; if (w.aspecto) esp.value = 0; } if (des) { des.disabled = !w.aspecto; if (!w.aspecto) des.checked = false; }
      };
      form.addEventListener("input", pinta); form.addEventListener("change", pinta); pinta();
    } });
    if (!r) return null; r.prep = Number(r.prep) || 0; v = r;
  }
  const x = calcula(v); if (x.n <= 0) return void ui.notifications.warn(t("NoDiceLeft", { n: a.name }));
  const gasto = (v.espiritu || 0) + (v.aspecto ? 1 : 0); if (gasto || v.destino) { if (!(await paga(a, gasto, { aspecto: v.aspecto }))) return null; if (v.destino) await a.update({ "system.destiny": Math.max(0, a.system.destiny - 1) }); }
  const usados = x.mods.filter(m => m.temp !== undefined).map(m => m.temp); if (usados.length) await a.setFlag(ID, "temp", (a.getFlag(ID, "temp") ?? []).filter((_, i) => !usados.includes(i)));
  const extras = v.destino ? 0 : (v.espiritu || 0) * (dobla ? 2 : 1) + (v.aspecto ? 2 : 0) + (x.datos?.salvajes ?? q.salvajes ?? 0);
  const s = { a: a.uuid, titulo: q.titulo, sub: q.sub ?? "", k: q.k ?? "", tipo: q.tipo ?? "prueba", tags, n: x.n, f: x.f, extras, dif: x.dif, difL: x.difL, partes: x.partes, mods: x.mods.map(({ l, p, f }) => ({ l, p, f })), nota: x.nota, asp: v.aspecto ?? "", asp0: !!v.aspecto, devuelto: false, gasto, destino: !!v.destino, mala: mala(a), datos: { ...(q.datos ?? {}), ...(x.datos ?? {}) }, tiras: [] };
  if (!q.libre && enCombate(a) && a.isOwner) await a.update({ "system.done": (a.system.done ?? 0) + 1, "system.actions": Math.max(a.system.actions ?? 1, v.acciones ?? 1) });
  const r = await lanza(s); await resuelve(s, a); await q.antes?.(s); const m = await publica(a, await pintaTarjeta(s), { s }, { rolls: [r] }); return m;
}
/** Tira los dados de un estado y guarda sus caras. */
async function lanza(s) {
  const r = await tira(R.formula(s.n, s.extras, s.f)), d = r.dice, n0 = s.n > 1 ? 1 : 0; let mejor = null;
  s.normales = n0 ? caras(d[0]) : []; s.salvaje = caras(d[n0]); s.salvajes = s.extras ? caras(d[n0 + 1]) : [];
  if (s.datos?.dosVeces) { const r2 = await tira(R.formula(s.n, s.extras, s.f)); if (r2.total > r.total) { const e = r2.dice; s.normales = n0 ? caras(e[0]) : []; s.salvaje = caras(e[n0]); s.salvajes = s.extras ? caras(e[n0 + 1]) : []; mejor = r2; } }
  return mejor ?? r;
}
/** Total, éxito y Joss de un estado. Devuelve el Espíritu del aspecto si la tirada sale (página 130). */
export async function resuelve(s, a = deUuid(s.a)) {
  const L = R.lectura({ normales: s.normales, salvaje: s.salvaje, extras: s.salvajes, nExtras: s.extras, fijo: s.f, modo: s.mala ? "cancel" : lee("critical"), mala: s.mala });
  Object.assign(s, { total: L.total, critico: L.critico, pifia: L.pifia, quitado: L.quitado, joss: lee("joss") ? L.joss : { buena: [], mala: [], neutra: [] } });
  if (s.dif !== null && s.dif !== undefined) { s.rp = s.total - s.dif; s.exito = s.rp >= 0; } else { s.rp = null; s.exito = null; }
  if (s.asp && s.exito && !s.devuelto && a?.isOwner && s.tipo !== "ataque") { s.devuelto = true; await a.update({ "system.spirit.value": a.system.spirit.value + 1 }); }
  return s;
}
/** Paga Espíritu temporal. El corrupto solo vale para aspectos negativos o para frenar daño (página 129). */
export async function paga(a, n, { aspecto = "", dano = false } = {}) {
  if (!n) return true; const s = a.system.spirit, neg = dano || a.system.aspects?.some(x => x.kind === "negative" && x.text === aspecto);
  if (s.value < n || (!neg && s.clean < n)) { ui.notifications.warn(t(s.value < n ? "NoSpirit" : "CorruptSpirit", { n: a.name })); return false; }
  const corr = neg ? Math.min(s.corrupt, n) : 0; await a.update({ "system.spirit.value": s.value - n, "system.spirit.corrupt": s.corrupt - corr }); return true;
}

/* ------------------------------------------------ Tarjeta ------------------------------------------------ */
/** Otros módulos añaden botones y filas según el tipo de tirada. */
export const EXTRAS = {};
export async function pintaTarjeta(s) {
  const a = deUuid(s.a), x = EXTRAS[s.tipo]?.(s, a) ?? {}, bs = [];
  // Con el resultado ya aplicado, o el daño ya tirado, la tirada no se toca.
  const cerrada = s.cerrada || s.datos?.hecho || s.datos?.blancos?.some(b => b.dano);
  if (s.gasto + (s.despues ?? 0) < lee("maxSpirit") + (s.asp0 ? 1 : 0) && !s.asp && !cerrada && a?.type === "hero") bs.push({ do: "masSalvaje", icon: "fa-fire", l: t("AddWild"), tip: t("AddWildTip"), cls: "fw-suave" });
  if (!s.asp && !(s.gasto + (s.despues ?? 0)) && !cerrada && a?.type === "hero") bs.push({ do: "repite", icon: "fa-rotate", l: t("TagReroll"), tip: t("TagRerollTip"), cls: "fw-suave" });
  if (s.asp && !s.devuelto && s.exito !== false && !s.cerrada) bs.push({ do: "recupera", icon: "fa-arrow-rotate-left", l: t("RefundSpirit"), for: "gm", cls: "fw-suave" });
  if (s.pifia && lee("critical") === "ask" && !s.anulado && !cerrada) bs.push({ do: "anula", icon: "fa-xmark", l: t("CancelHighest"), for: "gm", cls: "fw-suave" });
  const quit = { v: s.quitado, hecho: false }, dado = (v, salvaje, extra = false) => { const q = !salvaje && s.quitado && v === s.quitado && !quit.hecho; if (q) quit.hecho = true; return { v, salvaje, extra, fuera: q, seis: v === 6, uno: salvaje && !extra && v === 1 }; };
  const dados = [...s.normales.map(v => dado(v, false)), ...s.salvajes.map(v => dado(v, false, true)), ...s.salvaje.map(v => dado(v, true))];
  const j = s.joss ?? {}, d = {
    titulo: s.titulo, sub: s.sub, actor: a?.name ?? "", img: retrato(a), total: s.total, dados, codigo: `${s.n}D${s.f ? R.signo(s.f) : ""}`, dif: s.dif, difL: s.difL, exito: s.exito, fallo: s.exito === false, calidad: s.rp === null || s.rp === undefined ? "" : s.exito ? `${t(`Quality.${R.calidad(s.rp)}`)}` : t("Failure"), margen: s.rp === null || s.rp === undefined ? "" : s.exito ? t("ResultPoints", { n: s.rp }) : t("MissedBy", { n: -s.rp }),
    critico: s.critico, pifia: s.pifia, complica: s.pifia && !s.quitado, joss: [["buena", "GoodJoss"], ["mala", "BadJoss"]].filter(([k]) => j[k]?.length).map(([k, l]) => ({ buena: k === "buena", l: t(l, { n: j[k].join(", ") }) })), asp: s.asp, devuelto: s.devuelto, destino: s.destino, nota: s.nota,
    detalle: [...(s.partes ?? []).map(p => ({ l: p.l, v: R.cod(p.p) })), ...(s.mods ?? []).map(m => ({ l: m.l, v: [m.p ? R.bono(m.p) : "", m.f ? R.signo(m.f) : ""].filter(Boolean).join(" ") }))], filas: x.filas ?? [], lineas: x.lineas ?? [], sinExito: x.sinExito
  };
  if (x.sinExito) { d.dif = null; d.calidad = ""; d.margen = ""; d.exito = null; d.fallo = false; }
  return pintar("chat-tirada", { ...d, botones: [...(x.botones ?? []), ...bs].map(boton) });
}
/** Guarda el estado de una tarjeta; si no es tuya, lo hace el director. */
export async function guarda(m, s, rolls) { return m.isOwner ? repinta(m, s, await pintaTarjeta(s), rolls) : delegar("tarjeta", { id: m.id, s }); }
GM.tarjeta = async ({ id, s }, user) => {
  const m = game.messages.get(id), viejo = m?.getFlag(ID, "s"); if (!viejo || !s || s.a !== viejo.a || s.tipo !== viejo.tipo) return null;
  const quien = [deUuid(viejo.a), actorDe(viejo.datos?.blanco), ...(viejo.datos?.blancos ?? []).map(actorDe)]; if (!quien.some(d => manda(user, d))) return null;
  await repinta(m, s, await pintaTarjeta(s)); return true;
};
export const estado = m => foundry.utils.deepClone(m.getFlag(ID, "s"));

export const HACER = {
  /** Otro Dado Salvaje por 1 de Espíritu, después de tirar (página 129). */
  async masSalvaje(d, m) {
    const s = estado(m), a = deUuid(s.a); if (!(await paga(a, 1))) return; const n = postura(a, s.tags) ? 2 : 1, r = await tira(`${n}d6x6`), c = caras(r.dice[0]);
    s.salvajes = [...c.slice(0, n), ...s.salvajes, ...c.slice(n)]; s.extras += n; s.despues = (s.despues ?? 0) + 1; await resuelve(s, a); await EXTRAS[`${s.tipo}Cambia`]?.(s, a); return guarda(m, s, [...m.rolls, r]);
  },
  /** Invocar un aspecto a posteriori repite la reserva entera (página 129). */
  async repite(d, m) {
    const s = estado(m), a = deUuid(s.a), o = aspectos(a); if (!Object.keys(o).length) return ui.notifications.warn(t("NoAspects")); const v = await pregunta({ titulo: t("TagReroll"), contenido: campo(t("Aspect"), lista("asp", o, "")) }); if (!v || !(await paga(a, 1, { aspecto: v.asp }))) return;
    s.asp = v.asp; const r = await lanza(s); await resuelve(s, a); await EXTRAS[`${s.tipo}Cambia`]?.(s, a); return guarda(m, s, [...m.rolls, r]);
  },
  async recupera(d, m) { const s = estado(m), a = deUuid(s.a); if (s.devuelto) return; s.devuelto = true; await a.update({ "system.spirit.value": a.system.spirit.value + 1 }); return guarda(m, s); },
  async anula(d, m) { const s = estado(m), a = deUuid(s.a), alto = Math.max(0, ...s.normales, ...s.salvajes); s.anulado = true; s.quitado = alto; s.total -= alto; if (s.dif !== null) { s.rp = s.total - s.dif; s.exito = s.rp >= 0; } await EXTRAS[`${s.tipo}Cambia`]?.(s, a); return guarda(m, s); }
};

/** Prueba de habilidad o atributo desde la hoja. */
export function probar(a, k, o = {}) {
  const e = o.spec !== undefined ? a.system.specs[o.spec] : null; if (e) k = e.skill; const b = base(a, k), kf = KF.includes(k); if (kf && !b.p) return void ui.notifications.warn(t("NoKungFuSkill", { n: nomSkill(k) })); if (a.system.closed && (kf || k === "kungfu")) return void ui.notifications.warn(t("NoSpiritKungFu"));
  const attr = o.attr && o.attr !== ATTR_OF[k] ? o.attr : null, partes = attr ? [{ l: nomAttr(attr), p: a.system.attrs[attr] }, { l: nomSkill(k), p: a.system.adds[k] }] : b.partes, p = partes.reduce((s, x) => s + x.p, 0);
  return tirar(a, { k, tags: attr ? [`skill:${k}`, `attr:${attr}`] : marcas(k), titulo: e ? `${nomSkill(k)}: ${e.name}` : nomSkill(k), sub: o.sub ?? (ATTR_OF[k] ? nomAttr(attr ?? ATTR_OF[k]) : ""), p: e ? (e.solo ? a.system.attrs[ATTR_OF[k]] : p) + e.adds : p, partes: e ? [...(e.solo ? [{ l: nomAttr(ATTR_OF[k]), p: a.system.attrs[ATTR_OF[k]] }] : partes), { l: e.name, p: e.adds }] : partes, dif: o.dif, datos: o.datos, tipo: o.tipo, libre: o.libre, mods: o.mods, sinPena: o.sinPena, antes: o.antes, salvajes: o.salvajes, panel: o.panel }, { rapido: o.rapido });
}
export { tx };
