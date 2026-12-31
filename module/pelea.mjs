/** Ataque, defensa, daño y heridas (páginas 141 a 153), con los estilos de kung fu enchufados. */
import { COVERS, difDe, ID, lee, LOCS, nomSkill, OPTIONS, RANGES, SIGHT, SKILL_BY_TYPE, t, tx, WOUNDS } from "./config.mjs";
import * as R from "./reglas.mjs";
import { CORAZON } from "./contenido/estilos.mjs";
import { base, daTemporal, estado, EXTRAS, guarda, marcas, modificadores, paga, resuelve, tirar } from "./tirada.mjs";
import { actorDe, aviso, blancos, boton, campo, casilla, delegar, deUuid, distancia, esc, fichaDe, GM, lista, manda, mio, nD6, numero, pregunta, publica } from "./utiles.mjs";

const PUNO = { id: "", name: "", type: "weapon", system: { wtype: "unarmed", skill: "brawling", dif: 5, damage: 0, muscle: true, range: [], reach: 0, ammo: { max: 0 }, mods: [], master: 0, wild: 1, attacks: 1, key: "unarmed" } };
export const esDistancia = w => ["firearm", "ranged", "explosive"].includes(w.wtype);
const contraDe = w => (esDistancia(w) ? "ranged" : w.wtype === "unarmed" ? "unarmed" : "melee");
/** ¿Le vale un estilo a este uso? contra: ranged, melee (con arma), unarmed, close (las dos últimas) o grapple. */
const vale = (o, uso, tipo, contra) => (!o.a || o.a.split(",").includes(uso)) && (!o.arma || !tipo || o.arma.split(",").includes(tipo)) && (!o.contra || !contra || o.contra === contra || (o.contra === "close" && contra !== "ranged") || (o.contra === "grapple" && contra === "grapple"));
export const estilosPara = (a, uso, tipo, contra) => (a.type !== "hero" || a.system.closed ? [] : a.items.filter(i => i.type === "style" && !i.system.studying && i.system.ops.some(o => {
  if (uso === "attack") return (["use", "add", "split", "fix"].includes(o.o) && /\b(attack|damage|rival|actions)\b/.test(o.a) && vale({ ...o, a: undefined }, uso, tipo)) || (o.o === "agujas" && tipo === "ranged"); return ["use", "add", "split", "fix"].includes(o.o) && vale(o, uso, tipo, contra);
})));
const op = (i, o) => i?.system.ops.filter(x => x.o === o) ?? [];
const usa = (i, uso, tipo, contra) => op(i, "use").find(o => vale(o, uso, tipo, contra));
const claveDe = (i, o) => (o.k ?? i.system.skill);

/* ------------------------------------------------ Ataque ------------------------------------------------ */
export async function atacar(a, arma = null, { rapido = false, pre = {} } = {}) {
  arma ??= { ...PUNO, name: t("Unarmed") }; const w = arma.system, lejos0 = esDistancia(w), municion = w.ammo?.max > 0;
  if (municion && w.ammo.value < 1) return void ui.notifications.warn(t("Empty", { n: arma.name }));
  const obj = pre.blancos ?? blancos().filter(b => b.actor !== a), yo = fichaDe(a), m0 = obj.length && yo ? distancia(yo, obj[0].obj) : null, ojo = a.items?.find?.(i => i.type === "edge" && i.system.key === "eagleEyed"), alc = w.range?.length === 3 ? w.range.map(r => (ojo ? Math.ceil(r * 1.5) : r)) : null;
  const fr0 = alc ? (m0 === null ? "short" : R.franja(m0, alc)) : "point"; if (alc && fr0 === null) ui.notifications.warn(t("OutOfRange", { n: Math.round(m0), m: alc[2] }));
  const est = estilosPara(a, "attack", w.wtype), activo = est.find(i => i.system.active)?.id ?? "", skB = w.skill || SKILL_BY_TYPE[w.wtype] || "melee", b1 = obj[0]?.actor, mia = a.system.scale ?? 1, suya = b1?.system.scale ?? 1, esc0 = R.escala(mia, suya);
  const improvisa = w.improvised && !a.items?.some?.(i => (i.type === "edge" && i.system.key === "unorthodox") || (i.type === "style" && i.system.ops.some(o => o.o === "improvisa")));
  const ops = Object.fromEntries(Object.entries(OPTIONS).filter(([, o]) => !o.solo || (o.solo === "auto" ? w.auto : !lejos0)).map(([k, o]) => [k, `${t(`Option.${k}`)}${o.dif ? ` (${R.signo(o.dif * 3)})` : ""}`]));
  const L = (k, v) => `<div data-estilo="${k}" hidden>${v}</div>`, estHTML = est.map(i => {
    const s = op(i, "split").find(o => vale({ ...o, a: undefined }, "", w.wtype)), n = R.dados(a.system.kfTotal[i.system.skill]), el = op(i, "elige")[0], c = [];
    if (s) { const us = s.a.split(","); if (us.includes("attack")) c.push(campo(t("SplitAttack", { n }), numero(`rAtk-${i.id}`, us.includes("damage") || us.includes("rival") ? Math.ceil(n / 2) : n, { min: 0, max: n }))); if (us.includes("rival")) c.push(campo(t("SplitRival"), numero(`rRiv-${i.id}`, 0, { min: 0, max: n }))); if (us.includes("actions")) c.push(campo(t("SplitActions"), numero(`rAcc-${i.id}`, 0, { min: 0, max: n }))); if (us.includes("damage") && !us.includes("attack")) c.push(campo(t("SplitDamage", { n }), numero(`rDmg-${i.id}`, 0, { min: 0, max: n }))); }
    if (el) c.push(campo(tx(el.l), lista(`elige-${i.id}`, { "": "—", ...Object.fromEntries(el.v.map(([l], q) => [q, tx(l)])) }, ""))); if (op(i, "agujas").length) c.push(campo(t("Needles", { n }), numero(`agujas-${i.id}`, n, { min: 1, max: Math.max(1, n) })));
    return L(i.id, `<p class="fw-chico">${esc(i.resumen ?? "")}</p>${c.length ? `<div class="fw-linea">${c.join("")}</div>` : ""}`);
  }).join("");
  const html = `${est.length ? `${campo(t("Style"), lista("estilo", { "": t("NoStyle"), ...Object.fromEntries(est.map(i => [i.id, i.name])) }, activo), "fw-ancho")}${estHTML}` : ""}
    <div class="fw-linea">${alc ? campo(m0 === null ? t("Range") : t("RangeAt", { n: Math.round(m0) }), lista("franja", Object.fromEntries(Object.entries(RANGES).map(([k, n]) => [k, `${t(`Range${k[0].toUpperCase()}${k.slice(1)}`)}${k === "point" ? " (3 m)" : ` (${alc[["short", "medium", "long"].indexOf(k)]} m)`} · ${10 + n}`])), fr0 ?? "long")) : ""}
    ${campo(t("CombatOption"), lista("opcion", ops, "none"))}${campo(t("Location"), lista("loc", Object.fromEntries(Object.entries(LOCS).map(([k, [d]]) => [k, `${t(`Loc.${k}`)}${d ? ` (+${d * 3})` : ""}`])), "none"))}</div>
    <div class="fw-linea">${campo(t("Cover"), lista("cob", Object.fromEntries(Object.entries(COVERS).map(([k, n]) => [k, `${t(`Cov.${k}`)}${n ? ` (+${n * 3})` : ""}`])), "none"))}${campo(t("Visibility"), lista("vis", Object.fromEntries(Object.entries(SIGHT).map(([k, n]) => [k, `${t(`Sight.${k}`)}${n ? ` (+${n * 3})` : ""}`])), "clear"))}${lejos0 ? campo(t("AimRounds"), numero("apunta", 0, { min: 0, max: 3 })) : ""}</div>
    <div class="fw-checks">${w.both ? casilla("ambos", t("BothBarrels", { n: w.both }), false, w.ammo.value < 2 ? "disabled" : "") : ""}${casilla("sorpresa", t("Surprise"))}${casilla("tumbado", t("TargetProne"), !!b1?.statuses?.has("prone"))}${casilla("cegado", t("TargetBlind"), !!b1?.statuses?.has("blinded"))}${a.items?.some?.(i => i.type === "edge" && i.system.key === "deadlyAim") && lejos0 ? casilla("mortal", t("AimToDamage")) : ""}</div>`;
  const calcula = v => {
    const i = a.items?.get?.(v.estilo) ?? null, u = i ? usa(i, "attack", w.wtype) : null, k = u ? claveDe(i, u) : skB, lejos = lejos0 || !!u?.lejos, o = OPTIONS[v.opcion ?? "none"] ?? {}, loc = LOCS[v.loc ?? "none"], q = { ...base(a, k), mods: [] }, dano = { p: 0, f: 0, partes: [] }, D = R.dados(i ? a.system.kfTotal[i.system.skill] : 0);
    const mas = (l, p, f = 0, ajeno = false) => { if (p || f) q.mods.push({ l, p, f, ajeno }); }, ds = (l, p, f = 0) => { if (p || f) { dano.p += p; dano.f += f; dano.partes.push({ l, p, f }); } }; let sumaDif = 0, nota = [], rival = { p: 0, f: 0 }, gratis = 0;
    if (i) {
      const N = x => Math.max(0, Number(v[`${x}-${i.id}`]) || 0), s = op(i, "split").find(y => vale({ ...y, a: undefined }, "", w.wtype));
      if (s) { const us = s.a.split(","), at = us.includes("attack") ? Math.min(D, N("rAtk")) : 0, ri = Math.min(D - at, N("rRiv")), ac = Math.min(D - at - ri, N("rAcc")), dm = us.includes("damage") ? (us.includes("attack") ? D - at : Math.min(D, N("rDmg"))) : 0; mas(i.name, 3 * at); rival.p -= 3 * ri; gratis = ac; if (dm) ds(i.name, 3 * dm); if (us.includes("defense") && D - at > 0) nota.push(t("LeftForDefense", { n: D - at })); }
      for (const y of op(i, "add")) if (vale(y, "attack", w.wtype)) mas(i.name, a.system.kfTotal[i.system.skill]);
      for (const y of op(i, "fix")) { if (vale(y, "attack", w.wtype)) mas(i.name, y.p ?? 0, y.f ?? 0); if (vale(y, "damage")) ds(i.name, y.p ?? 0, y.f ?? 0); if (vale(y, "dif")) sumaDif += y.f; if (o.w && vale(y, o.w)) mas(i.name, y.p ?? 0, y.f ?? 0); }
      for (const y of op(i, "rival")) { rival.p += y.p ?? 0; rival.f += y.f ?? 0; } const el = op(i, "elige")[0]; if (el && v[`elige-${i.id}`] !== "" && v[`elige-${i.id}`] !== undefined) ds(tx(el.v[v[`elige-${i.id}`]][0]), el.v[v[`elige-${i.id}`]][1]);
      if (op(i, "agujas").length) { const n = Math.max(1, Math.min(D, N("agujas"))); if (n > 1) { rival.f -= 2 * n; ds(t("Needles", { n }), 3 * (n - 1)); } }
    }
    if (w.master) mas(t("Masterwork"), 3 * w.master, 0, true); if (v.apunta) v.mortal ? ds(t("Aiming"), 3 * v.apunta) : mas(t("Aiming"), 3 * v.apunta);
    if (o.w || o.grapple) for (const m of modificadores(a, [o.w, o.grapple ? "grapple" : "", v.opcion === "knockdown" ? "trip" : "", v.opcion === "tackle" ? "pin" : ""].filter(Boolean), arma)) if (m.on) mas(m.l, m.p, m.f, true);
    if (esc0.ataque) mas(t("Scale"), 3 * esc0.ataque); if (a.statuses?.has("blinded")) sumaDif += 12; if (improvisa) sumaDif += 5;
    const f = alc ? v.franja ?? fr0 ?? "long" : null; if (w.falloff && f) { const j = { point: 0, short: 0, medium: 1, long: 2 }[f], rec = w.key === "scattergun"; ds(t("Falloff"), -3 * (rec ? 2 : 1) * j); mas(t("Spread"), 3 * (rec ? { point: 2, short: 1, medium: -1, long: -2 }[f] : j), 0, true); }
    const sinCob = i && op(i, "sinCobertura").length, cob = sinCob ? 0 : COVERS[v.cob ?? "none"];
    const extra = sumaDif + 3 * (cob + SIGHT[v.vis ?? "clear"] + (o.dif ?? 0) + loc[0]) + (v.cegado ? -12 : 0) + (v.tumbado ? (lejos && ["medium", "long"].includes(f) ? 6 : -6) : 0), baseDif = f ? 10 + RANGES[f] : u?.lejos ? 15 : w.dif || 5;
    if (o.dmg) ds(t(`Option.${v.opcion}`), 3 * o.dmg); if (loc[1]) ds(t(`Loc.${v.loc}`), 0, loc[1]); if (v.ambos) ds(t("BothBarrels", { n: w.both }), 3 * w.both);
    const dif = Math.max(3, baseDif + extra); if (gratis) nota.push(t("FreeActions", { n: gratis }));
    return { p: q.p, partes: q.partes, mods: q.mods, dif, difL: t(`Dif.${difDe(dif)}`), nota: nota.join(" "), datos: { arma: arma.id, armaN: arma.name, wtype: w.wtype, lejos, contra: lejos ? "ranged" : o.grapple ? "grapple" : contraDe(w), estilo: i?.id ?? "", opcion: v.opcion ?? "none", loc: v.loc ?? "none", franja: f, baseDif, extra, dano, rival, sorpresa: !!v.sorpresa, ambos: !!v.ambos, k } };
  };
  const pinta = f => { const e = f.querySelector("[name=estilo]")?.value; f.querySelectorAll("[data-estilo]").forEach(x => { x.hidden = x.dataset.estilo !== e; }); };
  const tags = ["attack", lejos0 ? "attack:ranged" : "attack:close", ...marcas(skB)];
  return tirar(a, {
    k: skB, tags, titulo: t("AttackWith", { n: arma.name }), sub: obj.map(b => b.name).join(", "), tipo: "ataque", arma, panel: { html, calcula, pinta, sinDif: true }, mods: pre.mods, datos: { blancos: obj.map(({ uuid, token, name }) => ({ uuid, token, name })) },
    antes: async s => { await prepara(s, a); if (municion && lee("trackAmmo") && arma.update) await arma.update({ "system.ammo.value": Math.max(0, w.ammo.value - (["fullAuto", "sweepRanged"].includes(s.datos.opcion) && w.ammo.use === 1 ? w.ammo.value : s.datos.ambos ? 2 : w.ammo.use)) }); }
  }, { rapido });
}
/** Dificultad de cada blanco: fija si no tiene rango, su defensa de este asalto o la del arma. */
export async function prepara(s, a) {
  const d = s.datos; if (!d.blancos.length) d.blancos = [{ uuid: "", token: "", name: t("TargetUnknown") }];
  for (const b of d.blancos) {
    const x = actorDe(b); b.dif ??= Math.max(3, d.baseDif + d.extra); b.de ??= t(`Dif.${difDe(b.dif)}`);
    if (!b.def && x?.type === "bastard") { const v = d.contra === "ranged" ? x.system.dodge : x.system.block, sc = R.escala(a.system.scale ?? 1, x.system.scale).ataque ? 0 : 3 * Math.max(0, (a.system.scale ?? 1) - x.system.scale), fijo = lee("staticDefense") === "higher" ? Math.max(v, d.baseDif) : v; b.dif = Math.max(3, fijo + sc + d.extra); b.de = d.contra === "ranged" ? t("DodgeValue") : t("BlockValue"); }
    else if (!b.def && x?.type === "hero" && !d.sorpresa) { const g = x.getFlag(ID, "defensa"); if (g && g.c === game.combat?.id && g.r === game.combat?.round && g[d.contra === "ranged" ? "ranged" : "close"]) { b.def = g[d.contra === "ranged" ? "ranged" : "close"]; b.dif = Math.max(3, b.def.v + d.extra); b.de = b.def.l; } }
  }
  juzga(s);
}
function juzga(s) { for (const b of s.datos.blancos) { b.rp = s.total - b.dif; b.da = b.rp >= 0; } s.dif = s.datos.blancos[0].dif; s.rp = s.total - s.dif; s.exito = s.datos.blancos.some(b => b.da); }
EXTRAS.ataqueCambia = async s => juzga(s);
EXTRAS.ataque = (s, a) => {
  const d = s.datos, est = a?.items?.get?.(d.estilo), nodmg = op(est, "nodmg")[0], o = OPTIONS[d.opcion] ?? {}, filas = d.blancos.map((b, i) => {
    const x = actorDe(b), bs = [];
    if (!b.def && x?.type === "hero" && !d.sorpresa && !b.dano) bs.push({ do: "defender", i, icon: "fa-shield-halved", l: t("Defend"), for: "target" }); if (!b.def && x?.type === "vehicle" && !b.dano) bs.push({ do: "defenderVehiculo", i, icon: "fa-shield-halved", l: t("VehicleDodge"), for: "target" });
    if (b.da && !b.dano) { if (nodmg) bs.push({ do: "efecto", i, icon: "fa-hand-fist", l: t("ApplyEffect"), for: "author" }); else if (o.sin && !b.nota) bs.push({ do: "maniobra", i, icon: "fa-check", l: t("ApplyManeuver"), for: "author" }); if (!nodmg && !(o.sin && d.opcion !== "disarm") && !a?.items?.get?.(d.arma)?.system.nodmg) bs.push({ do: "danar", i, icon: "fa-burst", l: t("RollDamage"), for: "author", cls: "fw-fuerte" }); }
    return { n: b.name, dif: b.dif, de: b.de, da: b.da, no: !b.da, rp: b.rp, l: b.da ? t("HitBy", { n: b.rp }) : t("MissBy", { n: -b.rp }), nota: b.nota ?? "", botones: bs.map(boton) };
  });
  return { sinExito: true, filas, lineas: [est ? `${t("Style")}: ${esc(est.name)}` : "", d.opcion !== "none" ? t(`Option.${d.opcion}`) : "", d.loc !== "none" ? t(`Loc.${d.loc}`) : ""].filter(Boolean) };
};

/* ------------------------------------------------ Defensa ------------------------------------------------ */
/** Tira la defensa de un héroe (página 143). `d` describe el ataque: contra, rival, wtype. */
export async function tiraDefensa(x, d, { rapido = false, alguna = false } = {}) {
  const lejos = d.contra === "ranged", armas = x.items.filter(i => i.type === "weapon" && i.system.equipped && !esDistancia(i.system)), est = estilosPara(x, "defense", null, d.contra).filter(i => i.system.ops.some(o => ["use", "add", "split", "fix"].includes(o.o) && vale(o, "defense", null, d.contra))), modos = {};
  if (lejos || alguna) modos.dodge = t("DodgeAction"); if (!lejos || alguna) { if (armas.length) modos.melee = t("ParryAction", { n: armas[0].name }); modos.brawling = t("BrawlAction"); }
  for (const i of est) modos[i.id] = i.name; const activo = est.find(i => i.system.active)?.id ?? Object.keys(modos)[0];
  const html = `${campo(t("DefendWith"), lista("modo", modos, activo), "fw-ancho")}${est.map(i => { const s = op(i, "split").find(o => vale(o, "defense", null, d.contra)), n = R.dados(x.system.kfTotal[i.system.skill]); return `<div data-estilo="${i.id}" hidden><p class="fw-chico">${esc(i.resumen ?? "")}</p>${s ? campo(t("SplitDefense", { n }), numero(`rDef-${i.id}`, n, { min: 0, max: n })) : ""}</div>`; }).join("")}`;
  const calcula = v => {
    const modo = v.modo ?? activo, i = x.items.get(modo), mods = [], u = i ? usa(i, "defense", null, d.contra) : null, natural = lejos ? "dodge" : armas.length ? "melee" : "brawling"; let k = i ? (u ? claveDe(i, u) : natural) : modo, b = base(x, k);
    if (k === "brawling" && !b.entrenada) b = base(x, "reflexes"); if (k === "brawling" && d.wtype && d.wtype !== "unarmed" && !lejos) mods.push({ l: t("ArmedAttacker"), p: 0, f: -5 }); if (k === "melee" && d.wtype === "unarmed") mods.push({ l: t("UnarmedAttacker"), p: 0, f: 5 });
    if (i) { for (const o of op(i, "add")) if (vale(o, "defense", null, d.contra)) mods.push({ l: i.name, p: x.system.kfTotal[i.system.skill], f: 0 }); for (const o of op(i, "fix")) if (vale(o, "defense")) mods.push({ l: i.name, p: o.p ?? 0, f: o.f ?? 0 }); const s = op(i, "split").find(o => vale(o, "defense")); if (s) mods.push({ l: i.name, p: 3 * Math.min(R.dados(x.system.kfTotal[i.system.skill]), Number(v[`rDef-${i.id}`] ?? 99)), f: 0 }); }
    if (d.rival?.p || d.rival?.f) mods.push({ l: t("RivalStyle"), p: d.rival.p, f: d.rival.f }); if (d.escala) mods.push({ l: t("Scale"), p: 3 * d.escala, f: 0 });
    for (const w of armas.slice(0, 2)) for (const m of modificadores(x, ["defense", lejos ? "defense:ranged" : "defense:close", d.opcion === "disarm" ? "defense:disarm" : ""], w).filter(m => m.l.startsWith(w.name))) if (m.on) mods.push(m);
    return { p: b.p, partes: b.partes, mods, dif: null, datos: { modo, k, estilo: i?.id ?? "", nombre: i ? i.name : modos[modo] } };
  };
  return tirar(x, { k: lejos ? "dodge" : "melee", tags: ["defense", lejos ? "defense:ranged" : "defense:close", "attr:reflexes", "attr:reflexes:def"], titulo: t("Defense"), sub: d.de ?? "", tipo: "defensa", panel: { html, calcula, sinDif: true, pinta: f => { const e = f.querySelector("[name=modo]")?.value; f.querySelectorAll("[data-estilo]").forEach(q => { q.hidden = q.dataset.estilo !== e; }); } }, datos: { contra: d.contra } }, { rapido });
}
EXTRAS.defensa = s => ({ sinExito: true, lineas: [esc(s.datos.nombre ?? ""), t("DefenseText")] });
/** La defensa vale contra todos los ataques de ese tipo hasta que acabe el asalto. */
export async function anotaDefensa(x, s) { if (!game.combat?.started) return; const g = x.getFlag(ID, "defensa"), v = g?.c === game.combat.id && g?.r === game.combat.round ? g : { c: game.combat.id, r: game.combat.round }; await x.setFlag(ID, "defensa", { ...v, [s.datos.contra === "ranged" ? "ranged" : "close"]: { v: s.total, l: s.datos.nombre, e: s.datos.estilo } }); }
export async function defiendete(x) { const v = await pregunta({ titulo: t("Defense"), contenido: campo(t("AgainstWhat"), lista("c", { ranged: t("RangedAttacks"), melee: t("MeleeAttacks"), unarmed: t("UnarmedAttacks") }, "ranged")) }); if (!v) return null; const m = await tiraDefensa(x, { contra: v.c, wtype: v.c === "unarmed" ? "unarmed" : "sword" }); if (m) await anotaDefensa(x, m.getFlag(ID, "s")); return m; }

/* ------------------------------------------------ Daño ------------------------------------------------ */
export async function tiraDano(s, i, { rapido = false } = {}) {
  const a = deUuid(s.a), d = s.datos, b = d.blancos[i], arma = a.items?.get?.(d.arma) ?? PUNO, w = arma.system, est = a.items?.get?.(d.estilo), x = actorDe(b), o = OPTIONS[d.opcion] ?? {}, bs = op(est, "base")[0], fu = a.type === "bastard" ? base(a, "strength") : { p: a.system.attrs?.strength ?? 0, partes: [{ l: t("Attr.strength"), p: a.system.attrs?.strength ?? 0 }] };
  let p, partes, prop = w.damage; if (bs) { p = a.system.kfTotal[est.system.skill]; partes = [{ l: t(`Skill.${est.system.skill}`), p }]; prop = 0; } else if (w.muscle) { p = fu.p; partes = fu.partes; } else { p = 0; partes = []; }
  if (op(est, "corazon").length) { p = a.system.kungfu + a.system.kfTotal.gateways; partes = [{ l: t("Attr.kungfu"), p: a.system.kungfu }, { l: t("Skill.gateways"), p: a.system.kfTotal.gateways }]; prop = 0; }
  if (w.wtype === "explosive" && !prop) return void ui.notifications.warn(t("ExplosiveNoDamage")); const extraRP = op(est, "corazon").length || op(est, "rpDano").length ? b.rp : lee("bonusDamage") ? Math.ceil(b.rp / 5) : 0, es = R.escala(a.system.scale ?? 1, x?.system.scale ?? 1), tags = ["damage"], mods = [...d.dano.partes.map(m => ({ l: m.l, p: m.p, f: m.f, ajeno: false })), ...(prop ? [{ l: arma.name, p: prop, f: 0, ajeno: true }] : []), ...(es.dano ? [{ l: t("Scale"), p: 3 * es.dano, f: 0 }] : [])];
  const guil = w.mods?.some(m => m.w === "guillotina") && b.rp >= 8, todosMods = modificadores(a, ["salvaje", "dosveces"], arma), salv = todosMods.filter(() => w.mods?.some(m => m.w === "salvaje")).length ? 1 : 0;
  if (guil) mods.push({ l: t("Guillotine"), p: 2 * (p + prop), f: 0, ajeno: true });
  return tirar(a, {
    tags, p, partes, mods: [...mods.map(m => ({ ...m, on: true })), ...(extraRP > 0 ? [{ l: t("ResultBonus"), p: 0, f: extraRP, on: true }] : [])], titulo: t("DamageOf", { n: d.armaN || est?.name || "" }), sub: b.name, tipo: "dano", libre: true, sinPena: true, arma: { name: arma.name, system: { mods: (w.mods ?? []).filter(m => m.w === "damage") } }, dif: null,
    panel: { sinDif: true, html: salv ? casilla("relleno", t("FilledHammers"), true) : "", calcula: v => ({ p, partes, dif: null, datos: { salvajes: v.relleno ? 1 : 0, dosVeces: w.mods?.some(m => m.w === "dosveces") } }) },
    datos: { blanco: b.uuid ? { uuid: b.uuid, token: b.token, name: b.name } : null, estilo: d.estilo, mitad: !!o.mitad, atacante: a.uuid, rpAtaque: b.rp, contra: d.contra, guil, loc: d.loc, clase: op(est, "corazon").length ? "corazon" : op(est, "robo").length ? "robo" : op(est, "drena").length ? "drena" : op(est, "paraliza").length ? "paraliza" : "herida" },
    antes: async q => { if (o.mitad) q.datos.nota = t("HalfDamage"); await resisteFijo(q); }
  }, { rapido });
}
/** Los blancos sin rango resisten con su número fijo. */
async function resisteFijo(s) { const x = actorDe(s.datos.blanco); if (x?.type !== "bastard") return; const e = R.escala(x.system.scale, deUuid(s.datos.atacante)?.system.scale ?? 1); s.datos.soak = { v: s.datos.clase === "herida" ? x.system.soak + 6 * e.dano : base(x, s.datos.clase === "drena" ? "toughness" : "willpower").p, l: t("SoakValue") }; cierraDano(s); }
export function cierraDano(s) {
  const d = s.datos, x = actorDe(d.blanco); if (!d.soak) return; let v = Math.max(0, s.total - (d.gastado ?? 0)); if (d.mitadDef) v = Math.floor(v / d.mitadDef); d.rp = v - d.soak.v;
  let g = x?.type === "vehicle" ? 0 : R.nivelDano(d.rp); if (d.mitad && g) g = { 1: 0, 2: 1, 4: 1, 5: 2, 6: 2 }[g] ?? g; if (d.deslizado) g = R.baja(g, d.deslizado); d.golpe = g; if (x?.type === "vehicle") d.marca = R.nivelVehiculo(d.rp);
}
EXTRAS.danoCambia = async s => cierraDano(s);
EXTRAS.dano = s => {
  const d = s.datos, x = actorDe(d.blanco), b = [], l = []; if (d.nota) l.push(d.nota);
  if (d.soak) { l.push(t("SoakLine", { v: d.soak.v, l: d.soak.l })); if (d.gastado) l.push(t("SpiritBurned", { n: d.gastado }));
    if (d.clase === "herida") l.push(x?.type === "vehicle" ? `<strong class="fw-golpe">${d.marca ? t(`VDamage.${d.marca}`) : t("NoDamage")}</strong>` : `<strong class="fw-golpe">${d.golpe ? t(`Wound.${WOUNDS[d.golpe === 2 ? 2 : d.golpe]}`) : t("NoDamage")}</strong>`);
    else l.push(`<strong class="fw-golpe">${esc(d.resumen ?? resumeEspecial(s))}</strong>`); }
  if (!d.hecho) {
    if (!d.blanco) b.push({ do: "danoA", icon: "fa-crosshairs", l: t("ApplyToTargets"), for: "todos" });
    else if (!d.soak) b.push({ do: "resistir", icon: "fa-shield", l: { herida: t("ResistToughness"), drena: t("ResistToughness") }[d.clase] ?? t("ResistWillpower"), for: "target", cls: "fw-fuerte" });
    else {
      if (x?.type === "hero" && d.clase === "herida" && d.golpe > 0) b.push({ do: "quemar", icon: "fa-fire-flame-curved", l: t("BurnSpirit"), tip: t("BurnSpiritTip"), for: "target" });
      if (x?.type === "hero" && d.golpe > 0 && d.contra !== "ranged" && !d.deslizado && x.items.some(i => i.type === "style" && i.system.active && op(i, "desliza").length)) b.push({ do: "deslizar", icon: "fa-water", l: t("SlideBack"), for: "target" });
      if (x?.type === "bastard" && d.golpe >= 2) { b.push({ do: "aplicar", g: 4, icon: "fa-person-falling", l: t("Wound.incapacitated"), for: "author" }); b.push({ do: "aplicar", g: 6, icon: "fa-skull", l: t("Wound.killed"), for: "author", cls: "fw-fuerte" }); }
      else if (d.clase !== "herida" ? d.rp > 0 || d.clase !== "paraliza" : d.golpe > 0 || d.marca) b.push({ do: "aplicar", icon: "fa-check", l: t("ApplyResult"), for: "target", cls: "fw-fuerte" });
    }
  } else if (d.antes) b.push({ do: "deshacer", icon: "fa-rotate-left", l: t("Undo"), for: "target", cls: "fw-suave" });
  if (d.hecho) l.push(`<em>${d.deshecho ? t("Undone") : t("Applied")}</em>`);
  return { sinExito: true, lineas: l, botones: b };
};
function resumeEspecial(s) {
  const d = s.datos, x = actorDe(d.blanco), rp = d.rp; if (d.clase === "drena") return rp > 0 ? t("DrainText", { n: rp }) : t("NoDamage"); if (d.clase === "robo") return t(rp > 0 ? "StealText" : "StealHalf", { n: Math.min(x?.system.spirit?.value ?? 0, rp > 0 ? s.total : Math.floor(s.total / 2)) });
  if (d.clase === "paraliza") return rp >= 0 ? t("ParalyzeText", { n: Math.floor(rp / 5) }) : t("NoEffect"); return tx(R.fila(CORAZON, rp) ?? CORAZON[0][1]);
}

/* ------------------------------------------------ Heridas ------------------------------------------------ */
const foto = a => { const s = a.system; return { wound: s.wound, stuns: s.stuns, stunRounds: s.stunRounds, mortalRounds: s.mortalRounds, stable: s.stable, st: [...(a.statuses ?? [])], ...(a.type === "hero" ? { sp: s.spirit.value, spc: s.spirit.corrupt } : {}) }; };
export const marca = async (a, id, active = true) => { if (!!a.statuses?.has(id) !== active) await a.toggleStatusEffect(id, { active, ...(["dead", "unconscious"].includes(id) && active ? { overlay: id === "dead" } : {}) }); };
/** Estados que acompañan a cada nivel. */
export async function ponNivel(a, nivel) { const s = { "system.wound": nivel }; if (nivel === 5) Object.assign(s, { "system.mortalRounds": 0, "system.stable": false }); await a.update(s); await marca(a, "dead", nivel === 6); await marca(a, "mortal", nivel === 5); if (nivel >= 4) await marca(a, "unconscious", nivel < 6); else await marca(a, "unconscious", false); }
/** Aplica un golpe a un actor. Devuelve las líneas para el chat y la foto previa para deshacer. */
export async function herir(a, golpe) {
  const antes = foto(a), l = [], s = a.system, unr = a.type === "bastard"; if (!golpe) return { antes, l: [t("NoDamage")] };
  if (golpe === 1) {
    const n = s.stuns + 1, lim = Math.max(1, R.dados(a.type === "hero" ? s.attrs.toughness : base(a, "toughness").p)); await a.update({ "system.stuns": n, "system.stunRounds": 2 }); await marca(a, "stunned"); l.push(t("StunText", { n, m: lim }));
    if (n >= lim) { const m = await nD6(2); await marca(a, "unconscious"); l.push(t("StunOut", { n: m })); } return { antes, l };
  }
  const nivel = unr ? (golpe === 6 ? 6 : 4) : R.acumula(s.wound, golpe); await ponNivel(a, nivel); await marca(a, "prone"); l.push(t(`WoundText.${WOUNDS[nivel]}`, { n: nivel === 4 ? await nD6(10) : 0 })); if (nivel < 4 && enTurno(a)) await a.update({ "system.done": 99 }); return { antes, l };
}
const enTurno = a => !!game.combat?.started && a.type === "hero";
export async function restaura(a, f) { if (f.v) return a.update({ "system.veryLight": f.v.veryLight, "system.marks": f.v.marks, "system.state": f.v.state }); await a.update({ "system.wound": f.wound, "system.stuns": f.stuns, "system.stunRounds": f.stunRounds, "system.mortalRounds": f.mortalRounds, "system.stable": f.stable, ...(f.sp !== undefined ? { "system.spirit.value": f.sp, "system.spirit.corrupt": f.spc } : {}) }); for (const id of ["stunned", "unconscious", "prone", "mortal", "dead", "paralyzed", "burning"]) await marca(a, id, f.st.includes(id)); }
/** Aplica el resultado de una tarjeta de daño. Lo hace el dueño del blanco o el director. */
async function aplicaDano(s, g) {
  const d = s.datos, x = actorDe(d.blanco); if (!x || d.hecho) return s; let l = [];
  if (x.type === "vehicle") { const { danaVehiculo } = await import("./viaje.mjs"); d.antes = { v: { veryLight: x.system.veryLight, marks: { ...x.system.marks }, state: x.system.state } }; l = await danaVehiculo(x, d.marca); d.hecho = true; d.nota = l.join(" "); return s; }
  if (d.clase === "herida") { const r = await herir(x, g ?? d.golpe); d.antes = r.antes; l = r.l; }
  else {
    d.antes = foto(x); const e = x.system.spirit; if (d.clase === "drena" && e) await x.update({ "system.spirit.value": Math.max(0, e.value - Math.max(0, d.rp)) });
    if (d.clase === "robo" && e) { const q = Math.min(e.value, d.rp > 0 ? s.total : Math.floor(s.total / 2)), sobra = d.rp > 0 ? s.total - q : 0; await x.update({ "system.spirit.value": e.value - q }); await roba(deUuid(d.atacante), q); if (sobra > 0) l.push(t("StealRest", { n: sobra })); }
    if (d.clase === "paraliza" && d.rp >= 0) await marca(x, "paralyzed"); d.resumen = resumeEspecial(s);
  }
  d.hecho = true; d.nota = l.join(" "); return s;
}
/** Espíritu robado: lo que pase del máximo corrompe tanto permanente como sobre (página 66). */
async function roba(a, n) { if (!a) return; const e = a.system.spirit, total = e.value + n, exceso = Math.max(0, total - e.max); const u = { "system.spirit.value": total, "system.spirit.corrupt": Math.min(total, e.corrupt + Math.min(n, exceso)), "system.spirit.corruptPerm": Math.min(e.max, e.corruptPerm + exceso) }; return a.isOwner ? a.update(u) : null; }
GM.dano = async ({ id, g }, user) => { const m = game.messages.get(id), s = m && estado(m); if (!s || s.tipo !== "dano" || s.datos.hecho) return null; const x = actorDe(s.datos.blanco); if (!manda(user, x) && !(x?.type === "bastard" && manda(user, deUuid(s.a)))) return null; await aplicaDano(s, [4, 6].includes(g) && x.type === "bastard" ? g : undefined); await guarda(m, s); if (x.type === "hero" && x.system.wound >= 4) await ofreceConsecuencia(x); return true; };

/** Lo que pasa tras una defensa, según el estilo del defensor. */
async function trasDefensa(x, est, s, i, total) {
  if (!est) return ""; const b = s.datos.blancos[i], margen = b.dif - s.total, a = deUuid(s.a), l = [];
  if (!b.da) {
    if (op(est, "castiga").length && a) { await daTemporal(a, { l: t("PenaltyFrom", { n: x.name }), w: "attack", f: -margen }); l.push(t("PenaltyNext", { n: margen })); }
    for (const o of op(est, "tras")) { await daTemporal(x, { l: est.name, w: "attack", p: o.p }); l.push(t("BonusNext", { n: R.bono(o.p) })); }
    for (const o of op(est, "trasDef")) l.push(`${t(`Effect.${o.fx}`)}: ${tx(R.fila(o.tabla, margen) ?? o.tabla[0][1])}`); for (const o of op(est, "counter")) l.push(t(o.aliado ? "CounterAlly" : o.suya ? "CounterOwn" : "Counter"));
    if (x.items.some(q => q.type === "edge" && q.system.key === "intimidatingDefense")) l.push(t("IntimidatingDefense"));
  } else if (est.system.key === "flowingMountain") { l.push(t("FlowingHit")); }
  if (!b.da && est.system.key === "flowingMountain") l.push(t("FlowingHalf", { n: ["master", "legend"].includes(x.system.rank) ? "1/4" : "1/2" }));
  return l.join(" ");
}

export const HACER = {
  async defender(d, m, e) {
    const s = estado(m), b = s.datos.blancos[d.i], x = actorDe(b); if (!x || b.def) return; const a = deUuid(s.a), auto = x.items.find(i => i.system.active && op(i, "auto").length), limite = { initiate: 1, master: 2, legend: 4 }[x.system.rank] ?? 0; let def;
    if (auto && limite && (x.getFlag(ID, "divinos")?.r === game.combat?.round ? x.getFlag(ID, "divinos").n : 0) < limite && await pregunta({ titulo: auto.name, contenido: `<p>${t("AutoDefense", { n: limite })}</p>`, botones: [{ action: "si", label: t("DefendAuto"), default: true }, { action: "no", label: t("RollInstead") }] }).then(v => v?.boton === "si")) {
      const g = x.getFlag(ID, "divinos"); await x.setFlag(ID, "divinos", { r: game.combat?.round, n: (g?.r === game.combat?.round ? g.n : 0) + 1 }); b.def = { v: s.total + 1, l: auto.name }; b.dif = s.total + 1; b.de = auto.name; juzga(s); return guarda(m, s);
    }
    const dm = await tiraDefensa(x, { contra: s.datos.contra, wtype: s.datos.wtype, rival: s.datos.rival, opcion: s.datos.opcion, de: a?.name, escala: R.escala(x.system.scale, a?.system.scale ?? 1).defensa }, { rapido: e?.shiftKey }); if (!dm) return; const ds = dm.getFlag(ID, "s"); await anotaDefensa(x, ds);
    def = { v: ds.total, l: ds.datos.nombre }; b.def = def; b.dif = Math.max(3, def.v + s.datos.extra); b.de = def.l; juzga(s); b.nota = await trasDefensa(x, x.items.get(ds.datos.estilo), s, d.i, def.v); return guarda(m, s);
  },
  async defenderVehiculo(d, m, e) { const { esquivaVehiculo } = await import("./viaje.mjs"), s = estado(m), b = s.datos.blancos[d.i], r = await esquivaVehiculo(actorDe(b), e); if (!r) return; b.def = { v: r.total, l: t("VehicleDodge") }; b.dif = Math.max(3, r.total + s.datos.extra); b.de = b.def.l; juzga(s); return guarda(m, s); },
  async danar(d, m, e) { const s = estado(m), b = s.datos.blancos[d.i]; if (b.dano) return; const r = await tiraDano(s, d.i, { rapido: e?.shiftKey }); if (!r) return; b.dano = true; const a = deUuid(s.a); if (s.asp && s.datos.blancos.some(q => q.da) && !s.devuelto && a.isOwner) { s.devuelto = true; await a.update({ "system.spirit.value": a.system.spirit.value + 1 }); } return guarda(m, s); },
  /** Estilos que no hacen daño: imponen un estado con su duración. */
  async efecto(d, m) {
    const s = estado(m), a = deUuid(s.a), b = s.datos.blancos[d.i], est = a.items.get(s.datos.estilo), o = op(est, "nodmg")[0], act = op(est, "act").find(q => q.vs), x = actorDe(b); if (b.dano) return; b.dano = true;
    if (act) { b.nota = t("NowOpposed", { n: est.name }); await guarda(m, s); const { usarEstilo } = await import("./kungfu.mjs"); return usarEstilo(est, { blanco: x }); }
    b.nota = [t(`Effect.${o.fx}`), o.tabla ? tx(R.fila(o.tabla, b.rp)) : tx(o.n)].filter(Boolean).join(": "); if (x) await ponEstado(x, o.fx, s.a); return guarda(m, s);
  },
  async maniobra(d, m) { const s = estado(m), b = s.datos.blancos[d.i], x = actorDe(b), k = s.datos.opcion; if (b.dano) return; if (b.nota) return; if (k !== "disarm") b.dano = true; b.nota = t(`ManeuverText.${k}`); if (x) { if (k === "knockdown") await ponEstado(x, "prone", s.a); if (k === "entangle") await ponEstado(x, "held", s.a); if (["knockdown", "push"].includes(k)) await daTemporal(x, { l: t(`Option.${k}`), w: "attr:reflexes", p: -6 }); } return guarda(m, s); },
  async resistir(d, m, e) {
    const s = estado(m), q = s.datos, x = actorDe(q.blanco); if (q.soak || !x) return; if (x.type === "vehicle") { const p = x.system.toughness + x.system.armor + 6 * R.escala(x.system.scale, deUuid(q.atacante)?.system.scale ?? 1).dano, r = await tirar(x, { p, partes: [{ l: t("Attr.toughness"), p }], tags: ["soakv"], titulo: t("ResistToughness"), sub: x.name, tipo: "resistir", libre: true, sinPena: true, espiritu: false }, { rapido: true }); q.soak = { v: r.getFlag(ID, "s").total, l: t("Attr.toughness") }; cierraDano(s); return guarda(m, s); }
    const r = await tiraAguante(x, q, { rapido: e?.shiftKey }); if (!r) return; const z = r.getFlag(ID, "s"); q.soak = { v: z.total, l: z.datos.l }; cierraDano(s); return guarda(m, s);
  },
  async quemar(d, m) {
    const s = estado(m), q = s.datos, x = actorDe(q.blanco), e = x.system.spirit; if (q.hecho || e.value < 1) return ui.notifications.warn(t("NoSpirit", { n: x.name })); const pasos = [1, 4, 9, 13, 16].filter(n => n <= q.rp).reverse(), sug = Math.min(e.value, q.rp - (pasos[0] ?? 1) + 1);
    const v = await pregunta({ titulo: t("BurnSpirit"), contenido: `<p>${t("BurnText", { n: e.value, rp: q.rp })}</p><ul class="fw-puntos">${pasos.map(n => `<li>${t("BurnStep", { n: q.rp - n + 1, w: q.rp - (q.rp - n + 1) < 1 ? t("NoDamage") : t(`Wound.${WOUNDS[R.nivelDano(n - 1)]}`) })}</li>`).join("")}</ul>${campo(t("SpiritToBurn"), numero("n", sug, { min: 0, max: e.value }))}` });
    const n = Math.max(0, Math.min(e.value, v?.n ?? 0)); if (!n || !(await paga(x, n, { dano: true }))) return; q.gastado = (q.gastado ?? 0) + n; cierraDano(s); return guarda(m, s);
  },
  async deslizar(d, m) { const s = estado(m), v = await pregunta({ titulo: t("SlideBack"), contenido: campo(t("Meters"), lista("n", { 1: "5 m", 2: "10 m" }, 2)) }); if (!v) return; s.datos.deslizado = Number(v.n); cierraDano(s); return guarda(m, s); },
  async aplicar(d, m) { const s = estado(m), x = actorDe(s.datos.blanco); if (s.datos.hecho) return; if (!x?.isOwner || game.users.activeGM) return delegar("dano", { id: m.id, g: d.g }); await aplicaDano(s, d.g); await guarda(m, s); if (x.type === "hero" && x.system.wound >= 4 && x.system.wound < 7) await ofreceConsecuencia(x); },
  async deshacer(d, m) { const s = estado(m), x = actorDe(s.datos.blanco); if (!s.datos.antes) return; await restaura(x, s.datos.antes); s.datos.antes = null; s.datos.deshecho = true; return guarda(m, s); },
  async danoA(d, m) { const l = blancos(); if (!l.length) return ui.notifications.warn(t("SelectTargets")); const s0 = estado(m); for (const b of l) { const s = foundry.utils.deepClone(s0); s.datos.blanco = { uuid: b.uuid, token: b.token, name: b.name }; s.sub = b.name; await resisteFijo(s); const { pintaTarjeta } = await import("./tirada.mjs"); await publica(deUuid(s.a), await pintaTarjeta(s), { s }); } s0.datos.hecho = true; return guarda(m, s0); },
  /** Una herida grave se cambia por una Consecuencia: herido dos veces y un aspecto temporal (página 153). */
  async consecuencia(d) { const a = deUuid(d.uuid); if (a.system.wound < 4) return; const v = await pregunta({ titulo: t("Consequence"), contenido: `<p>${t("ConsequenceText")}</p>${campo(t("Aspect"), `<input type="text" name="x" placeholder="${t("ConsequenceHint")}">`)}` }); if (!v?.x) return; await a.update({ "system.aspects": [...a.toObject().system.aspects, { text: v.x, kind: "consequence" }] }); await ponNivel(a, 3); return aviso(a, t("Consequence"), [t("ConsequenceDone", { n: a.name, x: esc(v.x) })]); }
};
const ofreceConsecuencia = a => aviso(a, t(`Wound.${WOUNDS[a.system.wound]}`), [t("ConsequenceOffer")], { tono: "mal", botones: [{ do: "consecuencia", uuid: a.uuid, icon: "fa-crutch", l: t("TakeConsequence"), for: "gm" }] });
/** Pone un estado a otro, por medio del director si hace falta. */
export const ponEstado = (x, id, de) => (x.isOwner ? (id === "stunned" ? herir(x, 1) : marca(x, id)) : delegar("estado", { uuid: x.uuid, id, de }));
GM.estado = async ({ uuid, id, de }, user) => { const x = deUuid(uuid), a = deUuid(de); if (!x || !["prone", "held", "blinded", "sealed", "mute", "numb", "raging", "feverish", "dizzy", "burning", "stunned", "paralyzed"].includes(id) || !manda(user, a)) return null; await (id === "stunned" ? herir(x, 1) : marca(x, id)); return true; };

/** Dureza contra el daño, con armadura y estilos; o Voluntad, si el estilo lo pide. */
export function tiraAguante(x, q = {}, { rapido = false } = {}) {
  const volu = ["robo", "paraliza", "corazon"].includes(q.clase), bronce = x.items.filter(i => i.type === "style" && i.system.active && i.system.ops.some(o => /\bsoak\b/.test(o.a ?? "") && !["stance"].includes(o.o) && vale(o, "soak", null, q.contra)));
  if (volu) return tirar(x, { k: "willpower", titulo: t("ResistWillpower"), sub: x.name, tipo: "resistir", libre: true, sinPena: true, datos: { l: nomSkill("willpower") } }, { rapido });
  const calcula = () => { const u = bronce.find(i => usa(i, "soak", null, q.contra)), b = u ? { p: x.system.kfTotal[u.system.skill], partes: [{ l: u.name, p: x.system.kfTotal[u.system.skill] }] } : { p: x.system.attrs.toughness, partes: [{ l: t("Attr.toughness"), p: x.system.attrs.toughness }] }, mods = x.system.armor ? [{ l: t("Armor"), p: x.system.armor, f: 0, ajeno: true }] : []; for (const i of bronce) for (const o of op(i, "add")) if (vale(o, "soak")) mods.push({ l: i.name, p: x.system.kfTotal[i.system.skill], f: 0 }); const e = R.escala(x.system.scale, deUuid(q.atacante)?.system.scale ?? 1).dano; if (e) mods.push({ l: t("Scale"), p: 6 * e, f: 0 }); return { ...b, mods, dif: null, datos: { l: u ? u.name : t("Attr.toughness") } }; };
  return tirar(x, { k: "toughness", tags: ["soak"], titulo: t("ResistToughness"), sub: x.name, tipo: "resistir", libre: true, sinPena: true, panel: { calcula, sinDif: true } }, { rapido });
}
EXTRAS.resistir = () => ({ sinExito: true });

/** Daño del entorno (página 153) o de choque: una tarjeta de daño sin atacante. */
export async function peligro(l, nombre, p, clase = "") {
  for (const x of l) { const s = { a: x.uuid, titulo: nombre, sub: x.name, k: "", tipo: "dano", tags: ["damage"], n: R.dados(p), f: R.resto(p), extras: 0, dif: null, difL: "", partes: [{ l: nombre, p }], mods: [], nota: "", asp: "", gasto: 9, mala: 0, cerrada: true, datos: { blanco: { uuid: x.uuid, token: fichaDe(x)?.document?.uuid ?? "", name: x.name }, clase: "herida", contra: "ranged", entorno: clase } }; const r = await (await import("./utiles.mjs")).tira(R.formula(s.n, 0, s.f)), n0 = s.n > 1 ? 1 : 0, c = d => d.results.map(z => z.result); s.normales = n0 ? c(r.dice[0]) : []; s.salvaje = c(r.dice[n0]); s.salvajes = []; await resuelve(s, null); await resisteFijo(s); const { pintaTarjeta } = await import("./tirada.mjs"); await publica(x, await pintaTarjeta(s), { s }, { rolls: [r] }); }
}

/* ------------------------------------------------ Curación ------------------------------------------------ */
export async function curaNatural(a, { bonus = 0 } = {}) {
  const w = a.system.wound; if (w < 2 || w > 5) return void ui.notifications.info(t("NothingToHeal", { n: a.name })); const v = bonus ? { extra: "0" } : await pregunta({ titulo: t("NaturalHealing"), contenido: `<p>${t("NaturalText", { n: R.REPOSO[w] })}</p>${campo(t("Activity"), lista("extra", { 0: t("Resting"), "-3": t("Working"), 3: t("TakingEasy") }, 0))}` }); if (!v) return;
  return tirar(a, { k: "toughness", tags: ["heal"], titulo: t("NaturalHealing"), sub: t(`Wound.${WOUNDS[w]}`), tipo: "curar", libre: true, sinPena: true, mods: [...(Number(v.extra) ? [{ l: t("Activity"), p: Number(v.extra), f: 0, on: true }] : []), ...(bonus ? [{ l: t("ResultPointsShort"), p: 0, f: bonus, on: true }] : [])], sinDialogo: true, antes: async s => { const n = R.sana(w, s.total); s.datos.de = w; s.datos.a = n; await ponNivel(a, n); } });
}
EXTRAS.curar = s => ({ sinExito: true, lineas: [`<strong class="fw-golpe">${s.datos.a === s.datos.de ? t("NoChange") : `${t(`Wound.${WOUNDS[s.datos.de]}`)} → ${t(`Wound.${WOUNDS[s.datos.a]}`)}`}</strong>`] });
export async function curaMedica(medico, paciente) {
  if (!paciente) return void ui.notifications.warn(t("SelectPatient")); const w = paciente.system.wound; if (w < 2 && !paciente.system.stuns) return void ui.notifications.info(t("NothingToHeal", { n: paciente.name })); const dif = R.MEDICA[w] ?? 5;
  return tirar(medico, { k: "medicine", titulo: t("MedicalHealing"), sub: `${paciente.name}: ${t(`Wound.${WOUNDS[Math.max(w, paciente.system.stuns ? 1 : 0)]}`)}`, dif, tipo: "medicina", datos: { p: paciente.uuid, de: w } });
}
EXTRAS.medicina = s => { const n = R.cura(s.datos.de, s.rp ?? -1), cambia = n !== s.datos.de || (s.datos.de < 2 && s.exito); return { lineas: s.datos.hecho ? [`<em>${t("Applied")}</em>`] : [cambia ? `<strong class="fw-golpe">${t(`Wound.${WOUNDS[s.datos.de]}`)} → ${t(`Wound.${WOUNDS[n]}`)}</strong>` : t("NoChange"), t("OncePerDay")], botones: cambia && !s.datos.hecho ? [{ do: "medicina", icon: "fa-kit-medical", l: t("ApplyResult"), for: "author", cls: "fw-fuerte" }] : [] }; };
HACER.medicina = async (d, m) => { const s = estado(m); if (s.datos.hecho) return; const x = deUuid(s.datos.p); await (x.isOwner ? aplicaCura(x, s) : delegar("curar", { id: m.id })); s.datos.hecho = true; return guarda(m, s); };
async function aplicaCura(x, s) { await ponNivel(x, R.cura(s.datos.de, s.rp)); if (s.exito) { await x.update({ "system.stuns": 0, "system.stunRounds": 0 }); await marca(x, "stunned", false); } }
GM.curar = async ({ id }, user) => { const m = game.messages.get(id), s = m && estado(m); if (s?.tipo !== "medicina" || s.datos.hecho || !manda(user, deUuid(s.a))) return null; await aplicaCura(deUuid(s.datos.p), s); return true; };
/** Un minuto de descanso borra los aturdimientos (página 152). */
export async function descansa(a) { await a.update({ "system.stuns": 0, "system.stunRounds": 0, ...(a.type === "hero" ? { "system.fatigue": 0 } : {}) }); await marca(a, "stunned", false); if (a.system.wound < 4) await marca(a, "unconscious", false); }
/** Munición: llena el arma desde la reserva. */
export async function recarga(arma) { const { value, max, spare } = arma.system.ammo, n = Math.min(max - value, lee("trackSpare") ? spare : max); if (n <= 0) return void ui.notifications.info(t(value >= max ? "FullAmmo" : "NoSpare", { n: arma.name })); await arma.update({ "system.ammo.value": value + n, ...(lee("trackSpare") ? { "system.ammo.spare": spare - n } : {}) }); const a = arma.actor; if (a && game.combat?.started && !a.items.some(i => i.type === "edge" && i.system.key === "lightningReload")) await a.update({ "system.done": (a.system.done ?? 0) + arma.system.ammo.load }); return arma; }
export { mio };
