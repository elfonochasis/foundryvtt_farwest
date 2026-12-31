/** Documentos: héroes, personajes sin rango, vehículos y objetos. */
import { icono, ID, lee, RUTA, t } from "./config.mjs";
import * as R from "./reglas.mjs";
import { marca } from "./pelea.mjs";

const POR_TIPO = { hero: "tk-hero", bastard: "tk-bastard", vehicle: "tk-vehicle" };
export class FWActor extends Actor {
  static getDefaultArtwork(d) { const img = d.type === "hero" ? `${RUTA}/assets/arte/retrato.webp` : icono(POR_TIPO[d.type] ?? "tk-bastard"); return { img, texture: { src: d.type === "hero" ? `${RUTA}/assets/arte/ficha.webp` : img } }; }
  async _preCreate(d, o, u) {
    if (await super._preCreate(d, o, u) === false) return false; const h = this.type === "hero";
    if (!d.prototypeToken) this.updateSource({ prototypeToken: { actorLink: h, disposition: h ? 1 : this.type === "vehicle" ? 0 : -1, sight: { enabled: h }, displayName: 20, displayBars: h ? 20 : 0, bar1: { attribute: h ? "spirit" : null } } });
  }
  /** Un héroe nuevo sin Espíritu calculado lo saca de sus atributos. */
  async _onCreate(d, o, u) { super._onCreate(d, o, u); if (game.user.id === u && this.type === "hero" && !this._source.system.spirit.base) await this.recalcula(true); }
  /** Espíritu permanente según atributos, rango y virtud (página 24). `llena` pone el temporal al máximo. */
  async recalcula(llena = false) {
    const s = this.system, base = R.espiritu(s.attrs, s.kungfu, R.mult(s.rank, s.righteous)); await this.update({ "system.spirit.base": base }); if (llena) await this.update({ "system.spirit.value": this.system.spirit.max }); return base;
  }
  getRollData() { return { ...super.getRollData(), ...foundry.utils.deepClone(this.system.attrs ?? {}) }; }
  has(e) { return !!this.statuses?.has(e); }
  efecto(id, active = true) { return marca(this, id, active); }
  /** Quien muere o cae inconsciente se marca vencido en el combate. */
  async _onUpdate(c, o, u) { super._onUpdate(c, o, u); if (game.user !== game.users.activeGM || c.system?.wound === undefined || !lee("automate")) return; for (const x of game.combat?.combatants.filter(q => q.actor === this) ?? []) if (x.defeated !== this.system.wound >= 4) await x.update({ defeated: this.system.wound >= 4 }); }
}
export class FWItem extends Item {
  static getDefaultArtwork(d) { return { img: icono(`it-${d.type}`) }; }
  /** Primera frase útil de la descripción, sin etiquetas. */
  get resumen() { return String(this.system.description ?? "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim(); }
  /** Un origen, un oficio y un clan por héroe: el nuevo sustituye al anterior. */
  async _preCreate(d, o, u) {
    if (await super._preCreate(d, o, u) === false) return false; const a = this.parent;
    if (a?.type === "hero" && ["background", "occupation", "clan"].includes(this.type)) { const ya = a.items.find(i => i.type === this.type); if (ya) { ui.notifications.info(t("Replaced", { a: ya.name, b: this.name })); await ya.delete(); } }
  }
  async _onCreate(d, o, u) { super._onCreate(d, o, u); const a = this.parent; if (game.user.id !== u || a?.type !== "hero") return; const k = { background: "system.background", occupation: "system.occupation" }[this.type]; if (k) await a.update({ [k]: this.name }); if (this.type === "clan") await a.update({ "system.allegiance": this.name, "system.clan": this.system.key }); }
}
export { ID };
