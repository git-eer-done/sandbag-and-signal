// Shapes with soft edges, for people and vehicles. A box here has shaved edges that catch the light, and limbs, chests and helmets are
// skinned over rings. `fine` switches between the close-up build and the far one, which keeps the outline and drops what nobody can see.
import * as T from '../vendor/three.module.min.js';

export const lod = { fine: true };
const srgb = h => new T.Color().setHex(h).toArray();
// Collects triangles. ex: what the surface is (see paint and cloth in looks.js) and two numbers that go with it.
function bag(hex, ex = [0, 0, 0]) {
  const P = [], N = [], c = srgb(hex), A = new T.Vector3(), B = new T.Vector3(), D = new T.Vector3();
  const tri = (a, b, d, na, nb, nd) => { A.subVectors(b, a); B.subVectors(d, a); D.crossVectors(A, B); if (D.lengthSq() < 1e-14) return; if (D.dot(na) + D.dot(nb) + D.dot(nd) < 0) { [b, d] = [d, b]; [nb, nd] = [nd, nb]; } for (const [p, n] of [[a, na], [b, nb], [d, nd]]) { P.push(p.x, p.y, p.z); N.push(n.x, n.y, n.z); } };
  return { tri, quad: (a, b, d, e, na, nb, nd, ne) => { tri(a, b, d, na, nb, nd); tri(a, d, e, na, nd, ne); }, done: () => { const n = P.length / 3, g = new T.BufferGeometry(), C = new Float32Array(n * 3), E = new Float32Array(n * 3); for (let i = 0; i < n; i++) { C.set(c, i * 3); E.set(ex, i * 3); } g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(N), 3)); g.setAttribute('color', new T.BufferAttribute(C, 3)); g.setAttribute('ex', new T.BufferAttribute(E, 3)); return g; } };
}
const V = (x, y, z) => new T.Vector3(x, y, z);
export const turn = (g, rx = 0, ry = 0, rz = 0) => g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, ry, rz)));

// A side view pushed out to both sides. pts: [z, y, half width], in order around the outline, which must not fold in. Width may differ at
// every point, so roofs can be narrower than floors. b: how much is shaved off each edge.
export const prism = (pts, b, hex, ex) => hull(pts.map(p => V(-p[2], p[1], p[0])), pts.map(p => V(p[2], p[1], p[0])), b, hex, ex);
// The same from above: outline [x, z] from y0 up to y1, drawn in by k at the top and moved by dz.
export const slab = (pts, y0, y1, k, b, hex, ex, dz = 0) => hull(pts.map(p => V(p[0], y0, p[1])), pts.map(p => V(p[0] * k, y1, p[1] * k + dz)), b, hex, ex);
// And from the front: outline [x, y] from z0 to z1.
export const ext = (pts, z0, z1, b, hex, ex) => hull(pts.map(p => V(p[0], p[1], z0)), pts.map(p => V(p[0], p[1], z1)), b, hex, ex);
export function hull(L, R, b, hex, ex) {
  const o = bag(hex, ex), n = L.length, avg = E => E.reduce((a, p) => a.add(p), V(0, 0, 0)).divideScalar(n), mid = avg(L).add(avg(R)).multiplyScalar(.5);
  if (!lod.fine) b = 0; const e = (a, c, k) => c.clone().sub(a).setLength(Math.min(k, c.distanceTo(a) * .45)), F = [], face = i => V(0, 0, 0).crossVectors(L[(i + 1) % n].clone().sub(L[i]), R[(i + 1) % n].clone().sub(L[i]).add(R[i]).sub(L[(i + 1) % n])); let way = 0; // which way is out: the whole outline decides, so a face under a ledge points down as it should
  for (let i = 0; i < n; i++) way += face(i).dot(L[i].clone().add(R[(i + 1) % n]).multiplyScalar(.5).sub(mid));
  for (let i = 0; i < n; i++) { const j = (i + 1) % n, nn = face(i).normalize(); if (way < 0) nn.negate(); F.push({ n: nn, q: [[L[i], L[j], R[i]], [L[j], L[i], R[j]], [R[j], R[i], L[j]], [R[i], R[j], L[i]]].map(([a, c1, c2]) => b ? a.clone().add(e(a, c1, b)).add(e(a, c2, b)) : a) }); const q = F[i].q; o.quad(q[0], q[1], q[2], q[3], nn, nn, nn, nn); }
  const S = [L, R].map(E => { const nn = V(0, 0, 0), out = avg(E).sub(mid); for (let i = 1; i < n - 1; i++) { const t = V(0, 0, 0).crossVectors(E[i].clone().sub(E[0]), E[i + 1].clone().sub(E[0])); if (t.dot(out) < 0) t.negate(); nn.add(t); } nn.normalize(); const q = E.map((p, i) => b ? p.clone().add(e(p, E[(i + 1) % n], b)).add(e(p, E[(i + n - 1) % n], b)) : p); for (let i = 1; i < n - 1; i++) o.tri(q[0], q[i], q[i + 1], nn, nn, nn); return { n: nn, q }; });
  if (b) for (let i = 0; i < n; i++) { const j = (i + 1) % n, f = F[i], g = F[j]; o.quad(f.q[1], f.q[2], g.q[3], g.q[0], f.n, f.n, g.n, g.n); o.quad(f.q[0], f.q[1], S[0].q[j], S[0].q[i], f.n, f.n, S[0].n, S[0].n); o.quad(f.q[3], f.q[2], S[1].q[j], S[1].q[i], f.n, f.n, S[1].n, S[1].n); o.tri(f.q[1], g.q[0], S[0].q[j], f.n, g.n, S[0].n); o.tri(f.q[2], g.q[3], S[1].q[j], f.n, g.n, S[1].n); }
  return o.done();
}
// The box everyone knows, with its edges shaved: x, z in the middle, y at the bottom. Turns happen about its own center line, as bx does.
export function rb(x, y, z, w, h, d, hex, rx = 0, ry = 0, rz = 0, ex, b = Math.min(.05, Math.min(w, h, d) * .24)) {
  const H = h / 2, g = prism([[-d / 2, -H, w / 2], [-d / 2, H, w / 2], [d / 2, H, w / 2], [d / 2, -H, w / 2]], b, hex, ex); if (rx || ry || rz) turn(g, rx, ry, rz); return g.translate(x, y + H, z);
}

// Skin over rings. Each ring: [x, y, z, rx, rz, e]: center, size sideways and front to back, and how square it is (2 round, 4 boxy).
// Rings stand square to the path through their centers. cap closes the ends.
export function skin(rings, seg, hex, ex, cap = true) {
  const o = bag(hex, ex), n = rings.length, C = rings.map(r => V(r[0], r[1], r[2])), G = [], q = new T.Quaternion(), step = new T.Quaternion(); let was = null;
  for (let i = 0; i < n; i++) { const d = C[Math.min(n - 1, i + 1)].clone().sub(C[Math.max(0, i - 1)]).normalize(); if (was) q.premultiply(step.setFromUnitVectors(was, d)); else q.setFromUnitVectors(V(0, d.y < -.3 ? -1 : 1, 0), d); was = d; // each ring turns on from the last, so nothing twists
    const [, , , a, c, e = 2] = rings[i], row = []; for (let j = 0; j < seg; j++) { const t = (j + .5) / seg * Math.PI * 2, s = Math.sin(t), k = Math.cos(t), m = (Math.abs(s) ** e + Math.abs(k) ** e) ** (-1 / e); row.push(V(s * m * a, 0, k * m * c).applyQuaternion(q).add(C[i])); } G.push(row); }
  const nor = (i, j) => { const a = G[Math.min(n - 1, i + 1)][j].clone().sub(G[Math.max(0, i - 1)][j]), b = G[i][(j + 1) % seg].clone().sub(G[i][(j + seg - 1) % seg]), v = b.cross(a); if (v.dot(G[i][j].clone().sub(C[i])) < 0) v.negate(); return v.lengthSq() < 1e-12 ? v.set(0, i ? 1 : -1, 0) : v.normalize(); }, N = G.map((r, i) => r.map((_, j) => nor(i, j)));
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < seg; j++) { const k = (j + 1) % seg; o.quad(G[i][j], G[i][k], G[i + 1][k], G[i + 1][j], N[i][j], N[i][k], N[i + 1][k], N[i + 1][j]); }
  if (cap) for (const i of [0, n - 1]) { const d = C[i].clone().sub(C[i ? i - 1 : 1]).normalize(); for (let j = 1; j < seg - 1; j++) o.tri(G[i][0], G[i][j], G[i][j + 1], d, d, d); }
  return o.done();
}
// A limb: points [x, y, z, r].
export const limb = (p, seg, hex, ex, cap) => skin(p.map(([x, y, z, r, r2]) => [x, y, z, r, r2 || r]), seg, hex, ex, cap);
// A turned part: [distance along, radius] pairs, along x, y or z. flat keeps the steps crisp.
export function turned(pts, seg, hex, axis = 'z', ex, x = 0, y = 0, z = 0) {
  const o = bag(hex, ex), at = (l, r, t) => axis === 'z' ? V(Math.sin(t) * r, Math.cos(t) * r, l) : axis === 'x' ? V(l, Math.sin(t) * r, Math.cos(t) * r) : V(Math.sin(t) * r, l, Math.cos(t) * r);
  for (let i = 0; i < pts.length - 1; i++) { const [a, r] = pts[i], [b, s] = pts[i + 1], dl = b - a, dr = s - r, k = Math.hypot(dl, dr); if (k < 1e-6) continue; for (let j = 0; j < seg; j++) { const t = j / seg * Math.PI * 2, u = (j + 1) / seg * Math.PI * 2, n = w => { const v = at(0, 1, w).multiplyScalar(dl / k); return v.add(at(-dr / k, 0, 0)); }; const na = n(t), nb = n(u); o.quad(at(a, r, t), at(a, r, u), at(b, s, u), at(b, s, t), na, nb, nb, na); } }
  return o.done().translate(x, y, z);
}
// A track: a belt around an outline of [z, y] points, w wide, its middle at x. ex carries how far along the belt each point lies, so it can run.
export function belt(path, x, w, th, hex, kind = 1) {
  const n = path.length, P = path.map(([z, y]) => V(0, y, z)), N = P.map((p, i) => { const d = P[(i + 1) % n].clone().sub(P[(i + n - 1) % n]); return V(0, -d.z, d.y).normalize(); }); const mid = P.reduce((a, p) => a.add(p), V(0, 0, 0)).divideScalar(n); N.forEach((v, i) => { if (v.dot(P[i].clone().sub(mid)) < 0) v.negate(); });
  let s = 0; const gs = [];
  for (let i = 0; i < n; i++) { const j = (i + 1) % n, l = P[i].distanceTo(P[j]), g = bag(hex), a = P[i], b = P[j], ia = a.clone().addScaledVector(N[i], -th), ib = b.clone().addScaledVector(N[j], -th), sx = (p, k) => p.clone().setX(k * w / 2), X = V(1, 0, 0), Y = V(-1, 0, 0); g.quad(sx(a, -1), sx(a, 1), sx(b, 1), sx(b, -1), N[i], N[i], N[j], N[j]); g.quad(sx(a, 1), sx(b, 1), sx(ib, 1), sx(ia, 1), X, X, X, X); g.quad(sx(a, -1), sx(b, -1), sx(ib, -1), sx(ia, -1), Y, Y, Y, Y); if (lod.fine) g.quad(sx(ia, -1), sx(ia, 1), sx(ib, 1), sx(ib, -1), N[i].clone().negate(), N[i].clone().negate(), N[j].clone().negate(), N[j].clone().negate()); const q = g.done(), p = q.attributes.position, e = q.attributes.ex, d = b.clone().sub(a).normalize(); for (let k = 0; k < p.count; k++) { const v = V(0, p.getY(k), p.getZ(k)).sub(a).setX(0); e.setXYZ(k, kind, s + v.dot(d), 0); } gs.push(q); s += l; }
  const k = Math.round(s / .17) / s; for (const q of gs) { const e = q.attributes.ex; for (let i = 0; i < e.count; i++) e.setY(i, e.getY(i) * k); q.translate(x, 0, 0); } return gs;
}
// A wing panel between two cross sections. Each: [x, y, leading edge z, chord, thickness]. It is thickest a third of the way back.
export function foil(a, b, hex, ex, k = .015) { const P = ([x, y, z, c, t]) => [[0, 0], [.3, .5], [.72, .32], [1, 0], [.72, -.32], [.3, -.5]].map(([u, v]) => V(x, y, z + u * c).addScaledVector(up, v * t)), d = V(b[0] - a[0], b[1] - a[1], 0).normalize(), up = V(-d.y, d.x, 0); return hull(P(a), P(b), k, hex, ex); }
// Plates over stations: each station is a row of [x, y] points at its own z, mirrored by the caller. Plates stay flat across and run smooth along, as on a boat.
export function plates(rows, hex, ex, ends = true) {
  const o = bag(hex, ex), G = rows.map(([z, p]) => p.map(([x, y]) => V(x, y, z))), n = G.length, m = G[0].length, mid = i => [...G[i], ...G[i + 1]].reduce((a, p) => a.add(p), V(0, 0, 0)).divideScalar(m * 2), face = (i, j) => { const v = V(0, 0, 0).crossVectors(G[i + 1][j].clone().sub(G[i][j + 1]), G[i + 1][j + 1].clone().sub(G[i][j])), c = G[i][j].clone().add(G[i + 1][j + 1]).multiplyScalar(.5).sub(mid(i)).setZ(0); if (c.lengthSq() < 1e-4) c.set(0, 1, 0); if (v.dot(c) < 0) v.negate(); return v.normalize(); };
  for (let j = 0; j < m - 1; j++) { const F = []; for (let i = 0; i < n - 1; i++) F.push(face(i, j)); const at = i => F[Math.max(0, i - 1)].clone().add(F[Math.min(n - 2, i)]).normalize(); for (let i = 0; i < n - 1; i++) { const a = at(i), b = at(i + 1); o.quad(G[i][j], G[i][j + 1], G[i + 1][j + 1], G[i + 1][j], a, a, b, b); } }
  if (ends) for (const [i, z] of [[0, -1], [n - 1, 1]]) for (let j = 1; j < m - 1; j++) o.tri(G[i][0], G[i][j], G[i][j + 1], V(0, 0, z), V(0, 0, z), V(0, 0, z)); return o.done();
}
// Marks a finished part: what it is made of.
export const mark = (g, a, b = 0, c = 0) => { const n = g.attributes.position.count, e = new Float32Array(n * 3); for (let i = 0; i < n; i++) e.set([a, b, c], i * 3); g.setAttribute('ex', new T.BufferAttribute(e, 3)); return g; };
