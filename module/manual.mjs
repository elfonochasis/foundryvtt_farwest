/**
 * Ilustraciones y páginas del manual. El sistema no las distribuye: el Narrador elige su PDF y todo se extrae en su
 * navegador y se guarda en una carpeta de datos que comparten sus mundos.
 */
import { ID, lee, RUTA, t, tx } from "./config.mjs";
import { campo, casilla, pregunta } from "./utiles.mjs";
export const PAGINAS = 278, CARPETA = `${ID}-manual`;
/** Página del PDF con la ilustración de cada clave: plantillas y clanes, vehículos, animales. */
export const LAMINAS = { foxglove: 224, ironDragons: 83, jadeFamily: 86, mariachi: 87, preachers: 89, rangers: 90, twinEagle: 92, wanderingStars: 93, steamCycle: 124, airship: 125, warDrudge: 127, bear: 158, thunderbird: 160 };
/** Fondos de página y tablas: no son ilustraciones. */
const FONDO = (w, h) => w < 800 || h < 800 || (w > 2500 && h > 3200);
/** Páginas con texto manuscrito, cartas o publicidad en vez de ilustración. */
const FUERA = new Set([1, 2, 3, 4, 165, 277, 278]);
/** Diarios: [título, primera y última página del PDF, solo para el Narrador]. */
export const DIARIOS = [[["Manual: héroes y habilidades", "Rulebook: heroes and skills"], 16, 56, 0], [["Manual: kung fu y clanes", "Rulebook: kung fu and clans"], 57, 95, 0], [["Manual: armas, equipo y engranajes", "Rulebook: weapons, gear and cog science"], 96, 128, 0], [["Manual: acción", "Rulebook: action"], 129, 155, 0], [["Manual: el Lejano Oeste", "Rulebook: the Far West"], 166, 222, 0], [["Manual: adversarios y Narrador", "Rulebook: adversaries and Narrator"], 156, 250, 1]];
const lienzo = (w, h) => Object.assign(document.createElement("canvas"), { width: Math.max(1, Math.round(w)), height: Math.max(1, Math.round(h)) });
const webp = (c, nombre, q = .86) => new Promise((si, no) => c.toBlob(b => (b ? si(new File([b], `${nombre}.webp`, { type: "image/webp" })) : no(new Error(nombre))), "image/webp", q));

/** Imágenes de una página con el centro de cada una, en puntos desde la esquina superior izquierda. */
export async function imagenesDe(lib, p) {
  const ops = await p.getOperatorList(), alto = p.view[3], l = [], pila = []; let m = [1, 0, 0, 1, 0, 0];
  const por = (a, b) => [a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3], a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5]];
  for (let i = 0; i < ops.fnArray.length; i++) {
    const f = ops.fnArray[i], a = ops.argsArray[i];
    if (f === lib.OPS.save) pila.push(m); else if (f === lib.OPS.restore) m = pila.pop() ?? m; else if (f === lib.OPS.transform) m = por(m, a);
    else if (f === lib.OPS.paintFormXObjectBegin) { pila.push(m); if (a[0]) m = por(m, a[0]); } else if (f === lib.OPS.paintFormXObjectEnd) m = pila.pop() ?? m;
    else if (f === lib.OPS.paintImageXObject) l.push({ id: a[0], x: m[4] + (m[0] + m[2]) / 2, y: alto - (m[5] + (m[1] + m[3]) / 2), w: Math.hypot(m[0], m[1]) });
  }
  return l;
}
async function lienzoDe(p, id) {
  const x = await new Promise(r => (id.startsWith("g_") ? p.commonObjs : p.objs).get(id, r)); if (!x) return null; const c = lienzo(x.width, x.height), g = c.getContext("2d");
  if (x.bitmap) { g.drawImage(x.bitmap, 0, 0); return c; }
  const d = g.createImageData(x.width, x.height), n = x.width * x.height; if (x.data.length === n * 4) d.data.set(x.data); else if (x.data.length === n * 3) for (let j = 0, k = 0; j < n * 4; j += 4, k += 3) { d.data[j] = x.data[k]; d.data[j + 1] = x.data[k + 1]; d.data[j + 2] = x.data[k + 2]; d.data[j + 3] = 255; } else return null; g.putImageData(d, 0, 0); return c;
}
/** Reduce una imagen para que su lado mayor no pase de `max`. */
const reduce = (c, max) => { const k = Math.min(1, max / Math.max(c.width, c.height)); if (k === 1) return c; const r = lienzo(c.width * k, c.height * k); r.getContext("2d").drawImage(c, 0, 0, r.width, r.height); return r; };
/** Cara para la ficha: el cuadrado de arriba de un retrato. */
export function cara(c) { const l = Math.min(c.width, c.height) * .78, r = lienzo(400, 400); r.getContext("2d").drawImage(c, (c.width - l) / 2, c.height > c.width ? c.height * .03 : 0, l, l, 0, 0, 400, 400); return r; }
/** Un pergamino vacío, de los que van debajo de las tablas: casi todo del mismo tono. */
function vacio(c) { const m = lienzo(24, 24), g = m.getContext("2d"); g.drawImage(c, 0, 0, 24, 24); const { data: d } = g.getImageData(0, 0, 24, 24), v = []; for (let i = 0; i < d.length; i += 4) v.push(d[i] * .3 + d[i + 1] * .6 + d[i + 2] * .1); const x = v.reduce((a, b) => a + b, 0) / v.length; return Math.sqrt(v.reduce((a, b) => a + (b - x) ** 2, 0) / v.length) < 16; }
/** Saca las ilustraciones: `guarda(canvas, nombre)` recibe cada una. */
export async function sacarLaminas(lib, pdf, guarda, paso = () => {}) {
  const porPagina = Object.fromEntries(Object.entries(LAMINAS).map(([k, p]) => [p, k]));
  for (let n = 4; n <= Math.min(pdf.numPages, 276); n++) {
    if (!FUERA.has(n)) {
      const p = await pdf.getPage(n), vistas = new Set(), l = []; for (const i of await imagenesDe(lib, p)) { if (vistas.has(i.id) || i.w < 120) continue; vistas.add(i.id); const c = await lienzoDe(p, i.id); if (c && !FONDO(c.width, c.height) && !vacio(c)) l.push(c); }
      l.sort((a, b) => b.width * b.height - a.width * a.height); for (const [q, c] of l.entries()) await guarda(reduce(c, 1000), `lam-${String(n).padStart(3, "0")}${q ? `-${q + 1}` : ""}`);
      const k = porPagina[n]; if (k && l[0]) { await guarda(reduce(l[0], 1000), `ret-${k}`); await guarda(cara(l[0]), `cara-${k}`); } p.cleanup();
    } paso(t("ImportPlates"));
  }
}
export async function importarManual() {
  const v = await pregunta({ titulo: t("ImportManual"), ok: t("Import"), icono: "fa-solid fa-book-open", contenido: `<p>${t("ImportText")}</p>${campo("PDF", `<input type="file" name="pdf" accept="application/pdf">`, "fw-ancho")}<div class="fw-checks">${casilla("plates", t("ImportArt"), true)}${casilla("players", t("ImportPlayers"))}${casilla("gm", t("ImportGM"))}</div>` });
  if (!(v?.pdf instanceof File) || !v.pdf.size) return;
  const lib = await import("../lib/pdfjs/pdf.min.mjs"); lib.GlobalWorkerOptions.workerSrc = new URL("../lib/pdfjs/pdf.worker.min.mjs", import.meta.url).href;
  const url = URL.createObjectURL(v.pdf), tarea = lib.getDocument({ url, verbosity: 0 }), FP = foundry.applications.apps.FilePicker.implementation, barra = ui.notifications.info(t("ImportOpening"), { progress: true }), diarios = DIARIOS.filter(d => (d[3] ? v.gm : v.players)), total = (v.plates ? 273 : 0) + diarios.reduce((s, [, a, b]) => s + b - a + 1, 0); let n = 0;
  const paso = message => barra.update?.({ pct: Math.min(1, ++n / Math.max(1, total)), message });
  try {
    const pdf = await tarea.promise; if (pdf.numPages !== PAGINAS) return void ui.notifications.warn(t("ImportWrong", { f: v.pdf.name, a: PAGINAS, b: pdf.numPages }));
    await FP.createDirectory("data", CARPETA).catch(() => { /* ya existe */ }); const sube = async f => { const r = await FP.upload("data", CARPETA, f, {}, { notify: false }); if (!r?.path) throw new Error(t("ImportNoUpload", { f: f.name })); return r.path; };
    if (v.plates) { const hechas = []; await sacarLaminas(lib, pdf, async (c, nombre) => { await sube(await webp(c, nombre)); hechas.push(nombre); }, paso); await game.settings.set(ID, "plates", hechas); await vestir(); }
    for (const [titulo, a, b, gm] of diarios) {
      const pages = []; for (let i = a; i <= b; i++) { const p = await pdf.getPage(i), vista = p.getViewport({ scale: 1.8 }), c = lienzo(vista.width, vista.height); await p.render({ canvasContext: c.getContext("2d"), canvas: c, viewport: vista }).promise; p.cleanup(); pages.push({ name: t("Page", { n: i - 1 }), type: "image", src: await sube(await webp(c, `pag-${String(i).padStart(3, "0")}`, .8)), title: { show: false }, sort: i * 1000 }); paso(tx(titulo)); }
      await JournalEntry.implementation.create({ name: tx(titulo), pages, ownership: { default: gm ? 0 : 2 } });
    }
    ui.notifications.info(t("Imported", { c: CARPETA }));
  } catch (err) { console.error("Far West |", err); ui.notifications.error(err.message); } finally { ui.notifications.remove?.(barra); await tarea.destroy(); URL.revokeObjectURL(url); }
}
const deFabrica = img => !img || img.startsWith(`${RUTA}/`) || img.startsWith("icons/svg/"), hay = n => lee("plates").includes(n);
/** Viste a un actor que aún lleva las imágenes del sistema con las de su plantilla, clan o tipo. */
export function ropa(a) { const k = a.flags?.[ID]?.plate || a._source.system?.clan || ""; if (!k || !deFabrica(a._source.img) || !hay(`ret-${k}`)) return null; return { img: `${CARPETA}/ret-${k}.webp`, "prototypeToken.texture.src": `${CARPETA}/cara-${k}.webp` }; }
async function vestir() { for (const a of game.actors) { const u = ropa(a); if (u) await a.update(u); } }
/** En un mundo nuevo se aprovecha lo que ya se importó en otro. */
export async function buscarLaminas() {
  if (game.user !== game.users.activeGM || lee("plates").length) return;
  const b = await foundry.applications.apps.FilePicker.implementation.browse("data", CARPETA).catch(() => null), ya = (b?.files ?? []).map(f => decodeURIComponent(f.split("/").pop()).replace(/\.webp$/, "")).filter(n => /^(lam|ret|cara)-/.test(n)); if (ya.length) { await game.settings.set(ID, "plates", ya); await vestir(); }
}
