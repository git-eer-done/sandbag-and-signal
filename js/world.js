// Terrain, water, sky, weather, trees and pathfinding.
import * as T from '../vendor/three.module.min.js';
import { G, clamp, lerp, smooth, fbm, noise, mulberry, rnd, Heap, hyp } from './util.js';
import { BIOME, WEATHER } from './data.js';
import './maps.js';

// The map is square: S meters across, sampled every C meters. Everything that reads these sees the current size.
export let S = 480, C = 1.5, N = S / C + 1, H2 = S / 2, K = 1;
const CH = 40; let NC = (N - 1) / CH;             // chunks of 40 x 40 cells
export let NAV = 160; export const NC3 = 3;       // 3 m navigation cells, worked out as they are needed
export const BASE = [{ x: 0, z: 135 }, { x: 0, z: -150 }];
export const SIZES = { 480: 'Battle, 0.5 km', 960: '1 km', 1920: '2 km', 3840: '4 km', 7680: '8 km, coarser ground', 15360: '16 km, coarsest ground' };

const idx = (i, j) => j * N + i;
export const W = { h: new Float32Array(N * N), scorch: new Float32Array(N * N), road: new Float32Array(N * N), water: 0, hasWater: true, chunks: [], dirty: new Set(), trees: [], treeGrid: new Map(), smoke: [], fires: [], haze: 1 };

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
// A lake behind a dam can stand higher than the rest of the water.
export const waterY = (x, z) => { const l = W.lake; return l && x < l.x ? l.y : W.hasWater ? W.water : -99; };
export const depthAt = (x, z) => W.hasWater ? Math.max(0, (W.lake ? waterY(x, z) : W.water) - height(x, z)) : 0;
const riverZ = x => { const q = Math.sqrt(K); return 10 + q * (13 * Math.sin(x / 47 / q) + 6 * Math.sin(x / 19 / q + 1)); };
export const FORDS = [-120, 0, 130];

export function resize(size) {
  size = SIZES[size] ? +size : 480; if (size === S && W.h.length === N * N) return; S = size; H2 = S / 2; K = S / 480; C = S > 8000 ? 6 : S > 4000 ? 3 : 1.5; N = S / C + 1; NC = (N - 1) / CH; NAV = S / NC3;
  W.h = new Float32Array(N * N); const A = K > 2 && globalThis.Float16Array || Float32Array; W.scorch = new A(N * N); W.road = new A(N * N); W.base = null; BASE[0].z = 135 * K; BASE[1].z = -150 * K; if (terrMat) makeChunks(); G.resized?.();
}
const edgeS = (a, b, v) => smooth(a, b, v);
export function generate(biome, size) {
  resize(size || 480);
  const b = BIOME[biome]; W.biome = biome; W.b = b; W.craters = []; W.cold = undefined; W.snowCover = b.cover || 0;
  W.hasWater = !!b.water; W.water = b.level || 0; W.soft = null; W.lake = null; for (let i = 0; i < 3; i++) FORDS[i] = (b.fords || [-120, 0, 130])[i] * K; W.scorch.fill(0); W.road.fill(0);
  const pad = [[BASE[0].x, BASE[0].z, b.pad?.[0] ?? 6], [BASE[1].x, BASE[1].z, b.pad?.[1] ?? 7]], pr = Math.min(170, 38 + (K - 1) * 18), pe = pr + 34 * Math.min(2.5, Math.sqrt(K));
  const kept = G.groundPack?.(biome, S); if (kept?.h.length === N * N) { W.h.set(kept.h); W.road.set(kept.road); } else if (b.shape || K > 1) land(b, pad, pr, pe); else for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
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
  if (kept) void 0; else if (b.roads) for (const q of b.roads) carve(q); else if (K > 1) for (const q of STD) { if (biome !== 'coast' || q !== STD[2]) carve(q); } else {
  road([[0, 240], [0, 135], [4, 60], [0, 25], [0, -5], [-5, -60], [0, -150], [0, -240]], 3.2);
  road([[0, 60], [-60, 50], [-120, 32], [-120, -20], [-70, -90], [0, -150]], 2.2);
  if (biome !== 'coast') road([[4, 60], [80, 55], [130, 30], [130, -15], [70, -100], [0, -150]], 2.2); }
  if (!kept) G.groundMade?.(biome, S, W.h, W.road); W.ver = (W.ver || 0) + 1; b.after?.(W, K); W.win = null; for (const c of W.chunks) W.dirty.add(c);
  buildTrees(); rebuildNav();
}
const STD = [{ p: [[0, 240], [0, 135], [4, 60], [0, 25], [0, -5], [-5, -60], [0, -150], [0, -240]], w: 3.2 }, { p: [[0, 60], [-60, 50], [-120, 32], [-120, -20], [-70, -90], [0, -150]], w: 2.2 }, { p: [[4, 60], [80, 55], [130, 30], [130, -15], [70, -100], [0, -150]], w: 2.2 }];
// Height of the older valleys at any size.
function classic(b, x, z) {
  const q = Math.sqrt(K), e = fbm(x / 130 / q + 7, z / 130 / q + 3, b.seed), d2 = fbm(x / 34, z / 34, b.seed + 9); let h = 4 + (e - .42) * b.amp * 2.6 * Math.min(2.2, q) + (d2 - .5) * b.amp * .35; if (b.snow) h += Math.max(0, fbm(x / 70 / q, z / 70 / q, b.seed + 2) - .55) * 60 * Math.min(2, q);
  if (b.water === 1) { const d = Math.abs(z - riverZ(x)), w = Math.min(3, q); h = lerp(-2.6, Math.max(h, 1.4), smooth(7 * w, 34 * w, d)); } else if (b.water === 2) { const cl = 150 * K + 14 * Math.sin(z / 40); h = x > cl - 22 ? lerp(Math.max(h, 7), -9, smooth(cl - 10, cl + 12, x)) : Math.max(h, 2); } else h = lerp(Math.min(h, .8), h, smooth(6 * q, 30 * q, Math.abs(z - riverZ(x)))); return h;
}
// Larger maps are shaped on a coarser grid and then filled in, so even 16 km is ready in a few seconds.
function land(b, pad, pr, pe) {
  const f = b.shape ? (x, z, k, r) => b.shape(x, z, k, r) : (x, z) => classic(b, x, z), M = N > 2000 ? 4 : N > 1000 ? 2 : 1, n = (N - 1) / M + 1, g = new Float32Array(n * n), q = Math.sqrt(K);
  const at = (x, z) => { let h = f(x, z, K, q); if (!b.nopad) for (const [px, pz, ph] of pad) { const d = hyp(x - px, (z - pz) * 1.1); if (d < pe) h = lerp(ph, h, smooth(pr, pe, d)); } return h; };
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) g[j * n + i] = at(i * M * C - H2, j * M * C - H2);
  if (M === 1) { W.h.set(g); return; } for (let j = 0; j < N; j++) { const v = j / M, b0 = Math.min(n - 2, v | 0), fv = v - b0; for (let i = 0; i < N; i++) { const u = i / M, a0 = Math.min(n - 2, u | 0), fu = u - a0, k = b0 * n + a0; W.h[j * N + i] = (g[k] * (1 - fu) + g[k + 1] * fu) * (1 - fv) + (g[k + n] * (1 - fu) + g[k + n + 1] * fu) * fv; } }
}
// An engineered road: smooth grades, banks above the water, or a flat deck with hard edges.
export function carve({ p, w = 3, deck, ford, abs, end }, rec) {
  const pts = []; for (let s = 0; s < p.length - 1; s++) { const k = abs ? 1 : K, ax = p[s][0] * k, az = p[s][1] * k, bx = p[s + 1][0] * k, bz = p[s + 1][1] * k, D = hyp(bx - ax, bz - az), st = Math.max(1.5, C); for (let t = 0; t < D; t += st) { const wob = deck || abs ? 0 : Math.sin(t / 13) * 1.5 * Math.sin(t / D * Math.PI); pts.push([lerp(ax, bx, t / D) + wob, lerp(az, bz, t / D)]); } } const e = p.at(-1), k = abs ? 1 : K; pts.push([e[0] * k, e[1] * k]);
  const n = pts.length, lo = W.hasWater ? W.water + (ford ? -.55 : 1.1) : -99; let y = pts.map(([x, z]) => deck ?? Math.max(lo, height(x, z))); if (deck === undefined) { const R = Math.round(14 / Math.max(1.5, C)) + 2; for (let it = 0; it < 2; it++) { const a = new Float64Array(n + 1); for (let i = 0; i < n; i++) a[i + 1] = a[i] + y[i]; y = y.map((_, i) => { const l = Math.max(0, i - R), h = Math.min(n, i + R + 1); return (a[h] - a[l]) / (h - l); }); } const g = .3 * Math.max(1.5, C); for (let i = 1; i < n; i++) y[i] = clamp(y[i], y[i - 1] - g, y[i - 1] + g); if (end !== undefined) for (let i = Math.max(0, n - 4); i < n; i++) y[i] = end; for (let i = n - 2; i >= 0; i--) y[i] = clamp(y[i], y[i + 1] - g, y[i + 1] + g); }
  const ww = C > 2 ? Math.max(w, C * 1.7) : w, R2 = deck !== undefined ? ww + C : ww + 7; const hit = new Map(); pts.forEach(([x, z], i) => brush(x, z, R2, (q, f, d) => { const o = hit.get(q); if (!o || d < o[0]) hit.set(q, [d, y[i]]); })); for (const [q, [d, v]] of hit) { if (rec && !rec.has(q)) rec.set(q, W.h[q]); const f = deck !== undefined ? (d <= ww ? 1 : 0) : 1 - smooth(ww + .5, R2, d); W.h[q] = lerp(W.h[q], v, f); if (d < ww) W.road[q] = Math.max(W.road[q], 1); else if (deck === undefined && d < ww + 1.5) W.road[q] = Math.max(W.road[q], .5); } return pts;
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
G.terrainTouched = (x, z, r) => touch(x, z, r);
function touch(x, z, r) { W.ver = (W.ver || 0) + 1;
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
  const p = { trench: [1.1, -1.7, 2.8, .45], ditch: [3, -2.4, 5, .7], berm: [1.6, 2.2, 3.4, 0] }[mode].map((v, i) => i % 2 ? v : Math.max(v, C * (i ? 1.6 : .74))), L = hyp(bx - ax, bz - az) || 1;
  const x0 = Math.min(ax, bx) - 7, x1 = Math.max(ax, bx) + 7, z0 = Math.min(az, bz) - 7, z1 = Math.max(az, bz) + 7;
  for (let j = Math.max(0, Math.ceil((z0 + H2) / C)); j <= Math.min(N - 1, (z1 + H2) / C); j++) for (let i = Math.max(0, Math.ceil((x0 + H2) / C)); i <= Math.min(N - 1, (x1 + H2) / C); i++) {
    const x = i * C - H2, z = j * C - H2, t = clamp(((x - ax) * (bx - ax) + (z - az) * (bz - az)) / (L * L)), d = hyp(x - ax - t * (bx - ax), z - az - t * (bz - az));
    let dh = 0; if (d <= p[0]) dh = p[1]; else if (d < p[2]) dh = p[1] > 0 ? p[1] * (1 - (d - p[0]) / (p[2] - p[0])) : p[3] * (1 - (d - p[0]) / (p[2] - p[0]));
    if (dh) { const k = idx(i, j); save(rec, k); W.h[k] += dh; W.road[k] = Math.max(W.road[k], .7); }
  }
  touch((ax + bx) / 2, (az + bz) / 2, L / 2 + 8);
}
export function restore(rec) { W.ver = (W.ver || 0) + 1; const now = new Map(); for (const [k, h] of rec) { now.set(k, W.h[k]); W.h[k] = h; } for (const c of W.chunks) W.dirty.add(c); rebuildNav(); if (G.onTerrain) G.onTerrain(0, 0, 999); return now; }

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

// Near ground is a square window of detailed tiles that follows the camera; one coarse sheet covers the rest of a large map.
let far = null, PN = 8, holeTo = null; const hole = { value: new T.Vector4(0, 0, 0, 0) };
function makeChunks(scene = L.scene) {
  for (const c of W.chunks) { scene.remove(c.m); c.m.geometry.dispose(); } W.chunks.length = 0; W.dirty.clear(); if (far) { scene.remove(far); far.geometry.dispose(); far = null; } PN = Math.min(NC, NC <= 8 ? 8 : G.lite ? 8 : 12);
  const index = []; for (let j = 0; j < CH; j++) for (let i = 0; i < CH; i++) { const a = j * (CH + 1) + i, b = a + 1, c = a + CH + 1, d = c + 1; index.push(a, c, b, b, c, d); }
  for (let cj = 0; cj < PN; cj++) for (let ci = 0; ci < PN; ci++) { const g = new T.BufferGeometry(), n = (CH + 1) ** 2; for (const [k, z] of [['position', 3], ['normal', 3], ['color', 3], ['uv', 2]]) g.setAttribute(k, new T.BufferAttribute(new Float32Array(n * z), z)); g.setIndex(index); const m = new T.Mesh(g, terrMat); m.receiveShadow = true; m.castShadow = true; scene.add(m); const c = { m }; W.chunks.push(c); setChunk(c, ci, cj); }
  W.win = null; if (NC > PN) { const n = Math.min(320, NC * 5), g = new T.PlaneGeometry(S, S, n, n).rotateX(-Math.PI / 2); g.setAttribute('color', new T.BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3)); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * S / 60, uv.getY(i) * S / 60); const m = terrMat.clone(); m.onBeforeCompile = q => { Object.assign(q.uniforms, G.bakeU); q.uniforms.hole = hole; q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 hx;').replace('#include <begin_vertex>', '#include <begin_vertex>\nhx=position.xz;'); q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec4 hole;varying vec2 hx;').replace('#include <map_fragment>', 'if(hx.x>hole.x&&hx.x<hole.z&&hx.y>hole.y&&hx.y<hole.w)discard;\n#include <map_fragment>'); }; far = new T.Mesh(g, m); far.receiveShadow = false; scene.add(far); }
}
function setChunk(c, ci, cj) { c.ci = ci; c.cj = cj; c.x0 = ci * CH * C - H2; c.z0 = cj * CH * C - H2; c.x1 = c.x0 + CH * C; c.z1 = c.z0 + CH * C; const uv = c.m.geometry.attributes.uv; for (let j = 0, q = 0; j <= CH; j++) for (let i = 0; i <= CH; i++, q++) uv.setXY(q, (ci * CH + i) * C / 9 % 4096, (cj * CH + j) * C / 9 % 4096); uv.needsUpdate = true; W.dirty.add(c); }
// Bytes held for the ground: the heights cover the whole map because every rule reads them; the tiles that are drawn follow the camera.
export const groundBytes = () => W.h.byteLength + W.scorch.byteLength + W.road.byteLength + W.chunks.length * (CH + 1) ** 2 * 44 + (far ? far.geometry.attributes.position.count * 44 : 0);
export const chunkAt = (x, z) => { const ci = Math.floor((x + H2) / CH / C), cj = Math.floor((z + H2) / CH / C), c = W.chunks[(cj % PN) * PN + ci % PN]; return c && c.ci === ci && c.cj === cj ? c : null; };
function follow(x, z) {
  if (NC <= PN) return; const a = clamp(Math.round((x + H2) / CH / C - PN / 2), 0, NC - PN), b = clamp(Math.round((z + H2) / CH / C - PN / 2), 0, NC - PN); if (W.win && W.win[0] === a && W.win[1] === b) return; const first = !W.win; W.win = [a, b]; if (first) farColor();
  for (let j = b; j < b + PN; j++) for (let i = a; i < a + PN; i++) { const c = W.chunks[(j % PN) * PN + i % PN]; if (c.ci !== i || c.cj !== j) setChunk(c, i, j); } hole.value.set(0, 0, 0, 0); holeTo = [a * CH * C - H2 + 1, b * CH * C - H2 + 1, (a + PN) * CH * C - H2 - 1, (b + PN) * CH * C - H2 - 1];
}
function farColor() { if (!far) return; const g = far.geometry, P = g.attributes.position, Q = g.attributes.color.array, n = Math.round(Math.sqrt(P.count)), st = S / (n - 1); for (let q = 0; q < P.count; q++) P.setY(q, height(P.getX(q), P.getZ(q)) - .25); g.computeVertexNormals(); const M = g.attributes.normal; for (let q = 0; q < P.count; q++) shade(P.getX(q), P.getZ(q), P.getY(q), 1 - M.getY(q), W.road[idx(Math.round((P.getX(q) + H2) / C), Math.round((P.getZ(q) + H2) / C))] * Math.min(1, 9 / st), 0, Q, q * 3); P.needsUpdate = g.attributes.color.needsUpdate = true; g.computeBoundingSphere(); }
export function initWorld(scene) {
  const tex = noiseTexture(256, (i, j) => { const a = tileFbm(i, j, 256, 9, 3), b = tileFbm(i, j, 256, 46, 8, 2); return clamp(150 + (a - .5) * 150 + (b - .5) * 130, 40, 255); });
  tex.colorSpace = T.SRGBColorSpace;
  terrMat = new T.MeshStandardMaterial({ vertexColors: true, map: tex, roughness: .96, metalness: 0 });
  terrMat.color.setScalar(2.1); L.terr = terrMat;
  W.scene0 = scene; makeChunks(scene);
  // Ground beyond the map edge, so the valley sits in a larger landscape.
  ridge = new T.Mesh(new T.BufferGeometry(), terrMat); scene.add(ridge);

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

let pal = null, palB = null; const sn = [.82, .86, .92];
function shade(x, z, y, sl, rd, sc, out, q) {
  const b = W.b; if (palB !== b) { palB = b; pal = [b.low, b.high, b.rock, b.dirt].map(rgb); } const [lo, hi, ro, di] = pal, v = noise(x / 14, z / 14, 4), e = clamp((y - (b.zero ?? 4)) / ((b.tone || b.amp) * 1.2) + (v - .5) * .7), rk = smooth(.1, .24, sl), shore = W.hasWater ? smooth(W.water + 1.3, W.water + .1, y) : 0, band = b.bands ? .78 + .34 * (Math.sin(y * 1.9 + v * 1.5) * .5 + .5) : 1;
  const snow = Math.max(b.snow ? smooth(12, 22, y + v * 8) * (1 - rk * .8) : 0, (W.snowCover || 0) * (1 - rk * .6) * (.6 + v * .5));
  for (let t = 0; t < 3; t++) { let col = lerp(lo[t], hi[t], e); col = lerp(col, ro[t] * band, rk); col = lerp(col, di[t], Math.max(rd * .85, shore * .7)); col = lerp(col, sn[t], clamp(snow)); col = lerp(col, .028, sc * .8); out[q + t] = col * (.82 + v * .34) * (1 - (W.wet || 0) * .3); }
}
function chunkUpdate(c) {
  const g = c.m.geometry, P = g.attributes.position.array, Q = g.attributes.normal.array, K = g.attributes.color.array, h = W.h;
  for (let j = 0, q = 0; j <= CH; j++) for (let i = 0; i <= CH; i++, q += 3) {
    const gi = c.ci * CH + i, gj = c.cj * CH + j, k = idx(gi, gj), x = gi * C - H2, z = gj * C - H2, y = h[k];
    const l = h[idx(Math.max(0, gi - 1), gj)], r = h[idx(Math.min(N - 1, gi + 1), gj)], u = h[idx(gi, Math.max(0, gj - 1))], d = h[idx(gi, Math.min(N - 1, gj + 1))];
    const nx = l - r, nz = u - d, ny = 2 * C, n = hyp(nx, ny, nz);
    P[q] = x; P[q + 1] = y; P[q + 2] = z; Q[q] = nx / n; Q[q + 1] = ny / n; Q[q + 2] = nz / n;
    shade(x, z, y, 1 - ny / n, W.road[k], W.scorch[k], K, q);
  }
  g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = g.attributes.color.needsUpdate = true; g.computeBoundingSphere();
}
export function recolor() { for (const c of W.chunks) W.dirty.add(c); }
export function buildRidge() {
  const b = W.b, out = [0, 12, 30, 55, 90, 140, 210, 300, 420, 560, 740, 960], ins = 32, co = [...out.slice(1).reverse().map(v => -H2 - v), ...Array.from({ length: ins + 1 }, (_, i) => -H2 + i * S / ins), ...out.slice(1).map(v => H2 + v)], n = co.length, pos = new Float32Array(n * n * 3), col = new Float32Array(n * n * 3), uv = new Float32Array(n * n * 2), ix = [], amp = b.rim ?? Math.min(b.amp, 26), E = H2 - 1; let mean = 0;
  for (let i = 0; i < 64; i++) { const t = (i / 63 - .5) * S; mean += (height(t, -E) + height(t, E) + height(-E, t) + height(E, t)) / 256; }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = co[i], z = co[j], q = j * n + i, k = q * 3, d = Math.max(Math.abs(x), Math.abs(z)) - H2; let y = height(clamp(x, -E, E), clamp(z, -E, E)) - .15; if (d > 0) { const g = smooth(0, 560, d); y = lerp(y, mean, smooth(0, 150, d)) + g * (fbm(x / 260, z / 260, b.seed + 3) * amp * 7 - amp * 1.2); if (b.water === 2 && x > H2 - 60) y = -20; if (b.water === 1 && !b.shape && Math.abs(z - 10) < (30 + g * 20) * Math.sqrt(K)) y = Math.min(y, -4 + g * 14); if (b.sea) y = lerp(y, -14, smooth(0, 70, d)); } pos[k] = x; pos[k + 1] = y; pos[k + 2] = z; uv[q * 2] = x / 13.5; uv[q * 2 + 1] = z / 13.5; shade(x, z, y, .03 + smooth(amp * 2, amp * 5, y) * .3, 0, 0, col, k); if (i && j && !(Math.abs(co[i] + co[i - 1]) < S - 1 && Math.abs(co[j] + co[j - 1]) < S - 1)) ix.push(q - n - 1, q - 1, q - n, q - n, q - 1, q); }
  ridge.geometry.dispose(); const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('color', new T.BufferAttribute(col, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); ridge.geometry = g; ridge.visible = !b.roof; const k = (S + 1920) / 2400; waterMesh.scale.set(k, 1, k); L.wn.repeat.set(230 * k, 230 * k); sky.scale.setScalar(Math.max(1, K * .8));
}

// ---------- trees ----------
const TG = 6, tkey = (x, z) => Math.floor((x + H2) / TG) * 10000 + Math.floor((z + H2) / TG);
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
  W.trees = []; W.treeGrid.clear(); const b = W.b, r = mulberry(b.seed * 77), want = Math.round(Math.min(b.trees * K * K, 26000) * (G.lite ? .55 : 1)), plant = b.plant; W.treeBig = K > 1;
  for (let g = 0; g < want * (K > 4 ? 6 : 12) && W.trees.length < want; g++) {
    const x = (r() - .5) * (S - 8), z = (r() - .5) * (S - 8), y = height(x, z), d = plant ? b.plant(x, z, r) ? 1 : 0 : fbm(x / 46 + 9, z / 46, b.seed + 31, 3);
    if (W.lake && x < W.lake.x + 12 * K && y < W.lake.y + 1) continue; if (d < .5 + r() * .12 * (plant ? 0 : 1) || y < W.water + 1 || slope(x, z) > .16 || (b.snow && y > 27)) continue;
    if (hyp(x - BASE[0].x, z - BASE[0].z) < 62 + (K - 1) * 9 || hyp(x - BASE[1].x, z - BASE[1].z) < 58 + (K - 1) * 9) continue;
    const ri = idx(Math.round((x + H2) / C), Math.round((z + H2) / C)); if (W.road[ri] > .1) continue;
    const t = { x, z, y, s: .75 + r() * .6, a: r() * 6.28, up: 1, burn: 0, k: b.snow || b.pines ? 1 : r() < (b.palm ? 0 : .35) ? 1 : 0, sh: r() }; W.trees.push(t);
    const k = tkey(x, z); (W.treeGrid.get(k) || W.treeGrid.set(k, []).get(k)).push(t);
  }
  const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 1 }); L.tree = mat;
  const cap = G.lite ? 900 : 3200, mk = k => { const l = W.treeBig ? [] : W.trees.filter(t => t.k === k), m = new T.InstancedMesh(L['tg' + k] || (L['tg' + k] = treeGeo(k)), mat, W.treeBig ? cap : Math.max(1, l.length)); l.forEach((t, i) => { t.i = i; t.m = m; }); m.count = l.length; m.castShadow = !G.bake?.on; m.receiveShadow = true; m.frustumCulled = false; L.scene.add(m); return m; };
  treeMesh = mk(0); treeMesh2 = mk(1); L.trees = [treeMesh, treeMesh2]; treeAt = null; if (!W.treeBig) W.trees.forEach(drawTree);
}
let treeAt = null, shown = [];
// On large maps only the trees around the camera are drawn.
function treesFollow(x, z) {
  if (!W.treeBig || treeAt && hyp(x - treeAt[0], z - treeAt[1]) < 45) return; treeAt = [x, z]; for (const t of shown) t.m = null; shown = []; const R = G.lite ? 260 : 470, n = Math.ceil(R / TG), ms = [treeMesh, treeMesh2], c = [0, 0], l = [];
  for (let a = -n; a <= n; a++) for (let b = -n; b <= n; b++) { const g = W.treeGrid.get(tkey(x + a * TG, z + b * TG)); if (g) l.push(...g); } l.sort((p, q) => hyp(p.x - x, p.z - z) - hyp(q.x - x, q.z - z)); for (const t of l) { const m = ms[t.k]; if (c[t.k] >= m.instanceMatrix.count) continue; t.m = m; t.i = c[t.k]++; shown.push(t); } ms.forEach((m, i) => { m.count = c[i]; }); shown.forEach(drawTree);
}
function drawTree(t) {
  if (!t.m) return;
  _e.set(t.up ? 0 : 1.45, t.a, 0, 'YXZ'); _q.setFromEuler(_e); _p.set(t.x, height(t.x, t.z) - .15, t.z); _s.setScalar(t.s); _m.compose(_p, _q, _s); t.m.setMatrixAt(t.i, _m); t.m.instanceMatrix.needsUpdate = true;
  _c.setHex(W.b.tree).multiplyScalar((1.05 + t.sh * .7) * (1 - t.burn * .85)); t.m.setColorAt(t.i, _c); t.m.instanceColor.needsUpdate = true;
}
export function blastTrees(x, z, r, burn = .5) {
  for (let a = -Math.ceil(r / TG); a <= Math.ceil(r / TG); a++) for (let b = -Math.ceil(r / TG); b <= Math.ceil(r / TG); b++) for (const t of W.treeGrid.get(tkey(x + a * TG, z + b * TG)) || []) {
    const d = hyp(t.x - x, t.z - z); if (d > r) continue; if (t.up && d < r * .65) { t.up = 0; W.down = (W.down | 0) + 1; t.a = Math.atan2(t.x - x, t.z - z); } t.burn = Math.min(1, t.burn + burn); drawTree(t);
  }
}
export function clearTrees(x, z, r) { for (const t of W.trees) if (t.s > 0 && hyp(t.x - x, t.z - z) < r) { t.s = 0; t.up = 0; W.down = (W.down | 0) + 1; drawTree(t); } }

// ---------- navigation ----------
// Ground cost (>=1), or 0 where nothing can stand, kept in pages of 64 x 64 cells that are filled in when somebody asks.
const PG = 64, pages = new Map(); let lastK = -1, lastP = null;
const page = (i, j) => { const k = (j >> 6) * 4096 + (i >> 6); if (k === lastK) return lastP; let p = pages.get(k); if (!p) pages.set(k, p = { c: new Float32Array(PG * PG).fill(-1), b: new Int32Array(PG * PG) }); lastK = k; return lastP = p; };
function navCell(i, j, P, k) {
  const x = (i + .5) * NC3 - H2, z = (j + .5) * NC3 - H2, dp = depthAt(x, z), sl = slope(x, z), p = G.navBlock ? G.navBlock(x, z) : 0; P.b[k] = p > 0 ? p : 0; if (p === -1) return P.c[k] = 1; if (p === -2) return P.c[k] = 0; if (dp > 1.3 || sl > .34) return P.c[k] = 0;
  const ri = idx(Math.min(N - 1, Math.round((x + H2) / C)), Math.min(N - 1, Math.round((z + H2) / C))); return P.c[k] = (1 + sl * 14 + dp * 2.2 + (W.wet || 0) * .5) * (W.road[ri] > .5 ? .55 : 1);
}
export const navAt = (i, j) => { const p = page(i, j), k = (j & 63) * PG + (i & 63), c = p.c[k]; return c < 0 ? navCell(i, j, p, k) : c; };
G.NAV = () => NAV;
const pieceAt = (i, j) => { const p = page(i, j), k = (j & 63) * PG + (i & 63); if (p.c[k] < 0) navCell(i, j, p, k); return p.b[k]; };
const nf = v => clamp(Math.floor((v + H2) / NC3), 0, NAV - 1);
export function navRect(x0, z0, x1, z1) { for (let j = nf(z0); j <= nf(z1); j++) for (let i = nf(x0); i <= nf(x1); i++) { const p = pages.get((j >> 6) * 4096 + (i >> 6)); if (p) p.c[(j & 63) * PG + (i & 63)] = -1; else i |= 63; } }
export function rebuildNav() { pages.clear(); lastK = -1; lastP = null; longNav.clear(); }
// Searches run inside a window of 200 x 200 cells, which is the whole of a small map.
const WN = 200, gs = new Float32Array(WN * WN), from = new Int32Array(WN * WN), stamp = new Int32Array(WN * WN), shut = new Int32Array(WN * WN); let gen = 0; const longNav = new Map();
// Far journeys follow a rough route of 24 m squares first, then the detailed search leads to the next leg of it.
// A point to aim for inside a rough square: on a road if there is one, otherwise the open cell nearest its middle.
function rep(i, j) { let b = null, bs = 1e9; for (let u = 0; u < 8; u++) for (let v = 0; v < 8; v++) { const a = Math.min(NAV - 1, i * 8 + u), c = Math.min(NAV - 1, j * 8 + v), q = navAt(a, c); if (!q) continue; const s = hyp(u - 3.5, v - 3.5) + (q < .8 ? 0 : 20); if (s < bs) { bs = s; b = { x: (a + .5) * NC3 - H2, z: (c + .5) * NC3 - H2 }; } } return b || { x: (i * 8 + 4) * NC3 - H2, z: (j * 8 + 4) * NC3 - H2 }; }
function rough(ax, az, bx, bz) {
  const Q = 24, n = Math.ceil(S / Q), f = v => clamp(Math.floor((v + H2) / Q), 0, n - 1), s = f(az) * n + f(ax), e = f(bz) * n + f(bx), cost = (i, j) => { const k = j * n + i; let c = longNav.get(k); if (c === undefined) { let t = 0, g = 0, rd = 0; for (const u of [1, 4, 6]) for (const v of [1, 4, 6]) { const a = navAt(Math.min(NAV - 1, i * 8 + u), Math.min(NAV - 1, j * 8 + v)); if (a > 0) { g++; t += Math.min(a, 6); if (a < .8) rd = 1; } } c = g < 3 ? 0 : t / g * (1 + (9 - g) * .18) * (rd ? .6 : 1); if (!c) { g = rd = 0; for (let u = 0; u < 8; u++) for (let v = 0; v < 8; v++) { const q = navAt(Math.min(NAV - 1, i * 8 + u), Math.min(NAV - 1, j * 8 + v)); if (q > 0) g++; if (q > 0 && W.road[idx(Math.min(N - 1, Math.round((i * 24 + u * 3 + 1.5) / C)), Math.min(N - 1, Math.round((j * 24 + v * 3 + 1.5) / C)))] > .5) rd++; } c = rd ? 1.3 + 1 / rd : g > 20 ? 3 : 0; } longNav.set(k, c); } return c; };
  const g = new Map([[s, 0]]), fr = new Map(), done = new Set(), q = new Heap(), ei = e % n, ej = e / n | 0; q.push(0, s); let best = s, bh = 1e9, it = 0; while (q.size && it++ < 60000) { const k = q.pop(); if (done.has(k)) continue; done.add(k); if (k === e) { best = e; break; } const i = k % n, j = k / n | 0, h0 = hyp(i - ei, j - ej); if (h0 < bh) { bh = h0; best = k; } for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { if (!a && !b) continue; const ni = i + a, nj = j + b; if (ni < 0 || nj < 0 || ni >= n || nj >= n) continue; const m = nj * n + ni, c = m === e ? 1 : cost(ni, nj); if (!c || a && b && (!cost(ni, j) || !cost(i, nj))) continue; const v = g.get(k) + c * (a && b ? 1.41 : 1); if (v < (g.get(m) ?? 1e9)) { g.set(m, v); fr.set(m, k); q.push(v + hyp(ni - ei, nj - ej) * .4, m); } } }
  const o = []; for (let k = best; k !== undefined; k = fr.get(k)) o.push(rep(k % n, k / n | 0)); return o.reverse();
}
// pieceCost(id) returns the extra cost of going through a blocking piece, or Infinity.
export function findPath(ax, az, bx, bz, pieceCost, veh) {
  if (hyp(bx - ax, bz - az) > 380) { const l = rough(ax, az, bx, bz); let i = l.length - 1; while (i > 1 && hyp(l[i].x - ax, l[i].z - az) > 230) i--; if (i > 0 && hyp(l[i].x - ax, l[i].z - az) > 20) { const a = findPath(ax, az, l[i].x, l[i].z, pieceCost, veh); a.more = l.slice(i + 1); return a; } return []; }
  const i0 = clamp(Math.round((nf(ax) + nf(bx)) / 2 - WN / 2), 0, Math.max(0, NAV - WN)), j0 = clamp(Math.round((nf(az) + nf(bz)) / 2 - WN / 2), 0, Math.max(0, NAV - WN)), M = Math.min(WN, NAV), cost = (i, j) => navAt(i + i0, j + j0), blk = (i, j) => pieceAt(i + i0, j + j0), L1 = (v, o) => clamp(nf(v) - o, 0, M - 1);
  const s = L1(az, j0) * WN + L1(ax, i0); let ei = L1(bx, i0), ej = L1(bz, j0); gen++;
  if (cost(ei, ej) === 0) { let bd = 1e9, bi = ei, bj = ej; for (let j = Math.max(0, ej - 8); j < Math.min(M, ej + 9); j++) for (let i = Math.max(0, ei - 8); i < Math.min(M, ei + 9); i++) if (cost(i, j) > 0) { const d = (i - ei) ** 2 + (j - ej) ** 2; if (d < bd) { bd = d; bi = i; bj = j; } } ei = bi; ej = bj; }
  const e = ej * WN + ei, q = new Heap(); gs[s] = 0; stamp[s] = gen; from[s] = -1; q.push(0, s); let best = s, bh = 1e9, it = 0;
  while (q.size && it++ < 14000) {
    const k = q.pop(); if (shut[k] === gen) continue; shut[k] = gen; if (k === e) { best = e; break; }
    const i = k % WN, j = k / WN | 0, h0 = hyp(i - ei, j - ej); if (h0 < bh) { bh = h0; best = k; }
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
      if (!a && !b) continue; const ni = i + a, nj = j + b; if (ni < 0 || nj < 0 || ni >= M || nj >= M) continue; const n = nj * WN + ni; let c = cost(ni, nj); if (c === 0) continue;
      if (a && b && (cost(ni, j) === 0 || cost(i, nj) === 0)) continue;
      if (veh && a && b && (blk(ni, j) || blk(i, nj))) continue;
      const pb = blk(ni, nj); if (pb) c += pieceCost(pb); if (c === Infinity) continue;
      const g = gs[k] + c * (a && b ? 1.41 : 1); if (stamp[n] !== gen || g < gs[n]) { gs[n] = g; stamp[n] = gen; from[n] = k; q.push(g + hyp(ni - ei, nj - ej) * .55, n); }
    }
  }
  const out = []; for (let k = best; k !== -1 && out.length < 600; k = from[k]) out.push({ x: (k % WN + i0 + .5) * NC3 - H2, z: ((k / WN | 0) + j0 + .5) * NC3 - H2 });
  out.reverse(); out.shift(); if (best === e && out.length) { out[out.length - 1] = { x: bx, z: bz }; } return out;
}

// ---------- weather and light ----------
export const wx = { id: 'clear', cloud: .15, fog: .0009, rain: 0, snow: 0, dust: 0, wind: 2, windA: .8, bolt: 0 };
export function setWeather(id) { wx.id = id; }
// Day Mode holds the sun where the player put it; the clock on the wall keeps running.
export const sunClock = () => G.day?.on ? G.day.hour() : G.clock;
export const daylight = () => G.day?.on ? 1 : smooth(-.12, .22, Math.sin((G.clock - 6) / 12 * Math.PI));
export const windVec = () => [Math.cos(wx.windA) * wx.wind, Math.sin(wx.windA) * wx.wind];
const cA = new T.Color(), cB = new T.Color(); let boltT = 6, bolt = 0, covT = 0, lake = null;
export function updateWorld(dt, rdt, cam) {
  const w = WEATHER[wx.id], k = Math.min(1, dt * .25 + (G.snapWx ? 1 : 0)); G.snapWx = 0;
  for (const p of ['cloud', 'fog', 'wind']) wx[p] = lerp(wx[p], p === 'fog' ? Math.max(w[p], W.b.mist || 0) : w[p], k); for (const p of ['rain', 'snow', 'dust']) wx[p] = lerp(wx[p], w[p] || 0, k);
  wx.windA += dt * .01 * Math.sin(G.time * .05); W.wet = clamp((W.wet || 0) + dt * (wx.rain > .2 ? .012 : -.004)); W.snowCover = clamp((W.snowCover || 0) + dt * (wx.snow > .3 ? .01 : -.003));
  W.snowCover = Math.max(W.snowCover, W.cold ?? (W.b?.cover || 0)); covT -= dt; if (covT < 0) { covT = 12; const s = (W.wet * 5 | 0) + (W.snowCover * 8 | 0) * 10; if (s !== W.cov) { W.cov = s; recolor(); } }
  bolt = Math.max(0, bolt - rdt * 5); if (w.bolt) { boltT -= dt; if (boltT < 0) { boltT = rnd(5, 16); bolt = 1; if (G.audio) G.audio.boom(rnd(-900, 900), 300, rnd(-900, 900), 900, 'thunder'); } }

  { const f = G.focus || cam.position; follow(f.x, f.z); treesFollow(f.x, f.z); } let n = 0; for (const c of W.dirty) { chunkUpdate(c); W.dirty.delete(c); if (++n >= (G.booting ? 999 : holeTo ? 14 : 6)) break; } if (holeTo && !W.dirty.size) { hole.value.set(...holeTo); holeTo = null; }
  const D = G.day, cl = D?.on && (D.lock || D.studio) ? Math.min(wx.cloud, .3) : wx.cloud, a = (sunClock() - 6) / 12 * Math.PI, el = Math.sin(a), day = daylight(), dusk = smooth(.42, .0, Math.abs(el)) * (1 - cl * .7);
  const sd = _p.set(Math.cos(a) * .85, el, .42).normalize(), u = sky.material.uniforms; u.sunD.value.copy(sd); u.moonD.value.set(-sd.x, Math.max(.35, -el), .35).normalize();
  const g = cl * .75, dz = wx.dust;
  cA.setRGB(.018, .028, .055).lerp(cB.setRGB(lerp(.13, .34, g), lerp(.3, .39, g), lerp(.62, .45, g)), day); if (dz > .02) cA.lerp(cB.setRGB(.42 * day, .27 * day, .13 * day), dz * .8); u.top.value.copy(cA);
  cA.setRGB(.035, .05, .085).lerp(cB.setRGB(lerp(.6, .56, g), lerp(.7, .59, g), lerp(.78, .62, g)), day).lerp(cB.setRGB(.95, .42, .16), dusk * .62 * Math.max(.15, day + .2)); if (dz > .02) cA.lerp(cB.setRGB(.62 * day, .42 * day, .22 * day), dz); u.hor.value.copy(cA);
  if (bolt > 0) { u.top.value.addScalar(bolt * .5); u.hor.value.addScalar(bolt * .6); }
  u.sunC.value.setRGB(1, lerp(.93, .5, dusk), lerp(.8, .22, dusk)).multiplyScalar(day * (1 - cl * .8)); u.cloud.value = cl; u.night.value = 1 - day; u.phase.value = G.moon ?? .7; u.t.value += rdt * (.4 + wx.wind * .15);
  L.scene.fog.color.copy(u.hor.value); L.scene.fog.density = (D?.on && (D.lock || D.studio) ? Math.min(wx.fog, D.studio ? .0002 : .004) : wx.fog) * W.haze / Math.max(1, K > 1 ? (G.camDist || 90) / 260 : 1) * (G.opts?.vision === 'thermal' ? .45 : 1); if (W.b.mist) L.scene.fog.density = Math.min(L.scene.fog.density, 1.15 / Math.max(60, G.possess ? 60 : G.camDist || 90)); sky.position.copy(cam.position);
  const up = el > -.06; const dir = up ? u.sunD.value : u.moonD.value; sun.intensity = up ? 3.4 * smooth(-.06, .3, el) * (1 - cl * .82) + .05 : .42 * (G.moon ?? .7) * (1 - cl * .7); if (up) sun.color.setRGB(1, lerp(.95, .58, dusk), lerp(.86, .3, dusk)); else sun.color.setRGB(.62, .74, 1);
  const f = G.focus || cam.position, rng = clamp((G.camDist || 90) * 1.1, 40, K > 1 ? 420 : 230), tx = rng * 2 / sun.shadow.mapSize.x, sx = Math.round(f.x / tx) * tx, sz = Math.round(f.z / tx) * tx;
  sun.target.position.set(sx, height(f.x, f.z), sz); sun.position.copy(sun.target.position).addScaledVector(dir, 420); const sc = sun.shadow.camera; if (Math.abs(sc.right - rng) > rng * .12) { sc.left = sc.bottom = -rng; sc.right = sc.top = rng; sc.near = 20; sc.far = 900; sc.updateProjectionMatrix(); }
  hemi.intensity = lerp(.34, lerp(1.35, 1.9, cl), day) + bolt * 4 + (G.illum || 0) * 1.6; hemi.color.copy(u.hor.value).lerp(cB.setRGB(1, 1, 1), .35); hemi.groundColor.setHex(W.b.dirt).multiplyScalar(.5);
  if (D?.on) hemi.intensity += .35; if (D?.glare) { sun.intensity *= .72; u.sunC.value.multiplyScalar(.25); }
  if (D?.on && D.studio) { sun.intensity = 2; sun.color.setRGB(1, .985, .96); hemi.intensity = 2.5; hemi.color.setRGB(1, 1, 1); hemi.groundColor.setRGB(.5, .49, .47); u.top.value.setRGB(.5, .54, .58); u.hor.value.setRGB(.74, .76, .77); u.sunC.value.setRGB(0, 0, 0); u.cloud.value = 0; L.scene.fog.color.copy(u.hor.value); }
  if (W.b.roof) { sun.intensity = .9; sun.color.setRGB(1, .93, .8); hemi.intensity = D?.on ? 2.3 : 1.5; hemi.color.setRGB(.95, .93, .88); hemi.groundColor.setRGB(.34, .33, .3); u.top.value.setRGB(.045, .045, .043); u.hor.value.setRGB(.13, .125, .115); u.sunC.value.setRGB(0, 0, 0); u.cloud.value = 0; u.night.value = 0; L.scene.fog.color.copy(u.hor.value); wx.rain = wx.snow = wx.dust = 0; }
  if (W.lake) { if (!lake) { lake = new T.Mesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), waterMesh.material); L.scene.add(lake); } lake.visible = true; const w = H2 + 400 + W.lake.x; lake.scale.set(w, 1, S + 800); lake.position.set(W.lake.x - w / 2, W.lake.y, 0); } else if (lake) lake.visible = false;
  waterMesh.visible = W.hasWater; waterMesh.position.y = W.water; const wv = windVec(); L.wn.offset.x += rdt * (.02 + wv[0] * .002); L.wn.offset.y += rdt * (.015 + wv[1] * .002); if (waterMesh.visible) waterMesh.material.color.setHex(W.b.water === 2 ? 0x1d4650 : 0x2f4a3e);
  const pr = Math.max(wx.rain, wx.snow, wx.dust * .6); precip.visible = pr > .08;
  if (precip.visible) {
    const A = precip.geometry.attributes.position.array, sn = wx.snow > wx.rain, du = wx.dust > .3, v = sn ? 2.2 : du ? .4 : 21, len = sn || du ? .05 : .75, cnt = L.drops.length * pr | 0;
    for (let i = 0; i < cnt; i++) { const d = L.drops[i]; d[1] -= v * rdt; d[0] += wv[0] * rdt; d[2] += wv[1] * rdt; for (const q of [0, 2]) { if (d[q] > 30) d[q] -= 60; if (d[q] < -30) d[q] += 60; } if (d[1] < -14) d[1] += 30; const o = i * 6, X = cam.position.x + d[0], Y = cam.position.y + d[1], Z = cam.position.z + d[2]; A[o] = X; A[o + 1] = Y; A[o + 2] = Z; A[o + 3] = X - wv[0] * len / 21 + (sn ? .05 : 0); A[o + 4] = Y + len; A[o + 5] = Z - wv[1] * len / 21; }
    precip.geometry.setDrawRange(0, cnt * 2); precip.geometry.attributes.position.needsUpdate = true; precip.material.color.setHex(sn ? 0xffffff : du ? 0xd0a870 : 0xb8c4cc); precip.material.opacity = (sn ? .85 : .33) * (.3 + day * .7);
  }
}
