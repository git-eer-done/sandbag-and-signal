// Procedural textures and geometry. No image or model files are used.
import * as T from '../vendor/three.module.min.js';
import { G, clamp, noise, fbm } from './util.js';
import { MAT, PIECE, UNIT, defOf } from './data.js';
import { noiseTexture, tileFbm, merge } from './world.js';
import { wear, rim, paint } from './looks.js';
import { RIG } from './rigs.js';
import { AIR } from './wings.js';
import { BOT, SENTRY } from './bots.js';
import { lod, rb, mark, prism, skin, slab, turned, limb } from './shape.js';
const CUT = { ...RIG, ...BOT, ...AIR, ...FUT };
import { dress, block, beveled, hollow, below, gateKit } from './kit.js';
import { built, useLeaf } from './built.js';
import { FUT } from './future.js';
useLeaf(() => [rb(0, 0, 0, 6, 5.2, .3, 0x6a5b3a), ...gateKit(6, 4.6, 0, .3)].map(g => g.attributes.ex && g.attributes.ex.getZ(0) ? g : mark(g, 0, 9, 1)));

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
  MATS.sentry = paint(new T.MeshStandardMaterial({ vertexColors: true, roughness: .78, metalness: .1 }));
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
  let m = MATS[mat]; const shaped = (own || def.bldg || def.tower) && built(def, hex, mat, own);
  if (shaped) out.push(...shaped); else if (look === 'bags') {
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
  } else if (look === 'fence' || look === 'slat') { out.push(bx(0, .05, 0, w, h - .1, .01, 0xaab0ac)); m = MATS.mesh; const pole = (x, y0, y1, r = .035) => cyl(x, (y0 + y1) / 2, 0, r, r, y1 - y0, 0x777d7a, 7), rail = y => cyl(0, y, 0, .028, .028, w, 0x777d7a, 6, 0, Math.PI / 2), fr = [rail(h - .05), rail(.08), pole(-w / 2, -.3, h + .02), pole(w / 2, -.3, h + .02), pole(0, -.3, h, .026), cyl(-w / 2, h + .05, 0, .01, .045, .07, 0x777d7a, 7), cyl(w / 2, h + .05, 0, .01, .045, .07, 0x777d7a, 7)]; if (look === 'fence') { for (const x of [-w / 2, 0, w / 2]) fr.push(cyl(x, h + .16, -.13, .018, .022, .42, 0x777d7a, 5, -.7)); for (const k of [0, 1, 2]) fr.push(cyl(0, h + .08 + k * .1, -.07 - k * .085, .008, .008, w, 0x9a9f9c, 3, 0, Math.PI / 2)); } else for (let i = 1; i < 6; i++) fr.push(cyl(0, i * h / 6, .03, .022, .022, w, 0x6b716e, 5, 0, Math.PI / 2)); for (const g of fr) { g.attributes.uv.array.fill(.125); out.push(g); }
  } else if (look === 'net') { for (const p of def.parts) { const g = p[4] > 1 ? cyl(p[0], p[1] + p[4] / 2, p[2], .05, .065, p[4], 0x6d736c, 8) : bx(p[0], p[1], p[2], p[3], .01, p[5], 0x8a8f86); if (p[4] > 1) g.attributes.uv.array.fill(.125); out.push(g); }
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
  } else if (SENTRY[def.id] && own) { out.push(...SENTRY[def.id][0]()); m = MATS.sentry;
  } else if (look === 'decoy') { out.push(...vehicleParts('mbt', 1).flatMap(g => g)); m = MATS.plain; } else boxes();
  if (def.barrel && own && !def.sentry) { if (!def.look && !shaped && !def.tower && def.id !== 'eHow') out.push(cyl(0, def.size[1] - .3, 0, .4, .5, .5, 0x3a3f3a)); }
  if (own && !shaped && def.parts !== def.spin && !def.sentry) out.push(...dress(def, hex));
  return { geo: merge(out.map(g => { const n = g.attributes.position.count; g.attributes.uv || g.setAttribute('uv', new T.BufferAttribute(new Float32Array(n * 2), 2)); if (!g.attributes.ex) { const e = new Float32Array(n * 3); for (let i = 0; i < n; i++) e[i * 3 + 1] = 9; g.setAttribute('ex', new T.BufferAttribute(e, 3)); } return g; })), mat: m };
}
// Moving part of a weapon piece. Its muzzle points to -z.
export function gunHead(def) {
  if (SENTRY[def.id]) return merge(SENTRY[def.id][1]().map(g => { g.setAttribute('uv', new T.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); return g; }));
  const o = [], s = def.head || .5, f = def.fat || .09, c = 0x4a5040, dk = 0x2b2e29, B = [4, 0, 0], C = [0, 1, 0], L = def.barrel, tb = (l, x = 0, y = 0, hex = dk, n = 12) => o.push(turned(l, n, hex, 'z', B, x, y, 0)), pair = f => [f(-1), f(1)].flat();
  if (def.sam || def.id === 'eSam') { // four sealed tubes around a seeker
    for (const x of [-.34, .34]) for (const y of [-.02, .46]) { tb([[-1.3, 0], [-1.3, .19], [-1.2, .22], [-1.05, .2], [.7, .2], [.74, .22], [.86, .2], [.86, 0]], x, y, c, 14); tb([[-1.33, 0], [-1.31, .17]], x, y, 0x9a5a3a); } o.push(rb(0, .1, -.1, .5, .28, 1.1, dk, 0, 0, 0, B), turned([[-.5, .3], [-.3, .36], [.2, .36], [.35, .2], [.35, 0]], 16, c, 'y', C, 0, 0, .1), turned([[-.28, 0], [-.24, .1], [-.05, .16], [.1, .16], [.1, 0]], 12, 0x54707a, 'z', [3, 0, 0], 0, .46, -.3));
  } else if (def.wpn?.includes('crkt')) { // a drum of rocket tubes
    tb([[-L, 0], [-L, .46], [-L + .08, .5], [-.3, .5], [-.2, .46], [-.2, 0]], 0, .1, c, 18); for (let i = 0; i < 19; i++) { const r = i ? i < 7 ? .19 : .37 : 0, a = i * (i < 7 ? Math.PI / 3 : Math.PI / 6); tb([[-L - .05, .055], [-L - .05, .075], [-L + .05, .075]], Math.cos(a) * r, .1 + Math.sin(a) * r, dk, 8); tb([[-L - .01, 0], [-L - .01, .06]], Math.cos(a) * r, .1 + Math.sin(a) * r, 0x8a5a3a, 8); } o.push(rb(0, -.55, -.9, .8, .5, 1, dk, 0, 0, 0, B));
  } else if (def.fat >= .2 && L < 1.5 && def.wpn?.includes('atgm')) { // a launch tube on its sight
    tb([[-L, 0], [-L, f * .62], [-L + .1, f * .62], [-L + .12, f * .5], [.35, f * .5], [.37, f * .62], [.5, f * .62], [.5, 0]], 0, 0, 0x56603e, 14); o.push(rb(-.2, -.14, -.1, .2, .3, .42, dk, 0, 0, 0, B), rb(-.2, .02, -.32, .13, .09, .03, 0x54707a, 0, 0, 0, [3, 0, 0], 0), limb([[0, -.72, .1, .07], [0, -.1, .05, .05]], 8, dk, B));
  } else {
    if (s > .55) { // a cast turret: cheeks that slope, a low roof, a sight, and a collar around the gun
      const w = s * .66, z0 = -s * .72, z1 = s * .82; o.push(slab([[-w * .45, z0], [w * .45, z0], [w, z0 * .25], [w, z1 * .55], [w * .6, z1], [-w * .6, z1], [-w, z1 * .55], [-w, z0 * .25]], -s * .36, s * .42, .74, .05 * Math.min(1.6, s), c, C, s * .05), turned([[-s * .5, w * .86], [-s * .34, w * .9], [-s * .34, 0]], 18, dk, 'y', B), rb(w * .5, s * .36, -s * .1, s * .24, s * .2, s * .3, c, 0, 0, 0, C), rb(w * .5, s * .41, -s * .26, s * .17, s * .1, .03, 0x54707a, 0, 0, 0, [3, 0, 0], 0), turned([[s * .4, s * .22], [s * .46, s * .2], [s * .48, 0]], 14, dk, 'y', B, -w * .35, 0, s * .2)); if (!def.twin && f < .5) tb([[z0 - .28 * s, f * .7], [z0 - .2 * s, f * 1.25 + .05 * s], [z0 + .3 * s, f * 1.6 + .09 * s]], 0, 0, dk, 14);
    } else { o.push(rb(0, -.14, .25, .17, .22, .72, dk, 0, 0, 0, B), rb(-.17, -.12, .22, .18, .2, .26, 0x55603c, 0, 0, 0, C), ...pair(a => [limb([[a * .06, -.02, .62, .022], [a * .07, -.03, .76, .02]], 6, dk, B)]), limb([[0, -.72, .15, .065], [0, -.16, .15, .05]], 8, dk, B)); if (L < 3) o.push(...pair(a => [prism([[-.34, -.3, .2], [-.28, .26, .15], [-.25, .26, .15], [-.3, -.3, .2]], .01, c, C).translate(a * .25, 0, 0)])); }
    const gun = x => { const r = f / 2; tb([[-L - f * 1.2, 0], [-L - f * 1.2, r * 1.25], [-L - f * .9, r * 1.6], [-L + f * 1.1, r * 1.5], [-L + f * 1.2, r * .95], [-L * .5, r * 1.1], [-L * .48, r * 1.4], [-L * .3, r * 1.45], [0, r * 1.7], [0, 0]], x, 0, dk, f > .2 ? 16 : 10); if (['ciws', 'mini'].some(k => def.wpn?.includes(k))) { for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; tb([[-L - .02, 0], [-L - .02, r * .28], [-L * .2, r * .28]], x + Math.cos(a) * r * .9, Math.sin(a) * r * .9, 0x1c1f1b, 6); } } }; if (def.twin) { gun(-.75); gun(.75); o.push(turned([[-.9, .16], [.9, .16], [.9, 0]], 12, dk, 'x', B)); } else gun(0);
  }
  return merge(o.map(g => { if (!g.attributes.uv) g.setAttribute('uv', new T.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); return g; }));
}

// ---------- units ----------
const box = (...a) => bx(...a);
// Hull faces -z. Returns [hullParts, turretParts].
// Which model a unit is built from: its own, or the one it borrows.
const cutOf = id => CUT[id] ? id : UNIT[id]?.hull || id;
export function vehicleParts(id, decoy) {
  id = cutOf(id); if (CUT[id]) { const was = lod.fine; if (decoy) lod.fine = false; const r = CUT[id](decoy); lod.fine = was; return r; } const bx = (...a) => lod.fine ? rb(...a) : box(...a), h = [], t = [], side = decoy ? 0x747a58 : 0x666b4c, dk = 0x2b2d28, md = 0x565b41, gl = 0x54707a;
  const wheels = (n, L, W2, r) => { for (let i = 0; i < n; i++) for (const s of [-1, 1]) h.push(cyl(s * W2, r, -L / 2 + (i + .5) * L / n, r, r, .34, dk, 12, 0, Math.PI / 2)); };
  const slope = (y, z, w, hh, l, hex, a) => h.push(bx(0, 0, 0, w, hh, l, hex, a).translate(0, y, z));
  if (id === 'helo') { const c = 0x4d5440, d = 0x434a38, n = lod.fine ? 14 : 7;
    h.push(skin([[0, -.25, -4.1, .18, .2], [0, -.2, -3.8, .42, .42, 2.6], [0, -.1, -2.9, .55, .7, 2.8], [0, .05, -1.2, .72, .95, 3], [0, .1, .6, .78, .95, 3], [0, .25, 2, .5, .62, 2.6], [0, .4, 4, .28, .34], [0, .5, 7.6, .17, .22]], n, c)); // nose to tail
    h.push(prism([[-3.35, .28, .4], [-2.9, .78, .3], [-2.25, .84, .3], [-2.2, .4, .46]], .03, gl), prism([[-2.2, .5, .46], [-1.75, 1.18, .32], [-.9, 1.24, .32], [-.75, .6, .5]], .03, gl), prism([[-2.28, .4, .48], [-2.24, .88, .34], [-2.14, .88, .34], [-2.14, .4, .48]], .02, c), prism([[6.9, .4, .06], [7.6, 2.1, .05], [8.1, 2.1, .05], [7.8, .3, .06]], .02, c), prism([[6.9, 1.9, 1.5], [7.2, 1.98, 1.5], [7.7, 1.96, 1.5], [7.7, 1.9, 1.5]], .02, d), prism([[-.75, -.16, 2.35], [-.55, -.06, 2.35], [.4, -.08, 2.35], [.45, -.16, 2.35]], .03, d), cyl(0, 1.35, -.3, .1, .17, .9, dk, 10), prism([[-.9, .95, .4], [-.7, 1.3, .34], [1.1, 1.25, .34], [1.5, .8, .34]], .06, d));
    for (const s of [-1, 1]) { h.push(skin([[s * .82, .72, -.75, .26, .26], [s * .82, .72, -.6, .33, .33], [s * .82, .72, .8, .36, .36], [s * .8, .72, 1.5, .24, .24]], n, d), cyl(s * 1.75, -.48, -.2, .23, .23, 1.5, dk, lod.fine ? 12 : 6, Math.PI / 2), bx(s * 1.15, -.5, -.2, .3, .26, 1.5, d), bx(s * 1.15, -.24, -.1, .05, .14, .7, dk), bx(s * 1.75, -.3, -.1, .05, .2, .7, dk), cyl(s * .85, -1.35, -1.5, .26, .26, .18, dk, lod.fine ? 12 : 6, 0, Math.PI / 2), bx(s * .78, -1.3, -1.35, .09, .8, .12, d, -.25)); } h.push(cyl(0, -.9, 6.7, .16, .16, .12, dk, 8, 0, Math.PI / 2), cyl(0, -.25, 6.6, .03, .03, 1, dk, 5), bx(0, -.15, -4.15, .3, .3, .25, dk)); t.push(cyl(0, 0, -.6, .05, .05, 1.4, dk, 8, Math.PI / 2), bx(0, -.02, .05, .22, .24, .5, dk)); }
  return [h, t];
}
const uvless = g => { g.deleteAttribute('uv'); return g; }; const cache = {};
export const TURRET_Y = { walker: 1.3, lcraft: 1.2, corv: 1.2, mlrs: 1.7, mbt: 1.48, ifv: 1.8, tech: 1.9, ugv: .62, helo: -1.05, dog: .76, mcp: 2.8, boat: 1.2, gxv: 1.74, hunter: 1.2 };
// near: the close-up build. far keeps the outline with about a fifth of the triangles. Both stand in the same place, so either can be shown.
const kindOf = (g, air) => { const c = g.attributes.color.array, is = h => { const q = srgb(h); return Math.abs(q[0] - c[0]) + Math.abs(q[1] - c[1]) + Math.abs(q[2] - c[2]) < .004; }; return is(0x54707a) || is(0x8a7338) || is(0x4c4428) ? 3 : is(0x2b2d28) || is(0x1d2023) ? 4 : air ? 5 : 0; };
export function vehicleGeo(id, far) {
  const k = cutOf(id); return cache[k + (far ? '-' : '')] ||= (() => { const was = lod.fine, air = UNIT[id]?.kind === 'air'; lod.fine = !far; const r = vehicleParts(id); lod.fine = was; if (r[1]) for (const g of r[1]) { const e = g.attributes.ex; if (e) for (let i = 0; i < e.count; i++) if ([0, 4, 5].includes(e.getX(i))) e.setY(i, 1); }
    return r.map(l => l.length ? merge(l.map(g => { uvless(g); if (!g.attributes.ex || !CUT[k]) mark(g, kindOf(g, air), air || k === 'boat' || k === 'hunter' || l === r[1] ? 1 : 0); return g; })) : null); })();
}
export { tint, uvless };
