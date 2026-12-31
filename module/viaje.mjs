/** Movimiento, caídas y vehículos (páginas 137 a 141, 150 y 151). */
import { COLLISION, ID, SPEEDS, t, TERRAINS } from "./config.mjs";
import * as R from "./reglas.mjs";
import { ATTR_OF } from "./config.mjs";
import { base, estado, EXTRAS, guarda, tirar } from "./tirada.mjs";
import { herir, peligro } from "./pelea.mjs";
import { aviso, campo, deUuid, fichaDe, lista, numero, pregunta } from "./utiles.mjs";

const nombres = (l, p) => Object.fromEntries(l.map(k => [k, t(`${p}.${k}`)]));
const form = extra => `<div class="fw-linea">${campo(t("TerrainLabel"), lista("ter", nombres(TERRAINS, "Dif"), "easy"))}${campo(t("SpeedLabel"), lista("vel", nombres(Object.keys(SPEEDS), "Speed"), "high"))}${campo(t("Maneuver"), numero("man", 0, { min: 0, max: 30 }))}</div>${extra ?? ""}<p class="fw-chico" data-mov></p>`;
/** Mover a un personaje: solo se tira si el terreno o la velocidad lo piden. */
export async function mover(a) {
  const k0 = "running", mv = a.system.move, modos = { running: 1, swimming: .5, climbing: a.type === "hero" && a.system.adds.climbing ? 1 : .5 };
  const v = await pregunta({ titulo: t("Movement"), contenido: form(campo(t("MoveMode"), lista("modo", { running: t("Skill.running"), swimming: t("Skill.swimming"), climbing: t("Skill.climbing") }, k0))), ok: t("Move"), icono: "fa-solid fa-person-running" }); if (!v) return;
  const m = R.movimiento(v.ter, v.vel), metros = Math.ceil(mv * modos[v.modo]) * SPEEDS[v.vel], dif = R.NIVEL_MOV[m.nivel] + m.extra + v.man; if (!m.tira && !v.man) return aviso(a, t("Movement"), [t("MoveFree", { n: Math.ceil(metros) })]);
  return tirar(a, { k: v.modo, titulo: t("Movement"), sub: `${t(`Speed.${v.vel}`)}, ${Math.ceil(metros)} m`, dif, tipo: "mover", libre: !m.accion, datos: { vel: v.vel, metros } });
}
EXTRAS.mover = s => { if (s.exito) return { lineas: [t("MoveFree", { n: Math.ceil(s.datos.metros) })] }; const f = R.falloMov(-s.rp), choca = ["minor", "crash", "major"].includes(f), p = 3 * (COLLISION[s.datos.veh ? "vehicle" : "hero"][s.datos.vel] + (f === "minor" ? -3 : f === "major" ? (s.datos.veh ? 4 : 2) : 0)); return { lineas: [`<strong class="fw-golpe">${t(`Fail.${f}`)}</strong>`, t(`${s.datos.veh ? "VFailText" : "FailText"}.${f}`)], botones: choca && p > 0 && !s.datos.hecho ? [{ do: "choque", p, icon: "fa-burst", l: t("CollisionDamage", { n: R.cod(p) }), for: "owner", cls: "fw-fuerte" }] : [] }; };
export const HACER = { async choque(d, m) { const s = estado(m); if (s.datos.hecho) return; s.datos.hecho = true; await peligro([deUuid(s.a)], t("Collision"), d.p); return guarda(m, s); } };
export async function caer(a) {
  const est = a.items?.find?.(i => i.type === "style" && i.system.key === "leaves"), v = await pregunta({ titulo: t("Fall"), contenido: campo(t("Meters"), numero("m", 10, { min: 1 })) + (est ? `<p class="fw-chico">${est.name}: ${t("LeavesAuto")}</p>` : "") }); if (!v) return; let p = 3 * R.caida(v.m), l = "";
  if (est && p) { const r = await tirar(a, { k: "lightness", titulo: est.name, sub: `${v.m} m`, dif: 10, tipo: "prueba" }); if (r) { const s = r.getFlag(ID, "s"); if (s.rp >= 1) p = 3 * R.caidaConHojas(v.m, s.rp); l = est.name; } }
  if (!p) return aviso(a, t("Fall"), [t("FallNothing")]); return peligro([a], `${t("Fall")}: ${v.m} m${l ? ` (${l})` : ""}`, p);
}
/* ---- Vehículos ---- */
export const piloto = v => { const l = v.system.crew.map(c => ({ ...c, a: deUuid(c.uuid) })).filter(c => c.a); return (l.find(c => c.post === "pilot") ?? l[0])?.a ?? null; };
const conPiloto = v => { const p = piloto(v); if (!p) ui.notifications.warn(t("NoPilot", { n: v.name })); return p; };
const falta = v => { const n = v.system.crew.length; return Math.max(0, Math.max(v.system.crewMin, v.system.scale - 2) - n); };
export async function conducir(v) {
  const p = conPiloto(v); if (!p) return; const r = await pregunta({ titulo: t("Drive", { n: v.name }), contenido: form(`<label class="fw-check"><input type="checkbox" name="em"><span>${t("Ram")}</span></label>`), ok: t("Move"), icono: "fa-solid fa-gauge" }); if (!r) return;
  const m = R.movimiento(r.ter, r.vel), metros = v.system.move * SPEEDS[r.vel], dif = R.NIVEL_MOV[m.nivel] + m.extra + r.man + (r.em ? 10 : 0); await v.update({ "system.speed": r.vel }); if (!m.tira && !r.man && !r.em) return aviso(v, t("Movement"), [t("MoveFree", { n: metros })]);
  return tirar(p, { k: v.system.skill, titulo: t("Drive", { n: v.name }), sub: `${t(`Speed.${r.vel}`)}, ${metros} m${r.em ? `, ${t("Ram")}` : ""}`, dif, tipo: "mover", libre: !m.accion, mods: [...(v.system.maneuverNow ? [{ l: t("Maneuverability"), p: v.system.maneuverNow, f: 0, on: true }] : []), ...(r.em ? [{ l: t("Ram"), p: -3, f: 0, on: true }] : [])], datos: { vel: r.vel, metros, veh: v.uuid } });
}
export async function esquivaVehiculo(v, e) { const p = conPiloto(v); if (!p) return null; const b = base(p, v.system.skill), m = await tirar(p, { k: v.system.skill, titulo: t("VehicleDodge"), sub: v.name, tipo: "defensa", datos: { nombre: v.name, contra: "ranged" }, mods: v.system.maneuverNow ? [{ l: t("Maneuverability"), p: v.system.maneuverNow, f: 0, on: true }] : [], p: b.p }, { rapido: e?.shiftKey }); return m?.getFlag(ID, "s") ?? null; }
/** Daño a un vehículo (página 151). */
export async function danaVehiculo(v, m) {
  if (!m) return [t("NoDamage")]; const s = v.system, u = {}, l = [t(`VDamageText.${m}`)]; if (m === "veryLight") u["system.veryLight"] = 2; if (m === "light") u["system.marks.light"] = s.marks.light + 1; if (m === "heavy") u["system.marks.heavy"] = s.marks.heavy + 1; if (m === "severe") u["system.state"] = "out"; if (m === "destroyed") u["system.state"] = "destroyed"; await v.update(u);
  const parte = { light: 1 / 4, heavy: 1 / 2, severe: 3 / 4, destroyed: 1 }[m]; if (parte) l.push(t("PassengersSuffer", { n: { [1 / 4]: "1/4", [1 / 2]: "1/2", [3 / 4]: "3/4", 1: t("AllDamage") }[parte] })); return l;
}
export async function armaVehiculo(v, arma) { const { atacar } = await import("./pelea.mjs"), l = v.system.crew.map(c => ({ ...c, a: deUuid(c.uuid) })).filter(c => c.a?.isOwner), p = (l.find(c => c.post === "gunner") ?? l[0])?.a; if (!p) return ui.notifications.warn(t("NoPilot", { n: v.name })); const o = arma; return atacar(p, o); }
export async function reparar(v) { return v.update({ "system.marks": { light: 0, heavy: 0 }, "system.veryLight": 0, "system.state": "ok" }); }
export { ATTR_OF, falta, fichaDe, herir };
