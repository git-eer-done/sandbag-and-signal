// Trees made of a few flat cards with leaves cut out of them: fewer corners than a solid crown, and a far softer outline.
import * as T from '../vendor/three.module.min.js';
import { mulberry, noise } from './util.js';
let pic = null;
// One picture: a leafy twig, a fir branch and a plain corner for bark.
export function leafPicture() {
  if (pic) return pic; const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), r = mulberry(91), g = v => `rgb(${v | 0},${v * (.98 + r() * .05) | 0},${v * (.86 + r() * .1) | 0})`;
  for (let i = 0; i < 620; i++) { const a = r() * 6.28, lobe = .8 + .2 * Math.sin(a * 5 + 1.3) + .1 * Math.sin(a * 11), q = Math.pow(r(), .55) * 56 * lobe, X = 64 + Math.cos(a) * q, Y = 64 + Math.sin(a) * q; x.fillStyle = g(95 + i * .2 + r() * 55); x.beginPath(); x.ellipse(X, Y, 3.2 + r() * 2.6, 1.7 + r() * 1.4, r() * 3.14, 0, 7); x.fill(); }
  x.lineCap = 'round'; for (let k = 0; k < 2; k++) for (let i = 0; i < 60; i++) { const t = i / 60, Y = 4 + t * 119, w = (1 - t * .86) * 50 * (.72 + r() * .36); for (const s of [-1, 1]) { x.strokeStyle = g(k ? 150 + r() * 80 : 90 + r() * 50); x.lineWidth = k ? 1.7 : 3; x.beginPath(); x.moveTo(192, Y); x.quadraticCurveTo(192 + s * w * .5, Y + 3, 192 + s * w, Y + 13 + r() * 6); x.stroke(); } } x.fillStyle = '#6a5238'; x.fillRect(190, 2, 4, 112);
  x.fillStyle = '#fff'; x.fillRect(128, 128, 128, 128); // Clear pixels take the color of the leaves, so no dark line shows around the cutouts at any distance.
  const im = x.getImageData(0, 0, 256, 256), d = new Uint8Array(im.data.length); for (let j = 0; j < 256; j++) for (let i = 0; i < 256; i++) { const a = (j * 256 + i) * 4, b = ((255 - j) * 256 + i) * 4, o = im.data[a + 3]; for (let k = 0; k < 3; k++) d[b + k] = o > 60 ? im.data[a + k] : [150, 150, 136][k]; d[b + 3] = o; }
  pic = new T.DataTexture(d, 256, 256, T.RGBAFormat); pic.magFilter = T.LinearFilter; pic.minFilter = T.LinearMipmapLinearFilter; pic.generateMipmaps = true; pic.colorSpace = T.SRGBColorSpace; pic.anisotropy = 2; pic.needsUpdate = true; return pic;
}
const LEAF = [2, 2, 124, 124], FIR = [130, 2, 124, 124], BARK = [180, 180, 20, 20];
export function treeGeo(kind, rgb, lite) {
  const P = [], N = [], C = [], V = [], r = mulberry(kind ? 5 : 3), v = new T.Vector3(), n = new T.Vector3(), q = new T.Quaternion(), e = new T.Euler(0, 0, 0, 'YXZ'), core = new T.Vector3(0, kind ? 2.4 : 3.5, 0);
  const put = (p, nn, c, u, w) => { P.push(p.x, p.y, p.z); N.push(nn.x, nn.y, nn.z); C.push(c[0], c[1], c[2]); V.push(u / 256, 1 - w / 256); };
  // A card: center, size, turn and tilt. Its light comes from the whole crown, not from the card.
  const card = (x, y, z, w, h, yaw, pitch, R, base, flip) => { e.set(pitch, yaw, 0); q.setFromEuler(e); const k = []; for (const [a, b] of [[-.5, base ? 0 : -.5], [.5, base ? 0 : -.5], [.5, base ? 1 : .5], [-.5, base ? 1 : .5]]) { v.set(a * w, b * h, 0).applyQuaternion(q); k.push([x + v.x, y + v.y, z + v.z, a + .5, base ? 1 - b : b + .5]); } for (const i of [0, 1, 2, 0, 2, 3]) { const p = k[i], t = kind ? .85 + .6 * Math.hypot(p[0], p[2]) / 2 + .1 * p[1] / 8 : .78 + .62 * Math.min(1, Math.max(0, (p[1] - 2.2) / 4)); v.set(p[0], p[1], p[2]); n.copy(v).sub(core).normalize(); n.y += .45; n.normalize(); put(v, n, [t, t, t], R[0] + p[3] * R[2], R[1] + (flip ? p[4] : 1 - p[4]) * R[3]); } };
  const col = rgb(0xe0b494), g = new T.CylinderGeometry(kind ? .06 : .1, .24, kind ? 5 : 3.6, 5, 1, true).toNonIndexed(), a = g.attributes.position, b = g.attributes.normal; for (let i = 0; i < a.count; i++) put(v.set(a.getX(i), a.getY(i) + (kind ? 2.5 : 1.8), a.getZ(i)), n.set(b.getX(i), b.getY(i), b.getZ(i)), col, BARK[0], BARK[1]);
  if (kind) { const tiers = lite ? 5 : 6; for (let t = 0; t < tiers; t++) { const f = t / (tiers - 1), L = 2.35 * (1 - f * .74), y = 1.9 + f * 4.9, m = t < 2 ? 6 : 5; for (let i = 0; i < m; i++) { const yaw = (i + t * .5 + r() * .25) / m * 6.283; card(0, y + .35, 0, L * .98, L * (.92 + r() * .2), yaw, 1.98 + r() * .14 - f * .12, FIR, 1); } } for (const w of [0, 1.05, 2.1]) card(0, 6.85, 0, 1.9, 3.3, w, 0, FIR, 0, 1); }
  else { for (let i = 0; i < 3; i++) card(0, 4.35, 0, 3.9, 3.7, i * 1.05 + .2, 0, LEAF); card(.1, 4.9, 0, 3.6, 3.6, .4, 1.35, LEAF); card(0, 3.9, .1, 4.1, 4.1, 2, 1.75, LEAF); for (const [R, x, y, z] of [[1.25, 1.25, 3.8, .5], [1.25, -1.05, 4, -.7], [1.15, .15, 5.5, .5], [1.1, -.5, 3.5, 1.2]]) { card(x, y, z, R * 2.3, R * 2.2, r() * 6.28, .5, LEAF); card(x, y + .25, z, R * 2.3, R * 2.3, r() * 6.28, 1.2 + r() * .4, LEAF); } }
  const o = new T.BufferGeometry(); for (const [k, d, s] of [['position', P, 3], ['normal', N, 3], ['color', C, 3], ['uv', V, 2]]) o.setAttribute(k, new T.BufferAttribute(new Float32Array(d), s)); void noise; return o;
}
