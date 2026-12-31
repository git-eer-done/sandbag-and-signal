// Camera, mouse and keyboard, touch gestures, placement and direct control of units.
import * as T from '../vendor/three.module.min.js';
import { G, clamp, lerp, hyp, TAU, turnTo, angDiff, rnd } from './util.js';
import { PIECE, MAT, UNIT, WPN } from './data.js';
import { W, height, rayTerrain, sculpt, line, BASE, depthAt } from './world.js';
import { B, pieces, place, remove, rayPieces, groundY, local, toWorld, act, spec, undo, redo, retrofit, stamp, encode, near, blockAt, floorAt, solve, retint } from './build.js';
import { units, order, fireAt, strike, muzzle, jammed, kill, mission } from './units.js';
import { afford, pay, buyUnit, callFire, callStrike, EVENTS, start } from './game.js';
import { pieceGeo } from './models.js';
import { shoot, lob } from './ballistics.js';
import { contact, sighting } from './sensors.js';
import { fx } from './fx.js';

export const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
export const iphone = /iPhone|iPod/.test(navigator.userAgent);
export const touch = ios || /[?&]touch/.test(location.search) || matchMedia('(pointer: coarse)').matches;
export const cam = { x: 0, z: 150, dist: 95, yaw: .5, pitch: .72, tx: 0, tz: 150, td: 95, free: null };
export const keys = new Set(); export const stick = { x: 0, y: 0, lx: 0, ly: 0, fire: false, up: 0 };
let camera, canvas, ghost, ghostKey = '', ghostMat, badMat, band; const V = new T.Vector3(), ray = new T.Raycaster(), ndc = new T.Vector2();
export const hooks = { ui() { }, toast() { } };

export function initControl(c, cv) {
  camera = c; canvas = cv; ghostMat = new T.MeshBasicMaterial({ color: 0xbfe6c8, transparent: true, opacity: .55, depthWrite: false }); badMat = new T.MeshBasicMaterial({ color: 0xff6a4a, transparent: true, opacity: .5, depthWrite: false }); ghost = new T.Group(); G.scene.add(ghost);
  band = document.getElementById('band'); bindMouse(); bindTouch(); bindKeys();
}
export const focusOn = G.focusOn = (x, z, d) => { cam.tx = clamp(x, -235, 235); cam.tz = clamp(z, -235, 235); if (d) cam.td = d; };
export function pickAt(sx, sy) {
  const r = canvas.getBoundingClientRect(); ndc.set((sx - r.left) / r.width * 2 - 1, -((sy - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, camera); const o = ray.ray.origin, d = ray.ray.direction, tt = rayTerrain(o.x, o.y, o.z, d.x, d.y, d.z, 700), h = rayPieces(o.x, o.y, o.z, d.x, d.y, d.z, Math.min(700, tt)); let t = tt; const w = W.hasWater && d.y < 0 ? (W.water - o.y) / d.y : Infinity; if (!h && w > 0 && w < t) t = w; if (h) t = h.t; if (t === Infinity) return null;
  return { x: o.x + d.x * t, y: o.y + d.y * t, z: o.z + d.z * t, piece: h?.p || null, n: h?.n || [0, 1, 0], t };
}
const project = (x, y, z) => { V.set(x, y, z).project(camera); if (V.z > 1) return null; const r = canvas.getBoundingClientRect(); return [(V.x + 1) / 2 * r.width + r.left, (1 - V.y) / 2 * r.height + r.top]; };
export function unitAt(sx, sy, m = touch ? 34 : 22) { let b = null, bd = m; for (const u of units) { if (u.dead || !sighting(u)) continue; const p = project(u.x, u.y + 1.2, u.z); if (!p) continue; const d = hyp(p[0] - sx, p[1] - sy) - (u.t.dim ? 260 / Math.max(20, hyp(camera.position.x - u.x, camera.position.z - u.z)) * u.t.dim[2] / 4 : 0); if (d < bd) { bd = d; b = u; } } return b; }

// ---------- placement ----------
export function setTool(t) { G.tool = t; ghostKey = ''; ghost.clear(); if (t?.k === 'place') { t.r ??= G.lastR || 0; t.run ||= 1; t.sym ||= G.sym || 1; const c = pickAt(innerWidth / 2, innerHeight / 2); if (c && touch) moveGhost(c); } hooks.ui('tool'); }
G.cancelTool = () => setTool(null);
export function moveGhost(h) {
  const t = G.tool; if (!t || !h) return; t.at = h; if (t.k !== 'place') return; const d = PIECE[t.t]; let x = h.x, z = h.z, y; const top = h.piece && h.n[1] > .5; let ref = h.piece;
  if (!ref && d.cat !== 'Sensors' && G.snap !== 'off') { let bd = 5; near(x, z, 4, p => { const q = hyp(Math.max(0, Math.abs(local(p, x, z)[0]) - p.def.size[0] / 2), Math.max(0, Math.abs(local(p, x, z)[1]) - p.def.size[2] / 2)); if (q < bd && q < 2.4 && p.side === (t.side || 0) && p.def.cat === d.cat) { bd = q; ref = p; } }); }
  if (ref && G.snap !== 'off') { const [lx, lz] = local(ref, x, z), a = t.r - ref.r, ca = Math.abs(Math.cos(a)), sa = Math.abs(Math.sin(a)), w = d.size[0] * ca + d.size[2] * sa, dd = d.size[0] * sa + d.size[2] * ca, S = ref.def.size, near1 = (v, H, h2) => { let b = v, e = 1.3; for (const c of [0, H / 2 + h2 / 2, -H / 2 - h2 / 2, H / 2 - h2 / 2, h2 / 2 - H / 2, H / 2, -H / 2]) if (Math.abs(c - v) < e) { e = Math.abs(c - v); b = c; } return b; }; [x, z] = toWorld(ref, near1(lx, S[0], w), near1(lz, S[2], dd)); if (top) y = ref.top; else if (ref.def.cat === 'Structure' && d.cat === 'Structure' && Math.abs(ref.y - groundY(d, x, z, t.r)) < 1.2) y = ref.y; else if (ref.def.cat === 'Structure' && h.piece) y = ref.y; }
  else { if (top) y = h.y; if (G.snap === 'grid') { x = Math.round(x); z = Math.round(z); } } t.g = { x, y, z };
}
export function ghostSpecs() {
  const t = G.tool; if (!t?.g) return []; const d = PIECE[t.t], out = [], w = d.size[0], c = Math.cos(t.r), s = Math.sin(t.r), o = G.base(t.side || 0); for (let i = 0; i < t.run; i++) { const k = t.fwd ? i : i - (t.run - 1) / 2, x = t.g.x + k * w * c, z = t.g.z - k * w * s; for (let j = 0; j < t.sym; j++) { const a = j / t.sym * TAU, ca = Math.cos(a), sa = Math.sin(a), dx = x - o.x, dz = z - o.z; out.push({ t: t.t, x: o.x + dx * ca + dz * sa, z: o.z - dx * sa + dz * ca, r: t.r + a, y: t.g.y, side: t.side || 0, mat: t.mat }); } } return out;
}
export function commitPlace() {
  const t = G.tool; if (!t) return; if (t.k !== 'place') return useTool(t.at); const l = ghostSpecs(), add = [], ter = new Map(); let miss = 0; const inst = G.opts.free && G.instant !== false; G.lastR = t.r;
  for (const s of l) { const d = PIECE[s.t], cost = s.mat ? { ...d.cost } : d.cost; if (!afford(cost)) { miss++; continue; } let block = null; const y = s.y ?? groundY(d, s.x, s.z, s.r); near(s.x, s.z, .4, p => { if (p.t === s.t && hyp(p.x - s.x, p.z - s.z) < .3 && Math.abs(p.y - (y - (d.bury || 0))) < .3) block = p; }); if (block) continue; const p = place({ ...s, built: inst ? 1 : .02, rec: ter }); if (p) { pay(cost); add.push(spec(p)); } }
  if (add.length) { add.forEach(a => { a.built = 1; }); act({ add, ter: ter.size ? ter : null }); G.audio?.click(280); G.audio?.hit?.(PIECE[t.t].mat, camera.position.x, camera.position.y - 12, camera.position.z); } if (miss) hooks.toast(`Not enough material for ${miss} piece${miss > 1 ? 's' : ''}. ${PIECE[t.t].name} needs ${costText(PIECE[t.t].cost)}`); hooks.ui('stock');
}
export const costText = c => ['concrete', 'steel', 'timber', 'req'].filter(k => c[k] >= .05).map(k => `${c[k] < 10 ? +c[k].toFixed(1) : Math.round(c[k])}${k === 'req' ? ' req' : ' t ' + k}`).join(', ') || 'only labour';
export function drawGhost() {
  const t = G.tool; if (t?.k !== 'place' || !t.g) { if (ghost.children.length) ghost.clear(); ghostKey = ''; return; } const l = ghostSpecs(), key = t.t + l.length; if (key !== ghostKey) { ghost.clear(); ghostKey = key; const g = pieceGeo(PIECE[t.t], t.mat || PIECE[t.t].mat).geo; for (const _ of l) ghost.add(new T.Mesh(g, ghostMat)); }
  const ok = afford(Object.fromEntries(Object.entries(PIECE[t.t].cost).map(([k, v]) => [k, v * l.length]))); l.forEach((s, i) => { const m = ghost.children[i], d = PIECE[s.t]; m.position.set(s.x, (s.y ?? groundY(d, s.x, s.z, s.r) - (d.bury || 0)) + .03, s.z); m.rotation.y = s.r; m.material = ok ? ghostMat : badMat; });
}
let stroke = null, strokeT = 0;
function useTool(h, drag) {
  const t = G.tool; if (!t || !h) return; const k = t.k;
  if (k === 'sculpt') { if (!stroke) { stroke = new Map(); t.ref = h.y; } sculpt(t.mode, h.x, h.z, t.size || 8, .32 * (t.power || 1), stroke, t.ref); return; }
  if (drag) return;
  if (k === 'line') { if (!t.a) { t.a = { x: h.x, z: h.z }; hooks.toast('Now choose the far end'); } else { const L = hyp(h.x - t.a.x, h.z - t.a.z), c = { req: G.opts.free ? 0 : Math.ceil(L / 12) }; if (!afford(c)) return hooks.toast(`Digging that far needs ${c.req} requisition`); pay(c); const rec = new Map(); line(t.mode, t.a.x, t.a.z, h.x, h.z, rec); act({ ter: rec }); t.a = t.mode === 'trench' ? { x: h.x, z: h.z } : null; } hooks.ui('tool'); }
  else if (k === 'spawn') { if (depthAt(h.x, h.z) > 1.3 && UNIT[t.t].kind !== 'air') return hooks.toast('Too deep there'); const b = BASE[0]; if (!G.opts.free && hyp(h.x - b.x, h.z - b.z) > 75) return hooks.toast('Reinforcements arrive inside your base: choose a point within 75 m of it'); const u = buyUnit(t.t, h.x, h.z, t.side || 0); if (u && t.side && t.go) { const c = G.base(0); order(u, { k: 'attack', x: c.x, z: c.z, obj: c.isPiece ? c : null, now: 1 }); } G.audio?.click(520); }
  else if (k === 'fire') { callFire(h.x, h.z, t.kind); } else if (k === 'strike') { callStrike(t.kind, h.x, h.z); if (t.kind !== 'cas') setTool(null); } else if (k === 'event') { EVENTS[t.kind].run(h.x, h.z); }
  else if (k === 'trp') { G.zones.trp.push({ x: h.x, z: h.z, n: G.zones.trp.length + 1 }); hooks.toast(`Registered target ${G.zones.trp.length} saved`); } else if (k === 'nfa') { G.zones.nfa.push({ x: h.x, z: h.z, r: 25 }); hooks.toast('No-fire area set, 25 m radius'); }
  else if (k === 'erase') { if (h.piece && (h.piece.side === 0 || G.opts.free)) { act({ del: [spec(h.piece)] }); if (!G.opts.free) pay(h.piece.def.cost, 0, -.5); remove(h.piece); G.audio?.click(200); } }
  else if (k === 'paint') { if (h.piece && (h.piece.side === 0 || G.opts.free)) { const p = h.piece, list = t.all ? connected(p) : [p], c = {}; for (const q of list) { const m = PIECE[q.t].vol * MAT[t.mat].dens / 1000, z = MAT[t.mat].cost; c[z] = (c[z] || 0) + m; } if (!afford(c)) return hooks.toast('Not enough material for that'); pay(c); const del = list.map(spec), add = list.map(q => spec(retrofit(q, t.mat))); act({ del, add }); } }
  else if (k === 'stamp') { const rec = new Map(), cost = {}; for (const q of t.list) for (const [a, v] of Object.entries(PIECE[q.t].cost)) cost[a] = (cost[a] || 0) + v; if (!afford(cost)) return hooks.toast(`That layout needs ${costText(cost)}`); pay(cost); const l = stamp(t.list, h.x, h.z, t.r || 0, { side: t.side || 0, flat: t.flat, rec, built: G.opts.free && G.instant !== false ? 1 : .02 }); act({ add: l.map(p => ({ ...spec(p), built: 1 })), ter: rec.size ? rec : null }); setTool(null); }
  else if (k === 'lab') { const c = camera.position, dx = h.x - c.x, dy = h.y - c.y, dz = h.z - c.z, L = hyp(dx, dy, dz); shoot({ ...t.w }, c.x, c.y - .5, c.z, dx / L, dy / L, dz / L, { tr: 1, side: 0 }); G.audio?.shot('tank', c.x, c.y, c.z); }
}
function connected(p) { const s = new Set([p]), q = [p]; while (q.length && s.size < 400) { const a = q.pop(); near(a.x, a.z, a.rad + .3, b => { if (!s.has(b) && b.side === a.side && b.def.cat === p.def.cat && b.y < a.top + .4 && b.top > a.y - .4) { s.add(b); q.push(b); } }); } return [...s]; }
const endStroke = () => { if (stroke) { act({ ter: stroke }); stroke = null; } };

// ---------- select and command ----------
G.select = p => { const o = G.sel; G.sel = p; if (o?.isPiece && !o.gone) retint(); if (p) retint(); hooks.ui('sel'); };
export function tap(sx, sy, add) {
  const h = pickAt(sx, sy); if (G.tool) { if (G.tool.k === 'place') { moveGhost(h); if (!touch) commitPlace(); } else { G.tool.at = h; useTool(h); endStroke(); } hooks.ui('tool'); return; }
  const u = unitAt(sx, sy); if (u && u.side === 0 && u.kind !== 'emp') { if (!add) G.selection.clear(); G.selection.has(u) ? G.selection.delete(u) : G.selection.add(u); G.select(null); G.audio?.click(640); hooks.ui('sel'); return; }
  if (touch && G.selection.size && h) { command(h, u); return; } if (u && (u.side || u.kind === 'emp')) { G.selection.clear(); G.select(u.piece && u.side === 0 ? u.piece : u); return; } if (!add) G.selection.clear(); G.select(h?.piece || null);
}
export function command(h, u, k) {
  if (G.atk) { k = 'attack'; G.atk = false; hooks.ui('sel'); }
  const l = [...G.selection].filter(q => !q.dead); if (!l.length || !h) return; const hostile = u && u.side !== 0, pe = !u && h.piece && h.piece.side === 1, n = l.length, w = Math.ceil(Math.sqrt(n)); mark(h.x, h.z, hostile || pe || k === 'attack' ? 0xff5b2e : 0xd8f0c0);
  l.forEach((q, i) => { const s = q.kind === 'veh' ? 9 : 7, x = h.x + (i % w - (w - 1) / 2) * s, z = h.z + ((i / w | 0) - (w - 1) / 2) * s; if (hostile || pe) { const t = u || h.piece; q.tgt = t; order(q, { k: 'attack', x: t.x, z: t.z, u: q.w.length || q.t.strike ? t : null, obj: pe ? t : null }); } else { const top = h.piece && h.n[1] > .5 && q.kind === 'inf' && h.piece.top > height(h.x, h.z) + 1.2; order(q, { k: k || 'move', x: top ? h.x : x, z: top ? h.z : z, y: top ? h.y : undefined }); } }); G.audio?.click(hostile ? 380 : 480);
}
let marks = []; export function mark(x, z, c) { const m = new T.Mesh(new T.RingGeometry(1.5, 2, 28).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: c, transparent: true, depthTest: false })); m.position.set(x, height(x, z) + .4, z); m.renderOrder = 9; G.scene.add(m); marks.push({ m, t: 1 }); }

// ---------- mouse ----------
let M = null;
function bindMouse() {
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  canvas.addEventListener('pointerdown', e => { if (e.pointerType === 'touch') return; G.wake?.(); document.activeElement?.blur?.(); if (G.possess) { if (document.pointerLockElement !== canvas) try { canvas.requestPointerLock()?.catch?.(() => { }); } catch { } if (e.button === 0) stick.fire = true; if (e.button === 2) stick.zoom = !stick.zoom; return; } M = { b: e.button, x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, mv: 0 }; try { canvas.setPointerCapture(e.pointerId); } catch { } if (e.button === 0 && G.tool?.k === 'place') { const h = pickAt(e.clientX, e.clientY); moveGhost(h); M.g0 = G.tool.g && { ...G.tool.g }; M.r0 = G.tool.r; } });
  addEventListener('pointermove', e => {
    if (e.pointerType === 'touch') return; if (G.possess) { if (document.pointerLockElement === canvas || M || stick.fire) { stick.lx += e.movementX * .0022; stick.ly += e.movementY * .0022; } return; } const t = G.tool; G.mx = e.clientX; G.my = e.clientY; if (!M) { if (t && e.target === canvas) { moveGhost(pickAt(e.clientX, e.clientY)); } return; } const dx = e.clientX - M.lx, dy = e.clientY - M.ly; M.lx = e.clientX; M.ly = e.clientY; M.mv += Math.abs(dx) + Math.abs(dy);
    if (M.b === 2 || M.b === 1) { cam.yaw -= dx * .005; cam.pitch = clamp(cam.pitch + dy * .004, .06, 1.52); return; }
    if (t?.k === 'sculpt') { t.at = pickAt(e.clientX, e.clientY); return; }
    if (t?.k === 'place' && M.g0) { const h = pickAt(e.clientX, e.clientY), d = PIECE[t.t]; if (h) { const L = hyp(h.x - M.g0.x, h.z - M.g0.z); if (L > d.size[0] * .7) { t.g = { ...M.g0 }; t.r = Math.round(Math.atan2(-(h.z - M.g0.z), h.x - M.g0.x) / (Math.PI / 12)) * Math.PI / 12; t.run = clamp(Math.round(L / d.size[0]) + 1, 1, 40); t.fwd = 1; hooks.ui('tool'); } else { t.run = 1; t.r = M.r0; } } return; }
    if (!t && M.mv > 6) { band.hidden = false; band.style.cssText = `left:${Math.min(M.x, e.clientX)}px;top:${Math.min(M.y, e.clientY)}px;width:${Math.abs(e.clientX - M.x)}px;height:${Math.abs(e.clientY - M.y)}px`; }
  });
  addEventListener('pointerup', e => {
    if (e.pointerType === 'touch') return; stick.fire = false; const m = M; M = null; if (!m || G.possess) return; if (m.b === 2 && m.mv < 6) { if (G.tool) { setTool(null); return; } command(pickAt(e.clientX, e.clientY), unitAt(e.clientX, e.clientY), keys.has('KeyF') || e.shiftKey ? 'attack' : undefined); return; } if (m.b) return;
    if (G.tool?.k === 'place') { commitPlace(); G.tool.run = 1; G.tool.fwd = 0; hooks.ui('tool'); return; } if (G.tool?.k === 'sculpt') { endStroke(); return; }
    if (!band.hidden) { band.hidden = true; if (!e.shiftKey) G.selection.clear(); const x0 = Math.min(m.x, e.clientX), x1 = Math.max(m.x, e.clientX), y0 = Math.min(m.y, e.clientY), y1 = Math.max(m.y, e.clientY); for (const u of units) if (!u.dead && u.side === 0 && u.kind !== 'emp') { const p = project(u.x, u.y + 1, u.z); if (p && p[0] > x0 && p[0] < x1 && p[1] > y0 && p[1] < y1) G.selection.add(u); } G.select(null); return; } if (m.mv < 7) tap(e.clientX, e.clientY, e.shiftKey);
  });
  canvas.addEventListener('wheel', e => { e.preventDefault(); if (G.possess) { stick.zoom = e.deltaY < 0; return; } if (G.tool?.r !== undefined && e.altKey) { G.tool.r += Math.sign(e.deltaY) * Math.PI / 12; return; } cam.td = clamp(cam.td * Math.exp(clamp(e.deltaY, -120, 120) * .0016), 8, 420); }, { passive: false });
}
// ---------- touch: one finger pans or draws, two fingers pan, zoom and turn ----------
const F = new Map(); let G2 = null;
function bindTouch() {
  canvas.addEventListener('pointerdown', e => { if (e.pointerType !== 'touch') return; e.preventDefault(); G.wake?.(); F.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now(), mv: 0 }); try { canvas.setPointerCapture(e.pointerId); } catch { } G2 = null; if (F.size > 1) { endStroke(); for (const f of F.values()) f.multi = 1; } if (G.possess) return; const f = F.get(e.pointerId); if (F.size === 1 && !G.tool) f.hold = setTimeout(() => { if (F.size === 1 && f.mv < 9) { const u = unitAt(f.x, f.y); f.held = 1; if (u && u.side === 0) { for (const q of units) if (!q.dead && q.side === 0 && q.type === u.type && hyp(q.x - u.x, q.z - u.z) < 70) G.selection.add(q); G.select(null); } else if (G.selection.size) command(pickAt(f.x, f.y), u, 'attack'); navigator.vibrate?.(12); } }, 420); });
  canvas.addEventListener('pointermove', e => {
    const f = F.get(e.pointerId); if (!f) return; const dx = e.clientX - f.x, dy = e.clientY - f.y; f.x = e.clientX; f.y = e.clientY; f.mv += Math.abs(dx) + Math.abs(dy); if (G.possess) { stick.lx += dx * .0052; stick.ly += dy * .0052; return; }
    if (F.size === 1) { if (f.mv < 9 || f.held) return; const t = G.tool; if (t?.k === 'sculpt') { t.at = pickAt(f.x, f.y); return; } if (t?.k === 'place') { moveGhost(pickAt(f.x, f.y - 46)); return; } pan(dx, dy); return; }
    const [a, b] = [...F.values()], c = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: hyp(a.x - b.x, a.y - b.y), a: Math.atan2(b.y - a.y, b.x - a.x) }; if (G2) { cam.td = clamp(cam.td * G2.d / Math.max(20, c.d), 8, 420); cam.dist = cam.td; const da = angDiff(G2.a, c.a); if (Math.abs(da) < .5) cam.yaw += da; pan(c.x - G2.x, c.y - G2.y); } G2 = c;
  });
  const up = e => { const f = F.get(e.pointerId); if (!f) return; F.delete(e.pointerId); clearTimeout(f.hold); G2 = null; if (G.possess) return; if (G.tool?.k === 'sculpt') { if (f.mv < 9) useTool(pickAt(f.x, f.y), true); endStroke(); return; } if (e.type === 'pointerup' && f.mv < 11 && !f.held && !f.multi && performance.now() - f.t < 500) tap(f.x, f.y); };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up); for (const k of ['gesturestart', 'gesturechange']) document.addEventListener(k, e => e.preventDefault()); document.addEventListener('dblclick', e => e.preventDefault());
}
function pan(dx, dy) { const k = cam.dist / canvas.clientHeight * 1.25, c = Math.cos(cam.yaw), s = Math.sin(cam.yaw), f = dy / Math.max(.45, Math.sin(cam.pitch)); cam.tx = cam.x = clamp(cam.x - (dx * c + f * s) * k, -235, 235); cam.tz = cam.z = clamp(cam.z - (-dx * s + f * c) * k, -235, 235); }
function bindKeys() {
  addEventListener('keydown', e => { if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return; if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault(); if (!e.repeat) { keys.add(e.code); hooks.key?.(e); } }); addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => { keys.clear(); stick.fire = false; });
}

// ---------- direct control ----------
export function possess(u) { if (!u || u.dead || u.side !== 0 && !G.opts.free) return; G.release?.(); G.possess = u; G.eye = u; u.fp = u.kind !== 'air' || u.t.drone; u.wi = 0; stick.lx = u.yaw + 0; stick.ly = 0; stick.zoom = false; stick.look = { y: u.yaw + u.tur, p: 0 }; stick.lx = stick.ly = 0; u.order = { k: 'hold' }; u.path = null; u.mission = null; setTool(null); hooks.ui('possess'); if (u.kind === 'veh') G.say(0, `${u.call}: you have control`, 'info', u); }
G.release = () => { const u = G.possess; if (!u) return; G.possess = null; G.eye = null; u.fp = false; if (u.kind === 'air' && !u.dead) order(u, { k: 'move', x: u.x, z: u.z, now: 1 }); try { document.exitPointerLock?.(); } catch { } cam.tx = cam.x = u.x; cam.tz = cam.z = u.z; stick.fire = false; stick.x = stick.y = stick.up = 0; hooks.ui('possess'); };
const eye = new T.Vector3();
function drive(dt, rdt) {
  const u = G.possess, L = stick.look, zoom = stick.zoom ? .3 : 1; L.y -= stick.lx * zoom; L.p = clamp(L.p - stick.ly * zoom, u.t.drone ? -1.5 : u.kind === 'veh' ? -.25 : -1.1, u.kind === 'veh' ? .6 : 1.2); stick.lx = stick.ly = 0; const kx = (keys.has('KeyD') ? 1 : 0) - (keys.has('KeyA') ? 1 : 0) + stick.x, ky = (keys.has('KeyW') ? 1 : 0) - (keys.has('KeyS') ? 1 : 0) + stick.y, up = (keys.has('Space') ? 1 : 0) - (keys.has('KeyC') || keys.has('ControlLeft') ? 1 : 0) + stick.up, run = keys.has('ShiftLeft') || Math.abs(ky) > .92 && touch; const s = Math.sin(L.y), c = Math.cos(L.y);
  if (u.kind === 'air') { const sp = u.t.speed, fx_ = (-s * ky + c * kx) * sp, fz = (-c * ky - s * kx) * sp, k = Math.min(1, dt * 2.2), J = u.t.drone && !u.t.fibre && jammed(u); if (J) { u.link = (u.link || 0) + dt; if (u.link > 3) { kill(u, 'lost to jamming'); return; } } else u.link = 0; u.vx += (fx_ - u.vx) * k; u.vz += (fz - u.vz) * k; let vy = up * (u.t.drone ? 9 : 7); if (u.t.strike && ky > .1) vy += Math.sin(L.p) * sp * ky; u.vy = lerp(u.vy || 0, vy, k); u.x = clamp(u.x + u.vx * dt, -236, 236); u.z = clamp(u.z + u.vz * dt, -236, 236); u.y += u.vy * dt; u.yaw = L.y; const v = hyp(u.vx, u.vy, u.vz), g = Math.max(height(u.x, u.z), W.hasWater ? W.water : -99); if (v > 3) { const h = rayPieces(u.x, u.y, u.z, u.vx / v, u.vy / v, u.vz / v, v * dt + .5); if (h && u.t.drone) { u.t.strike ? strike(u, h.p) : kill(u, 'crashed'); return; } } if (u.t.strike) for (const q of units) if (q !== u && !q.dead && q.side !== u.side && hyp(q.x - u.x, q.z - u.z, (q.y + 1 - u.y)) < (q.t.dim ? 3 : 1.8)) { strike(u, q); return; } if (u.y < g + .5) { if (u.t.strike && v > 7) { strike(u, null); return; } u.y = g + .5; } }
  else if (u.kind === 'veh') { const sp = u.t.speed * Math.min(u.comp.eng, 1) * (depthAt(u.x, u.z) > .2 ? .4 : 1); u.spd = lerp(u.spd || 0, u.comp.trk > 0 ? ky * sp * (ky < 0 ? .45 : 1) : 0, Math.min(1, dt * 1.1)); u.yaw -= kx * dt * (u.t.track ? .9 : clamp(Math.abs(u.spd) / 5) * 1.1) * (u.spd < -.5 ? -1 : 1); const nx = -Math.sin(u.yaw), nz = -Math.cos(u.yaw), x = u.x + nx * u.spd * dt, z = u.z + nz * u.spd * dt, f = Math.sign(u.spd) * u.t.dim[2] / 2, b = blockAt(x + nx * f, z + nz * f, height(x, z), .8); if (b && !(b.def.role === 'gate' && b.side === u.side)) { if (b.def.thin || b.top - u.y < 1.3 && !b.def.at) { remove(b); u.spd *= .7; } else u.spd = 0; } else if (depthAt(x, z) < 1.5 && Math.abs(x) < 236 && Math.abs(z) < 236) { u.x = x; u.z = z; } u.vx = nx * u.spd; u.vz = nz * u.spd; u.tur = turnTo(u.tur, angDiff(u.yaw, L.y), dt * 1.1); u.pitch = turnTo(u.pitch, L.p, dt * .8); }
  else if (u.kind === 'inf') { const sp = u.t.speed * (run ? 1.9 : 1.25) * (1 - u.fat * .4), l = hyp(kx, ky) || 1, vx = (-s * ky + c * kx) / Math.max(1, l) * sp, vz = (-c * ky - s * kx) / Math.max(1, l) * sp, x = u.x + vx * dt, z = u.z + vz * dt, b = blockAt(x + vx * .12, z + vz * .12, floorAt(u.x, u.z, u.y), .2); if (!b || b.def.role === 'gate' && b.side === u.side || b.top - u.y < 1.2) { if (depthAt(x, z) < 1.4) { u.x = clamp(x, -236, 236); u.z = clamp(z, -236, 236); } } u.vx = vx; u.vz = vz; u.yaw = L.y; u.prone = up < 0; u.path = hyp(kx, ky) > .1 ? [] : null; }
  else { u.tur = turnTo(u.tur, angDiff(u.yaw, L.y), dt * 1.6); u.pitch = u.indirect ? 1 : L.p; }
  // Weapon under the player's hand.
  const w = u.w[u.wi]; if (stick.fire && dt > 0) { if (u.t.strike) { strike(u, null); return; } if (u.type === 'quad') { const h = aimPoint(); if (h && G.time - (u.mk || -9) > 1.5) { u.mk = G.time; let n = 0; for (const q of units) if (q.side && !q.dead && hyp(q.x - h.x, q.z - h.z) < 14) { contact(0, q, 1, 'your drone', 0); n++; } if (h.piece?.side === 1) h.piece.k0 = 1; G.lased = { x: h.x, z: h.z, t: G.time }; hooks.toast(n || h.piece?.side === 1 ? 'Target marked. Fire missions can use it' : 'Point marked for fires'); } }
    else if (w && w.next <= 0 && u.alive && w.hot < 1) { if (u.indirect) { const R = 50 + clamp((L.p + .5) / 1.4) * 420, x = u.x - s * R, z = u.z - c * R; if (!u.mission) mission(u, { x: clamp(x, -235, 235), z: clamp(z, -235, 235), kind: 'he', n: 1 }); } else { const a = aimPoint(), [mx, my, mz] = muzzle(u); if (u.kind === 'inf' || Math.abs(angDiff(u.yaw + u.tur, L.y)) < .1) { const t = w.d.guided ? lock() : null; fireAt(u, w, a.x, a.y, a.z, t); G.shake = Math.min(1.4, (G.shake || 0) + (w.d.dmg > 5 ? .8 : .07)); void mx; void my; void mz; } } } }
  if (u.indirect && u.mission && dt) { const n = u.w[0]; void n; u.tur = angDiff(u.yaw, Math.atan2(-(u.mission.x - u.x), -(u.mission.z - u.z))); }
}
export function aimPoint() { const d = V.set(0, 0, -1).applyQuaternion(camera.quaternion).clone(), o = camera.position, t0 = 1.5, tt = rayTerrain(o.x, o.y, o.z, d.x, d.y, d.z, 500), h = rayPieces(o.x + d.x * t0, o.y + d.y * t0, o.z + d.z * t0, d.x, d.y, d.z, Math.min(500, tt), p => p === G.possess?.piece); let t = h ? h.t + t0 : Math.min(500, tt), u = null; for (const q of units) { if (q.dead || q === G.possess || !q.see) continue; const ax = q.x - o.x, ay = q.y + 1 - o.y, az = q.z - o.z, k = ax * d.x + ay * d.y + az * d.z; if (k < 3 || k > t + 3) continue; if (hyp(ax - d.x * k, ay - d.y * k, az - d.z * k) < (q.t.dim ? 2.4 : 1.4) && k < t) { t = k; u = q; } } return { x: o.x + d.x * t, y: o.y + d.y * t, z: o.z + d.z * t, t, unit: u, piece: !u && h ? h.p : null }; }
const lock = () => { const d = V.set(0, 0, -1).applyQuaternion(camera.quaternion), o = camera.position; let b = null, bs = .985; for (const q of units) { if (q.dead || !q.side || !q.see || q.kind === 'inf') continue; const x = q.x - o.x, y = q.y + 1 - o.y, z = q.z - o.z, l = hyp(x, y, z), k = (x * d.x + y * d.y + z * d.z) / l; if (k > bs) { bs = k; b = q; } } return b; };
export function nextWeapon() { const u = G.possess; if (u?.w.length) { u.wi = (u.wi + 1) % u.w.length; G.audio?.click(500); } }

export function updateControl(dt, rdt) {
  for (let i = marks.length - 1; i >= 0; i--) { const m = marks[i]; m.t -= rdt * 1.6; m.m.scale.setScalar(1 + (1 - m.t) * .7); m.m.material.opacity = Math.max(0, m.t); if (m.t <= 0) { G.scene.remove(m.m); m.m.geometry.dispose(); marks.splice(i, 1); } }
  if (G.tool?.k === 'sculpt' && G.tool.at && (M?.b === 0 || F.size === 1 && [...F.values()][0].mv > 9) && (strokeT -= rdt) < 0) { strokeT = .04; useTool(G.tool.at, true); }
  if (G.possess) { drive(dt, rdt); const u = G.possess; if (u) { const L = stick.look, fp = u.fp; let x = u.x, y = u.y, z = u.z; if (u.kind === 'inf') { const l = u.members.find(m => !m.st); x = u.x; z = u.z; y = (l ? l.y : u.y) + (u.prone ? .5 : 1.62); } else if (u.kind === 'veh') { y += u.t.dim[1] + .45; } else if (u.kind === 'emp') { const p = u.piece; x = p.x + Math.sin(L.y) * .5; z = p.z + Math.cos(L.y) * .5; y = p.y + p.def.muz + .32; } else y -= u.t.drone ? .2 : 0; if (!fp) { const D = u.t.dim ? 19 : 7; x += Math.sin(L.y) * D * Math.cos(L.p); z += Math.cos(L.y) * D * Math.cos(L.p); y += 4 - Math.sin(L.p) * D; y = Math.max(y, height(x, z) + 1); } eye.set(x, y, z); camera.position.lerp(eye, fp ? 1 : Math.min(1, rdt * 9)); camera.rotation.order = 'YXZ'; camera.rotation.set(L.p, L.y, u.t.drone ? -(u.vx * Math.cos(u.yaw) - u.vz * Math.sin(u.yaw)) * .01 : 0); camera.fov = lerp(camera.fov, stick.zoom ? (u.type === 'scout' ? 9 : 17) : 64, Math.min(1, rdt * 12)); G.focus = { x: u.x, z: u.z }; G.camDist = 70; cam.x = cam.tx = u.x; cam.z = cam.tz = u.z; } }
  else {
    const sp = cam.dist * .9 * rdt * (keys.has('ShiftLeft') ? 2.2 : 1), kx = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0), ky = (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0) - (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0), c = Math.cos(cam.yaw), s = Math.sin(cam.yaw); if (kx || ky) { cam.tx = clamp(cam.tx + (kx * c + ky * s) * sp, -235, 235); cam.tz = clamp(cam.tz + (-kx * s + ky * c) * sp, -235, 235); } if (keys.has('KeyQ')) cam.yaw -= rdt * 1.4; if (keys.has('KeyE')) cam.yaw += rdt * 1.4; if (keys.has('PageUp')) cam.pitch = clamp(cam.pitch + rdt, .06, 1.52); if (keys.has('PageDown')) cam.pitch = clamp(cam.pitch - rdt, .06, 1.52);
    if (G.orbit) cam.yaw += rdt * .05; const k = Math.min(1, rdt * 10); cam.x = lerp(cam.x, cam.tx, k); cam.z = lerp(cam.z, cam.tz, k); cam.dist = lerp(cam.dist, cam.td, k); const gy = Math.max(height(cam.x, cam.z), W.hasWater ? W.water : -99), f = cam.lift || 0; cam.gy = lerp(cam.gy ?? gy, gy, k * .5); const cp = Math.cos(cam.pitch); eye.set(cam.x + Math.sin(cam.yaw) * cp * cam.dist, cam.gy + 1.5 + f + Math.sin(cam.pitch) * cam.dist, cam.z + Math.cos(cam.yaw) * cp * cam.dist); eye.y = Math.max(eye.y, height(eye.x, eye.z) + 1.2); camera.position.copy(eye); camera.rotation.order = 'YXZ'; camera.lookAt(cam.x, cam.gy + 1.5 + f, cam.z); camera.fov = lerp(camera.fov, 48, Math.min(1, rdt * 8)); G.focus = { x: cam.x, z: cam.z }; G.camDist = cam.dist;
  }
  if (G.shake > .01) { const q = G.shake * (G.possess ? .012 : .002 * cam.dist * .02); camera.rotation.x += rnd(-q, q); camera.rotation.y += rnd(-q, q); G.shake *= Math.exp(-rdt * 5); } camera.updateProjectionMatrix(); drawGhost();
}
export { undo, redo };
