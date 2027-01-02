// Procedural textures and geometry. No image or model files are used.
import * as T from '../vendor/three.module.min.js';
import { G, clamp, noise, fbm } from './util.js';
import { MAT, PIECE, UNIT, defOf } from './data.js';
import { noiseTexture, tileFbm, merge } from './world.js';
import { wear, rim } from './looks.js';
import { dress, block, beveled, hollow, below } from './kit.js';

const Matte = function ({ roughness, metalness, ...o }) { return new T.MeshLambertMaterial(o); }; // no gloss
const srgb = h => new T.Color().setHex(h).toArray();
export const TEX = {}, MATS = {};
const n1 = (i, j, f, s, o) => tileFbm(i, j, 256, f, s, o) - .5;
export function initTextures() {
  const mk = (k, f) => { TEX[k] = noiseTexture(256, f); TEX[k].colorSpace = T.SRGBColorSpace; };
  // One tile covers 2 x 2 m of surface.
  mk('concrete', (i, j) => { let v = 205 + n1(i, j, 6, 2) * 90 + n1(i, j, 60, 7, 2) * 46; if (j % 128 < 2 || i % 256 < 2) v -= 38; const hx = (i % 128) - 64, hy = (j % 128) - 26; if (hx * hx + hy * hy < 14) v -= 75; v -= Math.max(0, n1(i, 0, 22, 9, 2)) * 90 * (j / 256); return clamp(v, 30, 255); });
  mk('brick', (i, j) => { const r = Math.floor(j / 16), x = (i + (r % 2) * 16) % 256, m = j % 16 < 2 || x % 32 < 2; return m ? 215 + n1(i, j, 50, 1, 2) * 40 : 150 + (noise(Math.floor(x / 32) * 3.7, r * 5.1, 6) - .5) * 80 + n1(i, j, 50, 1, 2) * 60; });
  mk('steel', (i, j) => { let v = 196 + n1(i, j, 5, 4) * 80 + n1(i, j, 80, 5, 2) * 22; if (i % 128 < 2 || j % 128 < 2) v -= 55; const a = i % 128 - 8, b = j % 32 - 16; if (a * a + b * b < 9) v += 34; return clamp(v, 20, 255); });
  mk('composite', (i, j) => { let v = 185 + n1(i, j, 5, 4) * 50; if (i % 64 < 3 || j % 64 < 3) v -= 70; return clamp(v, 20, 255); });
  mk('timber', (i, j) => { const p = Math.floor(j / 32); let v = 190 + (noise(p * 3.3, 1, 3) - .5) * 70 + (tileFbm(i, j * 9 % 256, 256, 8, p + 3) - .5) * 100; if (j % 32 < 2) v -= 90; return clamp(v, 20, 255); });
  mk('sandbag', (i, j) => { const r = Math.floor(j / 23.3), x = (i + (r % 2) * 32) % 64 / 64, y = j % 23.3 / 23.3, b = Math.pow(Math.sin(x * Math.PI), .4) * Math.pow(Math.sin(y * Math.PI), .5); return clamp(70 + b * 150 + n1(i, j, 80, 5, 2) * 50, 20, 255); });
  mk('earth', (i, j) => { const wire = i % 10 < 1.2 || j % 10 < 1.2; return wire ? 120 : clamp(195 + n1(i, j, 12, 3) * 110 + n1(i, j, 70, 5, 2) * 60 - (i % 128 < 4 ? 70 : 0), 20, 255); });
  mk('fabric', (i, j) => clamp(200 + n1(i, j, 7, 3) * 70 + ((i + j) % 3 ? 0 : -14), 20, 255));
  const alpha = (k, d, w) => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); d(x); TEX[k] = new T.CanvasTexture(c); TEX[k].wrapS = TEX[k].wrapT = T.RepeatWrapping; TEX[k].colorSpace = T.SRGBColorSpace; TEX[k].anisotropy = 4; };
  alpha('mesh', x => { x.strokeStyle = '#fff'; x.lineWidth = 3.4; for (let k = -128; k < 256; k += 32) { x.beginPath(); x.moveTo(k, 0); x.lineTo(k + 128, 128); x.moveTo(k + 128, 0); x.lineTo(k, 128); x.stroke(); } });
  alpha('camo', x => { x.fillStyle = '#fff'; for (let i = 0; i < 150; i++) { x.globalAlpha = 1; const v = 130 + Math.random() * 125 | 0; x.fillStyle = `rgb(${v},${v},${v})`; x.beginPath(); x.ellipse(Math.random() * 128, Math.random() * 128, 4 + Math.random() * 11, 3 + Math.random() * 6, Math.random() * 3, 0, 7); x.fill(); } });
  for (const k in MAT) {
    const cut = k === 'mesh', m = new (!['steel', 'composite'].includes(k) ? Matte : T.MeshStandardMaterial)({ map: TEX[cut ? 'mesh' : k], vertexColors: true, roughness: { steel: .55, composite: .6 }[k] || .93, metalness: { steel: .45, composite: .3 }[k] || 0, alphaTest: cut ? .4 : 0, side: cut || k === 'fabric' ? T.DoubleSide : T.FrontSide }); MATS[k] = cut ? m : wear(m, k);
  }
  MATS.camo = new T.MeshStandardMaterial({ map: TEX.camo, vertexColors: true, roughness: 1, alphaTest: .5, side: T.DoubleSide });
  MATS.plain = rim(new T.MeshStandardMaterial({ vertexColors: true, roughness: .8, metalness: .1 }), .2);
  MATS.wire = new T.MeshStandardMaterial({ vertexColors: true, roughness: .4, metalness: .7 });
}
function tint(g, hex) { g = g.index ? g.toNonIndexed() : g; const n = g.attributes.position.count, a = new Float32Array(n * 3), c = srgb(hex); for (let i = 0; i < n; i++) a.set(c, i * 3); g.setAttribute('color', new T.BufferAttribute(a, 3)); return g; }
// Box whose texture repeats every 2 m, so scale is true on every piece.
export function bx(x, y, z, w, h, d, hex, rx = 0, ry = 0, rz = 0) {
  const g = new T.BoxGeometry(w, h, d), p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv;
  for (let i = 0; i < p.count; i++) { const X = p.getX(i) + x, Y = p.getY(i) + y + h / 2, Z = p.getZ(i) + z; if (Math.abs(n.getY(i)) > .5) u.setXY(i, X / 2, Z / 2); else if (Math.abs(n.getX(i)) > .5) u.setXY(i, Z / 2, Y / 2); else u.setXY(i, X / 2, Y / 2); }
  if (rx || ry || rz) g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, ry, rz)));
  return tint(g.translate(x, y + h / 2, z), hex);
}
export function cyl(x, y, z, r1, r2, h, hex, seg = 10, rx = 0, rz = 0, ry = 0) { const g = new T.CylinderGeometry(r1, r2, h, seg); if (rx || rz || ry) g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, ry, rz))); return tint(g.translate(x, y, z), hex); }

export function pieceGeo(def, mat) {
  const hex = mat === def.mat && def.mat === 'fabric' ? 0x6d7350 : MAT[mat].tint, out = [], own = mat === def.mat, look = own ? def.look : null, [w, h, d] = def.size;
  const inside = own && (def.bldg || def.cat === 'Towers' && !def.parts.some(p => p[3] < .3 && p[5] < .3 && p[1] < 0) || ['cp', 'ammo', 'bunker', 'barracks'].includes(def.id)), boxes = () => { for (const p of def.parts) { const c = p[6] ?? hex, lift = def.id === 'bHosp' && p[6] && p[5] < .05 ? 1.32 : 0, g = beveled(def, p) ? block(p[0], p[1], p[2], p[3], p[4], p[5], c, Math.min(.14, .04 + Math.min(p[3], p[4], p[5]) * .09)) : below(bx(p[0], p[1], p[2], p[3], p[4], p[5], c), def.bldg || inside ? (def.deck || h) + .1 : p[1] + p[4]); if (lift) g.translate(0, lift, .17); out.push(inside ? hollow(g, w / 2, d / 2, (def.deck || h) - .05) : g); } };
  let m = MATS[mat];
  if (look === 'bags') {
    for (const p of def.parts) {
      const nx = Math.max(1, Math.round(p[3] / .6)), ny = Math.max(1, Math.round(p[4] / .18)), nz = Math.max(1, Math.round(p[5] / .36)), sx = p[3] / nx, sy = p[4] / ny, sz = p[5] / nz;
      out.push(bx(p[0], p[1], p[2], p[3] * .9, p[4] * .96, p[5] * .82, 0x7d6b4a));
      if (G.lite && nx * ny > 40) { out.push(bx(p[0], p[1], p[2], p[3], p[4], p[5], hex)); continue; }
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) { if (k > 0 && k < nz - 1 && j < ny - 1 && i > 0 && i < nx - 1) continue; const q = noise(i * 3.1 + j, k * 5.3 + j * 2.7, 4) - .5, g = new T.SphereGeometry(.5, 6, 4); g.scale(sx * 1.13, sy * 1.3, sz * 1.2); g.rotateY(q * .3); const c = new T.Color(hex).multiplyScalar(.88 + q * .5).getHex(); out.push(tint(g.translate(p[0] - p[3] / 2 + (i + .5 + (j % 2 ? .22 : -.12)) * sx * .96, p[1] + (j + .5) * sy, p[2] - p[5] / 2 + (k + .5) * sz), c)); }
    }
  } else if (look === 'hangar') {
    const g = new T.CylinderGeometry(9.9, 9.9, d, 20, 1, true, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { p.setY(i, Math.abs(p.getY(i)) * .9); } g.computeVertexNormals(); const i2 = g.clone(); i2.index.array.reverse(); i2.computeVertexNormals(); out.push(tint(g, 0x7c8478), tint(i2, 0x565d54)); for (let z = -8; z <= 8; z += 4) { const a = new T.TorusGeometry(9.95, .16, 5, 18, Math.PI).scale(1, .9, 1); out.push(tint(a.translate(0, 0, z), 0x5a6158)); } out.push(bx(0, 0, d / 2 - .2, 19, 5.5, .25, 0x6b7268));
  } else if (look === 'hesco') {
    boxes(); const n = Math.max(1, Math.round(w / 1.05)); for (let i = 0; i <= n; i++) for (const s of [-1, 1]) out.push(bx(-w / 2 + i * w / n, 0, s * d / 2, .07, h, .07, 0x77736a));
    for (let i = 0; i < n; i++) { const g = new T.SphereGeometry(.5, 7, 4); g.scale(w / n * 1, .28, d * .95); out.push(tint(g.translate(-w / 2 + (i + .5) * w / n, h, 0), 0x8d7850)); }
  } else if (look === 'gabion') { boxes(); for (let i = 0; i < 26; i++) { const g = new T.DodecahedronGeometry(.17, 0); out.push(tint(g.translate((noise(i, 1, 1) - .5) * w, noise(i, 2, 2) * h, (i % 2 ? .5 : -.5) * d * .93), 0xa39c8c)); }
  } else if (look === 'wire') {
    const pts = []; for (let i = 0; i <= 170; i++) { const a = i / 170 * 15 * 6.283; pts.push(new T.Vector3(-w / 2 + i / 170 * w, .45 + Math.sin(a) * .43, Math.cos(a) * .43)); }
    out.push(tint(new T.TubeGeometry(new T.CatmullRomCurve3(pts), G.lite ? 105 : 190, .015, 3), 0xb0b4b2)); for (const x of [-2.4, 0, 2.4]) out.push(bx(x, 0, 0, .06, 1.25, .06, 0x5a4a38)); m = MATS.wire;
  } else if (look === 'fence' || look === 'slat') { out.push(bx(0, .05, 0, w, h - .1, .01, 0xaab0ac)); m = MATS.mesh; const fr = [bx(0, h - .08, 0, w, .06, .06, 0x777d7a), bx(-w / 2, 0, 0, .07, h, .07, 0x777d7a), bx(w / 2, 0, 0, .07, h, .07, 0x777d7a)]; for (const g of fr) { g.attributes.uv.array.fill(.125); out.push(g); }
  } else if (look === 'net') { for (const p of def.parts) { const g = bx(p[0], p[1], p[2], p[3], p[4] > 1 ? p[4] : .01, p[5], 0x8a8f86); if (p[4] > 1) g.attributes.uv.array.fill(.125); out.push(g); }
  } else if (look === 'teeth') { for (const p of def.parts) { const g = new T.CylinderGeometry(.24, .68, 1.05, 4); g.rotateY(Math.PI / 4); out.push(tint(g.translate(p[0], .52, p[2]), hex)); }
  } else if (look === 'hedge') { for (const [a, b, c] of [[.78, 0, 0], [0, .9, .78], [.3, 1.9, -.8]]) out.push(bx(0, -.9, 0, .16, 1.8, .16, 0x6b4a38, a, b, c).translate(0, .62, 0));
  } else if (look === 'mines') { const n = def.mine.n; for (let i = 0; i < n; i++) { const a = i * 2.4, r = .5 + (i % 3) * .55; out.push(cyl(Math.cos(a) * r, .03, Math.sin(a) * r, def.mine.veh ? .17 : .07, def.mine.veh ? .19 : .08, .08, 0x4b4c36, 9)); }
  } else if (look === 'tank') { out.push(cyl(0, h / 2, 0, w / 2, w / 2, h, 0x8a9688, 16)); out.push(cyl(0, h + .05, 0, .3, .3, .2, 0x444a46));
  } else if (look === 'bladder') { const g = new T.SphereGeometry(.5, 14, 8); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, Math.sign(p.getX(i)) * Math.pow(Math.abs(p.getX(i)) * 2, .5) / 2 * w, (p.getY(i) + .4) * h * 1.1, Math.sign(p.getZ(i)) * Math.pow(Math.abs(p.getZ(i)) * 2, .5) / 2 * d); g.computeVertexNormals(); out.push(tint(g, 0x3e4436));
  } else if (look === 'tent' || def.id === 'tent' && own) { out.push(bx(0, 0, 0, w, 1.7, d, 0x787d5e)); const s = new T.Shape(); s.moveTo(-d / 2 - .15, 1.65); s.lineTo(0, h); s.lineTo(d / 2 + .15, 1.65); const g = new T.ExtrudeGeometry(s, { depth: w + .3, bevelEnabled: false }); g.rotateY(Math.PI / 2); out.push(tint(g.translate(-w / 2 - .15, 0, 0), 0x6b7052)); if (look === 'tent') for (const q of [[1.4, .35], [.35, 1.4]]) out.push(bx(0, .9 - q[1] / 2 + .1, d / 2 + .02, q[0], q[1], .04, 0xc23a2c)); if (look === 'tent') out.push(bx(0, .1, d / 2 + .01, 1.7, 1.75, .02, 0xe9e5d8)); m = MATS.fabric;
  } else if (look === 'aerostat') { boxes(); const g = new T.SphereGeometry(1, 18, 12); g.scale(2.6, 2.6, 7); out.push(tint(g.translate(0, 45, 0), 0xc9ccc4)); for (const a of [0, 2.1, 4.2]) out.push(bx(Math.sin(a) * 2, 44.4 + Math.cos(a) * 2, 5.6, .2 + Math.abs(Math.sin(a)) * 2, .2 + Math.abs(Math.cos(a)) * 2, 2.4, 0xb4b8ae)); out.push(bx(0, 1, 0, .05, 41.5, .05, 0x222222)); out.push(bx(0, 42, 0, 1, .7, 1.2, 0x2b2f2d));
  } else if (look === 'camo') {
    const g = new T.PlaneGeometry(w, d, 14, 14).rotateX(-Math.PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), e = Math.max(Math.abs(x) / w, Math.abs(z) / d) * 2; p.setY(i, 3.3 - Math.pow(e, 5) * 2.3 + (fbm(x, z, 3, 2) - .5) * .8 - (1 - Math.min(1, Math.hypot(Math.abs(x) - w / 2, Math.abs(z) - d / 2) / 4)) * -.2); } g.computeVertexNormals();
    const u = g.attributes.uv.array; for (let i = 0; i < u.length; i++) u[i] *= 4; const t = tint(g, 0xffffff), c = t.attributes.color, q = t.attributes.position, cs = def.thermal ? [0x8b8a72, 0x6f705c, 0x9a9680] : [0x4f5a30, 0x7a6b42, 0x38452a]; for (let i = 0; i < c.count; i++) { const v = noise(q.getX(i) * .8 + 20, q.getZ(i) * .8 + 20, 8); c.array.set(srgb(cs[v < .4 ? 0 : v < .65 ? 1 : 2]), i * 3); } out.push(t); m = MATS.camo;
  } else if (look === 'decoy') { out.push(...vehicleParts('mbt', 1).flatMap(g => g)); m = MATS.plain; } else boxes();
  if (def.barrel && own) { if (!def.look && !def.tower && def.id !== 'eHow') out.push(cyl(0, def.size[1] - .3, 0, .4, .5, .5, 0x3a3f3a)); }
  if (own && def.parts !== def.spin) out.push(...dress(def, hex));
  return { geo: merge(out.map(g => { const n = g.attributes.position.count; g.attributes.uv || g.setAttribute('uv', new T.BufferAttribute(new Float32Array(n * 2), 2)); if (!g.attributes.ex) { const e = new Float32Array(n * 3); for (let i = 0; i < n; i++) e[i * 3 + 1] = 9; g.setAttribute('ex', new T.BufferAttribute(e, 3)); } return g; })), mat: m };
}
// Moving part of a weapon piece. Its muzzle points to -z.
export function gunHead(def) {
  const o = [], s = def.head || .5, f = def.fat || .09, c = 0x4a5040;
  if (def.id === 'eSam') { for (const x of [-.5, .5]) for (const y of [0, .42]) o.push(bx(x, y, -.2, .36, .36, 1.9, c)); o.push(bx(0, -.1, .1, .4, .6, .6, 0x2f3430)); }
  else {
    if (s > .55) { o.push(bx(0, -.35, .1, s * 1.3, s * .85, s * 1.5, c)); o.push(bx(s * .5, .1 * s, -s * .5, s * .25, s * .25, .08, 0x6c8b94)); } else o.push(bx(0, -.14, .25, .2, .26, .75, 0x2c302c));
    if (def.twin) for (const x of [-.75, .75]) o.push(cyl(x, 0, -def.barrel / 2, f / 2 * .85, f / 2, def.barrel, 0x33372f, 9, Math.PI / 2), cyl(x, 0, -def.barrel, f * .9, f * .7, f * 2.4, 0x23261f, 8, Math.PI / 2)); else
    o.push(cyl(0, 0, -def.barrel / 2, f / 2 * .85, f / 2, def.barrel, 0x33372f, 9, Math.PI / 2)); o.push(cyl(0, 0, -def.barrel, f * .75, f * .75, f * 2.4, 0x23261f, 8, Math.PI / 2));
    if (def.barrel < 2 && s <= .55) o.push(bx(0, -.75, .1, .1, .7, .1, 0x2c302c, .0));
  }
  return merge(o.map(g => { if (!g.attributes.uv) g.setAttribute('uv', new T.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); return g; }));
}

// ---------- units ----------
// Hull faces -z. Returns [hullParts, turretParts].
// Flat wing or tail from outline points [x, z]; tilt leans it for canted fins.
const wing = (pts, y, th, hex, tilt = 0, x0 = 0, z0 = 0) => { const s = new T.Shape(); pts.forEach(([x, z], i) => i ? s.lineTo(x, z) : s.moveTo(x, z)); const g = new T.ExtrudeGeometry(s, { depth: th, bevelEnabled: false }).rotateX(Math.PI / 2); if (tilt) g.rotateZ(tilt); return tint(g.translate(x0, y, z0), hex); };
const mir = p => p.map(([x, z]) => [-x, z]).reverse(), cone = (z, r1, r2, l, hex, sx = 1, sy = 1, y = 0, seg = 10) => tint(new T.CylinderGeometry(r1, r2, l, seg).rotateX(-Math.PI / 2).scale(sx, sy, 1).translate(0, y, z), hex);
function jetParts(id) {
  const h = [], dk = 0x1d2023, gl = 0x8a7338, both = (p, ...a) => { h.push(wing(p, ...a), wing(mir(p), ...a)); };
  if (id === 'reaper') { const c = 0xa7adb0; h.push(cone(0, .42, .5, 7.4, c), tint(new T.SphereGeometry(.62, 10, 8).scale(1, 1.05, 1.9).translate(0, .16, -3.9), c), cone(4.2, .5, .28, 1.2, c)); both([[.3, -.7], [10, .1], [10, .7], [.3, .8]], .1, .12, c); for (const s of [-1, 1]) { h.push(wing([[0, 0], [s * 2.4, .7], [s * 2.4, 1.4], [0, 1.2]].slice()[s > 0 ? 'slice' : 'reverse'](), .1, .1, c, s * .7, 0, 3.4)); for (const x of [1.8, 3]) h.push(cyl(s * x, -.35, 0, .1, .1, 1.7, 0x545b45, 7, Math.PI / 2)); } h.push(bx(0, -.8, -3.9, .5, .5, .5, dk), bx(0, -.4, 4.9, 2.8, .2, .05, dk)); return h; }
  if (id === 'f22' || id === 'f35') { const c = id === 'f22' ? 0x7d868c : 0x6d7478, d2 = id === 'f22' ? 0x6a7379 : 0x5b6266, W2 = id === 'f22' ? 6.8 : 5.3, L = id === 'f22' ? 1 : .84;
    h.push(cone(-7.6 * L, .08, .8, 3.8 * L, c, 1.05, .8), cone(-3.2 * L, .8, 1.35, 5 * L, c, 1.25, .72), bx(0, -.85, 2.2 * L, 3.1 * L, 1.5, 9.6 * L, c), tint(new T.SphereGeometry(1, 12, 8).scale(.62, .62, 2).translate(0, .62, -4.6 * L), gl)); for (const s of [-1, 1]) { h.push(bx(s * 1.75 * L, -.8, -1.6 * L, .8, 1.2, 4.4 * L, d2, 0, s * .06), bx(s * 1.75 * L, -.62, -3.85 * L, .62, .9, .12, dk)); const f = [[0, 0], [2.6 * L, 1.7], [2.6 * L, 2.9], [0, 3.2]]; h.push(wing(s > 0 ? f : mir(f), .55, .14, d2, s * 1.1, s * 1.35 * L, 3.4 * L)); }
    both([[1, -2.6 * L], [W2, 2 * L], [W2, 3 * L], [4 * L, 4.3 * L], [1, 4.2 * L]], .05, .2, c); both([[1.2, 4.6 * L], [4.4 * L, 6.8 * L], [4.2 * L, 7.8 * L], [1.2, 7.4 * L]], -.1, .16, d2); if (id === 'f22') for (const s of [-1, 1]) h.push(bx(s * .75, -.5, 7.5, 1.1, .7, 1.4, dk)); else h.push(cone(6.6, .85, .7, 1.8, dk, 1, 1, -.1)); return h; }
  if (id === 'f117') { const c = 0x23262a, e = 0x2d3136; both([[0, -10], [.7, -9], [6.6, 4.4], [6.2, 6], [1.6, 3.4], [0, 5]], -.1, .3, c); const p = new T.ConeGeometry(3.3, 2.1, 4).rotateY(Math.PI / 4).scale(.95, 1, 2.6); h.push(tint(p.translate(0, .85, -1.4), e), bx(0, .75, -4.7, .9, .5, 1.1, 0x4c4428, .5)); for (const s of [-1, 1]) { const f = [[0, 0], [2.9, 2.2], [2.7, 3.4], [0, 2.5]]; h.push(wing(s > 0 ? f : mir(f), .1, .16, e, s * .85, s * .25, 4)); h.push(bx(s * 1.5, .15, -2.6, 1, .5, .15, 0x111315)); } return h; }
  const c = 0x363b40, e = 0x2b3034; both([[0, -9], [26, 8], [23.4, 10.6], [13.4, 4.4], [8.4, 9.4], [4.2, 6.6], [0, 11]], 0, .7, c); h.push(tint(new T.SphereGeometry(1, 16, 10).scale(3, 1.7, 7.6).translate(0, .05, -.6), c), bx(0, .95, -5.6, 2.3, .55, 1.1, 0x4c4428, .55)); for (const s of [-1, 1]) h.push(tint(new T.SphereGeometry(1, 12, 8).scale(1.7, .95, 4.8).translate(s * 4.9, .1, .8), e), bx(s * 4.9, .35, -3.4, 2, .5, .3, 0x111315)); return h;
}
export function vehicleParts(id, decoy) {
  if (UNIT[id]?.fixed) return [jetParts(id), []]; id = UNIT[id]?.hull || id; const h = [], t = [], side = decoy ? 0x747a58 : 0x666b4c, dk = 0x2b2d28, md = 0x565b41, gl = 0x54707a;
  const wheels = (n, L, W2, r) => { for (let i = 0; i < n; i++) for (const s of [-1, 1]) h.push(cyl(s * W2, r, -L / 2 + (i + .5) * L / n, r, r, .34, dk, 12, 0, Math.PI / 2)); };
  const tracks = (L, W2, H) => { for (const s of [-1, 1]) { h.push(bx(s * W2, .12, 0, .62, H - .12, L * .92, dk)); h.push(bx(s * W2, 0, 0, .6, H * .7, L * .74, 0x23241f)); h.push(bx(s * (W2 + .05), H * .55, 0, .66, H * .5, L * .97, md)); for (let i = 0; i < 6; i++) h.push(cyl(s * (W2 + .3), H * .36, -L * .36 + i * L * .144, H * .34, H * .34, .1, 0x3b3d35, 10, 0, Math.PI / 2)); } };
  const slope = (y, z, w, hh, l, hex, a) => h.push(bx(0, 0, 0, w, hh, l, hex, a).translate(0, y, z));
  if (id === 'mbt') { tracks(7.4, 1.45, 1.1); h.push(bx(0, .5, .3, 2.5, .85, 6.4, side)); slope(.92, -3.15, 2.5, .3, 1.7, side, .5); h.push(bx(0, 1.3, 2.5, 2.6, .16, 1.9, md)); for (let i = 0; i < 5; i++) h.push(bx(0, 1.46, 1.9 + i * .3, 2.2, .04, .12, dk));
    t.push(bx(0, 0, .3, 2.5, .72, 2.9, side)); t.push(bx(-.72, 0, -1.5, 1.05, .66, 1.3, side, 0, .3, 0).translate(.35, 0, .2)); t.push(bx(.72, 0, -1.5, 1.05, .66, 1.3, side, 0, -.3, 0).translate(-.35, 0, .2)); t.push(bx(0, .06, 2.1, 2.2, .55, .9, md)); t.push(cyl(0, .36, -3.9, .085, .1, 4.6, md, 10, Math.PI / 2)); t.push(cyl(0, .36, -3.4, .14, .14, .8, md, 10, Math.PI / 2)); t.push(cyl(-.55, .8, .3, .36, .4, .24, dk)); t.push(bx(.7, .72, -.3, .4, .34, .4, dk)); t.push(bx(.7, .78, -.51, .26, .2, .03, gl)); t.push(cyl(-.55, 1.05, -.3, .03, .03, 1, dk, 6, Math.PI / 2)); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) t.push(bx(s * 1.29, .12, -1 + i * .55, .12, .42, .48, md)); }
  else if (id === 'ifv') { tracks(6.4, 1.3, 1.05); h.push(bx(0, .5, .3, 2.7, 1.25, 5.6, side)); slope(1.2, -2.75, 2.7, .25, 1.6, side, .62); h.push(bx(0, .5, 3.1, 1.6, 1.1, .1, md)); t.push(bx(0, 0, 0, 1.7, .6, 2, side)); t.push(cyl(0, .32, -2.1, .05, .06, 2.6, dk, 8, Math.PI / 2)); t.push(bx(1.05, .1, .1, .36, .36, 1.3, md)); t.push(bx(-.4, .6, -.3, .4, .3, .4, dk)); }
  else if (id === 'tech') { wheels(2, 4.2, .95, .42); h.push(bx(0, .5, 0, 1.95, .45, 5, 0x9a8a66)); h.push(bx(0, .95, -.35, 1.8, .8, 1.7, 0x9a8a66)); h.push(bx(0, 1.15, -1.22, 1.6, .5, .05, gl, .25)); h.push(bx(0, .95, -1.85, 1.8, .2, 1.3, 0x9a8a66)); for (const s of [-1, 1]) h.push(bx(s * .92, .95, 1.5, .08, .4, 2.1, 0x857651)); t.push(cyl(0, -.35, 0, .06, .08, .9, dk)); t.push(bx(0, .02, .1, .2, .25, .8, dk)); t.push(cyl(0, .16, -1, .03, .035, 1.5, dk, 7, Math.PI / 2)); t.push(bx(0, -.05, -.25, .9, .7, .05, md)); }
  else if (id === 'supply') { wheels(3, 6.4, 1.05, .55); h.push(bx(0, .7, .2, 2.1, .3, 7, dk)); h.push(bx(0, .9, -2.6, 2.3, 1.7, 1.7, side)); h.push(bx(0, 1.75, -3.46, 2, .65, .05, gl)); h.push(bx(0, 1, 1.1, 2.4, 1.9, 4.7, 0x7a7f5c)); }
  else if (id === 'mlrs') { wheels(4, 6.4, 1.1, .5); h.push(bx(0, .65, .2, 2.2, .35, 7.2, dk), bx(0, .9, -2.7, 2.4, 1.5, 1.7, side), bx(0, 1.6, -3.57, 2.1, .6, .05, gl)); t.push(bx(0, -.4, .3, 1.4, .5, 1.4, dk)); for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) t.push(cyl(-1 + i * .4, .35 + j * .42, -.2, .18, .18, 4, j ? md : side, 8, Math.PI / 2)); t.push(bx(0, .1, .9, 2.5, 1, .2, md)); }
  else if (id === 'lbird') { const c = 0x3c4238; h.push(tint(new T.SphereGeometry(1, 12, 9).scale(.85, .95, 1.5).translate(0, -.1, -.9), c), tint(new T.SphereGeometry(1, 10, 8).scale(.72, .7, .9).translate(0, .05, -1.7), gl), cyl(0, .3, 2.4, .09, .26, 4, c, 8, Math.PI / 2), bx(0, .3, 4.3, .07, 1.1, .5, c), cyl(0, 1.1, -.5, .08, .1, .6, dk)); for (const s of [-1, 1]) h.push(bx(s * .75, -1.35, -.6, .08, .08, 3, dk), bx(s * .7, -1.3, -1.2, .06, .7, .06, dk), bx(s * .7, -1.3, .1, .06, .7, .06, dk), cyl(s * 1.25, -.4, -.9, .13, .13, 1.3, dk, 8, Math.PI / 2)); h.push(bx(0, -.35, -.6, 2.6, .07, .4, dk)); }
  else if (id === 'sdrone') { const c = 0x2c2e2c; h.push(bx(0, -.05, 0, .34, .16, .5, c), cyl(0, -.24, -.35, .018, .018, .9, dk, 6, Math.PI / 2), bx(0, -.24, .1, .06, .1, .3, dk)); for (let i = 0; i < 3; i++) { h.push(bx(0, .02, 0, 1.25, .04, .05, c, 0, i * Math.PI / 3)); for (const s of [0, Math.PI]) h.push(cyl(Math.cos(i * Math.PI / 3 + s) * .6, .06, -Math.sin(i * Math.PI / 3 + s) * .6, .04, .05, .09, dk, 6)); } }
  else if (id === 'arad') { const c = 0x8d9288; h.push(cyl(0, 0, 0, .09, .11, 1.3, c, 9, Math.PI / 2), bx(0, .02, .1, 1.9, .03, .32, c), bx(0, .02, .6, .7, .03, .18, c), bx(0, .1, .6, .03, .28, .2, c), bx(0, 0, -.68, .1, .1, .1, dk)); }
  else if (id === 'dozer') { tracks(6, 1.4, 1.25); h.push(bx(0, .7, .4, 2.4, 1.1, 5, 0xa8893e)); h.push(bx(0, 1.8, 1, 2.1, 1.5, 2, 0xa8893e)); h.push(bx(0, 2.4, -.02, 1.7, .6, .04, gl)); h.push(bx(0, .15, -3.7, 4.2, 1.5, .25, 0x8b8f8a, -.15)); for (const s of [-1, 1]) h.push(bx(s * 1.1, .5, -2.8, .25, .3, 1.8, dk)); }
  else if (id === 'amb') { wheels(3, 5, 1.1, .5); h.push(bx(0, .6, .2, 2.5, 1.8, 5.4, side)); slope(1.5, -2.65, 2.5, .3, 1.2, side, .8); for (const s of [-1, 1]) { h.push(bx(s * 1.27, 1, .6, .03, 1.1, 1.1, 0xe9e5d8)); h.push(bx(s * 1.29, 1.4, .6, .03, .3, .85, 0xc23a2c)); h.push(bx(s * 1.29, 1.12, .6, .03, .85, .3, 0xc23a2c)); } }
  else if (id === 'chinook') { const c = 0x4d5440, d = 0x434a38; h.push(bx(0, -1.6, .4, 2.9, 2.9, 12.6, c)); h.push(tint(new T.SphereGeometry(1, 12, 8).scale(1.45, 1.4, 2.1).translate(0, -.2, -5.9), c), bx(0, -.1, -7, 2, .9, 1.1, gl, .5)); h.push(bx(0, 1.2, -4.9, 1.5, 1.5, 2.6, d), bx(0, 1.2, 5.3, 1.5, 2.9, 3, d), cyl(0, 2.9, -4.9, .14, .18, .8, dk), cyl(0, 4.4, 5.6, .14, .18, .9, dk)); for (const s of [-1, 1]) { h.push(cyl(s * 1.4, 2.4, 5.2, .55, .55, 2.6, dk, 10, Math.PI / 2), bx(s * 1.75, -1.6, .6, .7, 1, 8, d)); for (const z of [-3.6, 4]) h.push(cyl(s * 1.7, -2, z, .4, .4, .35, dk, 10, 0, Math.PI / 2)); for (let i = 0; i < 4; i++) h.push(bx(s * 1.46, .1, -2.6 + i * 2, .04, .5, .5, gl)); } h.push(bx(0, -1.5, 6.75, 2.3, 2.2, .1, dk)); }
  else if (id === 'dog') { h.push(bx(0, .5, 0, .34, .24, .95, 0xb99b3c), bx(0, .56, -.55, .22, .2, .22, dk)); for (const a of [-1, 1]) for (const b of [-1, 1]) h.push(bx(a * .2, .25, b * .36, .08, .3, .1, dk, .4 * b), bx(a * .2, 0, b * .36, .06, .3, .07, dk, -.35 * b)); t.push(bx(0, 0, -.1, .08, .1, .6, dk)); }
  else if (id === 'mule') { wheels(3, 2.1, .6, .3); h.push(bx(0, .4, 0, 1, .3, 2.2, md), bx(0, .7, .1, .95, .5, 1.6, 0x7a7f5c), bx(0, .7, -1, .3, .35, .2, gl)); }
  else if (id === 'mcp') { wheels(4, 5.6, 1.15, .52); h.push(bx(0, .7, .1, 2.6, 1.2, 6, side), bx(0, 1.9, .7, 2.5, .9, 4, md)); slope(1.45, -2.95, 2.6, .25, 1.1, side, .7); for (const [x, z] of [[-1, 2.2], [1, 2.2], [0, -.6]]) h.push(cyl(x, 3.8, z, .025, .04, 2.4, dk, 5)); t.push(bx(0, .1, 0, .5, .35, .7, dk), cyl(0, .3, -.8, .03, .035, 1.2, dk, 7, Math.PI / 2)); }
  else if (id === 'boat') { h.push(bx(0, -.5, .6, 2.8, 1.2, 7.4, 0x6d767a)); slope(-.35, -3.9, 2.4, 1, 2.4, 0x6d767a, .28); h.push(bx(0, .7, .8, 1.9, 1.4, 2.2, 0x7f888b), bx(0, 1.3, -.34, 1.7, .55, .05, gl), cyl(0, 2.9, 1.2, .04, .05, 1.8, dk, 5)); t.push(bx(0, .02, .1, .2, .25, .8, dk), cyl(0, .16, -1, .03, .035, 1.5, dk, 7, Math.PI / 2)); }
  else if (id === 'ugv') { for (const s of [-1, 1]) h.push(bx(s * .5, 0, 0, .28, .45, 1.8, dk)); h.push(bx(0, .25, 0, .8, .35, 1.4, md)); t.push(bx(0, 0, 0, .3, .3, .5, dk)); t.push(cyl(0, .15, -.6, .03, .03, 1, dk, 7, Math.PI / 2)); t.push(bx(.2, .1, -.2, .12, .15, .2, gl)); }
  else if (id === 'helo') { h.push(tint(new T.SphereGeometry(1, 12, 8).scale(.95, 1.05, 3.2).translate(0, 0, -1), 0x4d5440)); h.push(bx(0, .3, -2.9, .9, .55, 1.4, gl, .25)); h.push(cyl(0, .35, 4.6, .16, .4, 6.4, 0x4d5440, 8, Math.PI / 2)); h.push(bx(0, .4, 7.4, .12, 1.7, .8, 0x4d5440)); h.push(bx(0, -.2, -.2, 4.6, .12, .9, 0x434a38)); for (const s of [-1, 1]) { h.push(cyl(s * 1.9, -.45, -.2, .22, .22, 1.6, dk, 9, Math.PI / 2)); h.push(cyl(s * .75, .75, .2, .35, .35, 2, 0x434a38, 9, Math.PI / 2)); h.push(bx(s * .8, -1.5, -1.6, .15, .5, .5, dk)); } h.push(cyl(0, 1.3, -.3, .1, .14, .7, dk)); t.push(cyl(0, 0, -.6, .05, .05, 1.4, dk, 7, Math.PI / 2)); }
  else { const c = id === 'fpv' ? 0x2c2e2c : id === 'fiber' ? 0x4a4536 : 0x9a9d98, s = id === 'quad' ? .34 : .26; h.push(bx(0, -.05, 0, .26, .13, .4, c)); for (const a of [-1, 1]) { h.push(bx(0, .01, 0, s * 2.6, .04, .05, c, 0, a * .78, 0)); for (const b of [-1, 1]) h.push(cyl(a * s, .06, b * s, .035, .04, .08, dk, 6)); } if (id === 'empd') { h.push(cyl(0, -.2, 0, .2, .2, .16, 0x3f7fb0, 12), cyl(0, -.2, 0, .24, .24, .04, 0xb98a3a, 12)); } else if (id === 'quad' || id === 'lidar' || id === 'relay') h.push(bx(0, -.16, -.1, .12, .11, .12, dk)); else h.push(cyl(0, -.13, -.1, .07, .07, .5, 0x6b6f45, 8, Math.PI / 2)); if (id === 'fiber') h.push(cyl(0, -.05, .32, .12, .12, .22, 0xc7c2ae, 10, Math.PI / 2)); }
  return [h, t];
}
const uvless = g => { g.deleteAttribute('uv'); return g; }; const cache = {};
export const TURRET_Y = { mlrs: 1.7, mbt: 1.48, ifv: 1.8, tech: 1.9, ugv: .62, helo: -1.05, dog: .76, mcp: 2.8, boat: 1.2 };
export function vehicleGeo(id) { return cache[UNIT[id]?.hull || id] ||= vehicleParts(id).map(l => l.length ? merge(l.map(uvless)) : null); }
export { tint, uvless };
