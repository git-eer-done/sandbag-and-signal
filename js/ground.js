// What ties things to the ground. One small map from above holds the dark contact under every wall, leg and trunk, and the dirt worn around
// them; the ground reads it while it is drawn, so it follows every slope and costs no draw calls. Things that move get one soft blot each.
import * as T from '../vendor/three.module.min.js';
import { G, clamp, hyp } from './util.js';
import { W, L, S, H2, height, normal, wx } from './world.js';
import { pieces } from './build.js';
import { units } from './units.js';
import { P } from './power.js';
import { U } from './looks.js';

export const ground = G.ground = { n: 0, ms: 0, runs: 0, x0: 0, z0: 0, size: 0 };
const TMP = new Float32Array(2);
// The parts of a piece that stand on the ground, as rectangles.
const feet = new Map();
export function footing(def) {
  let f = feet.get(def); if (f) return f; f = []; if (def.via || def.floats || def.far) { feet.set(def, f); return f; }
  for (const q of def.parts) if (q[1] < .35 && q[1] + q[4] > .12) f.push([q[0], q[2], q[3] / 2, q[5] / 2, Math.min(1, .35 + (q[1] + q[4]) * .3)]);
  if (def.bldg || def.cat === 'Towers' && f.length > 3 && def.size[0] < 30 && !def.parts.some(q => q[3] < .3 && q[5] < .3 && q[1] < 0)) f.push([0, 0, def.size[0] / 2 - .2, def.size[2] / 2 - .2, 1]);
  feet.set(def, f); return f;
}
// Darkness and wear at distance d outside a footing.
export function falloff(d, reach, out = TMP) { out[0] = d <= 0 ? .82 : d < 2.6 ? .84 * Math.exp(-d * 1.25) : 0; out[1] = reach < .1 ? 0 : d <= 0 ? 1 : d < reach ? 1 - d / reach : 0; return out; }
function stampRect(A, n, d, x0, z0, x, z, c, s, a, b, k, reach) {
  const R = hyp(a, b) + Math.max(2.6, reach), i0 = Math.max(0, Math.floor((x - R - x0) / d)), i1 = Math.min(n - 1, Math.ceil((x + R - x0) / d)), j0 = Math.max(0, Math.floor((z - R - z0) / d)), j1 = Math.min(n - 1, Math.ceil((z + R - z0) / d));
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const X = x0 + (i + .5) * d - x, Z = z0 + (j + .5) * d - z, u = Math.abs(X * c - Z * s) - a, v = Math.abs(X * s + Z * c) - b, e = u > 0 && v > 0 ? hyp(u, v) : Math.max(u, v); if (e >= reach && e >= 2.6) continue; falloff(e, reach); const q = (j * n + i) * 2, r = TMP[0] * k * 255, g = TMP[1] * 255; if (r > A[q]) A[q] = r; if (g > A[q + 1]) A[q + 1] = g; }
}
export function* paint(A, n, x0, z0, size, list = pieces.values(), trees = W.trees) {
  const d = size / n; let m = 0; for (const p of [...list]) {
    if (p.gone || p.built < .2 || p.up || p.x + p.rad + 4 < x0 || p.z + p.rad + 4 < z0 || p.x - p.rad - 4 > x0 + size || p.z - p.rad - 4 > z0 + size) continue; const f = footing(p.def), lift = p.y - height(p.x, p.z) > .9, wide = p.def.bldg ? 3.4 : p.def.wall || p.def.role === 'gate' ? 2.4 : p.def.cat === 'Airfield' ? .8 : p.def.thin ? .01 : 1.7; if (lift) continue;
    for (const q of f) { stampRect(A, n, d, x0, z0, p.x + q[0] * p.c + q[1] * p.s, p.z - q[0] * p.s + q[1] * p.c, p.c, p.s, q[2], q[3], p.def.thin ? .5 : q[4], wide); m += 1; } if (m > 90) { m = 0; yield; }
  }
  for (const t of trees) { if (!t.up || t.s <= 0 || t.x < x0 || t.z < z0 || t.x > x0 + size || t.z > z0 + size) continue; const R = 2.1 * t.s, i0 = Math.max(0, Math.floor((t.x - R - x0) / d)), i1 = Math.min(n - 1, Math.ceil((t.x + R - x0) / d)), j0 = Math.max(0, Math.floor((t.z - R - z0) / d)), j1 = Math.min(n - 1, Math.ceil((t.z + R - z0) / d)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const e = hyp(x0 + (i + .5) * d - t.x, z0 + (j + .5) * d - t.z) / R; if (e >= 1) continue; const q = (j * n + i) * 2, r = (1 - e) * 150, g = (1 - e) * 205; if (r > A[q]) A[q] = r; if (g > A[q + 1]) A[q + 1] = g; } if (++m > 700) { m = 0; yield; } }
}

let job = null, next = null, sig = '', t = 0; const spot = () => { const size = Math.min(S, 480), f = G.focus || G.camera.position, snap = size / 8, lim = Math.max(0, H2 - size / 2), n = P.tier < 1 ? 640 : P.tier < 2 || P.hand ? 768 : 1024; return { size, n, x0: clamp(Math.round(f.x / snap) * snap, -lim, lim) - size / 2, z0: clamp(Math.round(f.z / snap) * snap, -lim, lim) - size / 2 }; };
function signature(q) { let a = 0, b = 0; for (const p of pieces.values()) { a += p.id * .37 + p.x * .11 + p.z * .07; if (p.built >= .2) b++; if (p.up) b += .5; } return [pieces.size, a.toFixed(1), b, W.trees.length, W.down | 0, q.x0, q.z0, q.n].join(); }
function finish() {
  let x = U.lkG.value; const { n, x0, z0, size, A } = next; if (!x || x.image.width !== n) { x?.dispose(); x = U.lkG.value = new T.DataTexture(A, n, n, T.RGFormat); x.magFilter = T.LinearFilter; x.minFilter = T.LinearMipmapLinearFilter; x.generateMipmaps = true; x.unpackAlignment = 1; } else x.image.data = A;
  x.needsUpdate = true; U.lkW.value.set(x0, z0, 1 / size, 1); Object.assign(ground, { n, x0, z0, size, ms: next.ms }); ground.runs++; job = next = null;
}
function work(ms) { const t0 = performance.now(); while (performance.now() - t0 < ms) if (job.next().done) { next.ms += performance.now() - t0; return finish(); } next.ms += performance.now() - t0; }

// ---------- blots under what moves ----------
let blots = null; const m4 = new T.Matrix4(), q4 = new T.Quaternion(), yq = new T.Quaternion(), v3 = new T.Vector3(), s3 = new T.Vector3(), up = new T.Vector3(0, 1, 0), nv = new T.Vector3();
function blotMesh() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 2, 32, 32, 31); g.addColorStop(0, 'rgba(0,0,0,.95)'); g.addColorStop(.45, 'rgba(0,0,0,.62)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  const m = new T.InstancedMesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), color: 0x000000, transparent: true, opacity: .62, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), 420); m.frustumCulled = false; m.renderOrder = 1; m.count = 0; G.scene.add(m); return m;
}
function drawBlots() {
  if (!blots || blots.parent !== G.scene) blots = blotMesh(); const c = G.camera.position, cap = P.tier < 1 || P.mode === 'saver' ? 140 : P.hand ? 260 : 420, reach = P.hand ? 150 : 230; let n = 0; const put = (x, y, z, a, w, l) => { if (n >= cap) return; const q = normal(x, z); q4.setFromUnitVectors(up, nv.set(...q)).multiply(yq.setFromAxisAngle(up, a)); blots.setMatrixAt(n++, m4.compose(v3.set(x, y + .05, z), q4, s3.set(w, 1, l))); };
  if (!G.hideUnits && G.opts.vision !== 'thermal') for (const u of units) { if (u.see === false || u.out_ || u.ug || hyp(u.x - c.x, u.z - c.z) > reach) continue;
    if (u.members) { for (const m of u.members) { if (m.st === 3 || u.dead && !m.st) continue; const y = height(m.x, m.z); if (Math.abs(m.y - y) > .6) continue; m.st ? put(m.x, y, m.z, m.pose || 0, 1, 2.3) : put(m.x, y, m.z, 0, 1.15, 1.15); } }
    else if (u.kind === 'veh' && u.t.dim && !u.t.boat) { const y = height(u.x, u.z); if (Math.abs(u.y - y) < .8) put(u.x, y, u.z, u.yaw, u.t.dim[0] * 1.55, u.t.dim[2] * 1.35); } }
  blots.count = n; blots.visible = n > 0; if (n) blots.instanceMatrix.needsUpdate = true;
}

// ---------- each frame ----------
const still = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
G.frames.push((sdt, rdt) => {
  if (!G.scene) return; const o = G.opts, s = U.lkS.value; s.x = W.wet || 0; s.y = o.vision === 'thermal' || o.overlay === 'stress' ? .15 : 1; s.z += sdt * (.6 + wx.wind * .22); s.w = still || P.mode === 'saver' ? 0 : clamp(.5 + wx.wind * .12, .5, 2.2); if (ground.b !== W.b) { ground.b = W.b; U.lkD.value.setHex(W.b.dirt).multiplyScalar(.8); }
  drawBlots(); if (job) return work(P.hand ? 2 : 3); if ((t -= rdt) > 0) return; t = .3; const q = spot(), g = signature(q); if (g === sig) return; sig = g; next = { ...q, A: new Uint8Array(q.n * q.n * 2), ms: 0 }; job = paint(next.A, q.n, q.x0, q.z0, q.size); if (!U.lkW.value.w || G.booting) work(60);
});
G.resets.push(() => { sig = ''; t = 0; job = next = null; U.lkW.value.w = 0; }); void L;
