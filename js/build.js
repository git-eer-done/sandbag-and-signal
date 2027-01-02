// Placing pieces, load paths, collapse, blueprints and fortress generators.
import * as T from '../vendor/three.module.min.js';
import { G, clamp, rnd, hyp, Heap, TAU, mulberry } from './util.js';
import { PIECE, MAT, defOf } from './data.js';
import { W, height, sculpt, line, restore, navRect, depthAt, S, H2, C, clearTrees, L } from './world.js';
import { pieceGeo, gunHead, MATS } from './models.js';
import { fx, part, addFire } from './fx.js';

const CELL = 6, grid = new Map(), batches = new Map(); let nid = 1, ray = 0;
export const pieces = new Map(); G.pieces = pieces;
export const B = { stressOn: false, dirty: false, falls: [], undo: [], redo: [], stats: { collapsed: 0 }, stackSaves: {} };
const _m = new T.Matrix4(), _q = new T.Quaternion(), _p = new T.Vector3(), _s = new T.Vector3(1, 1, 1), _c = new T.Color(), _Y = new T.Vector3(0, 1, 0);

const gk = (i, j) => i * 8192 + j, gi = v => Math.floor((v + 12000) / CELL);
function eachCell(p, fn) { const e = p.ext; for (let i = gi(p.x - e[0]); i <= gi(p.x + e[0]); i++) for (let j = gi(p.z - e[1]); j <= gi(p.z + e[1]); j++) fn(gk(i, j)); }
export const local = (p, x, z) => { const a = x - p.x, b = z - p.z; return [a * p.c - b * p.s, a * p.s + b * p.c]; };
export const toWorld = (p, x, z) => [p.x + x * p.c + z * p.s, p.z - x * p.s + z * p.c];

// ---------- instanced rendering ----------
// One batch for each kind of piece in each 160 m square, so whatever is off screen or behind a hill is skipped as a block.
const QS = 160, quads = new Map(), quadOf = (x, z) => Math.floor((x + QS / 2) / QS) + ',' + Math.floor((z + QS / 2) / QS);
function batch(t, mat, p) {
  const q = quadOf(p.x, p.z), k = t + '|' + mat + '|' + q; let b = batches.get(k); if (b) return b;
  const { geo, mat: m } = pieceGeo(PIECE[t], mat); b = { k, geo, m, list: [], cap: 0, mesh: null, ball: new T.Sphere(new T.Vector3((Math.floor((p.x + QS / 2) / QS)) * QS, p.y, (Math.floor((p.z + QS / 2) / QS)) * QS), 1) }; batches.set(k, b); let s = quads.get(q); if (!s) quads.set(q, s = { l: [], x: b.ball.center.x, z: b.ball.center.z, top: -99, hid: false }); s.l.push(b); b.quad = s; return b;
}
function grow(b) {
  const cap = Math.max(16, b.cap * 2), m = new T.InstancedMesh(b.geo, b.m, cap); m.castShadow = !G.bake?.on; m.receiveShadow = true; m.boundingSphere = b.ball; m.visible = !b.quad.hid; m.count = b.list.length;
  if (b.mesh) { G.scene.remove(b.mesh); b.mesh.dispose(); } b.mesh = m; b.cap = cap; G.scene.add(m); b.list.forEach(draw);
}
function draw(p) {
  if (!G.scene) return; const b = p.b, sy = p.built < 1 ? .08 + .92 * p.built : 1; _q.setFromAxisAngle(_Y, p.r); _p.set(p.x, p.y, p.z); if (p.up) { const h = p.def.size[2] / 2, k = h - h * Math.cos(1.2); _q.multiply(_qx); _p.set(p.x + k * p.s, p.y + h * Math.sin(1.2), p.z + k * p.c); } _m.compose(_p, _q, _s.set(1, sy, 1)); if (!b.mesh) return; b.mesh.setMatrixAt(p.i, _m); b.mesh.instanceMatrix.needsUpdate = true; tintPiece(p);
}
export function tintPiece(p) {
  if (!p.b?.mesh) return; const v = G.opts.overlay;
  if (G.opts.vision === 'thermal') { const h = p.off ? .1 : (p.def.heat || 0) * (p.on === false ? .2 : 1); _c.setScalar(.35 + h * 5 + (p.burn || 0) * 4); }
  else if (v === 'stress') { const s = clamp(p.stress || 0); _c.setRGB(clamp(s * 2.2) * 1.8, clamp(2 - s * 2) * 1.1, .12); }
  else { const q = p.integ; _c.setRGB(.3 + .7 * q, .27 + .73 * q, .25 + .75 * q); if (p.built < 1) _c.multiply(new T.Color(.75, .9, 1.1)); if (p === G.sel) _c.multiplyScalar(1.55); }
  p.b.mesh.setColorAt(p.i, _c); p.b.mesh.instanceColor.needsUpdate = true;
}
const _qx = new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), 1.2);
// Raise or lower a drawbridge.
export function lift(p) { p.up = !p.up; draw(p); navRect(p.x - p.rad - 3, p.z - p.rad - 3, p.x + p.rad + 3, p.z + p.rad + 3); }
G.tintPiece = p => tintPiece(p);
export function retint() { for (const p of pieces.values()) tintPiece(p); }

function showQuad(s, hid) { s.hid = hid; s.at = G.frame || 0; for (const b of s.l) { if (!hid && !b.mesh && b.list.length) { b.cap = Math.max(8, b.list.length / 2); grow(b); } if (b.mesh) b.mesh.visible = !hid; } }
// With baked light only things that move throw a live shadow.
export function castAll(on) { for (const s of quads.values()) for (const b of s.l) if (b.mesh) b.mesh.castShadow = on; for (const c of W.chunks) c.m.castShadow = on; for (const m of L.trees || []) m.castShadow = on; }
// Squares that have been out of sight for a while give their graphics memory back and are made again when they come into view.
export function letGo(after = 600) { let n = 0; for (const s of quads.values()) if (s.hid && (G.frame || 0) - s.at > after) for (const b of s.l) if (b.mesh) { G.scene.remove(b.mesh); b.mesh.dispose(); b.mesh = null; b.cap = 0; n++; } return n; }
export const pieceBytes = () => { let n = 0; for (const s of quads.values()) for (const b of s.l) n += b.cap * 76; return n; };
// Hides whole squares of fortress that stand behind a hill. One square is checked at a time.
let qi = 0; export function hideBehindHills(c, blocked) { const l = [...quads.values()]; if (!l.length) return; for (let n = 0; n < 2; n++) { const s = l[qi++ % l.length]; if (!s.l.some(b => b.list.length)) { s.top = -99; continue; } const d = hyp(c.x - s.x, c.z - s.z); let hid = d > 260; if (hid) for (const [a, b] of [[0, 0], [-1, -1], [1, -1], [-1, 1], [1, 1], [0, -1], [0, 1], [-1, 0], [1, 0]]) if (!blocked(c.x, c.y, c.z, s.x + a * QS / 2, s.top + 5, s.z + b * QS / 2)) { hid = false; break; } if (hid !== s.hid) showQuad(s, hid); } }
export const quadCount = () => { let n = 0, h = 0; for (const s of quads.values()) if (s.l.some(b => b.list.length)) { n++; if (s.hid) h++; } return [n, h]; };

// ---------- lifecycle ----------
export function groundY(def, x, z, r) {
  const c = Math.cos(r), s = Math.sin(r), w = def.size[0] / 2 * .9, d = def.size[2] / 2 * .9; let lo = 1e9, hi = -1e9;
  for (const [a, b] of [[0, 0], [w, d], [-w, d], [w, -d], [-w, -d]]) { const h = height(x + a * c + b * s, z - a * s + b * c); lo = Math.min(lo, h); hi = Math.max(hi, h); }
  let y = lo + (hi - lo) * .3; if (def.role === 'bridge' && W.hasWater) y = Math.max(y, W.water + .25); if (def.lift) y = hi + def.lift; if (def.via) { y = height(x, z) + 14 - 61.2; let bd = 27; for (const p of pieces.values()) if (p.def.via && hyp(p.x - x, p.z - z) < bd) { bd = hyp(p.x - x, p.z - z); y = p.y; } } return y;
}
export function place(o) {
  const def = defOf(o.t); if (!def || Math.abs(o.x) > (def.far ? H2 + 320 : H2 - 3) || Math.abs(o.z) > (def.far ? H2 + 320 : H2 - 3)) return null;
  const r = o.r || 0, p = { id: nid++, t: o.t, def, x: o.x, z: o.z, r, c: Math.cos(r), s: Math.sin(r), side: o.side || 0, mat: o.mat || def.mat, integ: o.integ ?? 1, built: o.built ?? 1, stress: 0, load: 0, on: true, isPiece: true };
  if (def.level && !o.loaded) { o.y ??= levelY(def, [o]); levelRect(o.x, o.z, r, def.size[0], def.size[2], o.y, o.rec); }
  if (o.y === undefined || o.y === null) { p.y = groundY(def, p.x, p.z, r); if (def.bury && !o.loaded) { p.y -= def.bury; dig(p, o.rec); } } else p.y = o.y;
  const [w, , d] = def.size; p.ext = [Math.abs(p.c) * w / 2 + Math.abs(p.s) * d / 2, Math.abs(p.s) * w / 2 + Math.abs(p.c) * d / 2]; p.rad = hyp(w, d) / 2; p.top = p.y + def.size[1];
  p.vols = def.vol; p.mass = def.mass * MAT[p.mat].dens / MAT[def.mat].dens; pieces.set(p.id, p);
  eachCell(p, k => { (grid.get(k) || grid.set(k, []).get(k)).push(p); });
  if (G.scene) { const b = p.b = batch(p.t, p.mat, p); p.i = b.list.length; b.list.push(p); b.ball.radius = Math.max(b.ball.radius, hyp(p.x - b.ball.center.x, p.y - b.ball.center.y, p.z - b.ball.center.z) + p.rad + def.size[1] * 1.2 + 2); b.quad.top = Math.max(b.quad.top, p.top); if (b.quad.hid) showQuad(b.quad, false); if (b.list.length > b.cap) grow(b); else { b.mesh.count = b.list.length; draw(p); }
    if (def.barrel || def.spin) { const g = def.barrel ? gunHead(def) : pieceGeo({ ...def, parts: def.spin, look: null, barrel: 0 }, p.mat).geo, m = new T.Mesh(g, def.sentry || def.barrel ? MATS.sentry : MATS.plain); m.castShadow = true; m.rotation.order = 'YXZ'; m.position.set(p.x, def.barrel ? p.y + (def.muz || 1.3) : p.y, p.z); m.rotation.y = r; if (def.tilt) m.rotation.x = def.tilt; G.scene.add(m); p.obj = m; } }
  if (def.mine) p.left = def.mine.n; if (def.aps) p.shots = def.aps.n; if (def.fuel) p.fuel = def.fuel;
  if (!def.bury) clearTrees(p.x, p.z, Math.max(p.ext[0], p.ext[1]) + .8); else clearTrees(p.x, p.z, 7);
  navAround(p); B.dirty = true; if (def.role === 'gun') G.crewPiece?.(p); return p;
}
function dig(p, rec) {
  const [w, , d] = p.def.size, r = hyp(w, d) / 2 + 5, N = S / C + 1, base = p.y;
  for (let a = -Math.ceil(r / C * 1.5); a <= r / C * 1.5; a++) for (let b = -Math.ceil(r / C * 1.5); b <= r / C * 1.5; b++) {
    const i = Math.round((p.x + a * C + H2) / C), j = Math.round((p.z + b * C + H2) / C); if (i < 0 || j < 0 || i >= N || j >= N) continue;
    const [lx, lz] = local(p, i * C - H2, j * C - H2), k = j * N + i; let t = null; const inX = Math.abs(lx) < w / 2 + .8, inZ = Math.abs(lz) < d / 2 + .8;
    if (inX && inZ) t = base - .05; else if (Math.abs(lx) < 1.7 && lz > 0 && lz < d / 2 + 5.5) t = base + p.def.bury * clamp((lz - d / 2 - 1) / 4.5);
    if (t !== null && W.h[k] > t) { if (rec && !rec.has(k)) rec.set(k, W.h[k]); W.h[k] = t; W.road[k] = Math.max(W.road[k], .6); }
  }
  for (const c of W.chunks) if (p.x + r > c.x0 - 2 && p.x - r < c.x1 + 2 && p.z + r > c.z0 - 2 && p.z - r < c.z1 + 2) W.dirty.add(c);
}
// Mean ground height under one or more level pieces, kept clear of the water.
export function levelY(def, list) { let s = 0, n = 0; for (const q of list) for (const a of [-.4, 0, .4]) for (const b of [-.4, 0, .4]) { const c = Math.cos(q.r || 0), e = Math.sin(q.r || 0), x = a * def.size[0], z = b * def.size[2]; s += height(q.x + x * c + z * e, q.z - x * e + z * c); n++; } return Math.max(s / n, W.hasWater ? W.water + .8 : -99); }
export function levelRect(x, z, r, w, d, y, rec, edge = 9) {
  const c = Math.cos(r), s = Math.sin(r), R = hyp(w, d) / 2 + edge, N = S / C + 1; for (let a = -Math.ceil(R / C); a <= R / C; a++) for (let b = -Math.ceil(R / C); b <= R / C; b++) { const i = Math.round((x + a * C + H2) / C), j = Math.round((z + b * C + H2) / C); if (i < 0 || j < 0 || i >= N || j >= N) continue; const X = i * C - H2 - x, Z = j * C - H2 - z, lx = Math.abs(X * c - Z * s) - w / 2 - 1, lz = Math.abs(X * s + Z * c) - d / 2 - 1, e = Math.max(lx, lz), k = j * N + i; if (e > edge) continue; if (rec && !rec.has(k)) rec.set(k, W.h[k]); const f = e <= 0 ? 1 : (1 - e / edge) ** 1.5; W.h[k] += (y - .06 - W.h[k]) * f; }
  for (const q of W.chunks) if (x + R > q.x0 - 2 && x - R < q.x1 + 2 && z + R > q.z0 - 2 && z - R < q.z1 + 2) W.dirty.add(q); navRect(x - R, z - R, x + R, z + R); G.onTerrain?.(x, z, R);
}
const longWall = p => p.def.size[0] >= 2.2 * p.def.size[2] && ['Structure', 'Walls', 'Earthworks', 'Obstacles'].includes(p.def.cat) && p.def.size[0] > 1.9 && !p.def.role;
// The wall a tower would join, if one runs under the point.
export function wallAt(x, z, side, m = 2.6) { let b = null, bd = m; near(x, z, 3, p => { if (p.side !== side || !longWall(p) || p.def.size[1] < 1) return; const [lx, lz] = local(p, x, z), d = Math.max(Math.abs(lz), Math.abs(lx) - p.def.size[0] / 2); if (d < bd) { bd = d; b = p; } }); return b; }
// Cut the walls under a new tower back to its faces so the two read as one structure.
export function absorb(def, x, z, r, side, del, add) {
  const l = [], c = Math.cos(r), s = Math.sin(r); near(x, z, def.size[0] / 2 + .5, p => { if (p.side === side && longWall(p) && p.def.size[1] < def.size[1] + .5) l.push(p); });
  for (const p of l) {
    const [lx, lz] = local(p, x, z), dot = Math.abs(p.c * c + p.s * s), crs = Math.abs(p.s * c - p.c * s), hx = def.size[0] / 2 * dot + def.size[2] / 2 * crs, hz = def.size[0] / 2 * crs + def.size[2] / 2 * dot, w = p.def.size[0] / 2; if (Math.abs(lz) > hz - .1) continue;
    const a = Math.max(-w, lx - hx + .35), b = Math.min(w, lx + hx - .35); if (b - a < .3) continue; const base = p.def.base || p.t, was = spec(p); if (base.includes('@')) continue; del.push(was); remove(p);
    for (const [u, v] of [[-w, a], [b, w]]) if (v - u > .45) { const L = Math.ceil((v - u) * 10) / 10, m = u === -w ? v - L / 2 : u + L / 2, [X, Z] = [p.x + m * p.c, p.z - m * p.s], q = place({ ...was, t: `${base}~${L}`, x: X, z: Z }); if (q) add.push(spec(q)); }
  }
}
function navAround(p) { navRect(p.x - p.ext[0] - 2, p.z - p.ext[1] - 2, p.x + p.ext[0] + 2, p.z + p.ext[1] + 2); }
export function remove(p) {
  if (!pieces.delete(p.id)) return; p.gone = true;
  eachCell(p, k => { const l = grid.get(k), i = l ? l.indexOf(p) : -1; if (i >= 0) { l[i] = l[l.length - 1]; l.pop(); } });
  if (p.b) { const l = p.b.list, e = l.pop(); if (e !== p) { l[p.i] = e; e.i = p.i; draw(e); } if (p.b.mesh) p.b.mesh.count = l.length; }
  if (p.obj) G.scene.remove(p.obj); if (p.unit) G.dropUnit?.(p.unit); if (p.def.posts) G.postLost?.(p); if (G.sel === p) G.select?.(null); navAround(p); B.dirty = true;
}
export function clearPieces() { for (const p of [...pieces.values()]) remove(p); for (const f of B.falls) G.scene?.remove(f.m); B.falls.length = 0; B.undo.length = B.redo.length = 0; B.branches = []; }
export const near = (x, z, r, fn) => { const st = ++ray; for (let i = gi(x - r); i <= gi(x + r); i++) for (let j = gi(z - r); j <= gi(z + r); j++) { const l = grid.get(gk(i, j)); if (l) for (const p of l) if (p.st !== st) { p.st = st; if (hyp(p.x - x, p.z - z) < r + p.rad) fn(p); } } };

// ---------- rays ----------
function hitPiece(p, ox, oy, oz, dx, dy, dz, max) {
  const [lx, lz] = local(p, ox, oz), ly = oy - p.y, ex = dx * p.c - dz * p.s, ez = dx * p.s + dz * p.c, o = [lx, ly, lz], d = [ex, dy, ez]; let best = null;
  const parts = p.def.parts.length ? p.def.parts : null; if (!parts) return null; const open = p.def.role === 'gate' && p.open;
  for (let q = 0; q < parts.length; q++) {
    if (open && q === 3) continue; const a = parts[q], lo = [a[0] - a[3] / 2, a[1], a[2] - a[5] / 2], hi = [a[0] + a[3] / 2, a[1] + a[4] * (p.built < 1 ? .1 + .9 * p.built : 1), a[2] + a[5] / 2]; let t0 = -1e9, t1 = 1e9, ax = 0, sg = 1;
    for (let k = 0; k < 3; k++) { if (Math.abs(d[k]) < 1e-9) { if (o[k] < lo[k] || o[k] > hi[k]) { t0 = 1e9; break; } continue; } let u = (lo[k] - o[k]) / d[k], v = (hi[k] - o[k]) / d[k], g = -1; if (u > v) { const w = u; u = v; v = w; g = 1; } if (u > t0) { t0 = u; ax = k; sg = g; } if (v < t1) t1 = v; }
    if (t0 > t1 || t1 < 0 || t0 > max) continue; const t = Math.max(0, t0); if (!best || t < best.t) best = { t, t1, inside: t0 < 0, p, ax, sg };
  }
  if (best) { const n = best.ax === 1 ? [0, best.sg, 0] : best.ax === 0 ? [p.c * best.sg, 0, -p.s * best.sg] : [p.s * best.sg, 0, p.c * best.sg]; best.n = n; } return best;
}
export function rayPieces(ox, oy, oz, dx, dy, dz, max, skip) {
  const st = ++ray; let best = null; let i = gi(ox), j = gi(oz); const si = dx > 0 ? 1 : -1, sj = dz > 0 ? 1 : -1;
  const nx = v => (v * CELL - 12000), tdx = dx ? Math.abs(CELL / dx) : 1e9, tdz = dz ? Math.abs(CELL / dz) : 1e9; let tx = dx ? (nx(i + (dx > 0 ? 1 : 0)) - ox) / dx : 1e9, tz = dz ? (nx(j + (dz > 0 ? 1 : 0)) - oz) / dz : 1e9, t = 0;
  for (let g = 0; g < 2600; g++) {
    const l = grid.get(gk(i, j)); if (l) for (const p of l) { if (p.st === st) continue; p.st = st; if (skip && skip(p)) continue; const h = hitPiece(p, ox, oy, oz, dx, dy, dz, best ? best.t : max); if (h && h.t <= max && (!best || h.t < best.t)) best = h; }
    if (best && best.t < Math.min(tx, tz)) return best; if (tx < tz) { t = tx; tx += tdx; i += si; } else { t = tz; tz += tdz; j += sj; } if (t > max) return best;
  } return best;
}
export function floorAt(x, z, y) { let f = height(x, z); const l = grid.get(gk(gi(x), gi(z))); if (l) for (const p of l) { if (p.def.thin || p.up || p.built < .9 || Math.abs(x - p.x) > p.ext[0] + .1 || Math.abs(z - p.z) > p.ext[1] + .1) continue; const [a, b] = local(p, x, z); for (const q of p.def.parts) if (Math.abs(a - q[0]) <= q[3] / 2 && Math.abs(b - q[2]) <= q[5] / 2) { const t = p.y + q[1] + q[4]; if (t <= y + .75 && t > f) f = t; } } return f; }
// The solid piece at a point, if any. Used for movement.
export function blockAt(x, z, y, m = .3) { const l = grid.get(gk(gi(x), gi(z))); if (!l) return null; for (const p of l) { if (p.def.pass || p.built < .25 || p.def.role === 'bridge' || (p.def.role === 'gate' && p.open && !p.def.wide)) continue; const [a, b] = local(p, x, z); if (Math.abs(a) > p.def.size[0] / 2 + m || Math.abs(b) > p.def.size[2] / 2 + m) continue; for (const q of p.def.parts) if (!(p.open && q === p.def.parts[3] && p.def.role === 'gate') && Math.abs(a - q[0]) < q[3] / 2 + m && Math.abs(b - q[2]) < q[5] / 2 + m && p.y + q[1] < y + 1.5 && p.y + q[1] + q[4] > y + (p.def.climb ? 1.2 : .5)) return p; } return null; }
G.navBlock = (x, z) => {
  const y = height(x, z); let id = 0; const l = grid.get(gk(gi(x), gi(z))); if (!l) return 0;
  for (const p of l) { if (p.def.role === 'bridge' && !p.up) { const [a, b] = local(p, x, z); if (Math.abs(a) < p.def.size[0] / 2 + 1 && Math.abs(b) < p.def.size[2] / 2 + 1) return -1; } }
  const p = blockAt(x, z, y, 1.05); if (p?.def.wide && Math.abs(local(p, x, z)[0]) > p.def.wide - .2) return -2; return p ? p.id : id;
};

// ---------- load paths and collapse ----------
function sat(a, b, m) {
  const dx = b.x - a.x, dz = b.z - a.z, ha = [a.def.size[0] / 2, a.def.size[2] / 2], hb = [b.def.size[0] / 2, b.def.size[2] / 2], dot = a.c * b.c + a.s * b.s, crs = Math.abs(a.s * b.c - a.c * b.s), ad = Math.abs(dot);
  return Math.abs(dx * a.c - dz * a.s) <= ha[0] + hb[0] * ad + hb[1] * crs + m && Math.abs(dx * a.s + dz * a.c) <= ha[1] + hb[0] * crs + hb[1] * ad + m && Math.abs(dx * b.c - dz * b.s) <= hb[0] + ha[0] * ad + ha[1] * crs + m && Math.abs(dx * b.s + dz * b.c) <= hb[1] + ha[0] * crs + ha[1] * ad + m;
}
const grounded = p => p.def.floats || p.y <= groundMax(p) + .3 || (p.def.role === 'bridge' && depthAt(p.x, p.z) > 0);
function groundMax(p) { const [w, , d] = p.def.size; let h = height(p.x, p.z); for (const [a, b] of [[w / 2, d / 2], [-w / 2, d / 2], [w / 2, -d / 2], [-w / 2, -d / 2]]) { const [x, z] = toWorld(p, a * .9, b * .9); h = Math.max(h, height(x, z)); } return h; }
export function solve() {
  B.dirty = false; const g = G.opts.gravity ?? 1, H = new Heap(), all = [...pieces.values()];
  for (const p of all) { p.pot = Infinity; p.load = p.mass; p.sup = []; }
  for (const p of all) if (grounded(p)) { p.pot = 0; H.push(0, p); }
  const done = new Set();
  while (H.size) {
    const a = H.pop(); if (done.has(a)) continue; done.add(a);
    near(a.x, a.z, a.rad + .2, b => {
      if (b === a || done.has(b) || !sat(a, b, .12) || b.pot === 0) return;
      const above = b.y >= a.top - .16 && b.y <= a.top + .22, side = !above && b.y < a.top - .05 && b.top > a.y + .05, hang = !above && !side && Math.abs(b.top - a.y) < .2;
      if (!above && !side && !hang) return; if (a.def.thin && above) return;
      const c = a.pot + (above ? .01 : hang ? 1 : Math.max(.6, hyp(a.x - b.x, a.z - b.z)));
      if (!G.simple && c > MAT[b.mat].span * (.35 + .65 * b.integ) && !above) return;
      b.sup.push([a, above ? 1 : .35]); if (c < b.pot) { b.pot = c; H.push(c, b); }
    });
  }
  // Chunked breach: a piece stands while anything connects it to the ground. Loads are not worked out.
  if (G.simple) { for (const p of all) p.stress = p.pot === Infinity ? 1.5 : 0; if (G.opts.physics !== false) for (const p of all) if (!p.frozen && p.pot === Infinity) fall(p); return; }
  all.sort((a, b) => b.pot - a.pot);
  for (const p of all) {
    const m = MAT[p.mat], d = p.def; let area = 0; for (const q of d.parts) if (q[1] < .5) area += q[3] * q[5]; area = Math.max(.05, area * (d.solid ? Math.max(.12, d.solid) : 1));
    const bend = p.pot > .5 && p.pot < Infinity ? p.pot / m.span * .75 : 0; p.stress = p.pot === Infinity ? 1.5 : Math.max(p.load * 9.81 * g / 1000 / area / (m.crush * Math.max(.04, p.integ ** 1.5)), bend * Math.sqrt(g));
    if (p.pot === 0 || p.pot === Infinity) continue; let t = 0; for (const s of p.sup) if (s[0].pot < p.pot) t += s[1]; if (t) for (const s of p.sup) if (s[0].pot < p.pot) s[0].load += p.load * s[1] / t;
  }
  if (G.opts.physics !== false) for (const p of all) if (!p.frozen && (p.pot === Infinity || p.stress > 1)) fall(p);
  if (G.opts.overlay === 'stress') retint();
}
export function fall(p) {
  if (p.gone) return; B.stats.collapsed++; const f = { p, x: p.x, y: p.y, z: p.z, vy: 0, a: 0, b: 0, wa: rnd(-1, 1) * 1.3, wb: rnd(-1, 1) * 1.3, vx: rnd(-.7, .7), vz: rnd(-.7, .7), h: p.def.size[1] };
  if (p.b && B.falls.length < (G.simple ? 14 : G.lite ? 50 : 140)) { f.m = new T.Mesh(p.b.geo, p.b.m); f.m.castShadow = true; f.m.rotation.order = 'YXZ'; G.scene.add(f.m); } remove(p); B.falls.push(f);
}
function rubble(f, y) {
  const p = f.p, r = Math.min(p.rad, 4), n = Math.min(G.simple ? 3 : 12, 2 + p.mass / 1200) | 0; if (f.m) G.scene.remove(f.m);
  for (let i = 0; i < n; i++) fx.chunk(f.x + rnd(-r, r), y + rnd(.2, 1), f.z + rnd(-r, r), rnd(-3, 3), rnd(1, 4), rnd(-3, 3), rnd(.15, .8) * Math.min(1.4, .5 + Math.cbrt(p.mass / 4000)), MAT[p.mat].tint);
  if (p.mass > 700) { for (let i = 0; i < 9; i++) part(f.x + rnd(-r, r), y + .4, f.z + rnd(-r, r), { vx: rnd(-3, 3), vy: rnd(.4, 2), vz: rnd(-3, 3), l: rnd(3, 7), s0: 1, s1: rnd(3, 6), c: 0xa39b8a, a: .36, k: 1.6, w: .5 }); G.audio?.boom(f.x, y, f.z, Math.min(6, p.mass / 3000)); }
  // Rubble banks the ground up a little, which infantry can use as cover.
  if (p.mass > 2500) sculpt('raise', f.x, f.z, r + 1.2, Math.min(.5, p.vols / 22)); G.stat?.('collapse', { x: f.x, z: f.z, t: p.t, side: p.side });
}
export function updateBuild(dt) {
  if (B.dirty && (B.wait = (B.wait || 0) - dt) <= 0) { B.wait = .15; solve(); }
  const g = 9.81 * (G.opts.gravity ?? 1);
  for (let i = B.falls.length - 1; i >= 0; i--) {
    const f = B.falls[i]; f.vy -= g * dt; f.y += f.vy * dt; f.x += f.vx * dt; f.z += f.vz * dt; f.a += f.wa * dt; f.b += f.wb * dt; let gy = height(f.x, f.z), on = null;
    if (f.vy < -1) near(f.x, f.z, 1.5, p => { if (p.top > gy && p.top <= f.y + 1.2 && p.top > f.y - 1 && p.def.parts.length) { gy = p.top; on = p; } });
    if (f.m) { f.m.position.set(f.x, f.y, f.z); f.m.rotation.set(f.a, f.p.r, f.b); }
    if (f.y <= gy) { B.falls.splice(i, 1); const e = f.p.mass * f.vy * f.vy / 2; if (on) damage(on, e / (on.vols * MAT[on.mat].str * 55 + 1), 'crush'); G.crush?.(f.x, f.z, f.p.rad, gy, e); rubble(f, gy); }
  }
  for (const p of pieces.values()) { if (p.def.role === 'gate') { const o = p.on && !p.locked && !(p.def.fire && W.fires.some(f => hyp(f.x - p.x, f.z - p.z) < 10)) && (G.gateNear?.(p) || false); if (o !== !!p.open) { p.open = o; } } if (p.def.spin && p.obj && p.on && p.live !== false) p.obj.rotation.y += dt * 1.6; if (p.burn) { p.burn -= dt * .03; damage(p, dt * .035, 'fire'); if (p.burn <= 0) p.burn = 0; } }
}
export function damage(p, a, why) {
  if (p.gone || p.frozen || a <= 0 || G.opts.godPieces) return; p.integ -= a; G.stat?.('hurt', p);
  if (p.integ <= 0) { p.integ = 0; const d = p.def; const x = p.x, y = p.y + 1, z = p.z, m = p.mass; if (d.look === 'tent' || m < 700 || why === 'blast') { const f = { p, x, y: p.y, z, vols: p.vols }; remove(p); rubble(f, p.y); B.stats.collapsed++; } else fall(p);
    if (d.boom && !p.popped) { p.popped = 1; G.later?.(rnd(.2, 1.2), () => { G.boom(x, y, z, d.boom, { why: 'magazine' }); addFire(x, z, 3, 60); }); }
    if (d.fuel) addFire(x, z, 3.5, 70); G.pieceLost?.(p, why);
  } else { if (MAT[p.mat].burns && (why === 'fire' || why === 'blast') && !p.burn && Math.random() < .3) p.burn = 1; B.dirty = B.dirty || p.integ < .75; tintPiece(p); }
}
export function retrofit(p, mat) { const o = spec(p); o.mat = mat; o.integ = 1; remove(p); return place(o); }

// ---------- specs, undo, blueprints ----------
export const spec = p => ({ t: p.t, x: p.x, y: p.y, z: p.z, r: p.r, side: p.side, mat: p.mat, integ: p.integ, built: p.built, loaded: 1 });
B.branches = [];
export function act(a) { if (B.redo.length) { B.branches.push({ at: B.undo.length, redo: B.redo.slice() }); if (B.branches.length > 5) B.branches.shift(); } B.undo.push(a); if (B.undo.length > 120) { B.undo.shift(); B.branches = B.branches.filter(b => --b.at >= 0); } B.redo.length = 0; }
// Step back to where the plan forked, keep this version, and replay the other one.
export function branch(i = B.branches.length - 1) { const b = B.branches[i]; if (!b) return false; while (B.undo.length > b.at) undo(); const mine = B.redo.slice(); B.redo = b.redo.slice(); B.branches[i] = { at: b.at, redo: mine }; const n = B.redo.length; for (let k = 0; k < n; k++) redo(); return true; }
const find = s => { let r = null; near(s.x, s.z, .1, p => { if (p.t === s.t && hyp(p.x - s.x, p.z - s.z) < .05 && Math.abs(p.y - s.y) < .05) r = p; }); return r; };
function flip(a) { const n = { add: a.del || [], del: a.add || [] }; if (a.ter) n.ter = restore(a.ter); for (const s of a.add || []) { const p = find(s); if (p) remove(p); } for (const s of a.del || []) place(s); return n; }
export function undo() { const a = B.undo.pop(); if (a) B.redo.push(flip(a)); return !!a; }
export function redo() { const a = B.redo.pop(); if (a) B.undo.push(flip(a)); return !!a; }
const mats = Object.keys(MAT);
// Height of every piece for a fort that will stand on level ground: what stands on the earth is written as standing on it, what is stacked is measured from the pieces that carry it.
export function rises(list, y0) {
  const low = p => p.y + (p.def.bury || 0), on = list.filter(p => !p.def.via && !p.def.floats && Math.abs(low(p) - height(p.x, p.z)) < .45), G0 = new Set(on);
  return p => { if (p.def.via) return p.y - y0; if (G0.has(p)) return -(p.def.bury || 0); let top = -1e9, near_ = 1e9, ny = y0; for (const q of on) { const d = hyp(q.x - p.x, q.z - p.z), r = (Math.max(p.def.size[0], p.def.size[2]) + Math.max(q.def.size[0], q.def.size[2])) / 2; if (d < r) top = Math.max(top, low(q)); if (d < near_) { near_ = d; ny = low(q); } } return p.y - (top > -1e8 ? top : near_ < 12 ? ny : y0); };
}
export function encode(list, cx, cz) { let y0 = 1e9; for (const p of list) if (!p.def.via) y0 = Math.min(y0, p.y + (p.def.bury || 0)); if (y0 === 1e9) y0 = Math.max(...list.map(p => p.y)) + 61.2 - 14; const rise = rises(list, y0); return 'SS1.' + btoa(JSON.stringify(list.map(p => [p.t, +(p.x - cx).toFixed(2), +rise(p).toFixed(2), +(p.z - cz).toFixed(2), +p.r.toFixed(3), mats.indexOf(p.mat)]))); }
export function decode(code) {
  code = String(code).split('#')[0]; const m = /^\s*SS1\.([A-Za-z0-9+/=]+)\s*$/.exec(code); if (!m) return null; let a; try { a = JSON.parse(atob(m[1])); } catch { return null; }
  if (!Array.isArray(a) || a.length > 6000) return null; const out = []; for (const q of a) { if (!Array.isArray(q) || !defOf(q[0]) || !q.slice(1, 6).every(Number.isFinite)) return null; out.push({ t: q[0], dx: q[1], dy: q[2], dz: q[3], r: q[4], mat: mats[q[5]] || undefined }); } return out;
}
// Places a list of relative specs. Those with dy sit on one level base; the rest follow the ground.
// How much the ground rises and falls under a layout, and how wide the layout is.
export function unevenUnder(list, x, z, r = 0) { const c = Math.cos(r), s = Math.sin(r); let lo = 1e9, hi = -1e9, R = 0; for (const q of list) { const d = defOf(q.t); if (!d || d.via || d.floats || (q.dy ?? 0) > .6) continue; const h = height(x + q.dx * c + q.dz * s, z - q.dx * s + q.dz * c); lo = Math.min(lo, h); hi = Math.max(hi, h); R = Math.max(R, hyp(q.dx, q.dz)); } return { rise: hi - lo, r: R }; }
export function stamp(list, x, z, r = 0, o = {}) {
  const c = Math.cos(r), s = Math.sin(r); let base = -1e9; const out = [], low = Math.min(...list.map(q => { const d = defOf(q.t); return q.dy === undefined || !d || d.via ? 1e9 : q.dy + (d.bury || 0); })); if (low > .05 && low < 5) list = list.map(q => q.dy === undefined || defOf(q.t)?.via ? q : { ...q, dy: q.dy - low }); const order = [...list].sort((a, b) => (a.dy ?? -1) - (b.dy ?? -1)); // codes made before the magazine was measured from the ground up
  if (list.some(q => q.dy !== undefined)) { let sum = 0, n = 0; for (const q of list) if ((q.dy ?? 0) < .6 && !defOf(q.t)?.via) { sum += height(x + q.dx * c + q.dz * s, z - q.dx * s + q.dz * c); n++; } base = n ? sum / n : height(x, z); if (!n && list.every(q => defOf(q.t)?.via)) for (const q of list) if (q.t !== 'viaR') for (const a of [-12, -4, 4, 12]) { const X = x + (q.dx + a) * c + q.dz * s, Z = z - (q.dx + a) * s + q.dz * c; if (Math.abs(X) < H2 && Math.abs(Z) < H2) base = Math.max(base, height(X, Z) + 2 - 14); } if (o.flat) sculpt('flat', x, z, o.flat, 0, o.rec, base); }
  for (const q of order) { const X = x + q.dx * c + q.dz * s, Z = z - q.dx * s + q.dz * c, d = defOf(q.t); if (!d) continue; if (q.t === 'viaR' && base + q.dy + 61.5 < height(X, Z) - 1.5) continue; const off = o.flat && q.dy !== undefined && !d.via && !d.floats ? height(X, Z) - base : 0, out_ = Math.abs(off) > .25; const p = place({ t: q.t, x: X, z: Z, y: q.dy === undefined || out_ && q.dy < .6 || d.bury && Math.abs(q.dy + d.bury) < .3 ? undefined : base + (out_ ? off : 0) + q.dy - (d.bury && q.dy === 0 ? 0 : .06), r: (q.r || 0) + r, mat: q.mat, side: o.side || 0, built: o.built, rec: o.rec }); if (p) out.push(p); } return out;
}

// ---------- fortress generators ----------
export const seg = (out, t, ax, az, bx, bz, o = {}) => { const l = hyp(bx - ax, bz - az), w = PIECE[t].size[0] - (o.lap || .05); if (o.gap) { const [c, h] = o.gap, p = (c - h) / l, q = (c + h) / l, r2 = { ...o, gap: null }; seg(out, t, ax, az, ax + (bx - ax) * p, az + (bz - az) * p, r2); seg(out, t, ax + (bx - ax) * q, az + (bz - az) * q, bx, bz, r2); return; } const n = Math.max(1, Math.round(l / w)), r = Math.atan2(-(bz - az), bx - ax); for (let i = 0; i < n; i++) { const u = (i + .5) / n; out.push({ t: o.alt && i % o.alt[1] === 1 ? o.alt[0] : t, dx: ax + (bx - ax) * u, dz: az + (bz - az) * u, r: r + (o.flip ? Math.PI : 0), dy: o.dy, mat: o.mat }); } };
export const ring = (out, t, w, d, o = {}) => { const half = v => v === 4 || v === 4.5 ? 3 : v; seg(out, t, -w, -d, w, -d, { ...o, gap: o.gate !== undefined ? [w, half(o.gate)] : null }); seg(out, t, w, -d, w, d, o); seg(out, t, w, d, -w, d, { ...o, gap: o.gateS !== undefined ? [w, half(o.gateS)] : null }); seg(out, t, -w, d, -w, -d, o); };
// Enemy side of each layout is -z.
export const FORTS = {
  fob: { name: 'Forward operating base', r: 34, make(rn = Math.random) { const o = []; ring(o, 'hescoT', 26, 22, { gate: 4, gateS: 4 }); o.push({ t: 'gate', dx: 0, dz: -22, r: 0 }, { t: 'gate', dx: 0, dz: 22, r: 0 }); ring(o, 'wire', 33, 29, { gate: 5, gateS: 5 }); for (const [a, b] of [[-22, -18], [22, -18], [-22, 18], [22, 18]]) o.push({ t: 'tower', dx: a, dz: b }); o.push({ t: 'cp', dx: 0, dz: 4 }, { t: 'ammo', dx: 14, dz: 9 }, { t: 'gen', dx: -9, dz: 14 }, { t: 'fuel', dx: -15, dz: 14 }, { t: 'aid', dx: -15, dz: 3 }, { t: 'barracks', dx: 14, dz: -4 }, { t: 'eMortar', dx: -8, dz: -8 }, { t: 'eHmg', dx: -10, dz: -19 }, { t: 'eHmg', dx: 10, dz: -19 }, { t: 'eAtgm', dx: 18, dz: -13 }, { t: 'acou', dx: 6, dz: -9 }); return o; } },
  sentry: { name: 'Sentry outpost', r: 20, make() { const o = []; ring(o, 'wire', 18, 15, { gate: 4, gateS: 4 }); o.push({ t: 'snEye', dx: 0, dz: -3 }, { t: 'snHmg', dx: 0, dz: -11 }, { t: 'eRobot', dx: -12, dz: -8, r: .7 }, { t: 'eRobot', dx: 12, dz: -8, r: -.7 }, { t: 'snPop', dx: -7, dz: -12 }, { t: 'snPop', dx: 7, dz: -12 }, { t: 'snAt', dx: -9, dz: 2 }, { t: 'snAir', dx: 9, dz: 2 }, { t: 'gen', dx: 4, dz: 9 }, { t: 'ammo', dx: -5, dz: 9 }); return o; } },
  star: { name: 'Star fort', r: 46, make(rn, n = 5) { const o = [], R = 27, Q = 42, pts = []; for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + i / n * TAU; pts.push([Math.cos(a - .3) * R, Math.sin(a - .3) * R], [Math.cos(a) * Q, Math.sin(a) * Q], [Math.cos(a + .3) * R, Math.sin(a + .3) * R]); } for (let i = 0; i < pts.length; i++) { const [a, b] = pts[i], [c, d] = pts[(i + 1) % pts.length], cur = i % 3 === 2, k = Math.floor(i / 3) === Math.floor(n / 2); seg(o, 'wallT', a, b, c, d, { alt: ['emb', 3], gap: cur && k ? [hyp(c - a, d - b) / 2, 3] : null }); if (cur && k) o.push({ t: 'gate', dx: (a + c) / 2, dz: (b + d) / 2, r: Math.atan2(-(d - b), c - a) }); if (i % 3 === 1) o.push({ t: i === 1 ? 'eAc' : 'eHmg', dx: a * .84, dz: b * .84, r: Math.atan2(-a, -b) }); } o.push({ t: 'cp', dx: 0, dz: 0 }, { t: 'ammo', dx: 12, dz: 6 }, { t: 'gen', dx: -10, dz: 6 }, { t: 'radar', dx: -9, dz: -7 }, { t: 'eHow', dx: 0, dz: -14 }); return o; } },
  citadel: { name: 'Three-ring citadel', r: 56, make() { const o = []; ring(o, 'teeth', 50, 44, { gate: 5, gateS: 5 }); ring(o, 'hescoT', 40, 34, { gate: 4, gateS: 4 }); ring(o, 'wallT', 26, 22, { gate: 4, gateS: 4, dy: 0, alt: ['emb', 3] }); for (const z of [-34, 34, -22, 22]) o.push({ t: 'gate', dx: 0, dz: z, dy: Math.abs(z) === 22 ? 0 : undefined }); for (let f = 0; f < 3; f++) { ring(o, f ? 'emb' : 'wallT', 6, 6, { dy: f * 3.3 }); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) o.push({ t: 'slab', dx: i * 4, dz: j * 4, dy: f * 3.3 + 3 }); if (f < 2) o.push({ t: 'pillar', dx: 2, dz: 2, dy: f * 3.3 }, { t: 'pillar', dx: -2, dz: -2, dy: f * 3.3 }, { t: 'pillar', dx: -2, dz: 2, dy: f * 3.3 }, { t: 'pillar', dx: 2, dz: -2, dy: f * 3.3 }); } for (const [x, z] of [[2, 2], [-2, -2], [-2, 2], [2, -2]]) o.push({ t: 'pillar', dx: x, dz: z, dy: 6.6 }); o.push({ t: 'mast', dx: 0, dz: 0, dy: 9.9 }, { t: 'cp', dx: -15, dz: 8, dy: 0 }, { t: 'ammo', dx: 16, dz: 12 }, { t: 'gen', dx: 15, dz: -4, dy: 0 }, { t: 'gen', dx: 19, dz: -4, dy: 0 }, { t: 'eSam', dx: -16, dz: -12, dy: 0 }, { t: 'eAc', dx: 16, dz: -13, dy: 0 }, { t: 'eHow', dx: -33, dz: 8 }, { t: 'eMortar', dx: 33, dz: 6 }, { t: 'eHmg', dx: -12, dz: -29 }, { t: 'eHmg', dx: 12, dz: -29 }, { t: 'eAtgm', dx: 30, dz: -26 }, { t: 'eAps', dx: 8, dz: 13, dy: 0 }, { t: 'jam', dx: -8, dz: 14, dy: 0 }); return o; } },
  trench: { name: 'Bunker line', r: 40, make() { const o = []; for (let i = -2; i <= 2; i++) { o.push({ t: i % 2 ? 'bunker' : 'eHmg', dx: i * 15, dz: Math.abs(i) * 3 }); o.push({ t: 'bagsH', dx: i * 15 + 6, dz: 1 }, { t: 'bags', dx: i * 15 - 6, dz: 1 }); } seg(o, 'wire', -40, -14, 40, -14); seg(o, 'wire', -40, -17, 40, -17); seg(o, 'teeth', -40, -24, 40, -24); for (let i = -3; i <= 3; i++) o.push({ t: i % 2 ? 'minesAT' : 'minesAP', dx: i * 10, dz: -31 }); o.push({ t: 'cp', dx: 0, dz: 22 }, { t: 'ammo', dx: 14, dz: 22 }, { t: 'eMortar', dx: -14, dz: 20 }, { t: 'gen', dx: 8, dz: 26 }, { t: 'camo', dx: -14, dz: 20 }); return o; } },
  camp: { name: 'Fortified camp', r: 40, make() { const o = []; ring(o, 'hesco', 30, 25, { gate: 4, gateS: 4 }); o.push({ t: 'gate', dx: 0, dz: -25 }, { t: 'gate', dx: 0, dz: 25 }); ring(o, 'wire', 38, 33, { gate: 5, gateS: 5 }); for (const [a, b] of [[-26, -21], [26, 21], [-26, 21], [26, -21]]) o.push({ t: 'tower', dx: a, dz: b }); o.push({ t: 'cp', dx: 0, dz: 0 }, { t: 'ammo', dx: -16, dz: -9 }, { t: 'fuel', dx: 17, dz: -12 }, { t: 'gen', dx: 11, dz: -12 }, { t: 'barracks', dx: -16, dz: 8 }, { t: 'kitchen', dx: 14, dz: 8 }, { t: 'eMortar', dx: -7, dz: -14 }, { t: 'eHmg', dx: 10, dz: 21, r: Math.PI }, { t: 'eHmg', dx: -10, dz: 21, r: Math.PI }, { t: 'radar', dx: 20, dz: 2 }, { t: 'eSam', dx: 8, dz: 12 }, { t: 'eAtgm', dx: -20, dz: 19, r: Math.PI }, { t: 'camo', dx: -7, dz: -14 }, { t: 'dTank', dx: 22, dz: 12 }); return o; } },
  arcology: { name: '20-story arcology', r: 16, sand: 1, make() { const o = []; for (let f = 0; f < 20; f++) { const y = f * 3.3; ring(o, f % 3 === 1 ? 'emb' : 'wallT', 8, 8, { dy: y, gate: f ? undefined : 2.2 }); for (let i = -1.5; i <= 1.5; i++) for (let j = -1.5; j <= 1.5; j++) { o.push({ t: 'slab', dx: i * 4, dz: j * 4, dy: y + 3 }); } for (const x of [-4, 0, 4]) for (const z of [-4, 0, 4]) o.push({ t: 'pillar', dx: x, dz: z, dy: y }); } o.push({ t: 'eAc', dx: -5, dz: -5, dy: 66 }, { t: 'eSam', dx: 5, dz: 5, dy: 66 }, { t: 'radar', dx: 5, dz: -5, dy: 66 }); return o; } },
  bastion: { name: 'Walled fortress with towers', r: 44, make() { const o = [], w = 34, d = 30, wall = (ax, az, bx, bz) => { const l = hyp(bx - ax, bz - az), n = Math.max(1, Math.round(l / 12)), L = Math.ceil(l / n * 10) / 10; for (let i = 0; i < n; i++) { const u = (i + .5) / n; o.push({ t: Math.abs(L - 12) < .11 ? 'ws12' : `ws12~${L}`, dx: ax + (bx - ax) * u, dz: az + (bz - az) * u, r: Math.atan2(-(bz - az), bx - ax) }); } }; wall(-w + 3, -d, -6.8, -d); wall(6.8, -d, w - 3, -d); wall(w, -d + 3, w, d - 3); wall(w - 3, d, 6.8, d); wall(-6.8, d, -w + 3, d); wall(-w, d - 3, -w, -d + 3); o.push({ t: 'gateH', dx: 0, dz: -d }, { t: 'gateH', dx: 0, dz: d, r: Math.PI }, { t: 'twSniper', dx: -w, dz: -d }, { t: 'twAc', dx: w, dz: -d }, { t: 'twMg', dx: -w, dz: d, r: Math.PI }, { t: 'twSam', dx: w, dz: d }, { t: 'twKeep', dx: 0, dz: 6 }, { t: 'cp', dx: -14, dz: 4 }, { t: 'ammo', dx: 16, dz: 8 }, { t: 'gen', dx: 14, dz: -8 }, { t: 'gen', dx: 18, dz: -8 }, { t: 'fuel', dx: 22, dz: -8 }, { t: 'barracks', dx: -18, dz: 18 }, { t: 'aid', dx: 17, dz: 19 }, { t: 'eMortar', dx: -14, dz: -14 }, { t: 'wire', dx: -14, dz: -44 }, { t: 'wire', dx: -19, dz: -44 }, { t: 'wire', dx: 14, dz: -44 }, { t: 'wire', dx: 19, dz: -44 }); return o; } },
  airfield: { name: 'Airfield, 144 m strip', r: 0, make() { const o = [{ t: 'rwEnd', dx: -60, dz: 0, dy: 0 }]; for (let i = -1; i < 3; i++) o.push({ t: 'rw', dx: i * 24 - 12, dz: 0, dy: 0 }); o.push({ t: 'rwEnd', dx: 60, dz: 0, r: Math.PI, dy: 0 }); for (let i = 0; i < 5; i++) o.push({ t: 'taxi', dx: -32 + i * 16, dz: 16, dy: 0 }); o.push({ t: 'helipad', dx: 58, dz: 20, dy: 0 }, { t: 'hangar', dx: -26, dz: 36 }, { t: 'hangar', dx: 2, dz: 36 }, { t: 'atc', dx: 26, dz: 34 }, { t: 'fuel', dx: 38, dz: 34 }, { t: 'gen', dx: 46, dz: 34 }, { t: 'eSam', dx: 58, dz: 38 }); return o; } },
  sky: { name: 'Sky bastion', r: 26, sand: 1, make() { const o = []; for (const [x, z] of [[-8, -8], [8, -8], [-8, 8], [8, 8]]) o.push({ t: 'float', dx: x, dz: z, dy: 34 }); ring(o, 'bags', 15, 15, { dy: 36 }); for (const [x, z] of [[-11, -11], [11, -11], [-11, 11], [11, 11]]) o.push({ t: 'eAc', dx: x, dz: z, dy: 36 }); o.push({ t: 'cp', dx: 0, dz: 0, dy: 36 }, { t: 'radar', dx: 7, dz: 0, dy: 36 }, { t: 'eSam', dx: -7, dz: 0, dy: 36 }, { t: 'eHow', dx: 0, dz: -10, dy: 36 }); return o; } },
  rail: { name: 'Railgun bastion', r: 24, sand: 1, make() { const o = []; ring(o, 'compo', 14, 14, { dy: 0, gate: 4 }); ring(o, 'wallT', 20, 20, { gate: 4 }); o.push({ t: 'eRail', dx: 0, dz: -4, dy: 0 }, { t: 'gen', dx: -8, dz: 8, dy: 0 }, { t: 'gen', dx: -4, dz: 8, dy: 0 }, { t: 'eAps', dx: 8, dz: 8, dy: 0 }); return o; } },
};
// Procedural fortress: rings, era and threat decide what is built.
export function procedural(o) {
  const r = mulberry(o.seed || Date.now()), out = [], w = 18 + o.size * 8, d = w * .85, inner = { ww2: 'wall', modern: 'hescoT', future: 'compo', star: 'wallT' }[o.era]; let R = w;
  for (let i = 0; i < o.rings; i++) { const t = i === 0 ? inner : i % 2 ? 'wire' : o.era === 'modern' ? 'hesco' : 'teeth'; ring(out, t, R, R * .85, { gate: 4.5, gateS: 4.5, alt: t === 'wall' || t === 'wallT' ? ['emb', 3] : null }); if (i === 0) out.push({ t: 'gate', dx: 0, dz: -R * .85 }, { t: 'gate', dx: 0, dz: R * .85 }); R += 8; }
  const slots = []; for (let x = -w + 7; x <= w - 7; x += 9) for (let z = -d + 7; z <= d - 7; z += 9) if (Math.abs(x) > 5 || Math.abs(z) < 6) slots.push([x, z]); slots.sort(() => r() - .5); const c = slots.reduce((a, b) => hyp(...a) < hyp(...b) ? a : b); slots.splice(slots.indexOf(c), 1); out.push({ t: 'cp', dx: c[0], dz: c[1] });
  const want = ['ammo', 'gen', ...({ air: ['eSam', 'eAc', 'radar', 'jam', 'eAps', 'eSam'], armor: ['eAtgm', 'eAtgm', 'eHow', 'mast', 'eAtgm', 'eAc'], infantry: ['eHmg', 'eHmg', 'eMortar', 'tower', 'eHmg', 'acou'] }[o.threat]), 'aid', 'barracks', 'fuel', 'eMortar', 'tower', 'kitchen']; if (o.era === 'future') want.splice(3, 0, 'snEye', ...{ infantry: ['snHmg', 'snPop'], armor: ['snAt', 'eRobot'], air: ['snAir', 'eRobot'] }[o.threat]); for (const t of want) { const s = slots.pop(); if (!s) break; out.push({ t, dx: s[0], dz: s[1] }); } return out;
}
export const helpers = { seg, ring };
