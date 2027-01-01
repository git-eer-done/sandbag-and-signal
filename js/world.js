// Terrain, water, sky, weather, trees and pathfinding.
import * as T from '../vendor/three.module.min.js';
import { G, clamp, lerp, smooth, fbm, noise, mulberry, rnd, Heap, hyp } from './util.js';
import { BIOME, WEATHER } from './data.js';

export const S = 480, C = 1.5, N = S / C + 1, H2 = S / 2;
const CH = 40, NC = (N - 1) / CH;                 // 8 x 8 chunks of 40 x 40 cells
export const NAV = 160, NC3 = S / NAV;            // 3 m navigation cells
export const BASE = [{ x: 0, z: 135 }, { x: 0, z: -150 }];

const idx = (i, j) => j * N + i;
export const W = { h: new Float32Array(N * N), scorch: new Float32Array(N * N), road: new Float32Array(N * N), water: 0, hasWater: true, chunks: [], dirty: new Set(), trees: [], treeGrid: new Map(), nav: new Float32Array(NAV * NAV), navPiece: new Int32Array(NAV * NAV), smoke: [], fires: [], haze: 1 };

export function height(x, z) {
  const fx = clamp((x + H2) / C, 0, N - 1.001), fz = clamp((z + H2) / C, 0, N - 1.001);
  const i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, k = idx(i, j), h = W.h;
  return (h[k] * (1 - u) + h[k + 1] * u) * (1 - v) + (h[k + N] * (1 - u) + h[k + N + 1] * u) * v;
}
export function normal(x, z) {
  const dx = height(x - 1, z) - height(x + 1, z), dz = height(x, z - 1) - height(x, z + 1), l = hyp(dx, 2, dz);
  return [dx / l, 2 / l, dz / l];
}
export const slope = (x, z) => 1 - normal(x, z)[1];
export const depthAt = (x, z) => W.hasWater ? Math.max(0, W.water - height(x, z)) : 0;
const riverZ = x => 10 + 13 * Math.sin(x / 47) + 6 * Math.sin(x / 19 + 1);
export const FORDS = [-120, 0, 130];

export function generate(biome) {
  const b = BIOME[biome]; W.biome = biome; W.b = b; W.craters = []; W.cold = undefined; W.snowCover = b.cover || 0;
  W.hasWater = !!b.water; W.water = 0; W.scorch.fill(0); W.road.fill(0);
  const pad = [[BASE[0].x, BASE[0].z, 6], [BASE[1].x, BASE[1].z, 7]];
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = i * C - H2, z = j * C - H2;
    let h = 3 + fbm(x / 120 + 50, z / 120 + 50, b.seed) * b.amp - b.amp * .28 + fbm(x / 22, z / 22, b.seed + 5, 3) * 1.6;
    const edge = smooth(125, 240, Math.abs(x)); h += edge * b.amp * (.7 + noise(x / 40, z / 40, b.seed) * .9);
    if (biome === 'alpine') h += (1 - Math.abs(2 * fbm(x / 90, z / 90, 9) - 1)) * 14 * smooth(40, 130, Math.abs(x));
    if (b.water === 1) {
      const d = Math.abs(z - riverZ(x)), k = smooth(7, 34, d); h = lerp(-2.6, Math.max(h, 1.4), k);
      for (const f of FORDS) { const q = smooth(13, 5, Math.abs(x - f)); if (h < -.55) h = lerp(h, -.55, q); }
    } else if (b.water === 2) {
      const cl = 150 + 14 * Math.sin(z / 40); if (x > cl - 22) h = lerp(Math.max(h, 7), -9, smooth(cl - 10, cl + 12, x));
      else h = Math.max(h, 2);
    } else {
      const d = Math.abs(z - riverZ(x)); h = lerp(Math.min(h, .8), h, smooth(6, 30, d));   // dry wadi
    }
    for (const [px, pz, ph] of pad) { const d = hyp(x - px, (z - pz) * 1.1); h = lerp(ph, h, smooth(38, 72, d)); }
    W.h[idx(i, j)] = h;
  }
  // Roads: base to ford to enemy base, plus map-edge spurs.
  road([[0, 240], [0, 135], [4, 60], [0, 25], [0, -5], [-5, -60], [0, -150], [0, -240]], 3.2);
  road([[0, 60], [-60, 50], [-120, 32], [-120, -20], [-70, -90], [0, -150]], 2.2);
  if (biome !== 'coast') road([[4, 60], [80, 55], [130, 30], [130, -15], [70, -100], [0, -150]], 2.2);
  for (const c of W.chunks) W.dirty.add(c);
  buildTrees(); rebuildNav();
}
function road(pts, w) {
  for (let s = 0; s < pts.length - 1; s++) {
    const [ax, az] = pts[s], [bx, bz] = pts[s + 1], L = hyp(bx - ax, bz - az);
    for (let t = 0; t <= L; t += 1.2) {
      const x = lerp(ax, bx, t / L) + Math.sin(t / 13) * 1.5, z = lerp(az, bz, t / L);
      brush(x, z, w + 1.5, (k, f) => { W.road[k] = Math.max(W.road[k], f > .25 ? 1 : f * 4); });
    }
  }
}
function brush(x, z, r, fn) {
  const i0 = Math.max(0, Math.ceil((x - r + H2) / C)), i1 = Math.min(N - 1, Math.floor((x + r + H2) / C));
  const j0 = Math.max(0, Math.ceil((z - r + H2) / C)), j1 = Math.min(N - 1, Math.floor((z + r + H2) / C));
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const d = hyp(i * C - H2 - x, j * C - H2 - z); if (d <= r) fn(idx(i, j), 1 - d / r, d, i * C - H2, j * C - H2);
  }
}
function touch(x, z, r) {
  for (const c of W.chunks) if (x + r > c.x0 - C && x - r < c.x1 + C && z + r > c.z0 - C && z - r < c.z1 + C) W.dirty.add(c);
  navRect(x - r - 2, z - r - 2, x + r + 2, z + r + 2);
  if (G.onTerrain) G.onTerrain(x, z, r);
}
// Terrain edits. rec (optional Map) collects old heights so an edit can be undone.
const save = (rec, k) => { if (rec && !rec.has(k)) rec.set(k, W.h[k]); };
export function crater(x, z, r, depth) {
  if (r > 1.4) { (W.craters ||= []).push({ x, z, r }); if (W.craters.length > 80) W.craters.shift(); }
  r = Math.max(r, 1.6);
  brush(x, z, r * 1.9, (k, f, d) => {
    const u = d / r; W.h[k] += u < 1 ? -depth * (1 - u * u) : depth * .22 * (1 - (u - 1) / .9);
    W.scorch[k] = Math.min(1, W.scorch[k] + (u < 1.3 ? .9 : .45));
  });
  touch(x, z, r * 2);
}
export function scorch(x, z, r, a = .5) { brush(x, z, r, (k, f) => { W.scorch[k] = Math.min(1, W.scorch[k] + a * f); }); for (const c of W.chunks) if (x + r > c.x0 && x - r < c.x1 && z + r > c.z0 && z - r < c.z1) W.dirty.add(c); }
export function sculpt(mode, x, z, r, amt, rec, ref) {
  brush(x, z, r, (k, f) => {
    save(rec, k); const e = f * f * (3 - 2 * f);
    if (mode === 'raise') W.h[k] += amt * e; else if (mode === 'lower') W.h[k] -= amt * e;
    else if (mode === 'flat') W.h[k] = lerp(W.h[k], ref, Math.min(1, e * 2));
    else if (mode === 'road') W.road[k] = Math.max(W.road[k], Math.min(1, e * 2));
    W.h[k] = clamp(W.h[k], -14, 90);
  }); touch(x, z, r);
}
// Trench or berm along a line: profile gives the height change by distance from the center line.
export function line(mode, ax, az, bx, bz, rec) {
  const p = { trench: [1.1, -1.7, 2.8, .45], ditch: [3, -2.4, 5, .7], berm: [1.6, 2.2, 3.4, 0] }[mode], L = hyp(bx - ax, bz - az) || 1;
  const x0 = Math.min(ax, bx) - 7, x1 = Math.max(ax, bx) + 7, z0 = Math.min(az, bz) - 7, z1 = Math.max(az, bz) + 7;
  for (let j = Math.max(0, Math.ceil((z0 + H2) / C)); j <= Math.min(N - 1, (z1 + H2) / C); j++) for (let i = Math.max(0, Math.ceil((x0 + H2) / C)); i <= Math.min(N - 1, (x1 + H2) / C); i++) {
    const x = i * C - H2, z = j * C - H2, t = clamp(((x - ax) * (bx - ax) + (z - az) * (bz - az)) / (L * L)), d = hyp(x - ax - t * (bx - ax), z - az - t * (bz - az));
    let dh = 0; if (d <= p[0]) dh = p[1]; else if (d < p[2]) dh = p[1] > 0 ? p[1] * (1 - (d - p[0]) / (p[2] - p[0])) : p[3] * (1 - (d - p[0]) / (p[2] - p[0]));
    if (dh) { const k = idx(i, j); save(rec, k); W.h[k] += dh; W.road[k] = Math.max(W.road[k], .7); }
  }
  touch((ax + bx) / 2, (az + bz) / 2, L / 2 + 8);
}
export function restore(rec) { const now = new Map(); for (const [k, h] of rec) { now.set(k, W.h[k]); W.h[k] = h; } for (const c of W.chunks) W.dirty.add(c); rebuildNav(); if (G.onTerrain) G.onTerrain(0, 0, 999); return now; }

// Ray against terrain. Returns distance or Infinity.
export function rayTerrain(ox, oy, oz, dx, dy, dz, max) {
  let p = 0; const st = max > 120 ? 2.5 : 1.2;
  for (let t = Math.min(.4, max); ; t += st) {
    if (t > max) t = max;
    if (oy + dy * t < height(ox + dx * t, oz + dz * t)) {
      let a = p, b = t; for (let i = 0; i < 7; i++) { const m = (a + b) / 2; if (oy + dy * m < height(ox + dx * m, oz + dz * m)) b = m; else a = m; } return b;
    }
    if (t >= max) return Infinity; p = t;
  }
}

// ---------- rendering ----------
const rgb = h => [(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255].map(c => c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4);
let terrMat, waterMesh, sky, stars, sun, hemi, moonL, treeMesh, treeMesh2, precip, ridge;
export const L = {};

export function noiseTexture(size, fn) {
  const c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d'), im = x.createImageData(size, size);
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) { const v = fn(i, j), k = (j * size + i) * 4; const a = Array.isArray(v) ? v : [v, v, v]; im.data[k] = a[0]; im.data[k + 1] = a[1]; im.data[k + 2] = a[2]; im.data[k + 3] = 255; }
  x.putImageData(im, 0, 0); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; return t;
}
const tileFbm = (i, j, n, f, s, o = 4) => { const u = i / n, v = j / n, a = fbm(u * f, v * f, s, o), b = fbm((u - 1) * f, v * f, s, o), c = fbm(u * f, (v - 1) * f, s, o), d = fbm((u - 1) * f, (v - 1) * f, s, o); return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v; };
export { tileFbm };

export function initWorld(scene) {
  const tex = noiseTexture(256, (i, j) => { const a = tileFbm(i, j, 256, 9, 3), b = tileFbm(i, j, 256, 46, 8, 2); return clamp(150 + (a - .5) * 150 + (b - .5) * 130, 40, 255); });
  tex.colorSpace = T.SRGBColorSpace;
  terrMat = new T.MeshStandardMaterial({ vertexColors: true, map: tex, roughness: .96, metalness: 0 });
  terrMat.color.setScalar(2.1); L.terr = terrMat;
  const index = []; for (let j = 0; j < CH; j++) for (let i = 0; i < CH; i++) { const a = j * (CH + 1) + i, b = a + 1, c = a + CH + 1, d = c + 1; index.push(a, c, b, b, c, d); }
  for (let cj = 0; cj < NC; cj++) for (let ci = 0; ci < NC; ci++) {
    const g = new T.BufferGeometry(), n = (CH + 1) ** 2, uv = new Float32Array(n * 2);
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('color', new T.BufferAttribute(new Float32Array(n * 3), 3));
    for (let j = 0, q = 0; j <= CH; j++) for (let i = 0; i <= CH; i++, q++) { uv[q * 2] = (ci * CH + i) * C / 9; uv[q * 2 + 1] = (cj * CH + j) * C / 9; }
    g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setIndex(index);
    const m = new T.Mesh(g, terrMat); m.receiveShadow = true; m.castShadow = true; scene.add(m);
    W.chunks.push({ m, ci, cj, x0: ci * CH * C - H2, z0: cj * CH * C - H2, x1: (ci + 1) * CH * C - H2, z1: (cj + 1) * CH * C - H2 });
  }
  // Ground beyond the map edge, so the valley sits in a larger landscape.
  const rg = new T.PlaneGeometry(2400, 2400, 72, 72); rg.rotateX(-Math.PI / 2); ridge = new T.Mesh(rg, new T.MeshStandardMaterial({ vertexColors: true, roughness: 1 })); rg.setAttribute('color', new T.BufferAttribute(new Float32Array(rg.attributes.position.count * 3), 3)); scene.add(ridge);

  const wn = noiseTexture(128, (i, j) => { const e = 1.5, h = (a, b) => tileFbm((a + 128) % 128, (b + 128) % 128, 128, 10, 5, 3); return [128 + (h(i - e, j) - h(i + e, j)) * 420, 128 + (h(i, j - e) - h(i, j + e)) * 420, 230]; }); wn.repeat.set(46, 46); L.wn = wn;
  waterMesh = new T.Mesh(new T.PlaneGeometry(2400, 2400).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ color: 0x27443f, roughness: .13, metalness: .25, normalMap: wn, normalScale: new T.Vector2(.45, .45), transparent: true, opacity: .84 })); wn.repeat.set(230, 230); waterMesh.receiveShadow = true; scene.add(waterMesh); L.water = waterMesh;

  sky = new T.Mesh(new T.SphereGeometry(1500, 32, 20), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new T.Color() }, hor: { value: new T.Color() }, sunC: { value: new T.Color() }, sunD: { value: new T.Vector3(0, 1, 0) }, moonD: { value: new T.Vector3(0, 1, 0) }, cloud: { value: 0 }, night: { value: 0 }, phase: { value: .7 }, t: { value: 0 } },
    vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 d;uniform vec3 top,hor,sunC,sunD,moonD;uniform float cloud,night,phase,t;
    float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
    float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
    float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*n(p);p=p*2.1+7.;a*=.5;}return s;}
    void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 c=mix(hor,top,pow(y,.48));
    float s=max(dot(v,sunD),0.);c+=sunC*(pow(s,900.)*6.*(1.-cloud)+pow(s,9.)*.28);
    float st=step(.9975,h(floor(v.xz/(y+.35)*190.)))*night*(1.-cloud)*smoothstep(.03,.25,v.y);c+=st*.8;
    float md=dot(v,moonD);c+=vec3(.9,.92,.85)*smoothstep(.99955,.9997,md)*night*(1.-cloud*.8)*(.15+phase);
    vec2 q=v.xz/(y+.12)*1.4+t*.006;float cl=smoothstep(.78-cloud*.62,1.05-cloud*.45,fb(q)*1.25)*smoothstep(.0,.16,v.y);
    vec3 cc=mix(hor*1.05+sunC*.12,top*.55+hor*.3,cloud*.55);c=mix(c,cc,cl*.85);gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }` })); sky.frustumCulled = false; scene.add(sky); L.sky = sky;
  sun = new T.DirectionalLight(0xffffff, 3); sun.castShadow = true; const sz = G.lite ? 1024 : 2048; sun.shadow.mapSize.set(sz, sz); sun.shadow.bias = -.0006; sun.shadow.normalBias = .25; scene.add(sun, sun.target); L.sun = sun;
  hemi = new T.HemisphereLight(0xffffff, 0x554433, 1); scene.add(hemi); L.hemi = hemi;
  scene.fog = new T.FogExp2(0xaabbcc, .001);

  // Rain and snow: short lines that wrap around the camera.
  const np = G.lite ? 900 : 2200, pg = new T.BufferGeometry(), pp = new Float32Array(np * 6); L.drops = Array.from({ length: np }, () => [rnd(-30, 30), rnd(0, 30), rnd(-30, 30)]);
  pg.setAttribute('position', new T.BufferAttribute(pp, 3)); precip = new T.LineSegments(pg, new T.LineBasicMaterial({ color: 0xb8c4cc, transparent: true, opacity: .4 })); precip.frustumCulled = false; precip.visible = false; scene.add(precip);
  L.scene = scene;
}

function chunkUpdate(c) {
  const g = c.m.geometry, P = g.attributes.position.array, Q = g.attributes.normal.array, K = g.attributes.color.array, b = W.b, h = W.h;
  const lo = rgb(b.low), hi = rgb(b.high), ro = rgb(b.rock), di = rgb(b.dirt), sn = [.82, .86, .92];
  for (let j = 0, q = 0; j <= CH; j++) for (let i = 0; i <= CH; i++, q += 3) {
    const gi = c.ci * CH + i, gj = c.cj * CH + j, k = idx(gi, gj), x = gi * C - H2, z = gj * C - H2, y = h[k];
    const l = h[idx(Math.max(0, gi - 1), gj)], r = h[idx(Math.min(N - 1, gi + 1), gj)], u = h[idx(gi, Math.max(0, gj - 1))], d = h[idx(gi, Math.min(N - 1, gj + 1))];
    const nx = l - r, nz = u - d, ny = 2 * C, n = hyp(nx, ny, nz);
    P[q] = x; P[q + 1] = y; P[q + 2] = z; Q[q] = nx / n; Q[q + 1] = ny / n; Q[q + 2] = nz / n;
    const sl = 1 - ny / n, v = noise(x / 14, z / 14, 4), e = clamp((y - 4) / (b.amp * 1.2) + (v - .5) * .7), rk = smooth(.1, .24, sl), rd = W.road[k], sc = W.scorch[k], shore = W.hasWater ? smooth(W.water + 1.3, W.water + .1, y) : 0;
    const snow = Math.max(b.snow ? smooth(12, 22, y + v * 8) * (1 - rk * .8) : 0, (W.snowCover || 0) * (1 - rk * .6) * (.6 + v * .5));
    for (let t = 0; t < 3; t++) {
      let col = lerp(lo[t], hi[t], e); col = lerp(col, ro[t], rk); col = lerp(col, di[t], Math.max(rd * .85, shore * .7)); col = lerp(col, sn[t], clamp(snow)); col = lerp(col, .028, sc * .8);
      K[q + t] = col * (.82 + v * .34) * (1 - (W.wet || 0) * .3);
    }
  }
  g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = g.attributes.color.needsUpdate = true; g.computeBoundingSphere();
}
export function recolor() { for (const c of W.chunks) W.dirty.add(c); }
export function buildRidge() {
  const b = W.b, p = ridge.geometry.attributes.position, c = ridge.geometry.attributes.color, a = rgb(b.low), r = rgb(b.rock), s = [.8, .84, .9];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), d = Math.max(Math.abs(x), Math.abs(z)); let y;
    if (d < H2 + 2) y = -30; else { const q = smooth(H2, 760, d); y = height(clamp(x, -H2, H2), clamp(z, -H2, H2)) - 1.5 + q * (fbm(x / 260, z / 260, b.seed + 3) * b.amp * 7 - b.amp * 1.2); if (b.water === 2 && x > H2 - 60) y = -20; if (b.water === 1 && Math.abs(z - 10) < 30 + q * 20) y = Math.min(y, -4 + q * 14); }
    p.setY(i, y); const k = smooth(b.amp * 2, b.amp * 4, y);
    for (let t = 0; t < 3; t++) c.array[i * 3 + t] = lerp(lerp(a[t], r[t], k), s[t], b.snow ? smooth(30, 70, y) : 0) * .85;
  }
  p.needsUpdate = c.needsUpdate = true; ridge.geometry.computeVertexNormals();
}

// ---------- trees ----------
const TG = 6, tkey = (x, z) => Math.floor((x + H2) / TG) * 1000 + Math.floor((z + H2) / TG);
const _m = new T.Matrix4(), _q = new T.Quaternion(), _p = new T.Vector3(), _s = new T.Vector3(), _c = new T.Color(), _e = new T.Euler();
export function treesNear(x, z) { return W.treeGrid.get(tkey(x, z)); }
function treeGeo(kind) {
  const parts = [], add = (g, col) => { const n = g.attributes.position.count, a = new Float32Array(n * 3), c = rgb(col); for (let i = 0; i < n; i++) { const s = .7 + .5 * (g.attributes.position.getY(i) / 7); a.set([c[0] * s, c[1] * s, c[2] * s], i * 3); } g.setAttribute('color', new T.BufferAttribute(a, 3)); parts.push(g.index ? g.toNonIndexed() : g); };
  add(new T.CylinderGeometry(.1, .22, 3, 5).translate(0, 1.5, 0), 0x5a4733);
  const jig = (g, a) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = noise(p.getX(i) * 9 + 5, p.getY(i) * 7 + p.getZ(i) * 5, 2) - .5; p.setXYZ(i, p.getX(i) * (1 + k * a), p.getY(i) + k * a * .6, p.getZ(i) * (1 + k * a)); } g.computeVertexNormals(); return g; };
  if (kind) { for (const [r, h, y] of [[1.9, 2.8, 2.6], [1.5, 2.6, 4.2], [1, 2.4, 5.8]]) add(jig(new T.ConeGeometry(r, h, 8, 2), .4).translate(0, y, 0), 0xffffff); }
  else for (const [r, x, y, z] of [[1.7, 0, 4.3, 0], [1.2, 1.1, 3.7, .4], [1.2, -.9, 3.9, -.6], [1.1, .1, 5.3, .5]]) add(jig(new T.IcosahedronGeometry(r, r > 1.5 ? 1 : 0), .5).translate(x, y, z), 0xffffff);
  return merge(parts);
}
export function merge(gs) {
  let n = 0; for (const g of gs) n += g.attributes.position.count; const o = new T.BufferGeometry();
  for (const [k, s] of [['position', 3], ['normal', 3], ['color', 3], ['uv', 2]]) { if (!gs.every(g => g.attributes[k])) continue; const a = new Float32Array(n * s); let q = 0; for (const g of gs) { a.set(g.attributes[k].array, q); q += g.attributes[k].array.length; } o.setAttribute(k, new T.BufferAttribute(a, s)); }
  return o;
}
function buildTrees() {
  if (treeMesh) { L.scene.remove(treeMesh, treeMesh2); treeMesh.dispose(); treeMesh2.dispose(); }
  W.trees = []; W.treeGrid.clear(); const b = W.b, r = mulberry(b.seed * 77), want = Math.round(b.trees * (G.lite ? .55 : 1));
  for (let g = 0; g < want * 12 && W.trees.length < want; g++) {
    const x = (r() - .5) * (S - 8), z = (r() - .5) * (S - 8), y = height(x, z), d = fbm(x / 46 + 9, z / 46, b.seed + 31, 3);
    if (d < .5 + r() * .12 || y < W.water + 1 || slope(x, z) > .16 || (b.snow && y > 27)) continue;
    if (hyp(x - BASE[0].x, z - BASE[0].z) < 62 || hyp(x - BASE[1].x, z - BASE[1].z) < 58) continue;
    const ri = idx(Math.round((x + H2) / C), Math.round((z + H2) / C)); if (W.road[ri] > .1) continue;
    const t = { x, z, y, s: .75 + r() * .6, a: r() * 6.28, up: 1, burn: 0, k: b.snow ? 1 : r() < .35 ? 1 : 0, sh: r() }; W.trees.push(t);
    const k = tkey(x, z); (W.treeGrid.get(k) || W.treeGrid.set(k, []).get(k)).push(t);
  }
  const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 1 }); L.tree = mat;
  const mk = k => { const l = W.trees.filter(t => t.k === k), m = new T.InstancedMesh(L['tg' + k] || (L['tg' + k] = treeGeo(k)), mat, Math.max(1, l.length)); l.forEach((t, i) => { t.i = i; t.m = m; }); m.count = l.length; m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; L.scene.add(m); return m; };
  treeMesh = mk(0); treeMesh2 = mk(1); W.trees.forEach(drawTree);
}
function drawTree(t) {
  _e.set(t.up ? 0 : 1.45, t.a, 0, 'YXZ'); _q.setFromEuler(_e); _p.set(t.x, height(t.x, t.z) - .15, t.z); _s.setScalar(t.s); _m.compose(_p, _q, _s); t.m.setMatrixAt(t.i, _m); t.m.instanceMatrix.needsUpdate = true;
  _c.setHex(W.b.tree).multiplyScalar((1.05 + t.sh * .7) * (1 - t.burn * .85)); t.m.setColorAt(t.i, _c); t.m.instanceColor.needsUpdate = true;
}
export function blastTrees(x, z, r, burn = .5) {
  for (let a = -Math.ceil(r / TG); a <= Math.ceil(r / TG); a++) for (let b = -Math.ceil(r / TG); b <= Math.ceil(r / TG); b++) for (const t of W.treeGrid.get(tkey(x + a * TG, z + b * TG)) || []) {
    const d = hyp(t.x - x, t.z - z); if (d > r) continue; if (t.up && d < r * .65) { t.up = 0; t.a = Math.atan2(t.x - x, t.z - z); } t.burn = Math.min(1, t.burn + burn); drawTree(t);
  }
}
export function clearTrees(x, z, r) { for (const t of W.trees) if (t.s > 0 && hyp(t.x - x, t.z - z) < r) { t.s = 0; t.up = 0; drawTree(t); } }

// ---------- navigation ----------
// nav holds ground cost (>=1) or 0 where nothing can stand. navPiece holds the id of a blocking piece.
function navCell(i, j) {
  const x = (i + .5) * NC3 - H2, z = (j + .5) * NC3 - H2, k = j * NAV + i, dp = depthAt(x, z), sl = slope(x, z);
  const p = G.navBlock ? G.navBlock(x, z) : 0; W.navPiece[k] = p > 0 ? p : 0;
  if (p === -1) { W.nav[k] = 1; return; } if (p === -2) { W.nav[k] = 0; return; }
  if (dp > 1.3 || sl > .34) { W.nav[k] = 0; return; }
  const ri = idx(Math.min(N - 1, Math.round((x + H2) / C)), Math.min(N - 1, Math.round((z + H2) / C)));
  W.nav[k] = (1 + sl * 14 + dp * 2.2 + (W.wet || 0) * .5) * (W.road[ri] > .5 ? .55 : 1);
}
export function navRect(x0, z0, x1, z1) { const f = v => clamp(Math.floor((v + H2) / NC3), 0, NAV - 1); for (let j = f(z0); j <= f(z1); j++) for (let i = f(x0); i <= f(x1); i++) navCell(i, j); }
export function rebuildNav() { navRect(-H2, -H2, H2, H2); }
const gs = new Float32Array(NAV * NAV), from = new Int32Array(NAV * NAV), stamp = new Int32Array(NAV * NAV); let gen = 0;
// pieceCost(id) returns the extra cost of going through a blocking piece, or Infinity.
export function findPath(ax, az, bx, bz, pieceCost, veh) {
  const f = v => clamp(Math.floor((v + H2) / NC3), 0, NAV - 1), s = f(az) * NAV + f(ax); let e = f(bz) * NAV + f(bx); gen++;
  if (W.nav[e] === 0) { let bd = 1e9, be = e; const ei = e % NAV, ej = e / NAV | 0; for (let j = Math.max(0, ej - 8); j < Math.min(NAV, ej + 9); j++) for (let i = Math.max(0, ei - 8); i < Math.min(NAV, ei + 9); i++) if (W.nav[j * NAV + i] > 0) { const d = (i - ei) ** 2 + (j - ej) ** 2; if (d < bd) { bd = d; be = j * NAV + i; } } e = be; }
  const ei = e % NAV, ej = e / NAV | 0, q = new Heap(); gs[s] = 0; stamp[s] = gen; from[s] = -1; q.push(0, s); let best = s, bh = 1e9, it = 0; const closed = new Set();
  while (q.size && it++ < 14000) {
    const k = q.pop(); if (closed.has(k)) continue; closed.add(k); if (k === e) { best = e; break; }
    const i = k % NAV, j = k / NAV | 0, h0 = hyp(i - ei, j - ej); if (h0 < bh) { bh = h0; best = k; }
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
      if (!a && !b) continue; const ni = i + a, nj = j + b; if (ni < 0 || nj < 0 || ni >= NAV || nj >= NAV) continue; const n = nj * NAV + ni; let c = W.nav[n]; if (c === 0) continue;
      if (a && b && (W.nav[j * NAV + ni] === 0 || W.nav[nj * NAV + i] === 0)) continue;
      if (veh && a && b && (W.navPiece[j * NAV + ni] || W.navPiece[nj * NAV + i])) continue;
      if (W.navPiece[n]) c += pieceCost(W.navPiece[n]); if (c === Infinity) continue;
      const g = gs[k] + c * (a && b ? 1.41 : 1); if (stamp[n] !== gen || g < gs[n]) { gs[n] = g; stamp[n] = gen; from[n] = k; q.push(g + hyp(ni - ei, nj - ej) * .55, n); }
    }
  }
  const out = []; for (let k = best; k !== -1 && out.length < 600; k = from[k]) out.push({ x: (k % NAV + .5) * NC3 - H2, z: ((k / NAV | 0) + .5) * NC3 - H2 });
  out.reverse(); out.shift(); if (best === e && out.length) { out[out.length - 1] = { x: bx, z: bz }; } return out;
}

// ---------- weather and light ----------
export const wx = { id: 'clear', cloud: .15, fog: .0009, rain: 0, snow: 0, dust: 0, wind: 2, windA: .8, bolt: 0 };
export function setWeather(id) { wx.id = id; }
// Day Mode holds the sun where the player put it; the clock on the wall keeps running.
export const sunClock = () => G.day?.on ? G.day.hour() : G.clock;
export const daylight = () => G.day?.on ? 1 : smooth(-.12, .22, Math.sin((G.clock - 6) / 12 * Math.PI));
export const windVec = () => [Math.cos(wx.windA) * wx.wind, Math.sin(wx.windA) * wx.wind];
const cA = new T.Color(), cB = new T.Color(); let boltT = 6, bolt = 0, covT = 0;
export function updateWorld(dt, rdt, cam) {
  const w = WEATHER[wx.id], k = Math.min(1, dt * .25 + (G.snapWx ? 1 : 0)); G.snapWx = 0;
  for (const p of ['cloud', 'fog', 'wind']) wx[p] = lerp(wx[p], w[p], k); for (const p of ['rain', 'snow', 'dust']) wx[p] = lerp(wx[p], w[p] || 0, k);
  wx.windA += dt * .01 * Math.sin(G.time * .05); W.wet = clamp((W.wet || 0) + dt * (wx.rain > .2 ? .012 : -.004)); W.snowCover = clamp((W.snowCover || 0) + dt * (wx.snow > .3 ? .01 : -.003));
  W.snowCover = Math.max(W.snowCover, W.cold ?? (W.b?.cover || 0)); covT -= dt; if (covT < 0) { covT = 12; const s = (W.wet * 5 | 0) + (W.snowCover * 8 | 0) * 10; if (s !== W.cov) { W.cov = s; recolor(); } }
  bolt = Math.max(0, bolt - rdt * 5); if (w.bolt) { boltT -= dt; if (boltT < 0) { boltT = rnd(5, 16); bolt = 1; if (G.audio) G.audio.boom(rnd(-900, 900), 300, rnd(-900, 900), 900, 'thunder'); } }

  let n = 0; for (const c of W.dirty) { chunkUpdate(c); W.dirty.delete(c); if (++n >= (G.booting ? 99 : 6)) break; }
  const D = G.day, cl = D?.on && (D.lock || D.studio) ? Math.min(wx.cloud, .3) : wx.cloud, a = (sunClock() - 6) / 12 * Math.PI, el = Math.sin(a), day = daylight(), dusk = smooth(.42, .0, Math.abs(el)) * (1 - cl * .7);
  const sd = _p.set(Math.cos(a) * .85, el, .42).normalize(), u = sky.material.uniforms; u.sunD.value.copy(sd); u.moonD.value.set(-sd.x, Math.max(.35, -el), .35).normalize();
  const g = cl * .75, dz = wx.dust;
  cA.setRGB(.018, .028, .055).lerp(cB.setRGB(lerp(.13, .34, g), lerp(.3, .39, g), lerp(.62, .45, g)), day); if (dz > .02) cA.lerp(cB.setRGB(.42 * day, .27 * day, .13 * day), dz * .8); u.top.value.copy(cA);
  cA.setRGB(.035, .05, .085).lerp(cB.setRGB(lerp(.6, .56, g), lerp(.7, .59, g), lerp(.78, .62, g)), day).lerp(cB.setRGB(.95, .42, .16), dusk * .62 * Math.max(.15, day + .2)); if (dz > .02) cA.lerp(cB.setRGB(.62 * day, .42 * day, .22 * day), dz); u.hor.value.copy(cA);
  if (bolt > 0) { u.top.value.addScalar(bolt * .5); u.hor.value.addScalar(bolt * .6); }
  u.sunC.value.setRGB(1, lerp(.93, .5, dusk), lerp(.8, .22, dusk)).multiplyScalar(day * (1 - cl * .8)); u.cloud.value = cl; u.night.value = 1 - day; u.phase.value = G.moon ?? .7; u.t.value += rdt * (.4 + wx.wind * .15);
  L.scene.fog.color.copy(u.hor.value); L.scene.fog.density = (D?.on && (D.lock || D.studio) ? Math.min(wx.fog, D.studio ? .0002 : .004) : wx.fog) * W.haze * (G.opts?.vision === 'thermal' ? .45 : 1); sky.position.copy(cam.position);
  const up = el > -.06; const dir = up ? u.sunD.value : u.moonD.value; sun.intensity = up ? 3.4 * smooth(-.06, .3, el) * (1 - cl * .82) + .05 : .42 * (G.moon ?? .7) * (1 - cl * .7); if (up) sun.color.setRGB(1, lerp(.95, .58, dusk), lerp(.86, .3, dusk)); else sun.color.setRGB(.62, .74, 1);
  const f = G.focus || cam.position, rng = clamp((G.camDist || 90) * 1.1, 40, 230), tx = rng * 2 / sun.shadow.mapSize.x, sx = Math.round(f.x / tx) * tx, sz = Math.round(f.z / tx) * tx;
  sun.target.position.set(sx, height(f.x, f.z), sz); sun.position.copy(sun.target.position).addScaledVector(dir, 420); const sc = sun.shadow.camera; if (Math.abs(sc.right - rng) > rng * .12) { sc.left = sc.bottom = -rng; sc.right = sc.top = rng; sc.near = 20; sc.far = 900; sc.updateProjectionMatrix(); }
  hemi.intensity = lerp(.34, lerp(1.35, 1.9, cl), day) + bolt * 4 + (G.illum || 0) * 1.6; hemi.color.copy(u.hor.value).lerp(cB.setRGB(1, 1, 1), .35); hemi.groundColor.setHex(W.b.dirt).multiplyScalar(.5);
  if (D?.on) hemi.intensity += .35; if (D?.glare) { sun.intensity *= .72; u.sunC.value.multiplyScalar(.25); }
  if (D?.on && D.studio) { sun.intensity = 2; sun.color.setRGB(1, .985, .96); hemi.intensity = 2.5; hemi.color.setRGB(1, 1, 1); hemi.groundColor.setRGB(.5, .49, .47); u.top.value.setRGB(.5, .54, .58); u.hor.value.setRGB(.74, .76, .77); u.sunC.value.setRGB(0, 0, 0); u.cloud.value = 0; L.scene.fog.color.copy(u.hor.value); }
  waterMesh.visible = W.hasWater; waterMesh.position.y = W.water; const wv = windVec(); L.wn.offset.x += rdt * (.02 + wv[0] * .002); L.wn.offset.y += rdt * (.015 + wv[1] * .002); if (waterMesh.visible) waterMesh.material.color.setHex(W.b.water === 2 ? 0x1d4650 : 0x2f4a3e);
  const pr = Math.max(wx.rain, wx.snow, wx.dust * .6); precip.visible = pr > .08;
  if (precip.visible) {
    const A = precip.geometry.attributes.position.array, sn = wx.snow > wx.rain, du = wx.dust > .3, v = sn ? 2.2 : du ? .4 : 21, len = sn || du ? .05 : .75, cnt = L.drops.length * pr | 0;
    for (let i = 0; i < cnt; i++) { const d = L.drops[i]; d[1] -= v * rdt; d[0] += wv[0] * rdt; d[2] += wv[1] * rdt; for (const q of [0, 2]) { if (d[q] > 30) d[q] -= 60; if (d[q] < -30) d[q] += 60; } if (d[1] < -14) d[1] += 30; const o = i * 6, X = cam.position.x + d[0], Y = cam.position.y + d[1], Z = cam.position.z + d[2]; A[o] = X; A[o + 1] = Y; A[o + 2] = Z; A[o + 3] = X - wv[0] * len / 21 + (sn ? .05 : 0); A[o + 4] = Y + len; A[o + 5] = Z - wv[1] * len / 21; }
    precip.geometry.setDrawRange(0, cnt * 2); precip.geometry.attributes.position.needsUpdate = true; precip.material.color.setHex(sn ? 0xffffff : du ? 0xd0a870 : 0xb8c4cc); precip.material.opacity = (sn ? .85 : .33) * (.3 + day * .7);
  }
}
