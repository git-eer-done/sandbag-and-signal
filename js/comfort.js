// Controls and comfort: key changes, controllers, Pencil, bigger text and badges, patterns for color-blind players, careful buttons, and sound you can see.
import { G, clamp, hyp, TAU } from './util.js';
import { DO, RANGE, btn, chk, sel, rng, sheet, esc, mem, toast, refresh } from './ui.js';
import { hooks, cam, keys, stick, touch, ios, iphone, tap, orbit, setTool, possess, focusOn } from './control.js';
import { Sound } from './fx.js';
import { units } from './units.js';
import { H2, height } from './world.js';
import { pieces, act, spec, remove } from './build.js';
import { extra, tagOpts } from './tags.js';
import { U, LANG, applyWords, patchCanvas, words } from './measure.js';

const $ = i => document.getElementById(i), view = $('view'), ipad = ios && !iphone;
export const C = G.comfort = Object.assign({ text: 100, card: 100, mini: 200, badge: 100, rails: 'hold', cues: false, tilt: true, palm: true, fingers: true, pat: false, pad: null, keys: {}, dead: 15, inv: false }, mem.get('comfort') || {}); tagOpts.pat = C.pat; Object.assign(U, mem.get('units') || {});
const keep = () => mem.set('comfort', C);

// ---------- keys ----------
// Changing a key swaps it with whatever used it, so nothing is ever left without one.
export const KEYS = [['KeyW', 'Move forward'], ['KeyS', 'Move back'], ['KeyA', 'Move left'], ['KeyD', 'Move right'], ['KeyQ', 'Turn left, or keep the view on a target'], ['KeyE', 'Turn right, or call support'], ['KeyZ', 'Tilt up'], ['KeyX', 'Tilt down, or next weapon'], ['KeyR', 'Turn a piece, or lock a target'], ['KeyT', 'Straight down, or change camera'], ['KeyG', 'Go to base, or autopilot'], ['KeyF', 'Center on the selection, or flares'], ['KeyN', 'Free camera'], ['KeyV', 'Night and thermal sight'], ['KeyM', 'Staff map'], ['KeyH', 'Hide the interface, or go home'], ['KeyP', 'Take or leave control'], ['KeyL', 'Draw a wall'], ['KeyJ', 'Add a stop (hold)'], ['KeyC', 'Down or prone'], ['Space', 'Pause, or climb'], ['Tab', 'Next target']];
const RMAP = () => { const m = {}; for (const [def, now] of Object.entries(C.keys)) m[now] = def; return m; }; let map = RMAP(), wait = null;
export const rebind = (ks, def, code) => { const now = d => ks[d] || d, other = [...new Set([...KEYS.map(k => k[0]), ...Object.keys(ks)])].find(d => now(d) === code), old = now(def); const o = { ...ks, [def]: code }; if (other && other !== def) o[other] = old; else if (!other && !KEYS.some(k => k[0] === code)) o[code] = old; for (const k in o) if (o[k] === k) delete o[k]; return o; };
const nameOf = c => c.replace(/^Key|^Digit/, '').replace(/^Arrow/, 'Arrow ').replace('Space', 'Space bar');
for (const t of ['keydown', 'keyup']) addEventListener(t, e => {
  if (wait && t === 'keydown') { e.preventDefault(); e.stopImmediatePropagation(); const d = wait; wait = null; if (e.code !== 'Escape') { if (/^(Meta|Control|Alt|Shift|F\d|Digit)/.test(e.code)) toast('That key is already taken by the system or the speeds'); else { C.keys = rebind(C.keys, d, e.code); map = RMAP(); keep(); } } keySheet(); return; }
  if (map[e.code] && !e.ctrlKey && !e.metaKey && !/INPUT|TEXTAREA|SELECT/.test(e.target.tagName || '')) Object.defineProperty(e, 'code', { value: map[e.code] });
}, true);
const keySheet = () => sheet('Keys', `<p class="note">Press a button, then the key you want. If that key was in use, the two swap. Works with a keyboard on iPad too.</p><table class="keys">${KEYS.map(([k, n]) => `<tr><td>${n}</td><td>${btn('rekey', k, wait === k ? 'Press a key…' : esc(nameOf(C.keys[k] || k)), wait === k ? 'class="on"' : '')}</td></tr>`).join('')}</table><div class="row">${btn('keyreset', '', 'Back to the usual keys')}${btn('comfort', '', 'Done', 'class="go"')}</div>`);

// ---------- controllers ----------
const PADS = { Space: 'Climb or stand', KeyC: 'Dive or go prone', KeyX: 'Next weapon', KeyV: 'Night and thermal sight', Tab: 'Next target', KeyR: 'Lock the target', KeyQ: 'Keep the view on it', KeyT: 'Change camera', KeyG: 'Autopilot', KeyH: 'Go home', KeyF: 'Flares', KeyE: 'Call support', KeyP: 'Take or leave control', KeyM: 'Staff map', fire: 'Fire', zoom: 'Zoom', pause: 'Pause', '': 'Nothing' };
const PADDEF = ['Space', 'KeyC', 'KeyX', 'KeyV', 'Tab', 'KeyR', 'zoom', 'fire', 'KeyM', 'pause', 'KeyT', 'KeyP', 'KeyG', 'KeyH', 'KeyQ', 'KeyF'], BN = ['A / ✕', 'B / ○', 'X / □', 'Y / △', 'Left bumper', 'Right bumper', 'Left trigger', 'Right trigger', 'View', 'Menu', 'Left stick press', 'Right stick press', 'Up', 'Down', 'Left', 'Right'];
const padMap = () => C.pad || PADDEF, down = []; let padOn = 0, aimOn = 0;
const press = c => hooks.key?.({ code: c, key: '', shiftKey: false, ctrlKey: false, metaKey: false, preventDefault() { }, target: document.body });
addEventListener('gamepadconnected', e => toast(`Controller connected. ${G.title ? '' : 'Left stick moves, right stick looks'}`)); addEventListener('gamepaddisconnected', () => { toast('Controller disconnected'); if (padOn) { stick.x = stick.y = 0; stick.fire = false; } padOn = 0; });
export const curve = (v, dead = .15) => { const a = Math.abs(v); return a < dead ? 0 : Math.sign(v) * ((a - dead) / (1 - dead)) ** 1.6; };
function pads(rdt) {
  const p = [...(navigator.getGamepads?.() || [])].find(q => q?.connected); if (!p) return; const d = C.dead / 100, ax = p.axes.map(v => curve(v, d)), [lx, ly, rx, ry] = ax, used = lx || ly || rx || ry || p.buttons.some(b => b.pressed); if (used) { padOn = 1; if (P_) P_(); }
  if (!padOn || G.title) return; const drive = !!G.possess, m = padMap(), sheetOpen = !$('sheet').hidden;
  p.buttons.forEach((b, i) => { const on = b.pressed || b.value > .5, was = down[i]; down[i] = on; if (on === !!was) return; const a = m[i]; if (on) G.buzz?.('ok');
    if (sheetOpen) { if (on && i === 1) DO.unsheet?.(); return; } if (a === 'pause') { if (on) DO.speed(G.speed ? 0 : G.runSpeed || 1); return; }
    if (drive) { if (a === 'fire') stick.fire = on; else if (a === 'zoom') stick.zoom = on; else if (a) { on ? keys.add(a) : keys.delete(a); if (on) press(a); } return; }
    if (!on) return; if (i === 0) tap(innerWidth / 2, innerHeight / 2); else if (i === 1) press('Escape'); else if (i === 2) { const u = [...G.selection][0] || G.sel?.unit; if (u) possess(u); } else if (i === 3) press('KeyV'); else if (i === 12) DO.undo(); else if (i === 15) press('KeyR'); else if (i === 8) press('KeyM'); });
  if (drive) { stick.x = lx; stick.y = -ly; const k = rdt * 2.1; stick.lx += rx * k; stick.ly += ry * k * (C.inv ? -1 : 1) * .8; }
  else if (!sheetOpen) { aimOn = 1; if (lx || ly) { const s = cam.dist * .9 * rdt, c = Math.cos(cam.yaw), n = Math.sin(cam.yaw); cam.tx = clamp(cam.tx + (lx * c + ly * n) * s, 5 - H2, H2 - 5); cam.tz = clamp(cam.tz + (-lx * n + ly * c) * s, 5 - H2, H2 - 5); } if (rx || ry) orbit(-rx * rdt * 380, ry * rdt * 260); const z = (p.buttons[7]?.value || 0) - (p.buttons[6]?.value || 0); if (Math.abs(z) > .1) cam.td = clamp(cam.td * Math.exp(-z * rdt * 1.5), 6, 420); }
}
let P_ = null; if (G.power) P_ = () => dispatchEvent(new Event('pointerdown'));
const padSheet = () => sheet('Controller', `<p class="note">${[...(navigator.getGamepads?.() || [])].some(q => q) ? 'A controller is connected.' : 'No controller seen yet. Pair it with this device, then press any button on it.'} Left stick moves, right stick looks. In the overhead view: triggers zoom, A chooses what is in the middle, X takes control of the selected unit. These buttons work while you fly or drive:</p>${BN.map((n, i) => sel('pb' + i, n, Object.entries(PADS), padMap()[i])).join('')}${rng('pdead', 'Ignore small stick movements', C.dead, 5, 40, 5, '%')}${chk('inv', 'Push up to look down', C.inv, 'cmf')}<div class="row">${btn('padreset', '', 'Back to the usual buttons')}${btn('comfort', '', 'Done', 'class="go"')}</div>`);

// ---------- Apple Pencil and fingers ----------
// While the Pencil is in use, a resting hand does nothing. Tilting it over a piece turns the piece.
let penT = -1e9; const T = new Map(); let multi = null;
addEventListener('pointerdown', e => { if (e.pointerType === 'pen') penT = performance.now() + 4000; }, true); addEventListener('pointermove', e => {
  if (e.pointerType !== 'pen') return; penT = performance.now() + 700; if (!C.tilt || e.buttons || G.tool?.r === undefined) return; let az = e.azimuthAngle, al = e.altitudeAngle; if (al === undefined && (e.tiltX || e.tiltY)) { az = Math.atan2(Math.tan(e.tiltY * Math.PI / 180), Math.tan(e.tiltX * Math.PI / 180)); al = Math.PI / 2 - hyp(e.tiltX, e.tiltY) * Math.PI / 180; } if (al !== undefined && al < .72) { const s = Math.PI / 12; G.tool.r = Math.round((-az + cam.yaw) / s) * s; }
}, true); addEventListener('pointerup', e => { if (e.pointerType === 'pen') penT = performance.now() + 700; }, true);
export const palm = (now, penUntil, w = 0, h = 0) => now < penUntil || Math.max(w, h) > 90;
for (const k of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel']) view.addEventListener(k, e => {
  if (e.pointerType !== 'touch') return; if (C.palm && k === 'pointerdown' && palm(performance.now(), penT, e.width, e.height)) { T.set(e.pointerId, null); } if (T.get(e.pointerId) === null) { e.stopImmediatePropagation(); if (k === 'pointerup' || k === 'pointercancel') T.delete(e.pointerId); return; }
  if (k === 'pointerdown') { T.set(e.pointerId, [e.clientX, e.clientY]); if (T.size === 1) multi = { t: performance.now(), n: 1, mv: 0 }; else if (multi) multi.n = Math.max(multi.n, T.size); }
  else if (k === 'pointermove') { const q = T.get(e.pointerId); if (q && multi) multi.mv = Math.max(multi.mv, hyp(e.clientX - q[0], e.clientY - q[1])); }
  else { T.delete(e.pointerId); if (!T.size && multi) { const m = multi; multi = null; if (C.fingers && k === 'pointerup' && !G.possess && !G.title && m.n > 1 && m.n < 4 && m.mv < 12 && performance.now() - m.t < 320) { if (m.n === 2) { DO.undo(); toast('Undone'); } else { DO.redo(); toast('Done again'); } G.buzz?.('ok'); } } }
}, true);

// ---------- the staff map: pinch, wheel and drag ----------
{ const box = $('map'), c = $('big'), P = new Map(); let z = 1, ox = 0, oy = 0, L = null, mv = 0, last = null, W0 = 0, x0 = 0, y0 = 0;
  const put = () => { const n = W0, W = innerWidth, H = innerHeight; ox = z === 1 ? 0 : clamp(ox, W - x0 - n * z - 60, 60 - x0); oy = z === 1 ? 0 : clamp(oy, H - y0 - n * z - 60, 60 - y0); c.style.transformOrigin = '0 0'; c.style.transform = z === 1 ? '' : `translate(${ox}px,${oy}px) scale(${z})`; };
  const sharp = () => { const px = Math.round(W0 * Math.min(devicePixelRatio, 2) * Math.min(z, G.lite ? 1.6 : 2.4)); if (Math.abs(c.width - px) > 40) c.width = c.height = Math.min(px, G.lite ? 1800 : 3200); };
  const zoom = (k, a, b) => { const n = clamp(z * k, 1, 6), f = n / z; ox = a - x0 - (a - x0 - ox) * f; oy = b - y0 - (b - y0 - oy) * f; z = n; put(); };
  new MutationObserver(() => { if (!box.hidden) { z = 1; ox = oy = 0; W0 = parseFloat(c.style.width); x0 = parseFloat(c.style.left); y0 = parseFloat(c.style.top); put(); P.clear(); } }).observe(box, { attributes: true, attributeFilter: ['hidden'] });
  c.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(-clamp(e.deltaY, -60, 60) * .006), e.clientX, e.clientY); clearTimeout(L); L = setTimeout(sharp, 200); }, { passive: false });
  box.addEventListener('pointerdown', e => { if (e.target !== c) return; P.set(e.pointerId, [e.clientX, e.clientY]); if (P.size === 1) { mv = 0; } last = null; }, true);
  addEventListener('pointermove', e => { const q = P.get(e.pointerId); if (!q) return; const dx = e.clientX - q[0], dy = e.clientY - q[1]; if (P.size === 1) { mv += Math.abs(dx) + Math.abs(dy); if (mv > 9 && z > 1) { ox += dx; oy += dy; put(); } } P.set(e.pointerId, [e.clientX, e.clientY]); if (P.size === 2) { mv = 99; const [a, b] = [...P.values()], d = hyp(a[0] - b[0], a[1] - b[1]), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (last) { ox += m[0] - last[1][0]; oy += m[1] - last[1][1]; zoom(d / Math.max(20, last[0]), ...m); } last = [d, m]; } });
  for (const k of ['pointerup', 'pointercancel']) addEventListener(k, e => { if (!P.delete(e.pointerId)) return; last = null; if (mv > 9) e.stopPropagation(); if (!P.size) sharp(); }, true); }

// ---------- sizes ----------
export function sizes() { const s = document.documentElement.style, w = innerWidth, cap = w < 700 ? 115 : 150; s.setProperty('--tz', Math.min(C.text, cap) / 100); s.setProperty('--cz', Math.min(C.card, cap) / 100); s.setProperty('--mini', (w < 700 || innerHeight < 521 ? 200 : Math.min(C.mini, w * .32)) + 'px'); tagOpts.size = C.badge / 100; }
sizes(); addEventListener('resize', sizes);
// iPad windows change shape while playing: what counts is the size of the window, not the device.
let rw = innerWidth; addEventListener('resize', () => { const b = document.body.classList; b.toggle('slim', innerWidth < 760); if (Math.abs(innerWidth - rw) > 80) { rw = innerWidth; if (!$('map').hidden) { DO.map(); DO.map(); } refresh(); } });

// ---------- careful with the big ones ----------
const big = p => p && (p.def.role === 'cp' || p.def.mass > 60000 || ['Buildings', 'Megastructure'].includes(p.def.cat) && p.def.mass > 25000 || p.def.posts >= 8);
// Ask before something that cannot easily be taken back. Holding fills the button; two taps or off are also possible.
// A question about one battle does not carry over to the next.
G.resets.push(() => { const e = $('rail2'); if (e) e.hidden = true; });
export function ask(title, text, word, go) {
  if (C.rails === 'off') return go(); let e = $('rail2'); if (!e) { e = document.createElement('div'); e.id = 'rail2'; document.body.append(e); } e.innerHTML = `<div role="alertdialog" aria-label="${esc(title)}"><b>${esc(title)}</b><p>${esc(text)}</p><div class="row"><button class="hb"><i></i><span>${C.rails === 'hold' ? 'Hold to ' + word : word[0].toUpperCase() + word.slice(1)}</span></button><button class="no">Cancel</button></div></div>`; e.hidden = false; const b = e.querySelector('.hb'), f = b.firstChild; let t = 0, r = 0; const end = ok => { cancelAnimationFrame(r); r = 0; if (ok) { e.hidden = true; G.buzz?.('hit'); go(); } else f.style.width = 0; }, step = n => { t ||= n; const k = (n - t) / 800; f.style.width = Math.min(1, k) * 100 + '%'; if (k >= 1) return end(1); r = requestAnimationFrame(step); };
  if (C.rails === 'hold') { const go_ = ev => { if (ev.type === 'keydown' && !['Enter', ' '].includes(ev.key) || ev.repeat || r) return; ev.preventDefault(); t = 0; r = requestAnimationFrame(step); }; b.onpointerdown = b.onkeydown = go_; for (const k of ['pointerup', 'pointerleave', 'pointercancel', 'keyup', 'blur']) b['on' + k] = () => r && end(0); } else b.onclick = () => end(1); e.querySelector('.no').onclick = () => { e.hidden = true; }; e.onkeydown = ev => { ev.stopPropagation(); if (ev.key === 'Escape') e.hidden = true; }; b.focus({ preventScroll: true });
}
G.ask = ask; const R = { he: 26, smoke: 0, illum: 0 };
export const close = (x, z, r) => units.filter(u => u.side === 0 && !u.dead && u.alive !== 0 && u.kind !== 'air' && !u.ug && hyp(u.x - x, u.z - z) < r).length;
G.guard = (t, h, go) => {
  if (t.k === 'erase' && h.piece?.side === 0 && big(h.piece)) { ask(`Demolish the ${h.piece.def.name.toLowerCase()}?`, `It weighs ${Math.round(h.piece.def.mass / 1000)} t${h.piece.def.role === 'cp' ? ', and losing the command post can lose the battle' : ' and may hold other pieces up'}.`, 'demolish', go); return true; }
  if (t.k === 'fire' || t.k === 'strike' && !['drop', 'sat', 'recon'].includes(t.kind)) { const r = t.k === 'strike' ? 38 : R[t.kind] ?? 24, n = r && close(h.x, h.z, r); if (n && !(t.safe > G.time)) { const go2 = () => { t.safe = G.time + 20; go(); }; ask('Danger close', `${n} of our units ${n > 1 ? 'are' : 'is'} within ${r} m of that point.`, 'fire anyway', go2); return true; } } return false;
};
// Empties the whole Creative map. Undo brings the buildings back; the units are gone.
DO.clearall = () => { if (!G.opts.free) return toast('Only in Creative'); const l = [...pieces.values()].filter(p => p.side !== 'n'); if (l.length) act({ del: l.map(spec) }); for (const p of l) remove(p); for (const u of units) if (!u.dead) { u.dead = true; u.diedAt = -999; if (u.m) G.scene?.remove(u.m); } G.selection.clear(); G.sel = null; refresh(); toast(`${l.length} pieces removed. Undo brings them back`); };
{ const was = G.more; G.more = k => (was?.(k) || '') + (k === 'lab' && G.opts.free && !G.title ? `<h3>Start over</h3><div class="row">${btn('clearall', '', 'Wipe the whole map')}</div>` : ''); }
for (const [k, t, d, w] of [['foeclear', 'Remove the whole enemy side?', 'Every enemy unit and building goes. This cannot be undone.', 'remove'], ['wipe', 'Clear every mark on the map?', 'Targets, lines, zones and notes go.', 'clear'], ['clearall', 'Wipe the whole map?', 'Every building and unit on both sides goes. Undo brings back the buildings, not the units.', 'wipe']]) setTimeout(() => { const f = DO[k]; if (f) DO[k] = v => ask(t, d, w, () => f(v)); }, 0);

// ---------- sound you can see ----------
const cues = []; const KIND = { gun: ['#ffd35a', 'Gunfire'], boom: ['#ff7a5c', 'Explosion'], shell: ['#ff5b2e', 'Incoming'], drone: ['#c7b7ff', 'Drone'] };
export function cue(k, x, z, v = 1) { if (!C.cues || G.title) return; const c = G.camera?.position; if (!c) return; const a = Math.atan2(x - c.x, z - c.z), q = cues.find(o => o.k === k && Math.abs(Math.atan2(Math.sin(o.a - a), Math.cos(o.a - a))) < .35); if (q) { q.a = a; q.t = 0; q.v = Math.max(q.v, v); q.x = x; q.z = z; } else { cues.push({ k, x, z, a, v, t: 0 }); if (cues.length > 10) cues.shift(); } }
{ const s0 = Sound.shot, b0 = Sound.boom; Sound.shot = (k, x, y, z) => { s0(k, x, y, z); if (C.cues) { const d = Sound.dist(x, y, z); if (d > 30 && d < 420) cue('gun', x, z, 1 - d / 480); } }; Sound.boom = (x, y, z, kg, th) => { b0(x, y, z, kg, th); if (C.cues && !th) { const d = Sound.dist(x, y, z), r = 220 + Math.cbrt(kg) * 130; if (d > 25 && d < r) cue('boom', x, z, 1 - d / r); } }; }
let ct = 0; function listen() { const b = G.focus || cam; for (const p of G.projs || []) if (p.side > 0 && p.vy < 0 && (p.lob || p.w?.indirect || p.w?.he > 2) && p.tx !== undefined && hyp(p.tx - b.x, p.tz - b.z) < 120) cue('shell', p.tx, p.tz, 1); else if (p.side > 0 && p.vy < -20 && p.w?.he > 1 && hyp(p.x - b.x, p.z - b.z) < 160) cue('shell', p.x, p.z, 1); const ears = units.filter(u => u.side === 0 && !u.dead && u.kind !== 'air'); for (const u of units) if (u.side > 0 && !u.dead && u.t.drone && ears.some(e => hyp(e.x - u.x, e.z - u.z) < 90)) cue('drone', u.x, u.z, .8); }
function drawCues(x, o) {
  if (C.cues && (ct -= o.rdt) < 0) { ct = .4; if (G.speed) listen(); } if (aimOn && padOn && !G.possess && $('sheet').hidden) { x.strokeStyle = '#fff8e6'; x.lineWidth = 2; x.beginPath(); x.arc(o.w / 2, o.h / 2, 9, 0, TAU); x.moveTo(o.w / 2 - 15, o.h / 2); x.lineTo(o.w / 2 + 15, o.h / 2); x.stroke(); }
  const e = G.camera.matrixWorldInverse.elements, mx = o.w / 2, my = o.h / 2, rx = mx - (o.w < 700 ? 40 : 250), ry = my - 110; for (let i = cues.length - 1; i >= 0; i--) { const q = cues[i]; q.t += o.rdt; if (q.t > 1.8) { cues.splice(i, 1); continue; } const c = G.camera.position, dx = q.x - c.x, dz = q.z - c.z, f = -(e[2] * dx + e[10] * dz), r = e[0] * dx + e[8] * dz, a = Math.atan2(r, f), X = mx + Math.sin(a) * rx, Y = my - Math.cos(a) * ry, [col, n] = KIND[q.k]; x.save(); x.globalAlpha = clamp(1.8 - q.t) * (.55 + .45 * q.v); x.translate(X, Y); x.save(); x.rotate(a); x.fillStyle = col; x.strokeStyle = '#14160f'; x.lineWidth = 2; const s = 9 + 9 * q.v; x.beginPath();
    // Each sound has its own shape: darts for guns, a burst for explosions, a falling arrow for shells, a cross for drones.
    if (q.k === 'gun') { x.moveTo(0, -s); x.lineTo(s * .6, s * .5); x.lineTo(-s * .6, s * .5); x.closePath(); } else if (q.k === 'boom') { for (let j = 0; j < 14; j++) { const g = j * TAU / 14, R = j % 2 ? s * .5 : s; x.lineTo(Math.sin(g) * R, -Math.cos(g) * R); } x.closePath(); } else if (q.k === 'shell') { x.rect(-s * .3, -s * .2, s * .6, s); x.moveTo(0, -s); x.lineTo(s * .8, 0); x.lineTo(-s * .8, 0); x.closePath(); } else for (const [u, v] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { x.moveTo(u * s * .6 + s * .35, v * s * .6); x.arc(u * s * .6, v * s * .6, s * .35, 0, TAU); } x.fill(); x.stroke(); x.restore(); if (q.k !== 'gun') o.label(n, 0, s + 17, '#fff8e6', 13); x.restore(); }
}
extra.push(drawCues); G.frames.push((dt, rdt) => pads(rdt));

// ---------- the screen ----------
const html = () => `<h3>Size</h3>${rng('ctext', 'Text and buttons', C.text, 80, 150, 5, '%')}${rng('ccard', 'Target and unit card', C.card, 80, 150, 5, '%')}${rng('cbadge', 'Role badges on the field', C.badge, 70, 200, 10, '%')}${innerWidth > 700 ? rng('cmini', 'Small map', C.mini, 150, 420, 10, ' px') : ''}
<h3>Seeing and hearing</h3>${chk('pat', 'Patterns and names on rings, power lines and weak points, not just color', C.pat, 'cmf')}${chk('cues', 'Show sounds at the edge of the screen: gunfire, explosions, incoming shells, drones', C.cues, 'cmf')}${sel('pal', 'Team colors', Object.entries(G.pals?.() || {}), G.day?.pal)}<h3>Measures and language</h3><div class="row grow">${btn('unitsys', '0', 'Meters and tonnes', U.imp ? '' : 'class="on"')}${btn('unitsys', '1', 'Feet and pounds', U.imp ? 'class="on"' : '')}</div>${sel('lang', 'Main buttons and titles', Object.entries(LANG), U.lang)}${U.lang !== 'en' ? `<p class="note">About ${words} common labels are translated. Longer texts stay in English.</p>` : ''}
<h3>Before something drastic</h3>${sel('rails', 'Demolishing big buildings, fire close to our troops, wiping the map', [['hold', 'Hold the button'], ['tap', 'Ask, then one tap'], ['off', 'Do not ask']], C.rails)}<h3>Controls</h3><div class="row">${btn('keysheet', '', 'Change keys')}${btn('padsheet', '', 'Controller')}</div>${touch ? `${chk('fingers', 'Two-finger tap to undo, three to redo', C.fingers, 'cmf')}${ipad ? `${chk('palm', 'Ignore a resting hand while the Pencil is used', C.palm, 'cmf')}${chk('tilt', 'Tilt the Pencil to turn a piece before placing it', C.tilt, 'cmf')}<p class="note">Hover shows the piece before you touch. Websites are not told about a double tap or squeeze on the Pencil.</p>` : ''}` : ''}`;
Object.assign(DO, { comfort: () => sheet('Controls and comfort', html()), cmf: (k, e) => { C[k] = e.checked; if (k === 'pat') tagOpts.pat = C.pat; keep(); }, keysheet: () => { wait = null; keySheet(); }, rekey: v => { wait = v; keySheet(); }, keyreset: () => { C.keys = {}; map = {}; keep(); keySheet(); }, padsheet: padSheet, padreset: () => { C.pad = null; keep(); padSheet(); }, unitsys: v => { U.imp = v === '1'; mem.set('units', { imp: U.imp, lang: U.lang }); applyWords(); DO.comfort(); } });
Object.assign(RANGE, { ctext: v => { C.text = v; sizes(); keep(); }, ccard: v => { C.card = v; sizes(); keep(); }, cbadge: v => { C.badge = v; sizes(); keep(); }, cmini: v => { C.mini = v; sizes(); keep(); }, pdead: v => { C.dead = v; keep(); } });
document.addEventListener('change', e => { const t = e.target; if (t.id === 'rails') { C.rails = t.value; keep(); } if (t.id === 'lang') { U.lang = t.value; mem.set('units', { imp: U.imp, lang: U.lang }); applyWords(); DO.comfort(); } if (/^pb\d+$/.test(t.id)) { C.pad = [...padMap()]; C.pad[+t.id.slice(2)] = t.value; keep(); } });
const m0 = G.more; G.more = k => (m0?.(k) || '') + (k === 'menu' ? `<div class="row">${btn('comfort', '', 'Controls and comfort')}</div>` : '');
patchCanvas(); if (U.imp || U.lang !== 'en') setTimeout(applyWords, 0);
(G.acts ||= []).push(['Controls and comfort', 'Menu', () => DO.comfort()], ['Feet or meters', 'Menu', () => DO.unitsys(U.imp ? '0' : '1')]); void [setTool, focusOn, height];
