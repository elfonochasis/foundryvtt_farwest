/** Creación de héroes paso a paso (páginas 16 a 27 y 47 a 55). */
import { ATTRS, ATTR_OF, ID, KF, nomAttr, nomSkill, RANK_KEYS, RANKS, RUTA, SKILLS, t, tx, VIRTUES } from "./config.mjs";
import * as R from "./reglas.mjs";
import * as G from "./contenido/gente.mjs";
import { copias, porTipo } from "./packs.mjs";
import { aviso, confirma, nD6 } from "./utiles.mjs";
const { HandlebarsApplicationMixin, ApplicationV2 } = foundry.applications.api;

const TODAS = Object.values(SKILLS).flat(), suma = o => Object.values(o).reduce((a, b) => a + Number(b || 0), 0), INGENIOS_DE = r => RANKS[r].gadgets;
export const nuevo = () => ({ rank: "initiate", bg: "", bgAttr: "", bgSk: {}, oc: "", ocSk: {}, attrs: Object.fromEntries(ATTRS.map(k => [k, 9])), kungfu: 9, kf: { external: 0, gateways: 0, internal: 0, lightness: 0 }, sk: {}, specs: [], edges: {}, notes: {}, clan: "", styles: [], gadgets: [], asp: { bg: "", oc: "", hi: "", lo: "", r0: "", r1: "", r2: "" }, neg: "", virtue: "courage", name: "", dollars: 0, extra: 0, tpl: "" });
export const origen = k => G.ORIGENES.find(o => o[0] === k), oficio = k => G.OFICIOS.find(o => o[0] === k), clan = k => G.CLANES.find(o => o[0] === k);
/** Claves elegibles: Supervivencia lleva su especialidad detrás de dos puntos. */
export function delOrigen(k) { const o = origen(k); if (!o) return { attrs: [], sk: [] }; return { attrs: o[2][0] === "*" ? [...ATTRS, "kungfu"] : o[2], sk: (o[3][0] === "*" ? TODAS : o[3]).flatMap(q => (q === "survival" && o[3][0] !== "*" ? (k === "mirror" ? ["survival:wilderness", "survival:urban"] : o[5] ? [`survival:${o[5]}`] : [q]) : [q])) }; }
const SUB = { beggar: "urban", farmer: "wilderness", woodsman: "wilderness", wrangler: "wilderness" };
export function delOficio(k) { const o = oficio(k); if (!o) return []; if (k === "idleRich") return ["scholar:1", "scholar:2", "scholar:3"]; return o[2].map(q => (q === "survival" && SUB[k] ? `survival:${SUB[k]}` : q)); }
export const nombreClave = k => { const [a, b] = k.split(":"); return b ? `${nomSkill(a)}: ${/\d/.test(b) ? t("InterestN", { n: b }) : t(`Sub.${b}`)}` : nomSkill(k); };
/** Dados de ventajas y defectos: lo que dan los defectos y lo que cuestan las ventajas. */
export function balance(s) { let mas = 0, menos = 0; for (const [k, n] of Object.entries(s.edges)) { if (G.DEFECTOS.some(d => d[0] === k)) mas += n; else menos += n; } return { mas, menos }; }
/** Lo que hay, lo gastado y lo que falla. Todo en puntos. */
export function cuentas(s) {
  const r = RANKS[s.rank], b = balance(s), extra = Math.min(s.extra, Math.floor(b.mas / 4)), at = { ...s.attrs, kungfu: s.kungfu };
  const totalAt = 3 * (r.attrs + extra) + (s.tpl ? 1 : 0), gastoAt = suma(at), totalSk = 3 * (r.skills + b.mas - b.menos - 4 * extra), espec = s.specs.reduce((x, e) => x + e.adds, 0), gastoSk = suma(s.sk) + 3 * Math.ceil(espec / 9);
  const fin = { ...at }; if (s.bgAttr && !s.tpl) fin[s.bgAttr]++; return { r, b, extra, totalAt, gastoAt, totalSk, gastoSk, espec, especTotal: 9 * Math.ceil(espec / 9), kfTotal: fin.kungfu, kfGasto: suma(s.kf), fin, formas: r.forms };
}
export function fallos(s) {
  const c = cuentas(s), f = [], mal = (p, k, d) => f.push([p, k, d]);
  if (!s.bg) mal("origen", "PickBackground"); else { if (!s.bgAttr && !s.tpl) mal("origen", "PickAttrBonus"); if (suma(s.bgSk) !== 2) mal("origen", "PipsLeft", { n: 2 - suma(s.bgSk) }); }
  if (!s.oc) mal("oficio", "PickOccupation"); else { if (suma(s.ocSk) !== 3) mal("oficio", "PipsLeft", { n: 3 - suma(s.ocSk) }); if (s.oc === "military" && s.ocSk.driving && s.ocSk.riding) mal("oficio", "MilitaryOne"); }
  if (!s.tpl && c.gastoAt !== c.totalAt) mal("atributos", c.gastoAt > c.totalAt ? "TooManyAttr" : "AttrLeft", { n: R.cod(Math.abs(c.totalAt - c.gastoAt)) }); if (Object.values({ ...s.attrs, kungfu: s.kungfu }).some(v => v > 3 * c.r.amax + (s.tpl ? 1 : 0))) mal("atributos", "AttrMax", { n: c.r.amax });
  if (c.kfGasto !== c.kfTotal) mal("atributos", "KungFuLeft", { n: R.cod(Math.abs(c.kfTotal - c.kfGasto)) });
  if (c.gastoSk !== c.totalSk) mal("habilidades", c.gastoSk > c.totalSk ? "TooManySkill" : "SkillLeft", { n: R.cod(Math.abs(c.totalSk - c.gastoSk)) }); if (Object.values(s.sk).some(v => v > 3 * c.r.smax)) mal("habilidades", "SkillMax", { n: c.r.smax });
  if (s.clan !== "twinEagle" && s.styles.length < c.formas) mal("kungfu", "StylesLeft", { n: c.formas - s.styles.length }); for (const k of ["bg", "oc", "hi", "lo", ...["r0", "r1", "r2"].slice(0, c.r.aspects)]) if (!s.asp[k].trim()) { mal("aspectos", "AspectsLeft"); break; } if (!s.neg.trim()) mal("aspectos", "NegativeLeft"); if (!s.name.trim()) mal("nombre", "NameLeft"); return f;
}
/** Datos del actor a partir del estado, sin tocar Foundry. */
export function resultado(s) {
  const c = cuentas(s), adds = {}, specs = s.specs.map(e => ({ ...e, solo: false })), pon = o => { for (const [k, n] of Object.entries(o)) { if (!n) continue; const [a, b] = k.split(":"); if (b) specs.push({ skill: a, name: /\d/.test(b) ? s.notes[`scholar${b}`] || t("InterestN", { n: b }) : t(`Sub.${b}`), adds: n, solo: false }); else adds[k] = (adds[k] ?? 0) + n; } }; pon(s.sk); pon(s.bgSk); pon(s.ocSk);
  const attrs = Object.fromEntries(ATTRS.map(k => [k, c.fin[k]])), justo = Object.entries(s.edges).some(([k]) => k === "righteous"), base = R.espiritu(attrs, c.fin.kungfu, R.mult(s.rank, justo)), rasgos = ["r0", "r1", "r2"].slice(0, c.r.aspects);
  return { rank: s.rank, attrs, kungfu: c.fin.kungfu, kf: s.kf, adds, specs, righteous: justo, clan: s.clan, created: true, spirit: { base, value: base }, money: { talons: 0, dollars: s.dollars, bits: 0 }, aspects: [["bg", "background"], ["oc", "occupation"], ["hi", "trait"], ["lo", "trait"], ...rasgos.map(k => [k, "trait"])].map(([k, kind]) => ({ text: s.asp[k].trim(), kind })).concat({ text: s.neg.trim(), kind: "negative" }).filter(a => a.text), virtues: s.virtue ? [s.virtue] : [] };
}

const abiertas = new Map();
/** Un solo asistente por héroe: pulsar otra vez trae al frente el que ya hay. */
export function crearHeroe(actor) { const v = abiertas.get(actor.uuid); if (v) return v.rendered ? v.bringToFront?.() : v; const n = new Creacion(actor); abiertas.set(actor.uuid, n); return n.render({ force: true }); }
export class Creacion extends HandlebarsApplicationMixin(ApplicationV2) {
  constructor(actor, o = {}) { super(o); this.actor = actor; this.s = foundry.utils.mergeObject(nuevo(), foundry.utils.deepClone(actor.getFlag(ID, "alta") ?? {})); if (!this.s.name && !/^(Actor|Héroe|Hero)\b/.test(actor.name)) this.s.name = actor.name; }
  static DEFAULT_OPTIONS = {
    id: "fw-creacion-{id}", classes: [ID, "fw-hoja", "fw-creacion"], position: { width: 900, height: 880 }, window: { title: "FW.CreateHero", icon: "fa-solid fa-hat-cowboy", resizable: true },
    actions: {
      elige(ev, el) { const { c, v } = el.dataset, s = this.s; s[c] = s[c] === v && c !== "rank" ? "" : v; if (c === "bg") { s.bgAttr = ""; s.bgSk = {}; } if (c === "oc") s.ocSk = {}; if (c === "clan") { s.styles = s.styles.filter(k => !G.CLANES.some(x => x[4] === k)); const st = clan(s.clan)?.[4]; if (st) s.styles.unshift(st); s.gadgets = []; } return this.pinta(); },
      suma(ev, el) { const { c, k } = el.dataset, n = Number(el.dataset.n) * (ev.shiftKey ? 3 : 1), s = this.s; if (c === "kungfu" || c === "extra") s[c] = Math.max(0, s[c] + n); else s[c][k] = Math.max(0, (s[c][k] ?? 0) + n); if (c === "edges") { const e = [...G.VENTAJAS, ...G.DEFECTOS].find(x => x[0] === k), [min, max] = e[2]; const v = s.edges[k]; s.edges[k] = n > 0 ? Math.min(max, Math.max(min, v)) : v < min ? 0 : v; if (!s.edges[k]) delete s.edges[k]; } return this.pinta(); },
      async azar(ev, el) { const c = el.dataset.c, a = await nD6(1), b = await nD6(1), s = this.s; if (c === "bg") { s.bg = G.TABLA_ORIGEN[a - 1][b - 1]; s.bgAttr = ""; s.bgSk = {}; } if (c === "oc") { s.oc = G.TABLA_OFICIO[a - 1][b - 1]; s.ocSk = {}; } if (c === "dollars") s.dollars = 10 * await nD6(4); if (c !== "dollars") ui.notifications.info(t("RolledDice", { a, b })); return this.pinta(); },
      estilo(ev, el) { const l = this.s.styles, k = el.dataset.v, i = l.indexOf(k); if (i >= 0) l.splice(i, 1); else if (l.length < cuentas(this.s).formas) l.push(k); else ui.notifications.warn(t("NoFormsLeft")); return this.pinta(); },
      ingenio(ev, el) { const l = this.s.gadgets, k = el.dataset.v, i = l.indexOf(k); if (i >= 0) l.splice(i, 1); else if (l.length < INGENIOS_DE(this.s.rank)) l.push(k); return this.pinta(); },
      especialidad(ev, el) { const i = el.dataset.i; if (i !== undefined) this.s.specs.splice(Number(i), 1); else this.s.specs.push({ skill: "gunplay", name: "", adds: 3 }); return this.pinta(); },
      plantilla(ev, el) { return this.plantilla(el.dataset.v); }, ir(ev, el) { this.element.querySelector(`[data-paso-de="${el.dataset.k}"]`)?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" }); }, terminar() { return this.terminar(); }
    }
  };
  static PARTS = { hoja: { template: `${RUTA}/templates/creacion.hbs`, scrollable: [""] } };
  /** Los desplegables abiertos siguen abiertos al volver a pintar. */
  abre = {};
  pinta() { return this.render(); }
  /** Plantilla impresa: atributos, kung fu y clan ya puestos; quedan las habilidades y los aspectos. */
  plantilla(k) {
    const p = G.PLANTILLAS.find(x => x[0] === k); if (!p) return; const n = nuevo(), [, , bg, oc, at, kf, styles] = p, bono = this.bonos; Object.assign(n, { tpl: k, rank: "initiate", bg, oc, clan: k, styles: [...styles], name: this.s.name, attrs: Object.fromEntries(ATTRS.map((q, i) => [q, at[i]])), kf: Object.fromEntries(KF.map((q, i) => [q, kf[i]])) });
    for (const e of styles) { const b = bono?.get(e); if (b) n.kf[b.skill] -= b.bonus; } n.kungfu = suma(n.kf); this.s = n; return this.pinta();
  }
  async _onRender(ctx, o) {
    await super._onRender(ctx, o); this.element.querySelectorAll("[data-campo]").forEach(i => i.addEventListener("change", () => { foundry.utils.setProperty(this.s, i.dataset.campo, i.type === "number" ? Number(i.value) || 0 : i.value); if (i.dataset.campo.startsWith("specs.")) this.s.specs = Object.values(this.s.specs); return this.pinta(); }));
    this.element.querySelectorAll("[data-abre]").forEach(d => d.addEventListener("toggle", () => { this.abre[d.dataset.abre] = d.open; }));
    const q = this.element.querySelector("[data-filtra]"); if (q && this.filtro) q.value = this.filtro; const filtra = () => { this.filtro = q.value; const v = q.value.toLowerCase(); this.element.querySelectorAll("[data-estilo-n]").forEach(b => { b.hidden = !b.dataset.estiloN.toLowerCase().includes(v); }); }; q?.addEventListener("input", filtra); if (this.filtro) filtra();
  }
  async close(o) { abiertas.delete(this.actor.uuid); if (this.actor.isOwner && !this.actor.system.created && game.actors?.has(this.actor.id)) await this.actor.setFlag(ID, "alta", this.s); return super.close(o); }
  async _prepareContext() {
    const s = this.s, c = cuentas(s), F = fallos(s), o = origen(s.bg), of = oficio(s.oc), dO = delOrigen(s.bg), estilos = await porTipo("style"), ing = await porTipo("device"); this.bonos = new Map(estilos.map(i => [i.system.key, i.system]));
    const paso = (c2, k, v, l, x = {}) => ({ c: c2, k, v, l, ...x }), rasgo = l => l.map(([k, n, [min, max], page, d]) => ({ k, l: tx(n), d: tx(d), page, n: s.edges[k] ?? 0, rango: min === max ? `${min}D` : `${min}D–${max}D`, on: !!s.edges[k], nota: s.notes[k] ?? "" })).sort((a, b) => a.l.localeCompare(b.l)), at = Object.entries({ ...s.attrs, kungfu: s.kungfu }), alto = Math.max(...ATTRS.map(k => c.fin[k])), bajo = Math.min(...ATTRS.map(k => c.fin[k]));
    const orden = ["origen", "oficio", "atributos", "habilidades", "rasgos", "kungfu", "aspectos", "nombre"], bonusKf = Object.fromEntries(KF.map(k => [k, s.styles.reduce((x, e) => x + (this.bonos.get(e)?.skill === k ? this.bonos.get(e).bonus : 0), 0)]));
    return {
      s, abre: this.abre, pasos: orden.map((k, i) => ({ k, n: i + 1, l: t(`Step.${k}`), mal: F.some(f => f[0] === k) })), F: Object.fromEntries(orden.map(k => [k, F.filter(f => f[0] === k).map(([, q, d]) => t(`Fix.${q}`, d ?? {}))])), quedan: F.length, listo: !F.length,
      plantillas: G.PLANTILLAS.map(p => ({ k: p[0], l: tx(p[1]), sub: tx(clan(p[0])[1]), on: s.tpl === p[0] })), rangos: RANK_KEYS.map(k => ({ k, l: t(`Rank.${k}`), d: t(`RankText.${k}`), on: s.rank === k, no: !!s.tpl })), origenes: G.ORIGENES.map(q => ({ k: q[0], l: tx(q[1]), on: q[0] === s.bg })), origen: o && { l: tx(o[1]), d: tx(o[4]), attrs: s.tpl ? null : dO.attrs.map(k => ({ k, l: nomAttr(k), on: s.bgAttr === k })), sk: dO.sk.map(k => paso("bgSk", k, s.bgSk[k] ? `+${s.bgSk[k]}` : "0", nombreClave(k), { on: !!s.bgSk[k] })) },
      oficios: G.OFICIOS.map(q => ({ k: q[0], l: tx(q[1]), on: q[0] === s.oc })).sort((a, b) => a.l.localeCompare(b.l)), oficio: of && { l: tx(of[1]), d: tx(of[3]), sk: delOficio(s.oc).map(k => paso("ocSk", k, s.ocSk[k] ? `+${s.ocSk[k]}` : "0", nombreClave(k), { on: !!s.ocSk[k], nota: /scholar:\d/.test(k) ? { c: `notes.scholar${k.at(-1)}`, v: s.notes[`scholar${k.at(-1)}`] ?? "" } : null })) },
      atributos: at.map(([k, v]) => ({ k, c: k === "kungfu" ? "kungfu" : "attrs", l: nomAttr(k), v: R.cod(v), fin: s.bgAttr === k && !s.tpl ? R.cod(v + 1) : "", d: t(`AttrText.${k}`) })), at: { t: R.cod(c.totalAt), g: R.cod(c.gastoAt), q: R.cod(Math.abs(c.totalAt - c.gastoAt)), pasa: c.gastoAt > c.totalAt }, kf: KF.map(k => ({ k, l: nomSkill(k), v: R.cod(s.kf[k]), fin: bonusKf[k] ? R.cod(s.kf[k] + bonusKf[k]) : "" })), kfq: { t: R.cod(c.kfTotal), q: R.cod(Math.abs(c.kfTotal - c.kfGasto)) },
      sk: { t: R.cod(c.totalSk), g: R.cod(c.gastoSk), q: R.cod(Math.abs(c.totalSk - c.gastoSk)), pasa: c.gastoSk > c.totalSk, max: c.r.smax }, grupos: Object.entries(SKILLS).map(([a, l]) => ({ l: nomAttr(a), v: R.cod(c.fin[a]), sk: l.map(k => ({ k, l: nomSkill(k), n: s.sk[k] ? R.bono(s.sk[k]) : "", total: R.cod(c.fin[a] + (s.sk[k] ?? 0) + (s.bgSk[k] ?? 0) + (s.ocSk[k] ?? 0)), on: !!(s.sk[k] || s.bgSk[k] || s.ocSk[k]) })) })), specs: s.specs.map((e, i) => ({ ...e, i, ops: Object.fromEntries(TODAS.map(k => [k, nomSkill(k)])) })), espec: { g: R.cod(c.espec), t: R.cod(c.especTotal) },
      ventajas: rasgo(G.VENTAJAS), defectos: rasgo(G.DEFECTOS), bal: { mas: c.b.mas, menos: c.b.menos, extra: c.extra, tope: Math.floor(c.b.mas / 4) }, clanes: G.CLANES.map(q => ({ k: q[0], l: tx(q[1]), on: q[0] === s.clan })), clan: s.clan ? { l: tx(clan(s.clan)[1]), d: tx(clan(s.clan)[7]), b: `+${clan(s.clan)[3]} ${clan(s.clan)[2].map(nomSkill).join(", ")}` } : null, ingenios: s.clan === "twinEagle" ? ing.map(i => ({ k: i.system.key, l: i.name, d: i.resumen, on: s.gadgets.includes(i.system.key) })) : null, ingeniosN: INGENIOS_DE(s.rank),
      estilos: estilos.filter(i => !i.system.clan || i.system.clan === s.clan).map(i => ({ k: i.system.key, l: i.name, d: i.resumen, sk: `${nomSkill(i.system.skill)} ${R.bono(i.system.bonus)}`, req: i.system.prereq, on: s.styles.includes(i.system.key) })), formas: { n: s.styles.length, t: c.formas }, espiritu: R.espiritu(Object.fromEntries(ATTRS.map(k => [k, c.fin[k]])), c.fin.kungfu, R.mult(s.rank, !!s.edges.righteous)), mult: R.mult(s.rank, !!s.edges.righteous),
      aspectos: [["bg", "AspBackground"], ["oc", "AspOccupation"], ["hi", "AspHigh"], ["lo", "AspLow"], ...["r0", "r1", "r2"].slice(0, c.r.aspects).map(k => [k, "AspRank"])].map(([k, l]) => ({ k, v: s.asp[k], l: t(l, { n: ATTRS.filter(q => c.fin[q] === (k === "hi" ? alto : bajo)).map(nomAttr).join(" / ") }) })), virtudes: Object.fromEntries(VIRTUES.map(k => [k, t(`Virtue.${k}`)])), virtudD: t(`VirtueText.${s.virtue || "courage"}`)
    };
  }
  /** Dos pulsaciones seguidas no crean dos veces. */
  async terminar() { if (this.acabando) return; this.acabando = true; try { return await this.acaba(); } finally { this.acabando = false; } }
  async acaba() {
    const s = this.s, F = fallos(s), a = this.actor; if (F.length && !(await confirma(t("CreateHero"), `${t("FinishAnyway")}<ul class="fw-puntos">${F.map(([, k, d]) => `<li>${t(`Fix.${k}`, d ?? {})}</li>`).join("")}</ul>`))) return;
    const items = await copias([s.bg && `background.${s.bg}`, s.oc && `occupation.${s.oc}`, s.clan && `clan.${s.clan}`, ...s.styles.map(k => `style.${k}`), ...s.gadgets.map(k => `device.${k}`), ...Object.keys(s.edges).map(k => `edge.${k}`)].filter(Boolean)); for (const i of items) { if (i.type === "edge") { i.system.value = s.edges[i.system.key]; i.system.note = s.notes[i.system.key] ?? ""; } if (i.type === "style") i.system.paid = 0; }
    const viejos = a.items.filter(i => ["background", "occupation", "clan", "style", "edge"].includes(i.type)).map(i => i.id); if (viejos.length) await a.deleteEmbeddedDocuments("Item", viejos); const d = resultado(s), p = s.tpl && G.PLANTILLAS.find(x => x[0] === s.tpl);
    if (p) { d.spirit.adj = p[7] - d.spirit.base; d.spirit.value = p[7]; } const n = s.name.trim() || a.name; await a.update({ name: n, "prototypeToken.name": n, system: { ...a.toObject().system, ...d, adds: { ...Object.fromEntries(Object.keys(ATTR_OF).map(k => [k, 0])), ...d.adds } } }); await a.createEmbeddedDocuments("Item", items); await a.unsetFlag(ID, "alta");
    await aviso(a, t("HeroReady"), [t("HeroReadyText", { n, r: t(`Rank.${s.rank}`), e: a.system.spirit.max })]); await this.close(); return a.sheet.render({ force: true });
  }
}
