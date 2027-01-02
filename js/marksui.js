// Draws the marks over the battlefield and the map, shows where a finger touched, and vibrates where the device can.
import { G, clamp, hyp, TAU } from './util.js';
import { W, height, H2 } from './world.js';
import { marks, pulses, eta, status, clock } from './marks.js';
import { units } from './units.js';
import { extra, tagOpts } from './tags.js';
import { hooks, touch, iphone, focusOn } from './control.js';

const INK = { hit: '#ff8a5c', ok: '#dff0b8', boom: '#ffd35a', done: '#a9e07c', off: '#e2d7b4', no: '#ff6a4a' }, calm0 = matchMedia('(prefers-reduced-motion: reduce)').matches; let calm = calm0; setInterval(() => { calm = calm0 || !!G.calm; }, 900);
const Y = (a, b) => Math.max(height(clamp(a, 1 - H2, H2 - 1), clamp(b, 1 - H2, H2 - 1)), W.hasWater ? W.water : -99), FONT = '"Saira Semi Condensed",sans-serif', ease = t => 1 - (1 - t) ** 3;
const hue = m => m.how ? INK[m.how] : m.safe ? m.type === 'order' ? INK.ok : '#8fe0ff' : INK.hit;

// ---------- vibration ----------
// Safari has no vibration command, but an iPhone ticks when a switch is flipped, so a hidden one is flipped during the touch.
function tick() { const l = document.createElement('label'), i = document.createElement('input'); l.ariaHidden = 'true'; l.style.display = 'none'; i.type = 'checkbox'; i.setAttribute('switch', ''); l.append(i); document.head.append(l); l.click(); l.remove(); }
const BUZZ = { ok: [1, 12], hit: [2, [18, 50, 28]], no: [3, [10, 40, 10, 40, 10]], land: [1, 25] };
let buzzed = 0; G.buzz = k => { if (!tagOpts.buzz || G.title && k !== 'ok') return; const now = performance.now(); if (now - buzzed < (G.buzzGap || 40)) return; buzzed = now; const [n, v] = BUZZ[k] || BUZZ.ok; if (G.native) return G.native.tap(k); try { if (navigator.vibrate) { if (navigator.userActivation?.hasBeenActive !== false) navigator.vibrate(v); } else if (iphone) { tick(); for (let i = 1; i < n; i++) setTimeout(tick, i * 90); } } catch { } };

// ---------- the finger ----------
let held = null; const taps = [], view = document.getElementById('view');
view.addEventListener('pointerdown', e => { if (e.pointerType === 'touch') held = held ? null : { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, age: 0 }; });
view.addEventListener('pointermove', e => { if (held && hyp(e.clientX - held.sx, e.clientY - held.sy) > 9) held = null; });
for (const k of ['pointerup', 'pointercancel']) view.addEventListener(k, () => { held = null; });
hooks.tapped = (x, y, long) => { const k = G.tr || (long ? 'ok' : ''); taps.push({ x, y, k: k || 'plain', age: 0 }); if (taps.length > 6) taps.shift(); if (k) { G.buzz(k); if (k === 'no') G.audio?.click(170); } G.tr = null; };
// Buttons answer a finger too.
const rip = document.createElement('i'); rip.id = 'rip'; rip.hidden = true; document.body.append(rip);
document.addEventListener('pointerup', e => { if (e.pointerType !== 'touch') return; const b = e.target.closest?.('button,[data-a]'); if (!b || b.disabled) return; const r = b.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return; rip.hidden = false; rip.style.left = e.clientX + 'px'; rip.style.top = e.clientY + 'px'; rip.style.animation = 'none'; void rip.offsetWidth; rip.style.animation = ''; G.buzz('ok'); }, true);
rip.addEventListener('animationend', () => { rip.hidden = true; });

document.getElementById('card').addEventListener('click', e => { if (e.target.closest('p')) e.currentTarget.classList.toggle('full'); });

// ---------- drawing ----------
let box = { l: 20, t: 90, r: 20, b: 90 }, boxT = 0, edges = [], spin = 0;
function room(w, h) { const q = id => { const e = document.getElementById(id), r = e?.getBoundingClientRect(); return r && r.width ? r : null; }, t = q('top'), a = q('rail'), s = q('side'), c = q('card') || q('place'), low = a && a.top > h / 2; box = { l: a && !low ? a.right + 34 : 40, t: (t ? t.bottom : 10) + 34, r: w <= 620 ? 82 : s && s.top > h / 2 ? w - s.left + 64 : 90, b: Math.max(low ? h - (s ? s.top : a.top) : 0, c ? h - c.top : 0) + 50 }; if (w - box.l - box.r < 120) { box.l = 40; box.r = 40; } if (h - box.t - box.b < 90) box.b = 40; }
const width = (x, t, s, b) => { x.font = `${b} ${s}px ${FONT}`; return x.measureText(t).width; };
function plate(x, used, a, b, l1, l2, col, pips) {
  const w = Math.max(width(x, l1, 13, 700), width(x, l2, 13, 600), pips ? Math.min(pips.n, 18) * 8 : 0) + 16, h = pips ? 48 : 38; a = clamp(a, w / 2 + 6, Math.max(w / 2 + 6, innerWidth - w / 2 - 6)); let y = b, n = 0; while (n++ < 6 && used.some(u => Math.abs(u[0] - a) < (u[2] + w) / 2 && Math.abs(u[1] - y) < 50)) y += 51; used.push([a, y, w]);
  x.fillStyle = 'rgba(24,26,19,.84)'; x.beginPath(); x.roundRect ? x.roundRect(a - w / 2, y, w, h, 5) : x.rect(a - w / 2, y, w, h); x.fill(); x.fillStyle = col; x.fillRect(a - w / 2 + 5, y, w - 10, 2); x.textAlign = 'center'; x.font = `700 13px ${FONT}`; x.fillText(l1, a, y + 16); x.fillStyle = '#f6efdb'; x.font = `600 13px ${FONT}`; x.fillText(l2, a, y + 31);
  // One dot per round: hollow while waiting, bright in the air, solid once it has landed.
  if (pips) { const N = Math.min(pips.n, 18), k = pips.n / N; for (let i = 0; i < N; i++) { const X = a + (i - (N - 1) / 2) * 8; x.beginPath(); x.arc(X, y + 40, 2.7, 0, TAU); if (i * k < pips.landed) { x.fillStyle = INK.boom; x.fill(); } else { x.strokeStyle = i * k < pips.fired ? '#fff' : 'rgba(246,239,219,.45)'; x.lineWidth = 1.4; x.stroke(); } } }
}
function dial(x, a, b, m, s) {
  const f = clamp(s / m.span), c = hue(m); x.fillStyle = 'rgba(24,26,19,.78)'; x.beginPath(); x.arc(a, b, 19, 0, TAU); x.fill(); x.lineWidth = 4; x.strokeStyle = 'rgba(246,239,219,.22)'; x.beginPath(); x.arc(a, b, 17, 0, TAU); x.stroke(); x.strokeStyle = c; x.beginPath(); x.arc(a, b, 17, -TAU / 4, -TAU / 4 + TAU * f); x.stroke(); x.fillStyle = '#fff8e6'; x.textAlign = 'center'; x.font = `700 17px ${FONT}`; x.fillText(Math.ceil(s), a, b + 6);
}
function sign(x, a, b, how, s = 10) { x.lineWidth = 4; x.lineCap = 'round'; x.lineJoin = 'round'; for (const c of ['rgba(20,22,15,.8)', INK[how]]) { x.strokeStyle = c; x.lineWidth = c[0] === 'r' ? 7 : 4; x.beginPath(); if (how === 'off' || how === 'no') { x.moveTo(a - s * .7, b - s * .7); x.lineTo(a + s * .7, b + s * .7); x.moveTo(a + s * .7, b - s * .7); x.lineTo(a - s * .7, b + s * .7); } else { x.moveTo(a - s, b); x.lineTo(a - s * .25, b + s * .7); x.lineTo(a + s, b - s * .7); } x.stroke(); } x.lineCap = 'butt'; }
function cross(x, a, b, r, c, w = 2.4) { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); for (let i = 0; i < 4; i++) { const t = i * TAU / 4 + TAU / 8, k = .5; x.moveTo(a + Math.cos(t - k) * r, b + Math.sin(t - k) * r); x.arc(a, b, r, t - k, t + k); } x.stroke(); }
extra.push((x, o) => {
  const { proj, ring, label, w, h, rdt } = o; x.save(); spin += calm ? 0 : rdt; edges = []; if ((boxT -= rdt) < 0) { boxT = .5; room(w, h); }
  if (tagOpts.marks) {
    const used = [];
    for (const m of marks) {
      m.age += rdt; if (m.end) m.ended += rdt; const ord = m.type === 'order', big = !ord || m.drones, mine = ord && m.us.some(q => G.selection.has(q.u)), full = big || m.end || m.age < 4 || mine; if (ord && (G.possess || !full && m.age > 4)) continue; if (m.end && m.ended > 3.2) continue;
      const y = ord && m.tgt && !m.tgt.isPiece ? m.tgt.y : Y(m.x, m.z), p = proj(m.x, y + .8, m.z), c = hue(m), s = eta(m), a = m.end ? clamp((3.2 - m.ended) / .8) : 1, out = !p || p[0] < 10 || p[0] > w - 10 || p[1] < 10 || p[1] > h - 10;
      if (out) { if (!ord && !G.possess) edge(x, m, p, c, s, w, h, proj, a); continue; } x.globalAlpha = a;
      if (!m.end) {
        x.lineDashOffset = -spin * 14; ring(m.x, m.z, m.r, c, { dash: [9, 7], w: 2.2, fill: !ord, n: 44 }); x.lineDashOffset = 0;
        if (!calm && !ord) { const q = (spin * (s < 5 ? 1.3 : .6)) % 1; x.globalAlpha = a * (1 - q) * .8 + .1; ring(m.x, m.z, m.r * (1.9 - .9 * ease(q)), c, { w: 2, n: 36 }); x.globalAlpha = a; }
        // Dots run from each unit to where it is going.
        if (ord && m.age < 2.4 && !calm) for (const q of m.us) for (let i = 0; i < 3; i++) { const t = ease(clamp(m.age / 1.5 - i * .09)), X = q.u.x + (q.x - q.u.x) * t, Z = q.u.z + (q.z - q.u.z) * t, e = proj(X, Math.max(Y(X, Z), 0) + 1 + (q.u.kind === 'air' ? (q.u.y - Y(q.u.x, q.u.z)) * (1 - t) : 0), Z); if (e && t < 1) { x.fillStyle = c; x.beginPath(); x.arc(e[0], e[1], 5 - i, 0, TAU); x.fill(); } }
        if (!ord && !m.landed && s > 0) dial(x, p[0], p[1], m, s); else if (!ord) cross(x, p[0], p[1], 15 + Math.sin(spin * 9) * 2, c, 3); else { cross(x, p[0], p[1], 15 + (calm ? 0 : 26 * (1 - ease(clamp(m.age / .45)))), c, 3); x.fillStyle = c; x.beginPath(); x.arc(p[0], p[1], 3, 0, TAU); x.fill(); }
      } else sign(x, p[0], p[1], m.how, 11 + (calm ? 0 : 7 * (1 - clamp(m.ended / .25))));
      let warn = ''; if (!ord && !m.safe && !m.end) { if (!(m.chk > G.time - .5)) { m.chk = G.time; m.ours = units.reduce((n, u) => n + (u.side === 0 && !u.dead && u.kind !== 'air' && hyp(u.x - m.x, u.z - m.z) < m.r + 4 ? 1 : 0), 0); } if (m.ours) warn = ' · our troops inside'; }
      plate(x, used, p[0], p[1] + 25, ord ? `${m.word}${m.end ? '' : ': ' + m.name}` : m.name + warn, status(m), warn ? INK.no : c, !ord && m.n > 1 || m.drones && m.n > 1 ? { n: m.n, landed: m.landed, fired: m.drones ? m.sent : m.fired } : null); x.globalAlpha = 1;
    }
  }
  for (let i = pulses.length - 1; i >= 0; i--) { const q = pulses[i], L = q.text ? 1.6 : q.kind === 'boom' ? 1.1 : .8; q.age += rdt; if (q.age > L) { pulses.splice(i, 1); continue; } if (!tagOpts.marks) continue; const X = q.u && !q.u.dead ? q.u.x : q.x, Z = q.u && !q.u.dead ? q.u.z : q.z, c = INK[q.kind], t = clamp(q.age / .8); x.globalAlpha = 1 - q.age / L; for (const k of calm ? [1] : [ease(t), ease(clamp(t - .22))]) if (k > 0) ring(X, Z, (q.r || 6) * (.45 + k * .9), c, { w: 3.4, n: 32 }); const p = proj(X, Y(X, Z) + 1, Z); if (p && q.kind === 'off' && !q.text) sign(x, ...p, 'off', 9); if (p && q.text) { sign(x, p[0], p[1], q.kind === 'off' ? 'off' : 'done', 10); label(q.text, p[0], p[1] + 32, '#fff8e6', 14); } x.globalAlpha = 1; }
  // Under the finger: a ring that is bigger than a fingertip. Holding fills it, and a full ring is an attack order.
  if (held && !G.possess) { held.age += rdt; if (held.age > .12) { const k = clamp(held.age / .42), on = G.selection.size && !G.tool; x.lineWidth = 3; x.strokeStyle = 'rgba(246,239,219,.5)'; x.beginPath(); x.arc(held.x, held.y, 38, 0, TAU); x.stroke(); if (on) { x.lineWidth = 6; x.strokeStyle = INK.hit; x.beginPath(); x.arc(held.x, held.y, 38, -TAU / 4, -TAU / 4 + TAU * k); x.stroke(); } } }
  for (let i = taps.length - 1; i >= 0; i--) { const t = taps[i]; t.age += rdt; if (t.age > .6) { taps.splice(i, 1); continue; } const k = ease(t.age / .6), c = INK[t.k] || '#f6efdb', dx = t.k === 'no' && !calm ? Math.sin(t.age * 50) * 6 * (1 - k) : 0; x.globalAlpha = 1 - k; x.strokeStyle = c; x.lineWidth = t.k === 'plain' ? 2 : 4.5; x.beginPath(); x.arc(t.x + dx, t.y, calm ? 40 : 24 + k * (t.k === 'plain' ? 16 : 34), 0, TAU); x.stroke(); if (t.k === 'hit') cross(x, t.x, t.y, 54 - 18 * k, c, 4); if (t.k === 'no') sign(x, t.x + dx, t.y - 46, 'no', 10); x.globalAlpha = 1; }
  x.restore();
});
// A strike that is out of view waits at the edge of the screen. Tap it to go there.
function edge(x, m, p, c, s, w, h, proj, a) {
  if (edges.length > 4) return; const C = G.camera, e = C.matrixWorldInverse.elements, y = Y(m.x, m.z), vx = e[0] * m.x + e[4] * y + e[8] * m.z + e[12], vy = e[1] * m.x + e[5] * y + e[9] * m.z + e[13], l = hyp(vx, vy) || 1, L = box.l, R = w - box.r, T = box.t, B = h - box.b, cx = (L + R) / 2, cy = (T + B) / 2, dx = vx / l, dy = -vy / l, k = Math.min(Math.abs(dx) > .001 ? (R - L) / 2 / Math.abs(dx) : 1e9, Math.abs(dy) > .001 ? (B - T) / 2 / Math.abs(dy) : 1e9); let X = cx + dx * k, Yy = cy + dy * k, n = 0; while (n++ < 5 && edges.some(q => hyp(q.x - X, q.y - Yy) < 52)) Math.abs(dx) * (B - T) > Math.abs(dy) * (R - L) ? Yy += Yy > cy ? -56 : 56 : X += X > cx ? -56 : 56;
  edges.push({ x: X, y: Yy, m }); x.globalAlpha = a; const t = Math.atan2(dy, dx); x.fillStyle = c; x.beginPath(); x.moveTo(X + Math.cos(t) * 32, Yy + Math.sin(t) * 32); x.lineTo(X + Math.cos(t + .42) * 21, Yy + Math.sin(t + .42) * 21); x.lineTo(X + Math.cos(t - .42) * 21, Yy + Math.sin(t - .42) * 21); x.fill(); if (m.end) { x.fillStyle = 'rgba(24,26,19,.78)'; x.beginPath(); x.arc(X, Yy, 19, 0, TAU); x.fill(); sign(x, X, Yy, m.how, 8); } else dial(x, X, Yy, m, s);
  x.textAlign = 'center'; x.font = `700 13px ${FONT}`; x.lineWidth = 3.4; x.strokeStyle = 'rgba(20,22,15,.85)'; const tx = m.n > 1 ? `${m.name} ${m.landed ? m.landed + '/' : '×'}${m.n}` : m.name, q = clamp(X, x.measureText(tx).width / 2 + 6, w - x.measureText(tx).width / 2 - 6); x.strokeText(tx, q, Yy + 36); x.fillStyle = '#f6efdb'; x.fillText(tx, q, Yy + 36); x.globalAlpha = 1;
}
G.edgeTap = (a, b) => { const q = touch && tagOpts.marks && edges.find(e => hyp(e.x - a, e.y - b) < 30); if (!q) return false; focusOn(q.m.x, q.m.z); G.tr = 'ok'; return true; };
// The staff map shows the same marks.
G.markMap = (x, k, full) => {
  if (!tagOpts.marks) return; const u = full ? 9 * (x.canvas.width / 900) : 4, t = performance.now() / 1000; for (const m of marks) { const a = (m.x + H2) * k, b = (m.z + H2) * k, c = m.how === 'done' ? '#2f7d1c' : m.how === 'off' ? '#6f6a55' : m.safe ? '#1f4f7d' : '#c22d12'; x.strokeStyle = c; x.lineWidth = full ? 3 : 2; x.beginPath(); x.arc(a, b, Math.max(u, m.r * k) * (calm || m.end ? 1 : 1 + .35 * (1 - t % 1)), 0, TAU); x.moveTo(a - u * 1.6, b); x.lineTo(a + u * 1.6, b); x.moveTo(a, b - u * 1.6); x.lineTo(a, b + u * 1.6); x.stroke(); if (full) { const s = `${m.type === 'order' ? m.word : m.name}: ${status(m)}`; x.font = `700 ${Math.max(13, u * 1.7)}px ${FONT}`; x.textAlign = 'center'; x.lineWidth = 4; x.strokeStyle = 'rgba(238,228,198,.9)'; x.strokeText(s, a, b + u * 3.6); x.fillStyle = c; x.fillText(s, a, b + u * 3.6); } }
};
void clock;
