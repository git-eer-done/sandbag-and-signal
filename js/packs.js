// What is kept on the device beyond the game itself: ready-made ground for chosen maps, and languages. All of it can be fetched, seen and removed.
import { G, clamp } from './util.js';
import { BIOME } from './data.js';
import { W, SIZES, generate, S } from './world.js';

const DB = 'sandbag-packs', ST = 'maps'; let db = null;
const open = () => db ? Promise.resolve(db) : new Promise((ok, no) => { if (typeof indexedDB === 'undefined') return no(new Error('no database')); const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore(ST, { keyPath: 'id' }); r.onsuccess = () => { db = r.result; db.onversionchange = () => { db.close(); db = null; }; ok(db); }; r.onerror = r.onblocked = () => no(r.error || new Error('blocked')); });
const run = (mode, f) => open().then(d => new Promise((ok, no) => { const t = d.transaction(ST, mode), q = f(t.objectStore(ST)); t.oncomplete = () => ok(q?.result); t.onerror = t.onabort = () => no(t.error); }));
const gz = async (b, C) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new C('gzip'))).arrayBuffer());

// Heights go in steps of 4 mm, each written as the difference from the point before, which packs to about a tenth.
export function squash(h, road) { const n = h.length, a = new Int16Array(n), r = new Uint8Array(n); let p = 0; for (let i = 0; i < n; i++) { const v = Math.round(clamp(h[i], -120, 120) * 256); a[i] = v - p; p = v; r[i] = Math.round(clamp(road[i]) * 255); } const b = new Uint8Array(n * 3); for (let i = 0; i < n; i++) { b[i] = a[i] & 255; b[n + i] = a[i] >> 8 & 255; } b.set(r, n * 2); return b; }
export function unsquash(b) { const n = b.length / 3, h = new Float32Array(n), road = new Float32Array(n); let p = 0; for (let i = 0; i < n; i++) { p = p + (b[i] | b[n + i] << 8) << 16 >> 16; h[i] = p / 256; road[i] = b[n * 2 + i] / 255; } return { h, road }; }

export const VER = 1, ids = new Map(); const warm = new Map(), idOf = (b, s) => `${b}-${s}`; let last = null;
G.groundPack = (b, s) => warm.get(idOf(b, s)) || null;      // read by world.js when a battle starts
G.groundMade = (b, s, h, road) => { last = { id: idOf(b, s), h: h.slice(), road: road.slice() }; if (S < 1900) last = null; };
export async function listMaps() { try { const l = await run('readonly', s => s.getAll()); ids.clear(); for (const m of l) if (m.v === VER) ids.set(m.id, { id: m.id, b: m.b, s: m.s, size: m.z.byteLength }); } catch { } return [...ids.values()]; }
// Makes the ground, keeps it, and puts back whatever was there.
export async function keepMap(b, s) {
  if (!BIOME[b] || !SIZES[s]) return false; let src = null; if (last?.id === idOf(b, s)) src = last; else { if (!G.title) throw new Error('busy'); const w0 = [W.biome, S]; warm.delete(idOf(b, s)); const made = G.groundMade; G.groundMade = (b2, s2, h, r) => { src = { h: h.slice(), road: r.slice() }; }; try { generate(b, s); } finally { G.groundMade = made; } void w0; G.titleBack?.(); }
  const z = await gz(squash(src.h, src.road), CompressionStream); await run('readwrite', q => q.put({ id: idOf(b, s), v: VER, b, s, z, at: Date.now() })); await listMaps(); return z.byteLength;
}
export async function dropMap(id) { warm.delete(id); await run('readwrite', s => s.delete(id)); await listMaps(); }
// Unpacks a kept map before it is needed. Only the two latest stay unpacked.
export async function warmUp(b, s) { const id = idOf(b, s); if (warm.has(id) || !ids.has(id)) return warm.has(id); try { const m = await run('readonly', q => q.get(id)); warm.set(id, unsquash(await gz(m.z, DecompressionStream))); while (warm.size > 2) warm.delete(warm.keys().next().value); return true; } catch { return false; } }
