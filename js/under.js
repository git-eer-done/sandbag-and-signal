// Underground: galleries the player digs, squads that move and fight in them, charges, and enemy sappers.
import * as T from '../vendor/three.module.min.js';
import { G, clamp, hyp, rnd, turnTo, angDiff } from './util.js';
import { height, L, H2 } from './world.js';
import { pieces } from './build.js';
import { units, spawn, layout } from './units.js';
import { boom } from './ballistics.js';
import { part, fx } from './fx.js';

export const DEEP = 6, dig = { segs: [], ch: [], foe: null, v: 0 };
export const ugy = G.ugy = (x, z) => height(clamp(x, -(H2 - 2), H2 - 2), clamp(z, -(H2 - 2), H2 - 2)) - DEEP;
const seg = (ax, az, bx, bz, s, p) => ({ ax, az, bx, bz, s, p, L: hyp(bx - ax, bz - az), heard: s === 0 ? 1 : 0 });
const on = (q, x, z) => { const dx = q.bx - q.ax, dz = q.bz - q.az, t = clamp(((x - q.ax) * dx + (z - q.az) * dz) / (q.L * q.L || 1)), X = q.ax + dx * t, Z = q.az + dz * t; return { t, x: X, z: Z, d: hyp(X - x, Z - z), q }; };
export const nearest = (x, z, f = () => true) => { let b = null; for (const q of dig.segs) if (q.p >= 1 && f(q)) { const o = on(q, x, z); if (!b || o.d < b.d) b = o; } return b; };
export const portals = s => [...pieces.values()].filter(p => p.def.role === 'tunnel' && p.side === s && p.built >= 1);
// Cut a finished gallery where another one meets it, so squads can turn the corner.
function split(q, x, z) { if (hyp(q.ax - x, q.az - z) < .6 || hyp(q.bx - x, q.bz - z) < .6) return; const r = seg(x, z, q.bx, q.bz, q.s, 1); r.heard = q.heard; q.bx = x; q.bz = z; q.L = hyp(q.bx - q.ax, q.bz - q.az); dig.segs.push(r); }
function finish(q) {
  q.p = 1; dig.v++; for (const r of [...dig.segs]) { if (r === q || r.p < 1) continue; for (const [x, z] of [[q.ax, q.az], [q.bx, q.bz]]) { const o = on(r, x, z); if (o.d < 1.6) split(r, o.x, o.z); } const d = (q.bx - q.ax) * (r.bz - r.az) - (q.bz - q.az) * (r.bx - r.ax); if (Math.abs(d) < 1e-6) continue; const t = ((r.ax - q.ax) * (r.bz - r.az) - (r.az - q.az) * (r.bx - r.ax)) / d, u = ((r.ax - q.ax) * (q.bz - q.az) - (r.az - q.az) * (q.bx - q.ax)) / d; if (t > .01 && t < .99 && u > .01 && u < .99) { const x = q.ax + (q.bx - q.ax) * t, z = q.az + (q.bz - q.az) * t; if (r.s !== q.s) r.heard = q.heard = 1; split(r, x, z); split(q, x, z); if (r.s !== q.s) { G.say(0, 'Our gallery has broken into an enemy tunnel. Expect a fight down there', 'warn', { x, z }); } } }
}
export function startAt(x, z, s = 0) { for (const p of portals(s)) if (hyp(p.x - x, p.z - z) < 6.5) return { x: p.x, z: p.z }; const o = nearest(x, z, q => q.s === s); return o && o.d < 3.5 ? { x: o.x, z: o.z } : null; }
export function digTo(a, b, s = 0, now) { const q = seg(a.x, a.z, b.x, b.z, s, now ? 1 : 0); if (q.L < 2) return null; dig.segs.push(q); dig.v++; if (now) finish(q); return q; }
export function charge(x, z, s = 0) { const o = nearest(x, z, q => q.s === s || q.heard); if (!o || o.d > 4) return false; dig.ch.push({ x: o.x, z: o.z, s }); dig.v++; return true; }
export function collapse(x, z, r) { let n = 0; for (let i = dig.segs.length - 1; i >= 0; i--) { const q = dig.segs[i]; if (on(q, x, z).d < r) { dig.segs.splice(i, 1); n++; } } for (const u of [...units]) if (u.ug && !u.dead && hyp(u.x - x, u.z - z) < r + 2) for (const m of [...u.members]) if (m.st < 2 && Math.random() < .85) G.hitUnit(u, { m, dmg: 5, w: {} }); if (dig.foe && hyp(dig.foe.x - x, dig.foe.z - z) < r + 4) stopFoe('The enemy tunnel caved in'); dig.v++; return n; }
export function setOff(s = 0) { const l = dig.ch.filter(c => c.s === s); dig.ch = dig.ch.filter(c => c.s !== s); l.forEach((c, i) => G.later(i * .25, () => { collapse(c.x, c.z, 9); boom(c.x, height(c.x, c.z) - .5, c.z, 190, { side: s, delay: 1 }); })); return l.length; }
function stopFoe(why) { const f = dig.foe; if (!f) return; dig.foe = null; if (f.u && !f.u.dead) { f.u.dead = true; f.u.diedAt = -999; G.sides[1].lost++; } G.say(0, why, 'good', f); }

// ---------- finding a way through ----------
function way(x, z, gx, gz) {
  const a = nearest(x, z), b = nearest(gx, gz); if (!a || !b) return null; if (a.q === b.q) return [{ x: b.x, z: b.z }]; const K = (x, z) => Math.round(x * 2) + ',' + Math.round(z * 2), N = new Map(), link = (k, x, z, k2, x2, z2, d) => { if (!N.has(k)) N.set(k, { x, z, e: [], d: Infinity }); if (!N.has(k2)) N.set(k2, { x: x2, z: z2, e: [], d: Infinity }); N.get(k).e.push([k2, d]); N.get(k2).e.push([k, d]); };
  for (const q of dig.segs) if (q.p >= 1) link(K(q.ax, q.az), q.ax, q.az, K(q.bx, q.bz), q.bx, q.bz, q.L); const S = N.get(K(a.q.ax, a.q.az)), E = N.get(K(a.q.bx, a.q.bz)); S.d = a.t * a.q.L; E.d = Math.min(E.d, (1 - a.t) * a.q.L); const open = new Set(N.values()), from = new Map();
  for (; open.size;) { let c = null; for (const n of open) if (!c || n.d < c.d) c = n; open.delete(c); if (c.d === Infinity) break; for (const [k, d] of c.e) { const n = N.get(k); if (c.d + d < n.d) { n.d = c.d + d; from.set(n, c); } } }
  const A = N.get(K(b.q.ax, b.q.az)), B = N.get(K(b.q.bx, b.q.bz)), da = A.d + b.t * b.q.L, db = B.d + (1 - b.t) * b.q.L; if (Math.min(da, db) === Infinity) return null; const out = [{ x: b.x, z: b.z }]; for (let n = da < db ? A : B, g = 0; n && g++ < 400; n = from.get(n)) out.unshift({ x: n.x, z: n.z }); return out;
}
// A clear view along the galleries.
export function inLine(a, b) { const d = hyp(b.x - a.x, b.z - a.z); if (d > 26) return false; for (let t = 1; t < d; t += 1.4) { const o = nearest(a.x + (b.x - a.x) * t / d, a.z + (b.z - a.z) * t / d); if (!o || o.d > 1.4) return false; } return true; }

// ---------- squads below ground ----------
const wasEnter = G.enterTunnel; G.enterTunnel = (u, p) => { const o = nearest(p.x, p.z); if (!o || o.d > 5 || !u.members) return wasEnter(u, p); u.ug = 1; u.ugp = null; u.x = o.x; u.z = o.z; u.y = ugy(u.x, u.z); u.post = null; u.path = null; u.order = { k: 'hold' }; file(u); if (u.side === 0) G.say(0, `${u.call} is in the galleries. Turn on Look underground to lead them`, 'info', u); };
const file = u => { let i = 0; const s = Math.sin(u.yaw), c = Math.cos(u.yaw); for (const m of u.members) { if (m.st >= 2) continue; const k = i++, X = u.x + s * k * 1.05 + c * (k % 2 ? .35 : -.35), Z = u.z + c * k * 1.05 - s * (k % 2 ? .35 : -.35), o = nearest(X, Z); m.x = o && o.d > .8 ? o.x : X; m.z = o && o.d > .8 ? o.z : Z; m.y = ugy(m.x, m.z); } };
export function surface(u, x, z) { u.ug = 0; u.ugp = null; u.x = x; u.z = z; u.y = height(x, z); u.order = { k: 'hold' }; for (const m of u.members) if (m.st < 2) { m.x = x; m.z = z; m.y = u.y; } layout(u, 99); }
G.ugUnit = (u, dt) => {
  u.y = ugy(u.x, u.z); u.vx = u.vz = 0; u.tgt = null; for (const m of u.members) if (m.st === 1 && (m.t += dt) > 200) m.st = 2; if (!u.alive) return; if (!nearest(u.x, u.z)) return surface(u, u.x, u.z);
  const o = u.order; if (o.x !== undefined && !['hold', 'fire'].includes(o.k)) {
    if (u.ugk !== o) { u.ugk = o; const pt = portals(u.side).find(p => hyp(p.x - o.x, p.z - o.z) < 8); u.ugx = pt || null; u.ugp = way(u.x, u.z, pt ? pt.x : o.x, pt ? pt.z : o.z); u.ugi = 0; if (!u.ugp) { u.order = { k: 'hold' }; if (u.side === 0) G.toast?.('No gallery leads there'); return; } }
    const foe = units.some(v => v.ug && v.side !== u.side && !v.dead && v.alive && hyp(v.x - u.x, v.z - u.z) < 15 && inLine(u, v)); if (!foe && u.supp < .8) { let v = u.t.speed * .75 * dt * (1 - u.fat * .4); while (v > 0 && u.ugi < u.ugp.length) { const n = u.ugp[u.ugi], dx = n.x - u.x, dz = n.z - u.z, d = hyp(dx, dz); if (d < .05) { u.ugi++; continue; } const s = Math.min(d, v); u.x += dx / d * s; u.z += dz / d * s; u.yaw = turnTo(u.yaw, Math.atan2(-dx, -dz), dt * 7); v -= s; } }
    if (u.ugi >= u.ugp.length) { const p = u.ugx; u.order = { k: 'hold' }; if (p && !p.gone) { surface(u, p.x + p.s * 5, p.z + p.c * 5); if (u.side === 0) G.say(0, `${u.call} came up at the tunnel entrance`, 'info', u); return; } }
  }
  file(u); if ((u.ugt = (u.ugt || 0) - dt) > 0) return; u.ugt = .5; let b = null, bd = 27; for (const v of units) if (v.ug && v.side !== u.side && !v.dead && v.alive) { const d = hyp(v.x - u.x, v.z - u.z); if (d < bd && inLine(u, v)) { bd = d; b = v; } } if (!b || u.roe === 'hold') return;
  u.yaw = Math.atan2(-(b.x - u.x), -(b.z - u.z)); const m = b.members.find(q => q.st === 0), k = Math.min(3, u.alive) / 3; G.suppress(b, .1); fx.muzzle(u.x, u.y + 1.3, u.z, (b.x - u.x) / (bd || 1), 0, (b.z - u.z) / (bd || 1), .8); G.audio?.shot('rifle', u.x, u.y, u.z); part(b.x, b.y + 1, b.z, { l: .4, s0: .3, s1: 1, c: 0xb59a6a, a: .5 }); if (m && Math.random() < .34 * k * (1.2 - bd / 34) * (1 - u.supp * .5) * (.8 + u.xp * .5)) G.hitUnit(b, { m, dmg: 1.6, w: {}, side: u.side, src: u });
};

// ---------- enemy sappers ----------
export function sappers(quiet) { if (dig.foe) return false; const b = G.base(0), a = rnd(-.6, .6), x = clamp(b.x + Math.sin(a) * 78, -(H2 - 15), H2 - 15), z = b.z - Math.cos(a) * 78, u = spawn('eng', x, z, 1, { call: 'Enemy sappers' }); u.ug = 1; const bend = { x: x + (b.x - x) * .5 + rnd(-14, 14), z: z + (b.z - z) * .5 }; dig.foe = { u, x, z, i: 0, pts: [bend, { x: b.x + rnd(-6, 6), z: b.z + rnd(-6, 2) }], from: { x, z }, hush: 0 }; dig.foe.q = digTo(dig.foe.from, bend, 1); if (!quiet) G.say(0, 'Something is digging in the north. Seismic sensors, or a gallery of your own, will place it', 'warn'); return true; }
function foeTick(dt) {
  const f = dig.foe; if (!f) return; if (f.u.dead || !f.u.alive) return stopFoe('The enemy sappers were stopped underground'); const q = f.q;
  if (f.load !== undefined) { if ((f.load -= dt) <= 0) { const { x, z } = f; dig.foe = null; f.u.dead = true; f.u.diedAt = -999; collapse(x, z, 10); boom(x, height(x, z) - .5, z, 300, { side: 1, delay: 1 }); G.say(0, 'An enemy mine went off under the base', 'loss', { x, z }); } return; }
  const busy = units.some(v => v.ug && v.side === 0 && v.alive && hyp(v.x - f.u.x, v.z - f.u.z) < 20 && inLine(f.u, v)); if (!busy) q.p = Math.min(1, q.p + dt * .85 / q.L); f.x = q.ax + (q.bx - q.ax) * q.p; f.z = q.az + (q.bz - q.az) * q.p; const k = Math.max(0, q.p - 2 / q.L); f.u.x = q.ax + (q.bx - q.ax) * k; f.u.z = q.az + (q.bz - q.az) * k; f.u.yaw = Math.atan2(-(q.bx - q.ax), -(q.bz - q.az));
  if ((f.hush -= dt) < 0) { let h = null; for (const p of pieces.values()) if (p.side === 0 && p.def.sensor?.t === 'seismic' && p.built >= 1 && p.live !== false && hyp(p.x - f.x, p.z - f.z) < Math.max(45, p.def.sensor.r)) h = 'Seismic sensor'; if (!h) { const o = nearest(f.x, f.z, r => r.s === 0); if (o && o.d < 24) h = 'Listeners in our gallery'; } if (h) { f.hush = 22; for (const r of dig.segs) if (r.s === 1) r.heard = 1; dig.v++; const b = G.base(0); G.say(0, `${h}: enemy digging, ${Math.round(hyp(f.x - b.x, f.z - b.z))} m from the command post. Dig to meet it, or lay a charge beside it`, 'warn', f); } }
  if (q.p >= 1) { finish(q); if (++f.i < f.pts.length) f.q = digTo(f.pts[f.i - 1], f.pts[f.i], 1); else { f.load = 22; for (const r of dig.segs) if (r.s === 1) r.heard = 1; dig.v++; G.say(0, 'Digging has stopped under the base: they are loading a mine. 22 seconds', 'warn', f); } }
}
let slow = 0, plan = 0;
export function tickUnder(dt) {
  if (dig.segs.length || dig.foe) { let r = 0; for (const u of units) if (u.side === 0 && u.t.build && !u.dead && !u.ug) r += .5; for (const q of dig.segs) if (q.p < 1 && q.s === 0) { q.p = Math.min(1, q.p + dt * (1.6 + Math.min(3, r)) / q.L * (G.opts.free && G.instant !== false ? 40 : 1)); if (q.p >= 1) { finish(q); if (!G.opts.free) G.say(0, 'Gallery finished', 'info', { x: q.bx, z: q.bz }); } break; } foeTick(dt); }
  if ((slow += dt) < 5) return; slow = 0; if (G.mode === 'hold' && G.phase === 'fight' && !G.title && !plan && !G.over && G.time > 330 && Math.random() < .035) { plan = 1; sappers(); }
}
export function resetUnder() { dig.segs.length = dig.ch.length = 0; dig.foe = null; dig.v++; plan = 0; look(false); }
export const saveUnder = () => ({ s: dig.segs.filter(q => q.s === 0 || q.p >= 1).map(q => [q.ax, q.az, q.bx, q.bz].map(v => +v.toFixed(1)).concat(q.s, +q.p.toFixed(2), q.heard)), c: dig.ch.map(c => [+c.x.toFixed(1), +c.z.toFixed(1), c.s]) });
export function loadUnder(o) { if (!o || !Array.isArray(o.s)) return; for (const a of o.s.slice(0, 600)) if (Array.isArray(a) && a.every(Number.isFinite)) { const q = seg(a[0], a[1], a[2], a[3], a[4], a[5]); q.heard = a[6]; dig.segs.push(q); } for (const c of (o.c || []).slice(0, 60)) if (c.every(Number.isFinite)) dig.ch.push({ x: c[0], z: c[1], s: c[2] }); dig.v++; }

// ---------- the view below ----------
let grp = null, drawn = -1; export function look(v) { G.ugView = !!v; const t = L.terr; if (!t) return; for (const [m, o] of [[t, .2], [L.tree, .1]]) if (m) { m.transparent = !!v; m.opacity = v ? o : 1; if (m.alphaMap || m === L.tree) m.alphaTest = v ? .04 : .42; m.depthWrite = !v; m.needsUpdate = true; } if (L.water) L.water.material.opacity = v ? .1 : .84; if (grp) grp.visible = !!v; }
const M = new T.Matrix4(), Q = new T.Quaternion(), UP = new T.Vector3(0, 1, 0), P = new T.Vector3(), Sc = new T.Vector3(), Cl = new T.Color(); let beams = null, lamps = null;
export function drawUnder() {
  if (!G.scene || !G.ugView) return; if (!grp || grp.parent !== G.scene) { grp = new T.Group(); beams = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshLambertMaterial({ emissive: 0x2a2114 }), 9000); lamps = new T.InstancedMesh(new T.SphereGeometry(.16, 8, 6), new T.MeshBasicMaterial({ color: 0xffd37a }), 900); beams.frustumCulled = lamps.frustumCulled = false; grp.add(beams, lamps); G.scene.add(grp); drawn = -1; } grp.visible = true;
  if (drawn === dig.v && !dig.segs.some(q => q.p < 1)) return; drawn = dig.v; let n = 0, k = 0; const put = (x, y, z, sx, sy, sz, a, c) => { if (n >= 9000) return; M.compose(P.set(x, y, z), Q.setFromAxisAngle(UP, a), Sc.set(sx, sy, sz)); beams.setMatrixAt(n, M); beams.setColorAt(n++, Cl.setHex(c)); };
  for (const q of dig.segs) { if (!q.heard && !G.opts.reveal) continue; const a = Math.atan2(q.bx - q.ax, q.bz - q.az), len = q.L * q.p, st = Math.max(1, Math.round(len / 2)), s = Math.sin(a), c = Math.cos(a), foe = q.s === 1; for (let i = 0; i < st; i++) { const d = (i + .5) * len / st, x = q.ax + s * d, z = q.az + c * d, y = ugy(x, z), l = len / st; put(x, y - .08, z, 2, .16, l, a, foe ? 0x8c3a26 : 0x6d5636); for (const e of [-1, 1]) { put(x + c * e * 1.02, y + .35, z - s * e * 1.02, .1, .7, l, a, 0x7a6242); put(x + c * e * .95, y + 1, z - s * e * .95, .16, 2, .16, a, 0xa98858); } put(x, y + 2.02, z, 2.1, .18, .2, a, 0xa98858); if (i % 4 === 1 && k < 900) { lamps.setMatrixAt(k++, M.makeTranslation(x, y + 1.8, z)); } } }
  for (const c of dig.ch) { const y = ugy(c.x, c.z); for (let i = 0; i < 6; i++) put(c.x + (i % 3 - 1) * .5, y + .25 + (i / 3 | 0) * .45, c.z, .45, .4, .6, 0, c.s ? 0x7c2618 : 0xc9502e); } if (dig.foe && dig.foe.q.heard) put(dig.foe.x, ugy(dig.foe.x, dig.foe.z) + 1, dig.foe.z, .5, 2, .5, 0, 0xff5b2e);
  beams.count = n; lamps.count = k; beams.instanceMatrix.needsUpdate = lamps.instanceMatrix.needsUpdate = true; if (beams.instanceColor) beams.instanceColor.needsUpdate = true;
}
void [angDiff];
