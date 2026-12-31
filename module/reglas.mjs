/** Reglas de D6Plus sin depender de Foundry: códigos de dados, tiradas, heridas, Espíritu y tablas. Todo código se guarda en puntos: 1D = 3. */
import { ATTRS, ATTR_OF, KF, RANKS, SKILLS } from "./config.mjs";

export const D = (d, p = 0) => d * 3 + p;
/** «3D+2», «+1D», «2» o un número de puntos → puntos. */
export function parse(v) {
  if (typeof v === "number") return Math.trunc(v) || 0;
  const s = String(v ?? "").replace(/\s|−/g, x => (x === "−" ? "-" : "")).toUpperCase(), m = s.match(/^([+-]?)(\d+)D(?:([+-])(\d+))?$/);
  if (m) return (m[1] === "-" ? -1 : 1) * (Number(m[2]) * 3 + (m[3] === "-" ? -1 : 1) * Number(m[4] ?? 0));
  return /^[+-]?\d+$/.test(s) ? Number(s) : 0;
}
export const dados = p => Math.floor(Math.max(0, p) / 3);
export const resto = p => Math.max(0, p) % 3;
export const cod = p => (p <= 0 ? "0D" : p < 3 ? `+${p}` : `${dados(p)}D${resto(p) ? `+${resto(p)}` : ""}`);
export const signo = n => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : "0");
/** Código con signo, para bonificaciones: +1D+2, −1D. */
export const bono = p => { const a = Math.abs(p), s = p < 0 ? "−" : "+"; return a < 3 ? `${s}${a}` : `${s}${Math.floor(a / 3)}D${a % 3 ? `${s}${a % 3}` : ""}`; };

/** Fórmula de Foundry: dados normales, uno Salvaje que repite con 6 y los Salvajes extra. */
export function formula(n, extra, fijo) {
  const p = []; if (n > 1) p.push(`${n - 1}d6`); if (n > 0) p.push("1d6x6"); if (extra > 0) p.push(`${extra}d6x6`);
  if (!p.length) return String(fijo); return p.join(" + ") + (fijo ? ` ${fijo < 0 ? "-" : "+"} ${Math.abs(fijo)}` : "");
}
/**
 * Lee una tirada. `normales`, `salvaje` y `extras` son listas de caras; las repeticiones del 6 van detrás de las `nExtras` primeras.
 * modo: «cancel» quita el dado más alto con un 1 en el Salvaje (página 127, opción 1); «complicate» lo deja y avisa.
 */
export function lectura({ normales = [], salvaje = [], extras = [], nExtras = extras.length, fijo = 0, modo = "cancel", mala = 0 }) {
  const todo = [...normales, ...salvaje, ...extras], critico = salvaje[0] === 6, pifia = salvaje[0] === 1;
  let quitado = 0; if (pifia && (modo === "cancel" || mala > 0)) quitado = Math.max(0, ...normales, ...extras);
  const total = todo.reduce((a, b) => a + b, 0) - quitado + fijo;
  return { total, critico, pifia, quitado, joss: joss([...normales, salvaje[0], ...extras.slice(0, nExtras)].filter(Boolean), mala) };
}
/** Joss (página 128): dobles altos, buena suerte; bajos, mala. El 3 es neutro (página 51) salvo con Juguete de la Fortuna. */
export function joss(caras, mala = 0) {
  const n = {}; for (const c of caras) n[c] = (n[c] ?? 0) + 1;
  const l = Object.keys(n).map(Number).filter(c => n[c] > 1), tope = mala ? mala + 2 : 2;
  return { buena: l.filter(c => c > Math.max(3, tope)), mala: l.filter(c => c <= tope), neutra: l.filter(c => c > tope && c <= 3) };
}
/** Calidad del éxito (página 136). */
export const calidad = rp => (rp < 0 ? "fail" : rp === 0 ? "minimal" : rp < 5 ? "solid" : rp < 9 ? "good" : rp < 13 ? "superior" : rp < 17 ? "spectacular" : "incredible");
/** Fila de una tabla por Puntos de Resultado: [[mínimo, valor], …]. */
export const fila = (tabla, rp) => [...tabla].reverse().find(([m]) => rp >= m)?.[1];

/** Nivel que impone un golpe (página 151): 0 nada, 1 aturdido, 2 herido, 4 incapacitado, 5 herido de muerte, 6 muerto. */
export const nivelDano = rp => (rp < 1 ? 0 : rp < 4 ? 1 : rp < 9 ? 2 : rp < 13 ? 4 : rp < 16 ? 5 : 6);
/** Suma una herida a las que ya hay (página 152). El aturdimiento se cuenta aparte. */
export function acumula(actual, golpe) {
  if (golpe <= 1) return actual; if (golpe === 6 || actual === 6) return 6;
  if (golpe === 2) return actual < 2 ? 2 : actual === 2 ? 3 : actual === 3 ? 4 : 5;
  if (golpe === 4) return actual < 4 ? 4 : actual === 4 ? 5 : 6;
  return actual < 5 ? 5 : 6;
}
/** Baja el golpe un número de niveles (postura del Estanque Helado). */
export const baja = (g, n) => { const e = [0, 1, 2, 4, 5, 6]; return e[Math.max(0, e.indexOf(g) - n)]; };
export const nivelVehiculo = rp => (rp < 1 ? null : rp < 4 ? "veryLight" : rp < 9 ? "light" : rp < 13 ? "heavy" : rp < 16 ? "severe" : "destroyed");
/** Curación natural (página 154): devuelve el nivel nuevo. */
export function sana(nivel, tirada) {
  if (nivel < 2 || nivel > 5) return nivel; const r = tirada <= 4 ? -1 : tirada <= 6 ? 0 : 1; if (!r) return nivel;
  return r > 0 ? { 2: 0, 3: 2, 4: 3, 5: 4 }[nivel] : nivel + 1;
}
export const REPOSO = { 2: 1, 3: 3, 4: 7, 5: 14 };
/** Curación médica (página 155): dificultad por nivel y resultado. */
export const MEDICA = { 0: 5, 1: 5, 2: 10, 3: 10, 4: 15, 5: 20 };
export const cura = (nivel, margen) => (margen >= 0 ? ({ 2: 0, 3: 2, 4: 3, 5: 4 }[nivel] ?? 0) : margen < -10 && nivel >= 2 ? Math.min(6, nivel + 1) : nivel);

/** Espíritu permanente al crear el personaje (página 24): solo dados enteros. */
export const espiritu = (at, kf, mult) => (dados(kf) + Math.min(dados(at.reflexes), dados(at.wits)) + Math.min(dados(at.strength), dados(at.toughness)) + Math.min(dados(at.presence), dados(at.knack))) * mult;
export const mult = (rango, recto) => RANKS[rango].mult + (recto ? 1 : 0);
/** Dados totales para el ascenso de rango (páginas 162 y 235). */
export const dadosTotales = (at, kf, adds) => Math.floor((ATTRS.reduce((s, k) => s + at[k], 0) + kf + Object.values(adds).reduce((a, b) => a + b, 0)) / 3);

/** Coste en experiencia de un punto más (página 234). */
export const costeHabilidad = (total, ajuste = 0) => Math.max(1, dados(total) + ajuste);
export const costeEspecialidad = (total, ajuste = 0) => Math.max(1, Math.ceil(dados(total) / 2) + ajuste);
export const costeAtributo = total => dados(total) * 10;

/** Franja de alcance (páginas 142 y 144). alcances: [corto, medio, largo]. */
export const franja = (m, [c, md, l]) => (m <= 3 ? "point" : m <= c ? "short" : m <= md ? "medium" : m <= l ? "long" : null);
/** Escala (página 119). */
export const escala = (yo, otro) => { const d = otro - yo; return { ataque: Math.max(0, d), defensa: Math.max(0, d), dano: Math.max(0, -d) }; };
/** Fallo de movimiento (páginas 139 y 141). */
export const falloMov = por => (por <= 3 ? "slip1" : por <= 6 ? "slip2" : por <= 10 ? "fall" : por <= 15 ? "minor" : por <= 20 ? "crash" : "major");
/** Terreno y velocidad (páginas 137-140): nivel de dificultad resultante, si hay que tirar y si gasta acción. */
export function movimiento(terreno, velocidad) {
  const T = ["veryEasy", "easy", "moderate", "difficult", "veryDifficult", "heroic"], i = T.indexOf(terreno), duro = i >= 3;
  const sube = { cautious: duro ? -1 : 0, cruise: 0, high: duro ? 1 : 0, allOut: duro ? 2 : 1 }[velocidad], n = i + sube;
  return { nivel: T[Math.min(5, n)], extra: Math.max(0, n - 5) * 10, tira: duro || velocidad === "high" || velocidad === "allOut", accion: !(velocidad === "cautious" && !duro) };
}
export const NIVEL_MOV = { veryEasy: 5, easy: 10, moderate: 15, difficult: 20, veryDifficult: 25, heroic: 31 };
/** Reducción de daño por caída con Hojas del Bosque de la Montaña (página 72). */
export const CAIDA = [[3, 2], [7, 3], [13, 4], [19, 5], [31, 7], [51, 9]];
export const caida = m => fila(CAIDA, m) ?? 0;
export const flota = rp => (rp < 1 ? 0 : rp < 4 ? 2 : rp < 9 ? 3 : rp < 13 ? 4 : rp < 16 ? 5 : 6 + Math.floor((rp - 16) / 5));
export const caidaConHojas = (m, rp) => { const e = [0, ...CAIDA.map(x => x[1])]; return e[Math.max(0, e.indexOf(caida(m)) - flota(rp))]; };
/** Defensas fijas de animales y personajes sin rango (página 156). */
export const fija = p => p;
export const pausaMultiple = (acciones, gratis = 0) => -Math.max(0, acciones - 1 - gratis);
/** Precio de una obra maestra (página 98): el triple por cada dado. */
export const obraMaestra = (precio, d) => (d > 0 ? precio * 3 * d : precio);
export const todas = Object.keys(ATTR_OF);
export { ATTRS, KF, SKILLS };
