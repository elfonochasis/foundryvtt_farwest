/** Los botones de las tarjetas: quién los ve y qué hacen. */
import { ID, t } from "./config.mjs";
import * as Ti from "./tirada.mjs";
import * as Pe from "./pelea.mjs";
import * as Ku from "./kungfu.mjs";
import * as Vi from "./viaje.mjs";
import * as Co from "./combate.mjs";
import * as Av from "./avance.mjs";
import * as Pa from "./panel.mjs";
import { actorDe, deUuid } from "./utiles.mjs";
export const HACER = Object.assign({}, ...[Ti, Pe, Ku, Vi, Co, Av, Pa].map(m => m.HACER));
const VE = {
  todos: () => true, gm: () => game.user.isGM, owner: (d, s) => game.user.isGM || !!(deUuid(d.uuid ?? s?.a))?.isOwner, author: (d, s, m) => m.isAuthor || !!deUuid(s?.a)?.isOwner,
  target: (d, s) => { const b = s?.datos?.blancos?.[d.i] ?? s?.datos?.blanco; return game.user.isGM || !!actorDe(b)?.isOwner; }
};
export function alPintar(m, el) {
  if (!m.flags?.[ID]) return; el.classList.add("fw-chat"); const s = m.getFlag(ID, "s");
  for (const b of el.querySelectorAll("[data-do]")) {
    const d = JSON.parse(b.dataset.datos || "{}"); if (!(VE[b.dataset.for] ?? VE.owner)(d, s, m)) { b.remove(); continue; }
    b.addEventListener("click", async e => { e.preventDefault(); if (b.disabled) return; b.disabled = true; try { await HACER[b.dataset.do]?.(d, m, e); } catch (err) { console.error("Far West |", err); ui.notifications.error(err.message); } finally { b.disabled = false; } });
  }
  for (const g of el.querySelectorAll(".fw-botones")) if (!g.querySelector("button")) g.remove();
}
export { t };
