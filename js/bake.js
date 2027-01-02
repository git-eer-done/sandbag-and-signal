// Light worked out ahead of time. In Day Mode the sun stands still, so the shade of hills, trees and fortifications is worked out once and
// kept in one small texture. Only things that move still need a live shadow. The soft shade in corners is added up on the graphics chip
// (WGSL, which Safari turns into Metal) where the browser allows it, and on the processor everywhere else, with the same result.
import * as T from '../vendor/three.module.min.js';
import { G, clamp, hyp } from './util.js';
import { W, L, S, H2, height } from './world.js';
import { pieces, castAll } from './build.js';
import { P } from './power.js';

export const DIRS = 12, REACH = [1.2, 2.5, 4.5, 8, 14];
export const bake = G.bake = { on: false, want: null, n: 0, size: 0, x0: 0, z0: 0, ms: 0, by: '', runs: 0 };
const U = { bkT: { value: null }, bkW: { value: new T.Vector4(0, 0, 1, 0) } };

// ---------- the sums ----------
// Height of everything that throws shade, sampled on an n by n grid.
export function raster(x0, z0, size, n, list = pieces.values(), trees = W.trees) {
  const H = new Float32Array(n * n), d = size / n, at = v => (v + .5) * d; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) H[j * n + i] = height(clamp(x0 + at(i), 1 - H2, H2 - 1), clamp(z0 + at(j), 1 - H2, H2 - 1));
  for (const p of list) { const f = p.def; if (f.thin || f.via || f.floats || f.bridge || p.mat === 'mesh' || p.mat === 'fabric' || p.built < .6 || p.gone || f.size[1] < .5) continue; const a = f.size[0] / 2 + d * .2, b = f.size[2] / 2 + d * .2, r = hyp(a, b), c = Math.cos(p.r), s = Math.sin(p.r), top = p.top;
    for (let j = Math.max(0, Math.floor((p.z - r - z0) / d)); j <= Math.min(n - 1, (p.z + r - z0) / d); j++) for (let i = Math.max(0, Math.floor((p.x - r - x0) / d)); i <= Math.min(n - 1, (p.x + r - x0) / d); i++) { const X = x0 + at(i) - p.x, Z = z0 + at(j) - p.z; if (Math.abs(X * c - Z * s) <= a && Math.abs(X * s + Z * c) <= b) { const k = j * n + i; if (top > H[k]) H[k] = top; } } }
  for (const t of trees) { if (!t.up || t.s <= 0) continue; const r = 1.5 * t.s, h = (t.k ? 7.6 : 5.6) * t.s; if (t.x + r < x0 || t.z + r < z0 || t.x - r > x0 + size || t.z - r > z0 + size) continue; for (let j = Math.max(0, Math.floor((t.z - r - z0) / d)); j <= Math.min(n - 1, (t.z + r - z0) / d); j++) for (let i = Math.max(0, Math.floor((t.x - r - x0) / d)); i <= Math.min(n - 1, (t.x + r - x0) / d); i++) { const e = hyp(x0 + at(i) - t.x, z0 + at(j) - t.z) / r; if (e < 1) { const k = j * n + i, y = t.y + h * (1 - e * (t.k ? .8 : .35)); if (y > H[k]) H[k] = y; } } }
  return H;
}
// For each point, the height below which it is in shade. One pass, walking away from the sun: what shades my neighbor shades me, a little lower.
export function shadeHeights(H, n, d, dir) {
  const O = new Float32Array(n * n).fill(-999), [dx, dy, dz] = dir, flat = hyp(dx, dz); if (dy < .02 || flat < .02) return O; const tan = dy / flat, X = Math.abs(dx) >= Math.abs(dz), M = X ? dx : dz, m = (X ? dz : dx) / Math.abs(M), st = Math.sign(M), fall = d * hyp(1, m) * tan, K = (a, b) => X ? b * n + a : a * n + b;
  for (let q = 1; q < n; q++) { const a = st > 0 ? n - 1 - q : q, pa = a + st; for (let b = 0; b < n; b++) { const g = b + m, lo = Math.floor(g), f = g - lo; if (lo < 0 || lo + 1 >= n) continue; const k1 = K(pa, lo), k2 = K(pa, lo + 1), v = Math.max(H[k1], O[k1]) * (1 - f) + Math.max(H[k2], O[k2]) * f; O[K(a, b)] = v - fall; } } return O;
}
// How open the sky is above each point: 1 in the open, less beside walls and in trenches.
export function openSky(H, n, d, j0 = 0, j1 = n, O = new Float32Array(n * n)) {
  const D = []; for (let a = 0; a < DIRS; a++) for (const r of REACH) D.push([Math.round(Math.cos(a / DIRS * 6.283185) * r / d), Math.round(Math.sin(a / DIRS * 6.283185) * r / d), 1 / r]); const R = REACH.length;
  for (let j = j0; j < j1; j++) for (let i = 0; i < n; i++) { const h = H[j * n + i]; let s = 0; for (let a = 0; a < DIRS; a++) { let t = 0; for (let q = 0; q < R; q++) { const e = D[a * R + q], x = i + e[0], z = j + e[1]; if (x < 0 || z < 0 || x >= n || z >= n) continue; const v = (H[z * n + x] - h) * e[2]; if (v > t) t = v; } s += t / Math.sqrt(1 + t * t); } O[j * n + i] = 1 - s / DIRS * .75; }
  return O;
}
export const WGSL = `struct Q { n: u32, dirs: u32, reach: u32, pad: u32 }
@group(0) @binding(0) var<uniform> q: Q;
@group(0) @binding(1) var<storage, read> H: array<f32>;
@group(0) @binding(2) var<storage, read> D: array<vec4f>;
@group(0) @binding(3) var<storage, read_write> O: array<f32>;
@compute @workgroup_size(8, 8) fn main(@builtin(global_invocation_id) id: vec3u) {
  if (id.x >= q.n || id.y >= q.n) { return; }
  let n = i32(q.n); let k = id.y * q.n + id.x; let h = H[k]; var s = 0.0;
  for (var a = 0u; a < q.dirs; a++) { var t = 0.0;
    for (var r = 0u; r < q.reach; r++) { let e = D[a * q.reach + r]; let x = i32(id.x) + i32(e.x); let z = i32(id.y) + i32(e.y);
      if (x < 0 || z < 0 || x >= n || z >= n) { continue; }
      t = max(t, (H[u32(z * n + x)] - h) * e.z); }
    s += t / sqrt(1.0 + t * t); }
  O[k] = 1.0 - s / f32(q.dirs) * 0.75;
}`;
let dev = null, pipe = null, tried = false;
async function gpu() { if (tried) return dev; tried = true; try { const a = await navigator.gpu?.requestAdapter({ powerPreference: 'low-power' }); if (!a) return null; const d = await a.requestDevice(); pipe = await d.createComputePipelineAsync({ layout: 'auto', compute: { module: d.createShaderModule({ code: WGSL }), entryPoint: 'main' } }); d.lost.then(() => { dev = null; }); dev = d; } catch { dev = null; } return dev; }
export async function openSkyGPU(H, n, d) {
  const v = await gpu(); if (!v) return null; const D = new Float32Array(DIRS * REACH.length * 4); let o = 0; for (let a = 0; a < DIRS; a++) for (const r of REACH) { D.set([Math.round(Math.cos(a / DIRS * 6.283185) * r / d), Math.round(Math.sin(a / DIRS * 6.283185) * r / d), 1 / r, 0], o); o += 4; }
  const mk = (data, usage) => { const b = v.createBuffer({ size: data.byteLength, usage: usage | GPUBufferUsage.COPY_DST }); v.queue.writeBuffer(b, 0, data); return b; }, q = mk(new Uint32Array([n, DIRS, REACH.length, 0]), GPUBufferUsage.UNIFORM), h = mk(H, GPUBufferUsage.STORAGE), e = mk(D, GPUBufferUsage.STORAGE), out = v.createBuffer({ size: H.byteLength, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_SRC }), back = v.createBuffer({ size: H.byteLength, usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ });
  try { const g = v.createBindGroup({ layout: pipe.getBindGroupLayout(0), entries: [q, h, e, out].map((buffer, binding) => ({ binding, resource: { buffer } })) }), c = v.createCommandEncoder(), p = c.beginComputePass(); p.setPipeline(pipe); p.setBindGroup(0, g); p.dispatchWorkgroups(Math.ceil(n / 8), Math.ceil(n / 8)); p.end(); c.copyBufferToBuffer(out, 0, back, 0, H.byteLength); v.queue.submit([c.finish()]); await back.mapAsync(GPUMapMode.READ); return new Float32Array(back.getMappedRange().slice(0)); } catch { return null; } finally { for (const b of [q, h, e, out, back]) b.destroy(); }
}

// ---------- the shaders read it ----------
{ const C = T.ShaderChunk;
  C.lights_pars_begin = `uniform sampler2D bkT; uniform vec4 bkW;
vec2 bkLight( vec3 vp, vec3 vn ) { if ( bkW.w < .5 ) return vec2( 1. ); mat3 m = mat3( viewMatrix ); vec3 w = cameraPosition + vp * m, n = vn * m; vec2 q = ( w.xz + n.xz * 1.15 - bkW.xy ) * bkW.z; vec2 e = min( q, 1. - q ); if ( min( e.x, e.y ) < .004 ) return vec2( 1. ); vec2 s = texture2D( bkT, q ).rg; float near = .2 + .8 * smoothstep( .3, .7, abs( n.y ) ); return vec2( smoothstep( s.r - .45, s.r + .3, w.y ), mix( 1., s.g, near ) ); }
` + C.lights_pars_begin;
  C.lights_fragment_begin = C.lights_fragment_begin.replace('IncidentLight directLight;', 'IncidentLight directLight;\nvec2 bk = bkLight( geometryPosition, geometryNormal );').replace(/getDirectionalLightInfo\( directionalLight, directLight \);/, '$&\n\t\tdirectLight.color *= bk.x;');
  C.lights_fragment_end += '\nreflectedLight.indirectDiffuse *= bk.y;\n';
  for (const k of ['MeshStandardMaterial', 'MeshLambertMaterial', 'MeshPhongMaterial']) T[k].prototype.onBeforeCompile = function (s) { s.uniforms.bkT = U.bkT; s.uniforms.bkW = U.bkW; }; G.bakeU = U;
}

// ---------- when to do it ----------
let sig = '', t = 0, busy = false; const auto = () => P.hand || P.heat > 1 || P.mode === 'saver';
export const wanted = () => !G.title && !!G.day?.on && !G.possess && !W.b?.roof && (bake.want ?? auto());
const sunDir = () => { const a = L.sun.position, b = L.sun.target.position, x = a.x - b.x, y = a.y - b.y, z = a.z - b.z, l = hyp(x, y, z) || 1; return [x / l, y / l, z / l]; };
function off() { if (!bake.on) return; bake.on = false; U.bkW.value.w = 0; castAll(true); sig = ''; }
async function run(x0, z0, size, n, dir) {
  busy = true; const t0 = performance.now(), H = raster(x0, z0, size, n), d = size / n, R = shadeHeights(H, n, d, dir); let A = await openSkyGPU(H, n, d); bake.by = A ? 'graphics chip' : 'processor';
  if (!A) { A = new Float32Array(n * n); for (let j = 0; j < n; j += 32) { openSky(H, n, d, j, Math.min(n, j + 32), A); await new Promise(f => setTimeout(f, 0)); } }
  const half = T.DataUtils.toHalfFloat, B = new Uint16Array(n * n * 4); for (let i = 0; i < n * n; i++) { B[i * 4] = half(clamp(R[i], -900, 900)); B[i * 4 + 1] = half(A[i]); B[i * 4 + 3] = 15360; }
  let x = U.bkT.value; if (!x || x.image.width !== n) { x?.dispose(); x = U.bkT.value = new T.DataTexture(B, n, n, T.RGBAFormat, T.HalfFloatType); x.minFilter = x.magFilter = T.LinearFilter; } else x.image.data = B; x.needsUpdate = true;
  busy = false; if (!wanted()) return off(); U.bkW.value.set(x0, z0, 1 / size, 1); Object.assign(bake, { n, size, x0, z0, ms: performance.now() - t0 }); bake.runs++; if (!bake.on) { bake.on = true; castAll(false); }
}
G.resets.push(() => { sig = ''; off(); });
G.frames.push((dt, rdt) => {
  if ((t -= rdt) > 0 || busy || !G.scene) return; t = .5; if (!wanted()) return off(); const dir = sunDir(); if (dir[1] < .05) return off();
  const size = Math.min(S, 480), n = P.tier < 1 ? 320 : 512, f = G.focus || G.camera.position, snap = size / 8, lim = Math.max(0, H2 - size / 2), x0 = clamp(Math.round(f.x / snap) * snap, -lim, lim) - size / 2, z0 = clamp(Math.round(f.z / snap) * snap, -lim, lim) - size / 2;
  let a = 0; for (const p of pieces.values()) if (p.built >= .6) a += p.id * .37 + p.top; const s = [W.ver, pieces.size, a.toFixed(1), W.trees.length, W.down | 0, x0, z0, n, ...dir.map(v => v.toFixed(2))].join(); if (s === sig) return; sig = s; run(x0, z0, size, n, dir).catch(() => { busy = false; off(); });
});
