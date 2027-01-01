// What soldiers carry, shown as it runs down: vest pouches, rockets on the back, grenades, magazine changes and what is left on the ground.
import * as T from '../vendor/three.module.min.js';
import { G, clamp, rnd, pick, hyp, TAU } from './util.js';
import { WPN } from './data.js';
import { height } from './world.js';
import { units } from './units.js';
import { floorAt } from './build.js';
import { boom } from './ballistics.js';
import { part, fx } from './fx.js';

export const litter = []; const drop = (k, m, side = .5) => { if (G.title) return; const a = rnd(TAU), x = m.x + Math.cos(a) * side, z = m.z + Math.sin(a) * side; litter.push({ k, x, z, y: floorAt(x, z, m.y + .5), a: rnd(TAU), n: 1 }); if (litter.length > 420) litter.splice(0, 60); };
G.resets.push(() => { litter.length = 0; dirty = true; }); let dirty = true;

// Who fires: the gunner for a rocket, otherwise someone who is not changing magazines.
G.shooter = (u, d) => { const l = u.members.filter(m => !m.st); if (!l.length) return u.members[0]; if (d === WPN.rpg && l[1]) return l[1]; if (d?.ammo === 'atgm' || d?.ammo === 'sam') return l[0]; return pick(l.filter(m => !(m.rl > G.time))) || pick(l); };
G.spend = (u, w, m) => {
  const d = w.d; if (!m || u.piece || u.t.robot) return; if (['atgm', 'sam'].includes(d.ammo)) { drop('tube', m, 1); m.rl = G.time + 5; return; }
  if (d === WPN.rpg) { m.rl = G.time + clamp(w.next * .7, 2, 6); if (!(u.ammo.rpg > 0)) drop('tube', m, .8); return; }
  if (d.dmg > 2.5 || d.he || !(d.rof > .3)) return; const belt = d.rof >= 6;
  if (!(u.ammo[d.ammo] > 0)) { for (const q of u.members) if (!q.st && !q.gun && !belt) { q.gun = 1; drop('gun', q, .6); } return; }
  // One shot in the rules stands for the whole squad firing, so others use up rounds as well.
  for (const q of belt ? [m] : u.members) { if (q.st || q.rl > G.time || q !== m && Math.random() > .35) continue; q.mag = (q.mag ?? Math.ceil(rnd(.3, 1) * (belt ? 100 : 6))) - 1; if (q.mag > 0) continue; q.mag = belt ? 100 : 6; q.rl = G.time + rnd(2.1, 2.8); drop(belt ? 'box' : 'mag', q); q.gun = 0; }
};
// Share of a full load left, as four pouches.
export const pouches = u => { const k = u.t.ammo?.a556 ? 'a556' : u.w[0]?.d.ammo, full = u.t.ammo?.[k]; return G.opts.infAmmo || !full ? 4 : Math.ceil(clamp(u.ammo[k] / full) * 4); };
export const grenades = u => u.gn ?? (THROW.has(u.type) ? 4 : 0);
const THROW = new Set(['rifle', 'breach', 'eng', 'gi44']);
// Grenades are thrown at infantry close by, never when friends stand near the target.
let gt = 0; G.ticks.push(dt => {
  if ((gt += dt) < .5) return; gt = 0;
  for (const u of units) {
    if (!THROW.has(u.type) || u.dead || u.kind !== 'inf' || !u.alive || u.post || u.supp > .7 || G.possess === u) continue;
    if (u.gn < 4 && G.time > (u.gnR || 0) && u.ammo.a556 > (u.t.ammo?.a556 || 1e9) * .95) { u.gn++; u.gnR = G.time + 12; }
    const t = u.tgt; if (!t || !t.members || t.dead || !t.alive || u.roe === 'hold' || G.truce > G.time || !(grenades(u) > 0) || G.time < (u.gnT || 0)) continue; const d = hyp(t.x - u.x, t.z - u.z); if (d < 11 || d > 30 || Math.abs(t.y - u.y) > 5) continue;
    if (units.some(q => q.side !== t.side && !q.dead && q.kind !== 'air' && hyp(q.x - t.x, q.z - t.z) < 10)) continue;
    u.gn = grenades(u) - (G.opts.infAmmo ? 0 : 1); u.gnT = G.time + rnd(9, 15); const m = pick(u.members.filter(q => !q.st)), e = pick(t.members.filter(q => q.st < 2)) || t, x = e.x + rnd(-2.5, 2.5), z = e.z + rnd(-2.5, 2.5), y = floorAt(x, z, e.y + .6), f = 1.5, side = u.side; if (!m) continue; m.thr = G.time + .7;
    part(m.x, m.y + 1.7, m.z, { vx: (x - m.x) / f, vz: (z - m.z) / f, vy: (y - m.y - 1.7) / f + 4.9 * f, g: 9.8, l: f, s0: .12, s1: .12, c: 0x2d3426, a: 1 }); G.later(f + .6, () => boom(x, y + .15, z, .18, { side, src: u, nocrater: 1 })); void fx;
  }
});

// ---------- drawing what lies on the ground ----------
let P = null; const M4 = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), V1 = new T.Vector3(), ONE = new T.Vector3(1, 1, 1);
const SHAPE = { mag: () => new T.BoxGeometry(.06, .05, .2), box: () => new T.BoxGeometry(.2, .18, .22), tube: () => new T.CylinderGeometry(.085, .085, 1.3, 9).rotateX(Math.PI / 2), gun: () => new T.BoxGeometry(.06, .09, .85) }, COL = { mag: 0x2a2b27, box: 0x55603c, tube: 0x56603e, gun: 0x1f211e }, LIFT = { mag: .03, box: .09, tube: .085, gun: .05 };
let seen = 0; G.frames.push(() => {
  if (!G.scene) return; if (!P || P.scene !== G.scene) { P = { scene: G.scene }; for (const k in SHAPE) { const m = P[k] = new T.InstancedMesh(SHAPE[k](), new T.MeshStandardMaterial({ color: COL[k], roughness: .8 }), 420); m.count = 0; m.frustumCulled = false; G.scene.add(m); } dirty = true; }
  if (!dirty && seen === litter.length && !litter.some(q => q.n)) return; dirty = false; seen = litter.length; const n = { mag: 0, box: 0, tube: 0, gun: 0 };
  for (const q of litter) { q.n = 0; E.set(0, q.a, 0); P[q.k].setMatrixAt(n[q.k]++, M4.compose(V1.set(q.x, Math.max(q.y, height(q.x, q.z)) + LIFT[q.k], q.z), Q.setFromEuler(E), ONE)); } for (const k in n) { P[k].count = n[k]; P[k].instanceMatrix.needsUpdate = true; }
});
