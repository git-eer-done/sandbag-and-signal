// Feet or meters, and the language of the main buttons. Words on the page are changed just before they are drawn, so every screen follows.
import { G } from './util.js';
const N = v => v >= 100 ? Math.round(v).toLocaleString('en-US') : v >= 10 ? String(Math.round(v)) : String(+v.toFixed(1)), num = s => +s.replace(/,/g, '');
const len = v => v >= 1609 ? [v / 1609.34, 'mi'] : [v * 3.28084, 'ft'];
const CONV = { m: len, km: v => len(v * 1000), cm: v => [v / 2.54, 'in'], mm: v => [v / 25.4, 'in'], kg: v => [v * 2.20462, 'lb'], t: v => [v * 1.10231, 'tons'], L: v => [v * .264172, 'gal'], 'm/s': v => [v * 2.23694, 'mph'], 'km/h': v => [v * .621371, 'mph'], 'kg/m²': v => [v * .204816, 'lb/ft²'] };
// A number, perhaps a second number before it ("20 to 40 m", "4 × 6 m"), then the unit. Caliber names such as "155 mm howitzer" keep their millimeters.
const RE = /(-?\d[\d,]*(?:\.\d+)?)(?:(\s?(?:to|×|x|by|and|-|–)\s?)(\d[\d,]*(?:\.\d+)?))?\s(kg\/m²|km\/h|m\/s|km|cm|mm|kg|m|t|L)(?![\w²\/])(?!\s(?:howitzer|gun|cannon|mortar|shell|round|rocket|illum|smoke|recoilless|autocannon|grenade|launcher)s?\b)/g;
export const imperial = t => t.replace(RE, (all, a, j, b, u) => { const f = CONV[u], B = b === undefined ? null : f(num(b)), A = f(num(a)); if (!B) return `${N(A[0])} ${A[1]}`; const k = B[1] === A[1] ? A[0] : num(a) * (B[0] / num(b)); return `${N(k)}${j}${N(B[0])} ${B[1]}`; });
export const LANG = { en: 'English', es: 'Español', fr: 'Français', de: 'Deutsch' };
// The words live in one file for each language, fetched when it is chosen and kept under Downloads.
const dict = {}; export const words = 1932;
export async function loadWords(l) { if (l === 'en' || dict[l]) return true; if (!LANG[l]) return false; try { dict[l] = new Map(Object.entries((await import(`./words-${l}.js`)).default)); return true; } catch { return false; } }
export const U = G.units_ = { imp: false, lang: 'en' };
// Whole sentences are not in the list. Where the device itself can translate (Chrome, and the iPhone and iPad app), they go through that, on the device.
// Numbers are taken out first, so "First wave in 31 s" is asked about once and not every second.
const NUM = /\d[\d,.]*\d|\d/g, memo = new Map(); let tr = null, trL = ''; const ask = new Map(); export const mold = t => t.replace(NUM, '#');
export function cast(t, q) { const n = t.match(NUM) || []; let i = 0; return q.replace(/#/g, () => n[i++] ?? ''); }
// A translation can be used again with other numbers only if it kept every number, in the same order.
export function keep(t, q) { const a = t.match(NUM) || [], b = q.match(NUM) || []; return a.length === b.length && a.every((v, i) => v === b[i]) ? mold(q) : a.length ? null : q; }
export const wordy = t => t.length > 9 && /[a-z]{2,}[^a-z]+[a-z]{2,}/i.test(t) && !/^SS\d\.|https?:/.test(t);
export async function helper(l) { if (trL === l && tr) return true; tr = null; trL = l; if (l === 'en') return false; if (G.native?.translate) { tr = t => G.native.translate(t, l); return true; } try { if (!globalThis.Translator || await Translator.availability({ sourceLanguage: 'en', targetLanguage: l }) === 'unavailable') return false; const x = await Translator.create({ sourceLanguage: 'en', targetLanguage: l }); tr = t => x.translate(t); return true; } catch { return false; } }
let busy = 0; async function pump() { if (busy) return; busy = 1; while (ask.size && tr) { const [k, [t, l, f]] = ask.entries().next().value; ask.delete(k); try { const q = await tr(t); if (q && l === U.lang) { const m = keep(t, q); memo.set(l + k, m ?? [t, q]); if (memo.size > 4000) memo.delete(memo.keys().next().value); for (const g of f) g(); } } catch { } } busy = 0; }
function device(t, again) { const k = mold(t), m = memo.get(U.lang + k); if (typeof m === 'string') return cast(t, m); if (m?.[0] === t) return m[1]; if (!m && again && tr && wordy(t)) { const a = ask.get(k); a ? a[2].push(again) : ask.size < 400 && ask.set(k, [t, U.lang, [again]]); pump(); } return null; }
// Lines with changing numbers are listed once, with # for each number.
const live = (d, s) => { if (!/\d/.test(s)) return null; const q = d.get(mold(s)); return q ? cast(s, q) : null; };
export function say(t, again) { if (!t) return t; const d = dict[U.lang]; let o = t; if (d) { const s = t.trim(), q = s && (d.get(s) || live(d, s) || device(s, again)); if (q) o = t.replace(s, () => q); } return U.imp && /\d/.test(o) ? imperial(o) : o; }
// Text already on screen remembers what it said, so switching back and forth is exact.
const was = new WeakMap(); let ob = null;
const one = n => { const p = n.parentElement; if (!p || /^(SCRIPT|STYLE|TEXTAREA)$/.test(p.tagName) || p.closest('[data-raw]')) return; const o = was.get(n), t = o && n.data === o[1] ? o[0] : n.data, s = say(t, () => { if (n.isConnected) one(n); }); if (s !== n.data) n.data = s; if (s !== t) was.set(n, [t, s]); else was.delete(n); };
const all = e => { if (e.nodeType === 3) return one(e); if (e.nodeType !== 1) return; const w = document.createTreeWalker(e, 4); while (w.nextNode()) one(w.currentNode); };
export function applyWords() {
  ob?.disconnect(); ob = null; document.documentElement.lang = U.lang; all(document.body); if (!U.imp && U.lang === 'en') return;
  ob = new MutationObserver(l => { for (const m of l) { if (m.type === 'characterData') one(m.target); else for (const n of m.addedNodes) all(n); } ob.takeRecords(); }); ob.observe(document.body, { childList: true, subtree: true, characterData: true });
}
// Words drawn on a canvas go through the same change.
export function patchCanvas() { const P = CanvasRenderingContext2D.prototype; for (const k of ['fillText', 'strokeText', 'measureText']) { const f = P[k]; P[k] = function (t, ...a) { return f.call(this, U.imp || U.lang !== 'en' ? say(String(t)) : t, ...a); }; } }
