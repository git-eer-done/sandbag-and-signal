// Buildings with more than one floor: squads find the stairs by themselves, floors can be shown one at a time, and the rail hub's station is built here.
import { G, rnd, hyp, clamp, Heap } from './util.js';
import { W, height, findPath, navAt, H2, K, S } from './world.js';
import { pieces, place, near, blockAt, floorAt, remove, toWorld } from './build.js';
import { units, order } from './units.js';

const high = (x, z, y) => y !== undefined && y > height(x, z) + 1.2, DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
// One metre on foot from a spot on any floor. Returns the new height, or null where a soldier cannot go.
function pace(x, z, y, nx, nz) {
  const a = floorAt((x + nx) / 2, (z + nz) / 2, y); if (y - a > .8) return null; const b = floorAt(nx, nz, a); if (a - b > .8 || Math.abs(nx) > H2 - 3 || Math.abs(nz) > H2 - 3) return null;
  return blockAt(nx, nz, b, .3) ? null : b;
}
// Walking along an open edge costs extra, so squads keep to the middle of stairs and floors.
const brink = (x, z, y) => { if (y < height(x, z) + .5) return 0; let n = 0; for (let i = 0; i < 4; i++) if (floorAt(x + DIRS[i][0] * 1.1, z + DIRS[i][1] * 1.1, y) < y - 1) n++; return n * 2; };
// Search across floors and stairs. Without a target height it looks for the best way down to open ground.
function climbPath(x0, y0, z0, tx, tz, ty) {
  const open = new Heap(), best = new Map(), key = (i, j, y) => ((i + 400) * 801 + j + 400) * 256 + clamp(Math.round((y - y0) * 2) + 128, 0, 255), down = ty === undefined, h = (x, z) => hyp(x - tx, z - tz) * (down ? .8 : 1);
  const first = { i: 0, j: 0, y: y0, g: 0, p: null }; best.set(key(0, 0, y0), 0); open.push(h(x0, z0), first); let n = 0;
  while (open.size && n++ < 9000) {
    const a = open.pop(), x = x0 + a.i, z = z0 + a.j; if (a.g > best.get(key(a.i, a.j, a.y))) continue; const ground = a.y < height(x, z) + .3;
    if (down ? ground && !(G.navBlock(x, z) > 0) && navOk(x, z) : hyp(x - tx, z - tz) < 1.1 && Math.abs(a.y - ty) < 1) { const out = []; for (let q = a; q; q = q.p) out.push({ x: x0 + q.i, z: z0 + q.j, y: q.y }); return out.reverse(); }
    if (ground && a.p) continue;
    for (const [dx, dz] of DIRS) { const i = a.i + dx, j = a.j + dz; if (Math.abs(i) > 399 || Math.abs(j) > 399) continue; const y = pace(x, z, a.y, x + dx, z + dz); if (y === null) continue; const g = a.g + (dx && dz ? 1.414 : 1) + brink(x + dx, z + dz, y), k = key(i, j, y); if (g < (best.get(k) ?? 1e9) - 1e-6) { best.set(k, g); open.push(g + h(x + dx, z + dz), { i, j, y, g, p: a }); } }
  } return null;
}
const navOk = (x, z) => { const c = S / navN(); return navAt(clamp(Math.floor((x + H2) / c), 0, navN() - 1), clamp(Math.floor((z + H2) / c), 0, navN() - 1)) > 0; }, navN = () => G.NAV();
const thin = l => l.filter((p, i) => !i || i === l.length - 1 || Math.abs((l[i + 1].x - p.x) - (p.x - l[i - 1].x)) + Math.abs((l[i + 1].z - p.z) - (p.z - l[i - 1].z)) > .01);
// Where an order leads, if that is above the ground.
export function goal(o) { if (o.k === 'man' && o.p && o.p.def.posts && o.p.y > height(o.p.x, o.p.z) + 1.2) { const [x, z] = toWorld(o.p, 0, o.p.def.size[2] / 2 + 1.2); return { x, z, y: o.p.y }; } const y = o.y ?? (o.u?.members && !o.u.post ? o.u.y : undefined), x = o.u && o.y === undefined ? o.u.x : o.x, z = o.u && o.y === undefined ? o.u.z : o.z; return high(x, z, y) ? { x, z, y } : { x: o.x, z: o.z }; }
G.levelRoute = (u, cost) => {
  const t = goal(u.order), from = high(u.x, u.z, u.y); if (!from && t.y === undefined) return null; if (G.navBlock(u.x, u.z) === -1 && t.y === undefined) return null;
  if (from && t.y !== undefined) { const l = climbPath(u.x, u.y, u.z, t.x, t.z, t.y); if (l) return [...thin(l), { x: t.x, z: t.z }]; }
  let a = null, b = null; if (from) { a = climbPath(u.x, u.y, u.z, t.x, t.z); if (!a) return null; } const e = a ? a.at(-1) : u;
  if (t.y !== undefined) { const fy = floorAt(t.x, t.z, t.y + .4); b = climbPath(t.x, fy, t.z, e.x, e.z); if (!b) return null; b.reverse(); }
  const to = b ? b[0] : t, g = findPath(e.x, e.z, to.x, to.z, cost, false); if (!g.length && hyp(e.x - to.x, e.z - to.z) > 3) return null; if (g.more) return a ? [...thin(a), ...g] : g;
  if (b && g.length && hyp(g.at(-1).x - to.x, g.at(-1).z - to.z) > 7) return null; const r = [...(a ? thin(a) : []), ...g]; if (b) r.push(...thin(b), { x: t.x, z: t.z }); return r;
};

// ---------- the station ----------
// Trackbed, platforms, a mezzanine level with the eastern terrace, and a ticket hall on top of that.
const Y = 4.62, F = 4.4;
export function station() {
  const X = 92 * K - 69, n = (t, x, z, y, r = 0) => place({ t, x, z, y, r, side: 'n' }), st = [[X - 3.9, -10, 0, -Math.PI / 2], [X + 35, 42.9, 0, 0], [X + 21, -29.9, 0, Math.PI], [X - 45.9, 19.5, 0, -Math.PI / 2], [X + 10.1, -6.5, 1, -Math.PI / 2], [X + 59.9, 10, 1, Math.PI / 2]];
  const box = (x, z) => x > X - 1 && x < X + 71 && Math.abs(z) < 27; for (const p of [...pieces.values()]) if (p.side === 'n' && ((p.t === 'pier' && st.some(s => hyp(p.x - s[0], p.z - s[1]) < 5.5)) || p.t !== 'pier' && box(p.x, p.z))) remove(p);
  const bays = []; for (let i = 0; i < 5; i++) for (const z of [-19.5, -6.5, 6.5, 19.5]) bays.push([X + 7 + i * 14, z, 0]); for (let i = 1; i < 4; i++) bays.push([X + 7 - i * 14, 19.5, 0]); bays.push([X + 35, 32.5, 0]); for (let i = 1; i < 4; i++) for (const z of [-6.5, 6.5]) bays.push([X + 7 + i * 14, z, 1]);
  for (const [x, z, l] of bays) n('stBay', x, z, Y + l * F); for (const [x, z, l, r] of st) n('stStair', x, z, Y + l * F, r);
  // Railings wherever a floor ends, except at the head of a flight of stairs.
  const has = (x, z, l) => bays.some(b => b[2] === l && Math.abs(b[0] - x) < 7 && Math.abs(b[1] - z) < 6.5), head = (x, z, l) => st.some(s => s[2] === l && hyp(s[0] - Math.sin(s[3]) * 3.9 - x, s[1] - Math.cos(s[3]) * 3.9 - z) < 3);
  for (const [x, z, l] of bays) for (const [a, b, w] of [[0, -6.4, 14], [0, 6.4, 14], [-6.9, 0, 13], [6.9, 0, 13]]) { if (has(x + a * 1.1, z + b * 1.1, l) || !l && x + a > 92 * K - 2) continue; for (let k = -1.5; k < 2; k++) { const q = k * w / 4, px = x + (a ? a : q), pz = z + (a ? q : b); if (!head(px, pz, l)) n('stRail', px, pz, Y + (l + 1) * F, a ? Math.PI / 2 : 0); } }
  const M = Y + F, T = M + F; for (const [x, z, r] of [[22, -9.5, 0], [50, 9.5, Math.PI]]) n('stBooth', X + x, z, T, r); for (const z of [-3.2, 3.2]) n('stGate', X + 35, z, T, Math.PI / 2); for (const [x, z] of [[20, 7], [44, -7], [52, -3]]) n('stBench', X + x, z, T); n('stBooth', X + 8, 19, M, Math.PI); for (const [x, z] of [[14, -16], [62, -17], [58, 16], [30, 19]]) n('stBench', X + x, z, M); for (const [x, z] of [[10, 13], [30, 21], [44, -10], [64, 14]]) n('stBench', X + x, z, Y);
  for (const z of [-21.5, 4.5]) for (let i = 0; i < 5; i++) n('track', X + 7 + i * 12, z, undefined, Math.PI / 2);
}
export const FLOORS = () => { const l = []; for (const p of pieces.values()) if (p.t === 'stBay' && !l.some(y => Math.abs(y - p.top) < .8)) l.push(p.top); return l.sort((a, b) => a - b); };
// Hide everything above one floor. 0 is the trackbed and platforms; null shows the whole building.
export function showFloor(i) { const l = FLOORS(); G.floorAt_ = i; G.floorCut = i === null || i >= l.length ? null : l[i] - .75; }
G.resets.push(() => { G.floorCut = null; G.floorAt_ = null; });
// Attackers on foot sometimes take the upper floors instead of the tracks.
let tt = 0, pool = null, poolT = 0; G.resets.push(() => { pool = null; poolT = 0; });
G.ticks.push(dt => {
  if ((tt += dt) < 3 || G.title) return; tt = 0; if (!pool || G.time > poolT) { pool = [...pieces.values()].filter(p => p.t === 'stBay'); poolT = G.time + 20; } if (!pool.length) return;
  for (const u of units) { if (!(u.side > 0) || u.dead || u.kind !== 'inf' || u.upTry || u.post || u.tgt || u.order.k !== 'attack' || u.order.x === undefined) continue; const c = pool.filter(p => !p.gone && hyp(p.x - u.x, p.z - u.z) < 75); if (!c.length) continue; u.upTry = 1; if (Math.random() > .4) continue; const p = c[Math.random() * c.length | 0], x = p.x + rnd(-3, 3), z = p.z + rnd(-3, 3), y = p.top; if (blockAt(x, z, y, .5) || Math.abs(floorAt(x, z, y + .3) - y) > .3) continue; order(u, { k: 'move', x, z, y, now: 1, next: { ...u.order } }); }
});
