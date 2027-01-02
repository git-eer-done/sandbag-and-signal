// The building kit: beveled blocks, ribs, frames, roof plant, ladders, lamps and sandbags. Everything here becomes part of a building's own model,
// so a hundred bunkers with vents and ladders are still drawn in one go. It is only for show: what stops a shell or a soldier has not changed.
import * as T from '../vendor/three.module.min.js';
import { noise } from './util.js';
import { bx, cyl, tint } from './models.js';

const MT = 0x6d736c, DM = 0x3a3f3d, VOID = 0x0b0c0b, ST = 0x8b9089, YL = 0xb8923a, BK = 0x1c1e1c, BAG = 0x8f7c56, GLASS = 0x2c3a40;
const has = g => g.attributes.ex || g.setAttribute('ex', new T.BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3)).attributes.ex;
// Bare metal: no wall picture on it.
export const steel = g => { const e = has(g); for (let i = 0; i < e.count; i++) e.setZ(i, 1); return g; };
// How far each corner lies below the top of its own part, for the rain streaks.
export function below(g, top) { const p = g.attributes.position, e = has(g); for (let i = 0; i < p.count; i++) e.setY(i, top === undefined ? 9 : Math.max(0, top - p.getY(i))); return g; }
// A block with beveled corners and top edges. The bevels are marked so the surface can chip there.
export function block(x, y, z, w, h, d, hex, b = .08, under = y > .5) {
  b = Math.min(b, w * .3, d * .3, h * .45); const X = w / 2, Z = d / 2, y1 = y + h, yb = y1 - b, ring = i => [[X - b - i, Z - i], [-X + b + i, Z - i], [-X + i, Z - b - i], [-X + i, -Z + b + i], [-X + b + i, -Z + i], [X - b - i, -Z + i], [X - i, -Z + b + i], [X - i, Z - b - i]], A = ring(0), B = ring(b), P = [], N = [], V = [], E = [], f = Math.SQRT1_2;
  const put = (p, n, e) => { P.push(x + p[0], p[1], z + p[2]); N.push(...n); E.push(e, y1 - p[1], 0); Math.abs(n[1]) > .6 ? V.push((x + p[0]) / 2, (z + p[2]) / 2) : Math.abs(n[0]) > .6 ? V.push((z + p[2]) / 2, p[1] / 2) : V.push((x + p[0]) / 2, p[1] / 2); }, quad = (a, q, c, e, n, k) => { for (const v of [a, q, c, a, c, e]) put(v, n, k); };
  const DIR = [[0, 1], [-f, f], [-1, 0], [-f, -f], [0, -1], [f, -f], [1, 0], [f, f]];
  for (let i = 0; i < 8; i++) { const j = (i + 1) % 8, [nx, nz] = DIR[i], c = i % 2; quad([A[j][0], y, A[j][1]], [A[i][0], y, A[i][1]], [A[i][0], yb, A[i][1]], [A[j][0], yb, A[j][1]], [nx, 0, nz], c); quad([A[j][0], yb, A[j][1]], [A[i][0], yb, A[i][1]], [B[i][0], y1, B[i][1]], [B[j][0], y1, B[j][1]], [nx * f, f, nz * f], 1); }
  for (let i = 1; i < 7; i++) { put([B[0][0], y1, B[0][1]], [0, 1, 0], 0); put([B[i + 1][0], y1, B[i + 1][1]], [0, 1, 0], 0); put([B[i][0], y1, B[i][1]], [0, 1, 0], 0); if (under) { put([A[0][0], y, A[0][1]], [0, -1, 0], 0); put([A[i][0], y, A[i][1]], [0, -1, 0], 0); put([A[i + 1][0], y, A[i + 1][1]], [0, -1, 0], 0); } }
  const g = new T.BufferGeometry(), a = (k, v, n) => g.setAttribute(k, new T.BufferAttribute(new Float32Array(v), n)); a('position', P, 3); a('normal', N, 3); a('uv', V, 2); a('ex', E, 3); return tint(g, hex);
}
const m = (...a) => steel(bx(...a)), pipe = (...a) => steel(cyl(...a));
// Turn a group of parts built facing +z to face another way: 0 front, 1 right, 2 back, 3 left.
export const face = (l, k, off = 0) => l.map(g => (k ? g.rotateY(k * Math.PI / 2) : g, off ? g.translate(off, 0, 0) : g));

// ---------- props ----------
export const hvac = (x, y, z, s = 1) => [m(x, y, z, 1.5 * s, .12, 1.1 * s, DM), m(x, y + .12, z, 1.35 * s, .75 * s, .95 * s, ST), pipe(x, y + .9 * s + .06, z, .34 * s, .34 * s, .1, BK, 10), m(x + .68 * s, y + .25, z, .05, .45 * s, .7 * s, BK), m(x - .3 * s, y + .1, z + .62 * s, .12, .12, .5 * s, DM)];
export const vent = (x, y, z, h = .8) => [pipe(x, y + h / 2, z, .13, .15, h, MT, 7), pipe(x, y + h + .06, z, .06, .27, .16, DM, 7), pipe(x, y + .05, z, .24, .28, .1, DM, 7)];
export const stack = (x, y, z, h = 2.2) => [pipe(x, y + h / 2, z, .17, .19, h, DM, 8), pipe(x, y + h * .62, z, .23, .23, .08, MT, 8), pipe(x, y + h, z, .22, .18, .2, BK, 8)];
export const lamp = (x, y, z, dz = 1) => [m(x, y, z + dz * .12, .08, .08, .3, DM), m(x, y - .13, z + dz * .33, .34, .24, .16, DM, .3 * dz), m(x, y - .1, z + dz * .43, .27, .17, .03, 0xe8e2c4, .3 * dz)];
export const ladder = (x, z, y0, y1, out = .22, cage = y1 - y0 > 5) => { const o = []; for (const s of [-.22, .22]) o.push(m(x + s, y0, z + out, .05, y1 - y0 + .7, .05, MT)); for (let y = y0 + .3; y < y1 + .4; y += .42) o.push(m(x, y, z + out, .44, .035, .035, MT)); if (cage) for (let y = y0 + 2.4; y < y1 + .5; y += 1.3) o.push(m(x - .36, y, z + out + .3, .04, .06, .64, YL), m(x + .36, y, z + out + .3, .04, .06, .64, YL), m(x, y, z + out + .62, .76, .06, .04, YL)); return o; };
export const mast = (x, y, z, h, rx, rz) => { const o = [pipe(x, y + h / 2, z, .025, .05, h, DM, 5), m(x, y + h * .78, z, .7, .03, .03, DM), m(x, y + h * .88, z, .03, .03, .5, DM)]; for (const [a, b] of [[rx, rz], [-rx, rz], [0, -rz]]) { const L = Math.hypot(a, h * .75, b), g = new T.CylinderGeometry(.011, .011, L, 3); g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(a, -h * .75, b).normalize())); o.push(steel(tint(g.translate(x + a / 2, y + h * .375, z + b / 2), 0x555a57))); } return o; };
export const conduit = (x, y0, y1, z) => [m(x, y0, z, .07, y1 - y0, .07, MT), m(x, y0 + .2, z + .05, .42, .55, .18, 0x59615a), m(x, y1 - .05, z, .9, .07, .07, MT)];
// A low stack of sandbags, laid like bricks.
export function bags(x, z, n = 3, rows = 4, turn = 0) { const o = []; for (let j = 0; j < rows; j++) for (let i = 0; i < n - (j % 2 ? 1 : 0); i++) { const g = new T.SphereGeometry(.5, 6, 4); g.scale(.68, .25, .42); g.translate((i - (n - 1) / 2 + (j % 2 ? .5 : 0)) * .58, .1 + j * .19, (noise(i * 3, j * 5, 2) - .5) * .08); g.rotateY(turn); o.push(steel(tint(g.translate(x, 0, z), new T.Color(BAG).multiplyScalar(.85 + noise(i * 7, j * 3, 5) * .35).getHex()))); } return o; }
// Frame, hood and open steel leaves around a doorway in a wall that faces +z.
export function doorway(w, h, z, hex, o = {}) {
  const l = [block(-w / 2 - .17, -.2, z + .06, .34, h + .25, .34, hex, .05), block(w / 2 + .17, -.2, z + .06, .34, h + .25, .34, hex, .05), block(0, h, z + .1, w + .7, .34, .42, hex, .06)]; if (o.hood !== 0) l.push(block(0, h + .34, z + .42, w + 1.3, .16, 1.15, hex, .05, true));
  for (let i = 0; i < 6; i++) l.push(m((i - 2.5) * w / 6, h + .05, z + .315, w / 12, .18, .015, i % 2 ? BK : YL)); if (o.leaf) { const a = o.leaf; l.push(m(-w / 2 - .04, .05, z + .28 + a / 2, .09, h - .12, a, 0x4c544c), m(-w / 2 - .1, h * .28, z + .28 + a / 2, .06, .1, a * .92, DM), m(-w / 2 - .1, h * .7, z + .28 + a / 2, .06, .1, a * .92, DM), m(-w / 2 + .03, h * .5, z + .28 + a * .85, .1, .06, .2, ST)); for (const y of [.25, .72]) l.push(pipe(-w / 2 - .02, h * y + .1, z + .27, .06, .06, .26, BK, 6)); }
  l.push(...lamp(w / 2 + .5, h + .8, z)); return l;
}
// A dark opening with a frame and shutter, on a wall that faces +z.
export const slit = (x, y, z, w, h, hex) => [m(x, y, z + .012, w, h, .02, VOID), block(x, y + h, z + .06, w + .3, .13, .2, hex, .03, true), block(x, y - .12, z + .06, w + .3, .12, .18, hex, .03, true)];

// ---------- what each building gets ----------
const SHADE = .34;
// Inside faces of a hollow building go dark, so doors and slits read as openings.
export function hollow(g, X, Z, top) { const p = g.attributes.position, n = g.attributes.normal, c = g.attributes.color; for (let i = 0; i < p.count; i += 3) { const x = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, z = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3, nx = n.getX(i), ny = n.getY(i), nz = n.getZ(i); if (y > top || Math.abs(x) > X - .04 || Math.abs(z) > Z - .04) continue; if (nx * x < -.01 || nz * z < -.01 || ny < -.5 || ny > .5 && y < top * .5 && Math.abs(x) < X - 1.2 && Math.abs(z) < Z - 1.2) for (let q = 0; q < 3; q++) c.setXYZ(i + q, c.getX(i + q) * SHADE, c.getY(i + q) * SHADE, c.getZ(i + q) * SHADE); } return g; }

export function hutProps(def, hex) { // what stands on the roof and by the door
  const o = [], [w, H, d] = def.size, h = H - 1, X = w / 2, Z = d / 2, id = def.id, gun = def.role === 'gun', flat = false;
  const r = h + .05; if (flat) o.push(...vent(-X + 1.4, r + .35, -Z + 1.4, .7), ...vent(X - 1.4, r + .35, -Z + 1.4, .7)); else { o.push(...vent(-X + .8, r, -Z + .8, .9), ...vent(-X + 1.35, r, -Z + .8, .6)); if (!gun) { o.push(...hvac(X - 1.7, r, -Z + 1.35, w > 10 ? 1.15 : .9)); if (w > 10.5) o.push(...hvac(X - 3.8, r, -Z + 1.35, .95)); o.push(block(-X + 1.7, r, Z - 1.7, 1.1, .28, 1.1, hex, .05), m(-X + 1.7, r + .28, Z - 1.7, .9, .06, .9, 0x59615a)); if (w > 8.5) o.push(m(0, r + .1, -Z + 1.3, w - 7, .2, .28, MT)); } o.push(...face(ladder(0, Z, .1, h + 1, .24), 2, X - .55)); }
  if (id === 'bMess') o.push(...stack(-X + 2.4, r, -Z + 1.2, 2.3), ...stack(-X + 3.2, r, -Z + 1.2, 1.7)); if (id === 'bLab') o.push(...stack(-X + 2.6, r, 0, 2.6)); if (id === 'bCp' || id === 'bTower3') o.push(...mast(id === 'bCp' ? -X + 3.4 : X - 2, r, 0, 4.6, 1.6, 1.5)); if (id === 'bHosp') o.push(...vent(X - 5.6, r, -Z + 1.2, 1));
  o.push(...face(conduit(0, .3, h - .5, X + .1), 1).map(g => g.translate(0, 0, -Z + 1.1))); for (const a of [-1, 1]) o.push(...bags(a * 2.55, Z + .95, 3, 4)); return o;
}
export function towerProps(def) {
  const o = [], w = def.size[0], k = def.deck, h = w / 2; if (k > 4) o.push(...face(ladder(0, h + .5, .2, k + .9), 2, w > 8 ? 2 : 0)); o.push(...face(conduit(0, .4, k - 1.3, h + .22), 1)); o.push(...lamp(h * .55, k + .5, h + .4), ...face(lamp(h * .55, k + .5, h + .4), 2)); if (w > 4) for (const a of [-1, 1]) o.push(...bags(a * 1.75, h + 1.15, 3, 3)); return o;
}
export const pane = (x, y, z, w = .9, h = .75, tr = 0x6b5138) => [m(x, y, z + .01, w, h, .03, GLASS), bx(x, y - .1, z + .03, w + .2, .1, .1, tr), bx(x, y + h, z + .03, w + .2, .1, .1, tr), bx(x - w / 2 - .05, y, z + .03, .1, h, .08, tr), bx(x + w / 2 + .05, y, z + .03, .1, h, .08, tr), bx(x, y, z + .03, .05, h, .05, tr)];
// Ribs, a footing and drains on the long walls; joints fall where sections meet.
function wallKit(def, hex) { const o = [], [w, H, d] = def.size, k = def.deck || H - 1, n = Math.round(w / 4); for (const s of [-1, 1]) { o.push(block(0, -1.5, s * (d / 2 + .1), w - .04, 1.9, .28, hex, .12), block(0, k - .32, s * (d / 2 + .05), w - .04, .26, .2, hex, .06, true)); for (let i = 0; i < n; i++) { const x = (i + .5) / n * w - w / 2; if (Math.abs(x) > 1.6) o.push(block(x, .3, s * (d / 2 + .08), .5, k - .75, .24, hex, .08)); const dx = x + w / n / 2 - .01 - (i === n - 1 ? .3 : 0); if (Math.abs(dx) > 1.7) o.push(m(dx, k - .62, s * (d / 2 + .07), .22, .16, .2, VOID)); } } return o; }
// Hinges, cross bracing, bolts and a wheel on steel gates.
export function gateKit(w, h, z, t) { const o = [], L = Math.hypot(w / 2 - .2, h - .5), a = Math.atan2(h - .5, w / 2 - .2); for (const s of [-1, 1]) { for (const x of [-w / 4, w / 4]) { for (const k of [-1, 1]) { const g = m(0, -.07, 0, L, .14, .06, 0x5b6560); g.rotateZ(a * k); o.push(g.translate(x, h / 2, z + s * (t / 2 + .04))); } for (const y of [.12, h - .3]) o.push(m(x, y, z + s * (t / 2 + .05), w / 2 - .12, .18, .08, 0x5b6560)); } o.push(m(0, .05, z + s * (t / 2 + .06), .12, h - .1, .1, DM)); for (const x of [-w / 2 + .1, w / 2 - .1]) for (const y of [.5, h / 2, h - .6]) o.push(pipe(x, y, z + s * (t / 2 + .1), .1, .1, .36, BK, 7)); } o.push(m(0, h * .42, z + t / 2 + .16, 1.1, .16, .12, YL)); return o; }
function tentKit(w, d, h) { const o = []; for (const a of [-1, 1]) for (let i = 0; i < 3; i++) { const x = (i - 1) * (w / 2 - .2), y = 1.65, zz = d / 2 + 1.25, g = new T.CylinderGeometry(.014, .014, Math.hypot(y, 1.1), 3); g.rotateX(a * Math.atan2(1.1, y) * -1); o.push(steel(tint(g.translate(x, y / 2, a * (d / 2 + .7)), 0xb9b196)), bx(x, 0, a * zz, .07, .3, .07, 0x5a4733)); } for (const s of [-1, 1]) o.push(m(s * (w / 2 + .17), .05, 0, .02, 1.75, 1.3, VOID), bx(s * (w / 2 + .2), .05, .72, .04, 1.7, .34, 0x8a8d6c), bx(s * (w / 2 + .2), .05, -.72, .04, 1.7, .34, 0x8a8d6c)); o.push(pipe(-w / 4, h + .2, -.5, .08, .08, .9, DM, 6)); return o; }

// The extra parts for a piece, or nothing. hex is the color of its main material.
export function dress(def, hex) {
  const id = def.id, [w, h, d] = def.size; if (['ws12', 'ws24'].includes(id)) return wallKit(def, hex); if (id === 'gate' || id === 'fdoor') return gateKit(4.8, 3.5, 0, .18); if (id === 'tent') return tentKit(w, d, h); if (id === 'aid') return tentKit(w, d, h);
  if (id === 'printer') return [...hvac(1.4, 2.8, -.3, .8), ...vent(-1.6, 2.8, .5, .5), m(1.5, 0, -1.52, .9, 2, .05, 0x3b423d), m(1.5, 2.05, -1.65, 1.2, .08, .4, DM), ...lamp(1.5, 2.4, -1.5, -1)]; if (id === 'latrine') { const o = []; for (const x of [-.75, .75]) o.push(bx(x, .1, .79, .8, 1.9, .05, 0x4f5f4a), m(x + .28, 1, .83, .06, .14, .04, DM), m(x, 1.7, .82, .3, .1, .02, VOID)); o.push(...vent(0, 2.3, -.4, .6)); return o; } if (id === 'kitchen') return [...stack(.9, 2.4, 0, .9), m(-.5, 1.1, 0, 1.2, .08, .9, BK), m(0, .2, .72, 2.6, .7, .03, 0x59615a), ...lamp(0, 2.25, 1)];
  return [];
}
// Parts that are worth a bevel: big enough to show one, and not butted against a twin to make a wall.
export const beveled = (def, p) => { if (def.look === 'hesco' || p[3] < .35 || p[4] < .18 || p[5] < .25) return false; if (def.bldg || def.cat === 'Towers') return p[1] > (def.deck || 9) - .5 || Math.min(p[3], p[5]) > 3; return !(def.cat === 'Structure' || def.mat === 'timber'); };
