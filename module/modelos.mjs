/** Esquemas de datos. Los códigos de dados se guardan en puntos (1D = 3). */
import { ATTRS, ATTR_OF, KF, RANK_KEYS, WEAPON_TYPES, WOUND_PEN } from "./config.mjs";
import * as R from "./reglas.mjs";
const f = foundry.data.fields;
const n = (initial = 0, o = {}) => new f.NumberField({ required: true, nullable: false, integer: true, initial, ...o });
const s = (initial = "", o = {}) => new f.StringField({ required: true, blank: true, initial, ...o });
const b = (initial = false) => new f.BooleanField({ required: true, initial });
const h = () => new f.HTMLField({ required: true, blank: true, initial: "" });
const e = o => new f.SchemaField(o);
const l = (x, o = {}) => new f.ArrayField(x, o);
const mapa = (claves, hace) => e(Object.fromEntries(claves.map(k => [k, hace(k)])));
/** Modificador: a qué se aplica (w), puntos de dado (p), número fijo (f) y condición escrita. Sin condición se suma solo. */
const mod = () => e({ w: s(), p: n(), f: n(), cond: s() });

class Heroe extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return {
      rank: s("initiate", { choices: () => RANK_KEYS }), background: s(), occupation: s(), allegiance: s(), clan: s(), righteous: b(), scale: n(1, { min: 1 }), move: n(10, { min: 0 }),
      attrs: mapa(ATTRS, () => n(6, { min: 0 })), kungfu: n(6, { min: 0 }), adds: mapa(Object.keys(ATTR_OF), () => n(0, { min: 0 })), kf: mapa(KF, () => n(0, { min: 0 })),
      specs: l(e({ skill: s("scholar"), name: s(), adds: n(1, { min: 0 }), solo: b() })),
      spirit: e({ base: n(0, { min: 0 }), adj: n(), value: n(0, { min: 0 }), corrupt: n(0, { min: 0 }), corruptPerm: n(0, { min: 0 }) }), destiny: n(0, { min: 0 }), xp: n(0, { min: 0 }),
      wound: n(0, { min: 0, max: 6 }), stuns: n(0, { min: 0 }), stunRounds: n(0, { min: 0 }), mortalRounds: n(0, { min: 0 }), stable: b(), fatigue: n(0, { min: 0 }), penalty: n(),
      aspects: l(e({ text: s(), kind: s("trait") })), virtues: l(s()), actions: n(1, { min: 1 }), done: n(0, { min: 0 }), quick: l(s()),
      money: e({ talons: n(0, { min: 0 }), dollars: n(0, { min: 0 }), bits: n(0, { min: 0 }) }), bio: h(), notes: h(), created: b(), supporting: b()
    };
  }
  prepareDerivedData() {
    const items = this.parent?.items ?? [], de = t => items.filter(i => i.type === t), estilos = de("style");
    this.kfTotal = Object.fromEntries(KF.map(k => [k, this.kf[k] + estilos.filter(i => i.system.skill === k && !i.system.studying).reduce((x, i) => x + i.system.bonus, 0)]));
    this.total = Object.fromEntries(Object.entries(ATTR_OF).map(([k, a]) => [k, this.attrs[a] + this.adds[k]]));
    const pagado = estilos.reduce((x, i) => x + i.system.paid, 0);
    this.spirit.paid = pagado; this.spirit.max = Math.max(0, this.spirit.base + this.spirit.adj - pagado); this.spirit.clean = Math.max(0, this.spirit.value - this.spirit.corrupt);
    const armad = de("armor").filter(i => i.system.worn);
    this.armor = armad.reduce((x, i) => x + i.system.value, 0); this.armorPenP = armad.reduce((x, i) => x + i.system.penaltyDice, 0); this.armorPenF = armad.reduce((x, i) => x + i.system.penalty, 0);
    this.woundPen = WOUND_PEN[this.wound]; this.stunPen = this.stunRounds > 0 ? -1 : 0; this.dicePen = this.woundPen + this.stunPen - this.fatigue + this.penalty;
    this.dice = R.dadosTotales(this.attrs, this.kungfu, this.adds); this.closed = this.spirit.max <= 0 && this.spirit.base > 0;
    this.out = this.wound >= 4;
  }
  get soak() { return this.attrs.toughness; }
}
class SinRango extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return {
      kind: s("person"), average: n(6, { min: 0 }), attrs: mapa(["reflexes", "strength", "toughness"], () => n(0, { min: 0 })), ornery: n(0, { min: 0 }),
      notable: l(e({ skill: s(), label: s(), p: n(9, { min: 0 }) })), block: n(6, { min: 0 }), dodge: n(6, { min: 0 }), soak: n(6, { min: 0 }), scale: n(1, { min: 1 }), move: n(10, { min: 0 }),
      special: h(), notes: h(), wound: n(0, { min: 0, max: 6 }), stuns: n(0, { min: 0 }), stunRounds: n(0, { min: 0 }), mortalRounds: n(0, { min: 0 }), stable: b(), actions: n(1, { min: 1 }), done: n(0, { min: 0 }), aspects: l(e({ text: s(), kind: s("trait") }))
    };
  }
  prepareDerivedData() { this.dicePen = WOUND_PEN[this.wound] + (this.stunRounds > 0 ? -1 : 0); this.out = this.wound >= 4; this.animal = this.kind === "critter"; }
}
class Vehiculo extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return {
      move: n(20, { min: 0 }), medium: s("ground"), toughness: n(6, { min: 0 }), armor: n(0, { min: 0 }), maneuver: n(0), scale: n(3, { min: 1 }), cover: s("half"), crewMin: n(1, { min: 1 }), passengers: n(0, { min: 0 }), skill: s("driving"),
      crew: l(e({ uuid: s(), post: s("pilot") })), marks: mapa(["light", "heavy"], () => n(0, { min: 0 })), veryLight: n(0, { min: 0 }), state: s("ok"), speed: s("cruise"), price: n(0, { min: 0 }), description: h(), notes: h()
    };
  }
  prepareDerivedData() { this.maneuverNow = Math.max(0, this.maneuver - 3 * (this.marks.light + 2 * this.marks.heavy) - (this.veryLight > 0 ? 3 : 0)); this.out = this.state === "destroyed"; }
}
export const ACTORS = { hero: Heroe, bastard: SinRango, vehicle: Vehiculo };

const M = campos => class extends foundry.abstract.TypeDataModel { static defineSchema() { return { key: s(), page: n(0, { min: 0 }), description: h(), ...campos() }; } };
const cosa = () => ({ price: new f.NumberField({ required: true, nullable: false, initial: 0, min: 0 }), qty: n(1, { min: 0 }) });
export const ITEMS = {
  weapon: M(() => ({
    ...cosa(), wtype: s("sword", { choices: () => WEAPON_TYPES }), skill: s(), dif: n(10, { min: 0 }), damage: n(6), muscle: b(true), wild: n(1, { min: 1 }), range: l(n(0, { min: 0 })), reach: n(0, { min: 0 }), radius: s(),
    ammo: e({ value: n(0, { min: 0 }), max: n(0, { min: 0 }), use: n(1, { min: 1 }), spare: n(0, { min: 0 }), load: n(1, { min: 0 }) }), auto: b(), both: n(0, { min: 0 }), falloff: b(), master: n(0, { min: 0, max: 3 }), legendary: b(), improvised: b(), equipped: b(true), toughness: n(0, { min: 0 }), attacks: n(1, { min: 1 }), mods: l(mod())
  })),
  armor: M(() => ({ ...cosa(), value: n(3), penalty: n(), penaltyDice: n(), worn: b(true) })),
  gear: M(() => ({ ...cosa(), cat: s("field"), mods: l(mod()), equipped: b(true) })),
  style: M(() => ({ skill: s("external", { choices: () => KF }), bonus: n(3, { min: 0 }), dif1: s("moderate"), dif2: s("difficult"), cost: n(2, { min: 0 }), paid: n(0, { min: 0 }), prereq: s(), corrupt: b(), clan: s(), rankMin: s(), active: b(), studying: b(), days: n(0, { min: 0 }), tries: n(0, { min: 0 }), used: b(), ops: l(new f.ObjectField()), counters: s() })),
  edge: M(() => ({ kind: s("edge"), value: n(1, { min: 0 }), min: n(1), max: n(1), note: s(), uses: n(0, { min: 0 }), spent: n(0, { min: 0 }), mods: l(mod()) })),
  background: M(() => ({ attrs: l(s()), skills: l(s()) })),
  occupation: M(() => ({ skills: l(s()) })),
  clan: M(() => ({ skills: l(s()), bonus: n(10), style: s(), symbol: s(), mods: l(mod()) })),
  device: M(() => ({ ...cosa(), scale: n(1, { min: 1 }), toughness: n(3, { min: 0 }), useSkill: s("cog"), useDif: s("easy"), effect: n(0), effectFor: s(), components: l(e({ name: s(), value: n(), designed: b(), built: b() })), designer: b(), uses: e({ value: n(0, { min: 0 }), max: n(0, { min: 0 }) }), equipped: b(true), mods: l(mod()) }))
};
