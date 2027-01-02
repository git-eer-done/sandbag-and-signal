// Particles, tracers, debris, smoke volumes, flashes and sound.
import * as T from '../vendor/three.module.min.js';
import { G, clamp, rnd, hyp, lerp } from './util.js';
import { height, W, windVec, L, scorch, blastTrees, treesNear, wx } from './world.js';

let NP = 5200; const pos = [], F = { p: [], head: 0 };
let pts, pA, cA, sA, trace, tA, tC, debris, dl = [], dh = 0; const lights = []; const _m = new T.Matrix4(), _q = new T.Quaternion(), _e = new T.Euler(), _v = new T.Vector3(), _s = new T.Vector3(), _c = new T.Color();

export function initFx(scene) {
  if (G.lite) NP = 2600;
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 2, 32, 32, 31); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.45, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 26; i++) { const a = Math.random() * 6.28, d = 10 + Math.random() * 22, X = 32 + Math.cos(a) * d, Y = 32 + Math.sin(a) * d, r = 4 + Math.random() * 7, h = x.createRadialGradient(X, Y, 0, X, Y, r); h.addColorStop(0, 'rgba(0,0,0,.42)'); h.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = h; x.fillRect(0, 0, 64, 64); }
  const geo = new T.BufferGeometry(); pA = new Float32Array(NP * 3).fill(-999); cA = new Float32Array(NP * 4); sA = new Float32Array(NP);
  geo.setAttribute('position', new T.BufferAttribute(pA, 3)); geo.setAttribute('pc', new T.BufferAttribute(cA, 4)); geo.setAttribute('ps', new T.BufferAttribute(sA, 1));
  const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor,
    uniforms: { map: { value: new T.CanvasTexture(c) }, sc: { value: 600 } },
    vertexShader: 'attribute vec4 pc;attribute float ps;varying vec4 v;uniform float sc;void main(){v=pc;vec4 q=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*q;gl_PointSize=min(ps*sc/max(.5,-q.z),420.);}',
    // Alpha below zero marks an additive (glowing) particle.
    fragmentShader: 'varying vec4 v;uniform sampler2D map;void main(){float a=texture2D(map,gl_PointCoord).a*abs(v.a);if(a<.004)discard;gl_FragColor=vec4(v.rgb,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\ngl_FragColor=vec4(gl_FragColor.rgb*a,v.a<0.?0.:a);}' });
  pts = new T.Points(geo, m); pts.frustumCulled = false; pts.renderOrder = 5; scene.add(pts); F.mat = m;
  for (let i = 0; i < NP; i++) F.p.push({ l: 0 });

  const tg = new T.BufferGeometry(); tA = new Float32Array(500 * 6); tC = new Float32Array(500 * 6); tg.setAttribute('position', new T.BufferAttribute(tA, 3)); tg.setAttribute('color', new T.BufferAttribute(tC, 3));
  trace = new T.LineSegments(tg, new T.LineBasicMaterial({ vertexColors: true, blending: T.AdditiveBlending, transparent: true, depthWrite: false, fog: false })); trace.frustumCulled = false; scene.add(trace);

  debris = new T.InstancedMesh(new T.BoxGeometry(1, .7, .8), new T.MeshStandardMaterial({ roughness: .95 }), 420); debris.frustumCulled = false; debris.castShadow = !G.lite; for (let i = 0; i < 420; i++) { dl.push(null); debris.setMatrixAt(i, _m.makeScale(0, 0, 0)); debris.setColorAt(i, _c.setHex(0xffffff)); } scene.add(debris);
  for (let i = 0; i < 2; i++) { const l = new T.PointLight(0xffb060, 0, 90, 1.6); scene.add(l); lights.push(l); }
}
// o: vx vy vz, l life, s0 s1 size, c color, a alpha, g gravity, k drag, add glow
export function part(x, y, z, o) {
  if (!pts || G.fxK < 1 && (o.l || 1) > .35 && Math.random() > G.fxK) return; const p = F.p[F.head]; F.head = (F.head + 1) % NP; p.x = x; p.y = y; p.z = z; p.vx = o.vx || 0; p.vy = o.vy || 0; p.vz = o.vz || 0; p.l = p.L = o.l || 1; p.s0 = o.s0 || .5; p.s1 = o.s1 ?? p.s0; p.a = o.a ?? 1; p.g = o.g || 0; p.k = o.k || 0; p.add = !!o.add; p.w = o.w || 0; _c.setHex(o.c ?? 0xffffff); p.r = _c.r; p.gr = _c.g; p.b = _c.b;
}
export function flash(x, y, z, pw) { if (!pts) return; const l = lights[0].intensity <= lights[1].intensity ? lights[0] : lights[1]; l.position.set(x, y + .5, z); l.intensity = Math.min(G.calm ? 1800 : 9000, pw); l.distance = clamp(pw / 25, 14, 170); }
const near = (x, z) => { const c = G.camera?.position; return c ? hyp(c.x - x, c.z - z) : 0; };

export const fx = {
  muzzle(x, y, z, dx, dy, dz, big) {
    const d = near(x, z); if (d > 420) return; const n = big > 2 ? 9 : 2;
    for (let i = 0; i < n; i++) part(x + dx * i * .22 * big, y + dy * i * .22 * big, z + dz * i * .22 * big, { l: .06 + big * .015, s0: .25 + big * .42, s1: .1, c: 0xffc070, add: 1, a: 1.6 });
    if (big > 1.5) { flash(x, y, z, 130 * big * big); for (let i = 0; i < 5 * big; i++) part(x, y, z, { vx: dx * rnd(3, 13) + rnd(-2, 2), vy: dy * 7 + rnd(0, 2), vz: dz * rnd(3, 13) + rnd(-2, 2), l: rnd(.8, 2.6), s0: .6, s1: 2.6 + big * .7, c: 0xb9b0a0, a: .3, k: 2.4, w: .6 }); }
  },
  dust(x, y, z, c = 0xa08a66, n = 3, s = 1) { if (near(x, z) > 300) return; for (let i = 0; i < n; i++) part(x, y, z, { vx: rnd(-1.5, 1.5) * s, vy: rnd(.8, 3.6) * s, vz: rnd(-1.5, 1.5) * s, l: rnd(.4, 1.1) * s, s0: .15 * s, s1: rnd(.6, 1.3) * s, c, a: .45, k: 1.8, w: .4 }); },
  sparks(x, y, z, n = 6) { if (near(x, z) > 220) return; for (let i = 0; i < n; i++) part(x, y, z, { vx: rnd(-8, 8), vy: rnd(1, 9), vz: rnd(-8, 8), l: rnd(.15, .5), s0: .12, s1: .04, c: 0xffd080, add: 1, a: 2, g: 9.8 }); },
  chunk(x, y, z, vx, vy, vz, s, col) { const i = dh; dh = (dh + 1) % 420; dl[i] = { x, y, z, vx, vy, vz, s, a: rnd(6), b: rnd(6), w: rnd(-9, 9), t: 0, l: rnd(14, 40) }; if (debris) { debris.setColorAt(i, _c.setHex(col).multiplyScalar(rnd(.7, 1.1))); debris.instanceColor.needsUpdate = true; } },
  explode(x, y, z, kg, o = {}) {
    const r = Math.cbrt(kg), d = near(x, z), gy = height(x, z), low = y - gy < r * 1.4, q = G.lite ? .55 : 1; flash(x, y + r, z, 1500 * r * r);
    const n = Math.min(40, 8 + r * 7) * q; for (let i = 0; i < n; i++) { const a = rnd(6.28), e = rnd(-.2, 1.3), v = rnd(2, 7) * r; part(x, y, z, { vx: Math.cos(a) * Math.cos(e) * v, vy: Math.sin(e) * v, vz: Math.sin(a) * Math.cos(e) * v, l: rnd(.2, .5) + r * .09, s0: r * .8, s1: r * 2.1, c: i % 3 ? 0xff8a30 : 0xffd890, add: 1, a: 1.5, k: 4 }); }
    for (let i = 0; i < n * 1.3; i++) { const a = rnd(6.28), v = rnd(.5, 4) * r; part(x + rnd(-r, r) * .4, y, z + rnd(-r, r) * .4, { vx: Math.cos(a) * v, vy: rnd(.6, 4.2) * r, vz: Math.sin(a) * v, l: rnd(1.4, 4) + r * .6, s0: r * .7, s1: r * rnd(2.3, 4), c: low ? (i % 2 ? 0x6e5d46 : 0x3a342c) : 0x3b3936, a: .55, k: 1.6, w: .8, g: -.12 }); }
    if (low && d < 380) { const col = W.b ? W.b.dirt : 0x777777; for (let i = 0; i < Math.min(26, 5 + r * 4) * q; i++) { const a = rnd(6.28), v = rnd(2, 8) * Math.sqrt(r); fx.chunk(x, gy + .3, z, Math.cos(a) * v, rnd(4, 12) * Math.sqrt(r), Math.sin(a) * v, rnd(.08, .24) * Math.sqrt(r), col); } for (let i = 0; i < 18 * q; i++) { const a = i / 18 * 6.28; part(x, gy + .2, z, { vx: Math.cos(a) * r * 8, vy: .6, vz: Math.sin(a) * r * 8, l: rnd(.7, 1.4), s0: r * .5, s1: r * 2, c: 0x9a8763, a: .35, k: 3 }); } }
    if (low) { scorch(x, z, r * 2.3, .5); blastTrees(x, z, r * 4.2); }
    if (!G.calm) G.shake = Math.min(2.2, (G.shake || 0) + r * 13 / (d + 14)); G.audio?.boom(x, y, z, kg); if (!G.title && G.tags?.buzz !== false && r * 13 / (d + 14) > .35) globalThis.navigator?.vibrate?.(Math.min(180, r * 400 / (d + 10)));
  },
};
export function addSmoke(x, y, z, r, life, ir = 0) { W.smoke.push({ x, y, z, r: r * .2, R: r, l: life, ir, t: 0 }); if (W.smoke.length > 50) W.smoke.shift(); }
export function addFire(x, z, r = 1.5, life = 40) { if (W.fires.length < 60 && !W.fires.some(f => hyp(f.x - x, f.z - z) < 2.5)) W.fires.push({ x, z, r, l: life }); }
// Does smoke block the line a to b? Thermal sight only cares about multispectral smoke.
export function smokeBlocks(ax, ay, az, bx, by, bz, thermal) {
  for (const s of W.smoke) { if (thermal && !s.ir) continue; const dx = bx - ax, dy = by - ay, dz = bz - az, l2 = dx * dx + dy * dy + dz * dz || 1, t = clamp(((s.x - ax) * dx + (s.y - ay) * dy + (s.z - az) * dz) / l2); if (hyp(ax + dx * t - s.x, ay + dy * t - s.y, az + dz * t - s.z) < s.r * .85) return true; } return false;
}
export function updateFx(dt, rdt) {
  const wv = windVec();
  for (let i = W.smoke.length - 1; i >= 0; i--) { const s = W.smoke[i]; s.l -= dt; s.t += dt; s.r = lerp(s.r, s.R, Math.min(1, dt * .6)); s.x += wv[0] * dt * .16; s.z += wv[1] * dt * .16; if (s.l <= 0) { W.smoke.splice(i, 1); continue; } if (dt && Math.random() < dt * 9) part(s.x + rnd(-s.r, s.r) * .7, s.y + rnd(0, s.r * .6), s.z + rnd(-s.r, s.r) * .7, { vx: wv[0] * .16, vy: .25, vz: wv[1] * .16, l: Math.min(6, s.l + 1), s0: s.r * .7, s1: s.r * 1.5, c: s.ir ? 0xb8b4a8 : 0xd8d8d2, a: .5 }); }
  for (let i = W.fires.length - 1; i >= 0; i--) {
    const f = W.fires[i]; f.l -= dt * (1 + wx.rain * 3); if (f.l <= 0) { W.fires.splice(i, 1); continue; } const y = height(f.x, f.z);
    if (dt && Math.random() < dt * 16) part(f.x + rnd(-f.r, f.r), y + .3, f.z + rnd(-f.r, f.r), { vx: wv[0] * .2, vy: rnd(1.5, 4), vz: wv[1] * .2, l: rnd(.4, .9), s0: f.r * .8, s1: .2, c: 0xff7a22, add: 1, a: 1.2 });
    if (dt && Math.random() < dt * 5) part(f.x, y + 1.6, f.z, { vx: wv[0] * .35, vy: rnd(2, 4), vz: wv[1] * .35, l: rnd(4, 8), s0: f.r, s1: f.r * 4, c: 0x24211e, a: .5 });
    if (Math.random() < dt * .22 * (1 - wx.rain) * (W.wet > .4 ? 0 : 1)) { const nx = f.x + rnd(-6, 6) + wv[0] * .6, nz = f.z + rnd(-6, 6) + wv[1] * .6, t = treesNear(nx, nz)?.find(q => q.burn < .5); if (t) { addFire(t.x, t.z, 1.6, 26); blastTrees(t.x, t.z, 1.5, 1); } scorch(f.x, f.z, 3, .4); }
    G.onFire?.(f, dt);
  }
  if (!pts) return; F.mat.uniforms.sc.value = G.viewH * .9 / Math.tan(G.camera.fov * Math.PI / 360) * .62;
  const day = .16 + .84 * (G.dayF ?? 1);
  for (let i = 0; i < NP; i++) {
    const p = F.p[i]; if (p.l <= 0) { if (sA[i]) sA[i] = cA[i * 4 + 3] = 0; continue; } p.l -= dt; const k = Math.exp(-p.k * dt); p.vx *= k; p.vy = p.vy * k - p.g * dt; p.vz *= k; p.x += (p.vx + p.w * wv[0]) * dt; p.y += p.vy * dt; p.z += (p.vz + p.w * wv[1]) * dt;
    const u = clamp(p.l / p.L), o = i * 3, b = i * 4, lit = p.add ? 1 : day; pA[o] = p.x; pA[o + 1] = p.y; pA[o + 2] = p.z; sA[i] = lerp(p.s1, p.s0, u) * 2; cA[b] = p.r * lit; cA[b + 1] = p.gr * lit; cA[b + 2] = p.b * lit; const al = p.a * Math.min(1, u * 2.2); cA[b + 3] = p.add ? -al : Math.min(.98, al);
  }
  for (const k of ['position', 'pc', 'ps']) pts.geometry.attributes[k].needsUpdate = true;
  let n = 0; for (const p of G.projs) { if (n >= 500 || !p.tr) continue; const o = n * 6, len = p.w.indirect || p.w.trail ? .02 : Math.min(.022, p.t); tA[o] = p.x; tA[o + 1] = p.y; tA[o + 2] = p.z; tA[o + 3] = p.x - p.vx * len; tA[o + 4] = p.y - p.vy * len; tA[o + 5] = p.z - p.vz * len; const c = p.side ? [.5, 1.7, .5] : [2, .75, .25]; tC.set([...c, c[0] * .1, c[1] * .1, c[2] * .1], o); n++; }
  trace.geometry.setDrawRange(0, n * 2); trace.geometry.attributes.position.needsUpdate = trace.geometry.attributes.color.needsUpdate = true;
  for (const l of lights) l.intensity *= Math.exp(-rdt * 9);
  let ch = 0; for (let i = 0; i < 420; i++) { const d = dl[i]; if (!d || d.rest) { if (d && (d.l -= dt) < 0) { debris.setMatrixAt(i, _m.makeScale(0, 0, 0)); dl[i] = null; ch = 1; } continue; } d.vy -= 9.8 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; d.a += d.w * dt; const g = height(d.x, d.z) + d.s * .3; if (d.y < g) { d.y = g; d.vy *= -.25; d.vx *= .5; d.vz *= .5; d.w *= .5; if (Math.abs(d.vy) < .6) d.rest = 1; } _e.set(d.a, d.b, d.a * .6); debris.setMatrixAt(i, _m.compose(_v.set(d.x, d.y, d.z), _q.setFromEuler(_e), _s.setScalar(d.s))); ch = 1; }
  if (ch) debris.instanceMatrix.needsUpdate = true;
}

// ---------- sound: everything is synthesized, nothing is downloaded ----------
let ac, master, nbuf, rainN, windN, engine; let voices = 0;
export const Sound = {
  mix: { guns: 1, blast: 1, amb: 1 },
  start() {
    if (ac) { ac.resume?.(); return; } const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ac = new AC(); master = ac.createGain(); master.gain.value = G.opts.volume; const c = ac.createDynamicsCompressor(); master.connect(c); c.connect(ac.destination);
    nbuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = nbuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const loop = (f, q, t) => { const s = ac.createBufferSource(); s.buffer = nbuf; s.loop = true; const b = ac.createBiquadFilter(); b.type = t; b.frequency.value = f; b.Q.value = q; const g = ac.createGain(); g.gain.value = 0; s.connect(b).connect(g).connect(master); s.start(); return { g, b }; };
    rainN = loop(2600, .4, 'bandpass'); windN = loop(260, .8, 'lowpass');
    const o = ac.createOscillator(); o.type = 'sawtooth'; const b = ac.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = 500; const g = ac.createGain(); g.gain.value = 0; o.connect(b).connect(g).connect(master); o.start(); engine = { o, g, b }; G.audio = Sound;
  },
  volume(v) { if (master) master.gain.value = v; },
  sleep(on) { if (ac) try { on ? ac.suspend() : ac.resume(); } catch { } },
  burst(dist, o) {
    if (!ac || voices > (G.voiceCap || 26) || ac.state !== 'running') return; const sl = Math.max(.12, G.speed || 1), t = ac.currentTime + Math.min(3.5, dist / 343 / Math.max(.3, sl)), s = ac.createBufferSource(); s.buffer = nbuf; s.playbackRate.value = (o.rate || 1) * Math.max(.35, Math.min(1, sl)); const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(clamp(o.f / (1 + dist / 130) * (G.inside ? .4 : 1), 70, 14000), t); f.frequency.exponentialRampToValueAtTime(60, t + o.d); const g = ac.createGain(), v = o.v / (1 + dist / (o.r || 55)); if (v < .004) return;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .004); g.gain.exponentialRampToValueAtTime(.0004, t + o.d); s.connect(f).connect(g); g.connect(master); voices++; s.onended = () => voices--; s.start(t, Math.random()); s.stop(t + o.d + .05); if (G.inside && G.room > 1) { const e = ac.createDelay(.3), h = ac.createGain(); e.delayTime.value = clamp(G.room * 2 / 343, .008, .28); h.gain.value = clamp(.55 - G.room * .012, .15, .5); g.connect(e).connect(h).connect(master); }
    if (o.th) { const b = ac.createOscillator(), bg = ac.createGain(); b.frequency.setValueAtTime(o.th, t); b.frequency.exponentialRampToValueAtTime(24, t + o.d * .7); bg.gain.setValueAtTime(v * 1.1, t); bg.gain.exponentialRampToValueAtTime(.0004, t + o.d * .8); b.connect(bg).connect(master); b.start(t); b.stop(t + o.d); }
  },
  dist(x, y, z) { const c = G.camera.position; return hyp(c.x - x, c.y - y, c.z - z); },
  shot(k, x, y, z) { const p = { rifle: [5200, .16, .3], mg: [4200, .15, .34], hmg: [3000, .22, .5, 110], cannon: [2400, .3, .6, 95], tank: [1500, 1, 1.1, 75], rocket: [1900, .9, .5], mortar: [800, .4, .6, 120], howitzer: [1000, 1.4, 1.2, 60], rail: [7000, .5, .9, 180] }[k]; if (p) Sound.burst(Sound.dist(x, y, z), { f: p[0], d: p[1] * (G.inside ? 1.5 : 1), v: p[2] * Sound.mix.guns, th: p[3] }); },
  boom(x, y, z, kg, th) { const r = Math.cbrt(kg); Sound.burst(Sound.dist(x, y, z), { f: th ? 420 : 1500 / Math.sqrt(r), d: .7 + r * .4, v: Math.min(1.5, .5 + r * .22) * Sound.mix.blast, th: 80 / Math.sqrt(r), r: 60 + r * 45 }); },
  hit(k, x, y, z) { const m = { steel: [6500, .12, .28, 1500], composite: [5000, .1, .25, 900], concrete: [3400, .1, .24], brick: [2600, .1, .22], timber: [1500, .09, .25, 260], sandbag: [500, .12, .3], earth: [420, .12, .28], mesh: [7000, .08, .12, 2200], fabric: [700, .06, .1] }[k]; if (m && Math.random() < .5) Sound.burst(Sound.dist(x, y, z), { f: m[0], d: m[1], v: m[2], th: m[3], r: 22 }); },
  siren(x, y, z) { if (!ac || ac.state !== 'running') return; const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime, v = .14 / (1 + Sound.dist(x, y, z) / 90); o.type = 'sawtooth'; for (let i = 0; i < 3; i++) { o.frequency.setValueAtTime(330, t + i * 1.4); o.frequency.linearRampToValueAtTime(620, t + i * 1.4 + .9); } g.gain.value = v; o.connect(g).connect(master); o.start(); o.stop(t + 4.2); },
  squelch() { Sound.burst(1, { f: 5200, d: .09, v: .09 }); },
  crack(m) { Sound.burst(m, { f: 12000, d: .05, v: .5 * Sound.mix.guns, r: 9 }); },
  click(f = 700) { if (!ac || ac.state !== 'running') return; const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime; o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(.09, t); g.gain.exponentialRampToValueAtTime(.0005, t + .07); o.connect(g).connect(master); o.start(); o.stop(t + .08); },
  update() { if (!ac) return; const t = ac.currentTime; rainN.g.gain.setTargetAtTime(wx.rain * .11 * Sound.mix.amb * (G.inside ? .4 : 1), t, .5); windN.g.gain.setTargetAtTime(clamp(wx.wind / 60, .012, .3) * Sound.mix.amb, t, .5); const u = G.possess; if (u?.kind === 'inf' && !u.post && G.speed && hyp(u.vx, u.vz) > .8 && t > (Sound.st || 0)) { Sound.st = t + 1.1 / Math.max(1.6, hyp(u.vx, u.vz)); const hard = G.inside || u.y > height(u.x, u.z) + .3; Sound.burst(1, { f: hard ? 2600 : 800, d: .07, v: .07 * Sound.mix.amb }); } let f = 60, v = 0; if (u) { const sp = hyp(u.vx || 0, u.vz || 0); if (u.t.drone) { f = 190 + sp * 7; v = .045; } else if (u.t.kind === 'veh') { f = 38 + sp * 5; v = .1; } else if (u.t.kind === 'air') { f = 24 + Math.sin(t * 60) * 5; v = .16; } } engine.o.frequency.setTargetAtTime(f, t, .1); engine.g.gain.setTargetAtTime(G.speed ? v : 0, t, .1); },
};
