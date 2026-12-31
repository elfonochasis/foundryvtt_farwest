import * as C from "./module/config.mjs";
import { ACTORS, ITEMS } from "./module/modelos.mjs";
import { FWActor, FWItem } from "./module/actor.mjs";
import { alPreguntar, mio, QUERY } from "./module/utiles.mjs";
import { configurarEstados } from "./module/compat.mjs";
import { probar } from "./module/tirada.mjs";
import { atacar } from "./module/pelea.mjs";
import { usarEstilo } from "./module/kungfu.mjs";
import { duelo, FWCombat } from "./module/combate.mjs";
import { alPintar } from "./module/chat.mjs";
import { HojaBastardo, HojaHeroe, HojaObjeto, HojaVehiculo } from "./module/hojas.mjs";
import { crearHeroe } from "./module/creacion.mjs";
import { abrirPanel, pedir, refresca } from "./module/panel.mjs";
import { buscarLaminas, importarManual, ropa } from "./module/manual.mjs";
import { lengua } from "./module/packs.mjs";
import { registrarSoporte } from "./module/soporte.mjs";

const { ID, RUTA, t } = C;
registrarSoporte({ id: ID, tipo: "system", titulo: "Far West", repo: "https://github.com/elfonochasis/foundryvtt_farwest" });

Hooks.once("init", () => {
  game.farwest = { config: C, probar, atacar, usarEstilo, duelo, panel: abrirPanel, crear: a => crearHeroe(a), macro };
  CONFIG.Actor.documentClass = FWActor; CONFIG.Item.documentClass = FWItem; CONFIG.Combat.documentClass = FWCombat; CONFIG.Combat.initiative = { formula: "1d6", decimals: 2 };
  Object.assign(CONFIG.Actor.dataModels, ACTORS); Object.assign(CONFIG.Item.dataModels, ITEMS); CONFIG.queries[QUERY] = alPreguntar;
  CONFIG.Actor.trackableAttributes = { hero: { bar: ["spirit"], value: ["destiny"] }, bastard: { bar: [], value: [] }, vehicle: { bar: [], value: [] } };
  configurarEstados(Object.keys(C.EFFECTS).map(id => ({ id, name: `FW.Effect.${id}`, img: C.icono(`fx-${id}`) }))); Object.assign(CONFIG.specialStatusEffects ?? {}, { DEFEATED: "dead", BLIND: "blinded", INVISIBLE: "hidden" });

  const { DocumentSheetConfig } = foundry.applications.apps, hoja = (doc, clase, types, label) => DocumentSheetConfig.registerSheet(doc, ID, clase, { types, makeDefault: true, label });
  hoja(Actor, HojaHeroe, ["hero"], "FW.SheetHero"); hoja(Actor, HojaBastardo, ["bastard"], "FW.SheetBastard"); hoja(Actor, HojaVehiculo, ["vehicle"], "FW.SheetVehicle"); hoja(Item, HojaObjeto, Object.keys(ITEMS), "FW.SheetItem");

  const S = (k, d) => game.settings.register(ID, k, { scope: "world", config: true, name: `FW.Set.${k}`, hint: `FW.Set.${k}Hint`, onChange: () => refresca(), ...d }), elige = (k, l) => Object.fromEntries(l.map(x => [x, `FW.Set.${k}_${x}`]));
  S("critical", { type: String, default: "cancel", choices: elige("critical", ["cancel", "complicate", "ask"]) }); S("joss", { type: Boolean, default: true }); S("maxSpirit", { type: Number, default: 2, range: { min: 1, max: 10, step: 1 } });
  S("initiative", { type: String, default: "round", choices: elige("initiative", ["round", "once", "manual"]) }); S("groupInitiative", { type: Boolean, default: true }); S("staticDefense", { type: String, default: "literal", choices: elige("staticDefense", ["literal", "higher"]) });
  S("bonusDamage", { type: Boolean, default: true }); S("automate", { type: Boolean, default: true }); S("trackAmmo", { type: Boolean, default: true }); S("trackSpare", { type: Boolean, default: false }); S("allPacks", { scope: "client", type: Boolean, default: false, onChange: () => ui.compendium?.render() });
  S("scene", { config: false, type: Array, default: [] }); S("plates", { config: false, type: Array, default: [] });
  game.settings.registerMenu(ID, "importManual", { name: "FW.ImportManual", label: "FW.ChoosePDF", hint: "FW.ImportHint", icon: "fa-solid fa-book-open", restricted: true, type: class extends foundry.applications.api.ApplicationV2 { async render() { importarManual(); return this; } } });
  game.keybindings.register(ID, "panel", { name: "FW.Panel", editable: [{ key: "KeyN", modifiers: ["Shift"] }], restricted: true, onDown: () => { abrirPanel(); return true; } }); game.keybindings.register(ID, "sheet", { name: "FW.OpenMySheet", editable: [{ key: "KeyF", modifiers: ["Shift"] }], onDown: () => { conHeroe(a => a.sheet.render({ force: true })); return true; } });
  return foundry.applications.handlebars.loadTemplates(["p-armas", "p-heridas", "p-botones"].map(x => `${RUTA}/templates/${x}.hbs`));
});

Hooks.once("ready", async () => { document.body.classList.add("fw-mundo"); await buscarLaminas(); });
Hooks.on("renderChatMessageHTML", alPintar);
for (const h of ["updateActor", "createActor", "deleteActor", "updateItem"]) Hooks.on(h, () => game.ready && refresca());
// Un actor recién llegado del compendio se viste con lo importado del manual.
Hooks.on("preCreateActor", a => { const u = ropa(a); if (u) a.updateSource(u); });
// Al acabar el combate se limpian la defensa y las acciones del asalto.
Hooks.on("deleteCombat", async c => { if (game.user !== game.users.activeGM) return; for (const x of c.combatants) if (x.actor && ["hero", "bastard"].includes(x.actor.type)) { await x.actor.unsetFlag(ID, "defensa"); if (x.actor.system.done || x.actor.system.actions > 1) await x.actor.update({ "system.done": 0, "system.actions": 1 }); } });
// Cada cual ve los compendios en su idioma, salvo que pida los dos.
Hooks.on("renderCompendiumDirectory", (app, el) => {
  if (C.lee("allPacks")) return; el = el instanceof HTMLElement ? el : el[0]; const otra = lengua() === "es" ? "en" : "es";
  for (const x of el.querySelectorAll("[data-pack]")) if (new RegExp(`^${ID}\\..+-${otra}$`).test(x.dataset.pack)) x.remove();
  for (const f of el.querySelectorAll(".directory-item.folder")) if (/^Far West \(/.test(f.querySelector(".folder-name, h3, header")?.textContent.trim() ?? "") && !f.querySelector("[data-pack]")) f.remove();
});

function conHeroe(f) { const a = mio(); return a ? f(a) : void ui.notifications.warn(t("SelectActor")); }
Hooks.on("getSceneControlButtons", c => {
  const h = c.tokens?.tools; if (!h) return; const pon = (name, title, icon, order, onChange, visible = true) => { h[name] = { name, title, icon, order, button: true, visible, onChange }; };
  pon("fwPanel", "FW.Panel", "fa-solid fa-star", 90, () => abrirPanel(), game.user.isGM); pon("fwSheet", "FW.OpenMySheet", "fa-solid fa-hat-cowboy", 91, () => conHeroe(a => a.sheet.render({ force: true }))); pon("fwDuel", "FW.Do.duel", "fa-solid fa-gun", 92, () => duelo()); pon("fwAsk", "FW.AskRoll", "fa-solid fa-bullhorn", 93, () => pedir(), game.user.isGM);
});

/** Usa un arma, un estilo o una habilidad desde la barra de macros. */
function macro(tipo, nombre) { return conHeroe(a => { if (tipo === "skill") return probar(a, nombre); const i = a.items.find(x => x.type === tipo && x.name === nombre); return !i ? void ui.notifications.warn(t("NotFound", { a: a.name, n: nombre })) : tipo === "weapon" ? atacar(a, i) : tipo === "style" ? usarEstilo(i) : i.sheet.render({ force: true }); }); }
Hooks.on("hotbarDrop", (barra, d, hueco) => {
  const i = d.type === "Item" ? fromUuidSync(d.uuid) : null, orden = d.type === "fwSkill" ? ["skill", d.k, d.name, C.icono("dado")] : ["weapon", "style"].includes(i?.type) ? [i.type, i.name, i.name, i.img] : null; if (!orden) return;
  const command = `game.farwest.macro(${JSON.stringify(orden[0])}, ${JSON.stringify(orden[1])});`, ya = game.macros.find(m => m.command === command && m.isOwner);
  Promise.resolve(ya ?? Macro.implementation.create({ name: orden[2], type: "script", img: orden[3], command })).then(m => game.user.assignHotbarMacro(m, hueco)); return false;
});
