// Jets, bombers, the Reaper, the Chinook, airfields and EMP bursts.
import { G, clamp, lerp, rnd, hyp, angDiff, turnTo, TAU } from './util.js';
import { UNIT, AMMO } from './data.js';
import { W, height, wx, clearTrees, H2, S } from './world.js';
import { pieces, near } from './build.js';
import { units, order, kill, spawn, fireAt, layout } from './units.js';
import { shoot, losClear } from './ballistics.js';
import { fx, part } from './fx.js';
import { nav, PT } from './nav.js';
G.flareFx = u => { for (let i = 0; i < 14; i++) part(u.x, u.y - 1, u.z, { vx: rnd(-14, 14), vy: rnd(-6, 2), vz: rnd(-14, 14), l: 2.2, s0: .9, s1: .2, c: 0xfff0b0, add: 1, a: 2, g: 5 }); };

// ---------- airfields ----------
const cache = [null, null];
// The longest unbroken line of runway sections a side owns. Jets need 96 m.
export function field(side) {
  const c = cache[side]; if (c && G.time >= c.t && G.time - c.t < 2) return c.f; const l = [...pieces.values()].filter(p => p.def.role === 'runway' && p.side === side && p.built >= 1 && p.integ > .3), seen = new Set(); let best = null;
  for (const p of l) { if (seen.has(p)) continue; const row = l.filter(q => Math.abs(p.s * q.c - p.c * q.s) < .08 && Math.abs((q.x - p.x) * p.s + (q.z - p.z) * p.c) < 3).map(q => [(q.x - p.x) * p.c - (q.z - p.z) * p.s, q]).sort((a, b) => a[0] - b[0]); let run = [row[0]]; const end = () => { if (!best || run.length > best.length) best = run; }; row.forEach(r => seen.add(r[1])); for (let i = 1; i < row.length; i++) { if (row[i][0] - row[i - 1][0] < 27) run.push(row[i]); else { end(); run = [row[i]]; } } end(); }
  let f = null; if (best && best.length >= 4) { const a = best[0][1], b = best[best.length - 1][1], L = hyp(b.x - a.x, b.z - a.z) + 24, ax = (b.x - a.x) / (L - 24), az = (b.z - a.z) / (L - 24), x = (a.x + b.x) / 2, z = (a.z + b.z) / 2; let k = 1; for (const p of pieces.values()) if (p.def.role === 'apron' && p.side === side && hyp(p.x - x, p.z - z) < L) { k = Math.sign((p.x - x) * -az + (p.z - z) * ax) || 1; break; } let fast = 1; for (const p of pieces.values()) if (p.side === side && p.built >= 1 && ['hangar', 'atc'].includes(p.def.role) && hyp(p.x - x, p.z - z) < L) fast += .5; f = { x, z, y: a.top, ax, az, L, px: -az * k, pz: ax * k, fast: Math.min(2.5, fast) }; }
  cache[side] = { t: G.time, f }; return f;
}
export const clearFields = () => { cache[0] = cache[1] = null; };
// Wide bombers park across the runway from the apron, where nothing is in the way of their wings.
const slotPos = (f, u) => { if (u.t.dim[0] > 30) { const k = u.slot % 3, s = [0, -26, 26][k], d = -(11 + u.t.dim[0] / 2); return [f.x + f.ax * s + f.px * d, f.z + f.az * s + f.pz * d]; } const n = Math.max(1, Math.floor((f.L - 24) / 17)), i = u.slot % n, w = u.t.dim[0] / 2, s = -f.L / 2 + 16 + i * 17, d = 9 + Math.min(w, 26) + (u.slot / n | 0) * 22; return [f.x + f.ax * s + f.px * d, f.z + f.az * s + f.pz * d]; };
const freeSlot = (side, me) => { const t = new Set(units.filter(u => u !== me && u.side === side && u.t.fixed && !u.dead && u.t.dim[0] > 30 === me.t.dim[0] > 30).map(u => u.slot)); let i = 0; while (t.has(i)) i++; return i; };
const GEAR = 1.7;
export function readyJet(u) {
  const f = field(u.side); u.slot = freeSlot(u.side, u); u.pa = u.bank = 0; u.vy = 0; if (f) { u.st = 'park'; u.wait = 0;[u.x, u.z] = slotPos(f, u); clearTrees(u.x, u.z, u.t.dim[0] / 2 + 2); u.yaw = Math.atan2(-f.ax, -f.az); u.y = Math.max(f.y, height(u.x, u.z)) + GEAR; u.spd = 0; } else { u.st = 'air'; const d = u.side ? -1 : 1; u.x = clamp(u.x, -200, 200); u.z = d * 330; u.yaw = u.side ? Math.PI : 0; u.y = height(u.x, u.z) + u.t.alt; u.spd = u.t.speed; }
}
const steer = (u, dt, x, z, y, sp) => {
  const da = angDiff(u.yaw, Math.atan2(-(x - u.x), -(z - u.z))), k = u.t.turn * dt; u.yaw += clamp(da, -k, k); u.bank = lerp(u.bank || 0, clamp(da * 1.4, -1, 1) * .95, Math.min(1, dt * 2)); u.spd = lerp(u.spd || 0, sp, Math.min(1, dt * .7)); const v = clamp((y - u.y) * .5, -20, 20); u.vy = lerp(u.vy || 0, v, Math.min(1, dt * 1.5)); go(u, dt); return da;
};
const go = (u, dt) => { u.vx = -Math.sin(u.yaw) * u.spd; u.vz = -Math.cos(u.yaw) * u.spd; u.pa = Math.atan2(u.vy || 0, Math.max(20, u.spd)); u.x = clamp(u.x + u.vx * dt, -900, 900); u.z = clamp(u.z + u.vz * dt, -900, 900); u.y += (u.vy || 0) * dt; };
const gun = u => u.w.find(w => w.d === undefined ? 0 : w.k === 'gun20'), left = (u, w) => G.opts.infAmmo || u.ammo[w.d.ammo] > 0;
const ground = u => u.w.find(w => (w.d.bomb || w.k === 'hellfire') && left(u, w));
export function rearm(u) { const k = G.sides[u.side].stock; for (const a in u.t.ammo) { const want = u.t.ammo[a] - (u.ammo[a] || 0), n = G.opts.free ? want : Math.min(want, Math.floor(k[a] || 0)); u.ammo[a] = (u.ammo[a] || 0) + n; if (!G.opts.free) k[a] -= n; } u.flares = u.t.flares || 0; u.hp = Math.min(u.t.hp, u.hp + 2); }

// ---------- fixed-wing flight ----------
G.flyFixed = (u, dt) => {
  const o = u.order, t = u.t, f = field(u.side), base = G.base(u.side), alt = Math.max(height(clamp(u.x, -(H2 - 2), H2 - 2), clamp(u.z, -(H2 - 2), H2 - 2)), 0) + t.alt; if (!u.st) readyJet(u);
  if (u.st === 'air' && Math.random() < dt * 9 && t.speed > 60) for (const s of t.dim[0] > 20 ? [-9, 9] : [0]) { const c = Math.cos(u.yaw), q = Math.sin(u.yaw); part(u.x + s * c + q * 9, u.y, u.z - s * q + c * 9, { l: 2.6, s0: .7, s1: 1.9, c: 0xe8e8e8, a: .2 * (1 + wx.cloud) }); }
  if (u.st === 'park') { u.vx = u.vz = 0; u.bank = u.pa = 0; u.spd = 0; if (f) u.y = Math.max(f.y, height(u.x, u.z)) + GEAR; if (u.wait > 0) { u.wait -= dt * (f?.fast || .5); if (u.wait <= 0) { rearm(u); if (u.side === 0) G.say(0, `${u.call}: armed and ready`, 'good', u); } return; } if (f && ['move', 'attack', 'patrol'].includes(o.k) && !units.some(q => q !== u && q.side === u.side && ['taxi', 'roll', 'final', 'land'].includes(q.st) && !q.dead)) u.st = 'taxi'; return; }
  if (u.st === 'away') { if ((u.wait -= dt) < 0) { rearm(u); u.st = 'air'; const d = u.side ? -1 : 1; u.x = rnd(-60, 60); u.z = d * 420; u.yaw = u.side ? Math.PI : 0; u.spd = t.speed; if (o.k === 'rtb') u.order = { k: 'move', x: base.x, z: base.z }; } return; }
  if (!f && ['taxi', 'roll', 'final', 'land', 'in'].includes(u.st)) { u.st = u.st === 'final' ? 'air' : 'park'; return; }
  if (u.st === 'taxi' || u.st === 'in') { const out = u.st === 'taxi', [x, z] = out ? [f.x - f.ax * (f.L / 2 - 10), f.z - f.az * (f.L / 2 - 10)] : slotPos(f, u), dx = x - u.x, dz = z - u.z, d = hyp(dx, dz), v = Math.min(14, 3 + d); u.yaw = turnTo(u.yaw, Math.atan2(-dx, -dz), dt * 1.6); u.x += dx / (d || 1) * Math.min(d, v * dt); u.z += dz / (d || 1) * Math.min(d, v * dt); u.y = f.y + GEAR; if (d < 1.2) { u.yaw = Math.atan2(-f.ax, -f.az); if (out) { u.st = 'roll'; u.spd = 4; G.audio?.boom(u.x, u.y, u.z, 2, 'jet'); } else { u.st = 'park'; u.wait = 12; u.order = o.k === 'rtb' ? { k: 'hold' } : o; if (o.k !== 'rtb') u.order = { k: 'hold' }; } } return; }
  if (u.st === 'roll') { u.spd += dt * 26; u.vy = 0; go(u, dt); u.y = f.y + GEAR; const s = (u.x - f.x) * f.ax + (u.z - f.z) * f.az; if (Math.random() < dt * 30) part(u.x - f.ax * 8, u.y - .6, u.z - f.az * 8, { vx: -f.ax * 14, vz: -f.az * 14, l: .9, s0: .6, s1: 2.6, c: 0xc9c4b6, a: .22 }); if (s > f.L * .28 || u.spd > t.speed * .75) { u.st = 'air'; u.vy = 12; } return; }
  if (u.st === 'final') { const x = f.x - f.ax * f.L * .42, z = f.z - f.az * f.L * .42, dx = x - u.x, dz = z - u.z, d = hyp(dx, dz), v = Math.max(26, Math.min(t.speed * .62, d * .5)); u.spd = lerp(u.spd, v, dt); u.yaw = turnTo(u.yaw, Math.atan2(-dx, -dz), dt * 1.4); u.bank *= .95; u.x += dx / (d || 1) * u.spd * dt; u.z += dz / (d || 1) * u.spd * dt; u.vx = dx / (d || 1) * u.spd; u.vz = dz / (d || 1) * u.spd; const y = f.y + GEAR + d * .17; u.y = lerp(u.y, y, Math.min(1, dt * 1.6)); u.pa = .06; if (d < 6) { u.st = 'land'; u.y = f.y + GEAR; u.yaw = Math.atan2(-f.ax, -f.az); fx.dust(u.x, f.y, u.z, 0xcfcfca, 8, 1.6); } return; }
  if (u.st === 'land') { u.spd = Math.max(5, u.spd - dt * 9); u.vy = 0; u.bank = 0; go(u, dt); u.pa = 0; u.y = f.y + GEAR; if (u.spd <= 6 || (u.x - f.x) * f.ax + (u.z - f.z) * f.az > f.L * .4) u.st = 'in'; return; }
  if (G.possess === u && nav.auto !== 'home') return; u.eg = Math.max(0, (u.eg || 0) - dt); const w = ground(u), empty = !u.w.some(q => left(u, q)), rtb = o.k === 'rtb' || empty || (o.k === 'attack' && !w && !u.w.some(q => q.d.aaOnly && left(u, q))) || u.hp < t.hp * .35;
  if (rtb) {
    if (o.k !== 'rtb') { u.order = { k: 'rtb' }; if (u.side === 0) G.say(0, `${u.call}: ${u.hp < t.hp * .35 ? 'damaged' : 'weapons gone'}, returning to base`, 'info', u); }
    if (!f) { const z = u.side ? -760 : 760; steer(u, dt, u.x * .9, z, alt, t.speed); if (Math.abs(u.z) > 430 && Math.sign(u.z) === Math.sign(z)) { u.st = 'away'; u.wait = 28; u.z = z; } return; }
    const x = f.x - f.ax * (f.L / 2 + 190), z = f.z - f.az * (f.L / 2 + 190), lx = (u.x - f.x) * f.ax + (u.z - f.z) * f.az; if (u.leg !== 2) { const X = x - f.ax * 90 + f.px * 60, Z = z - f.az * 90 + f.pz * 60; steer(u, dt, X, Z, f.y + 48, t.speed * .75); if (hyp(X - u.x, Z - u.z) < 85) u.leg = 2; } else { const da = steer(u, dt, x, z, f.y + 36, t.speed * .55); if (hyp(x - u.x, z - u.z) < 55 || lx > -f.L / 2 - 200 && lx < -f.L / 2 - 60 && Math.abs(da) < .5) { u.st = 'final'; u.leg = 0; } } return;
  }
  let tg = o.u && !o.u.dead && !o.u.gone ? o.u : o.obj && !o.obj.gone ? o.obj : null; if (!tg && u.auto && !u.auto.dead && !u.auto.gone) tg = u.auto; const pt = !tg && o.k === 'attack' && o.x !== undefined ? { x: o.x, z: o.z, y: height(o.x, o.z) - 1, pt: 1 } : null, aim = tg?.kind === 'air' ? null : tg || pt;
  if (u.eg > 0) { u.vy = lerp(u.vy || 0, clamp((alt - u.y) * .5, -14, 14), dt); u.bank *= 1 - dt; go(u, dt); return; }
  if (aim && w) { const d = hyp(aim.x - u.x, aim.z - u.z), rel = w.d.bomb ? 60 + t.alt * 1.15 : 330, da = steer(u, dt, aim.x, aim.z, alt, t.speed), stick = w.d.stick; if (Math.abs(da) < .22 && d < rel + (stick ? 60 : 0) && d > 40 && w.next <= 0) { release(u, w, aim); u.eg = w.d.bomb ? 4.5 : 1.2; w.next = 1 / w.d.rof; if (pt && !stick) u.passes = (u.passes || 0) + 1; if (pt && (!stick || true)) u.order = { k: 'move', x: o.x, z: o.z }; } else if (d < 130 && Math.abs(da) > .9) u.eg = 2.6; return; }
  if (tg?.kind === 'air') { steer(u, dt, tg.x, tg.z, Math.max(alt * .6, tg.y), t.speed); return; }
  const cx = o.x ?? base.x, cz = o.z ?? base.z, R = Math.max(95, t.speed / t.turn * 1.15), a = Math.atan2(u.x - cx, u.z - cz) + .7; steer(u, dt, cx + Math.sin(a) * R, cz + Math.cos(a) * R, alt, t.speed * .85);
};
function release(u, w, aim) {
  const n = w.d.stick || 1, fxn = -Math.sin(u.yaw), fz = -Math.cos(u.yaw); if (u.side === 0) G.say(0, `${u.call}: ${w.d.bomb ? 'bombs away' : 'rifle'}`, 'info', u); const M = u.side === 0 ? G.aimed?.('bomb', 'bomb', aim.x, aim.z, { n: Math.min(n, G.opts.infAmmo ? n : u.ammo[w.d.ammo]), name: w.d.name, r: Math.max(8, 4 * Math.cbrt(w.d.he || 5)), due: hyp(aim.x - u.x, aim.z - u.z, u.y - height(aim.x, aim.z)) / w.d.v }) : null, was = G.mk; if (M) G.mk = M;
  for (let i = 0; i < n; i++) G.later(i * .13, () => { if (u.dead || !left(u, w)) return; if (!G.opts.infAmmo) u.ammo[w.d.ammo]--; const off = n > 1 ? (i - (n - 1) / 2) * 8 : 0, T = n > 1 && !(aim.isPiece && i === n >> 1) ? (() => { const x = aim.x + fxn * off + rnd(-4, 4), z = aim.z + fz * off + rnd(-4, 4); return { x, z, y: height(x, z) - 1 }; })() : aim, X = u.x, Y = u.y - 2.5, Z = u.z, dx = T.x - X, dy = (T.isPiece ? T.y + 1 : T.y) - Y, dz = T.z - Z, l = hyp(dx, dy, dz) || 1; const pr = shoot(w.d, X, Y, Z, dx / l, dy / l, dz / l, { side: u.side, src: u, tgt: T, tr: 1 }); if (G.possess === u && !i) G.tvOn?.(pr); if (!w.d.bomb) G.audio?.shot('rocket', X, Y, Z); }); G.mk = was;
}
G.dropBomb = (u, w, p) => { release(u, w, p.isPiece || p.t?.kind ? p : { x: p.x, z: p.z, y: p.y - .5 }); w.next = w.d.stick ? 3 : 1 / w.d.rof; };
G.fightFixed = (u, dt) => {
  for (const w of u.w) { w.next -= dt; w.hot = Math.max(0, w.hot - dt * .1); } if (u.st !== 'air' || G.possess === u || G.truce > G.time || u.roe === 'hold') return; if ((u.scan = (u.scan || 0) - dt) > 0) return; u.scan = .25;
  const S = G.sides[u.side], m = u.w.find(w => w.d.aaOnly && left(u, w)), g = gun(u); let b = null, bd = 520;
  for (const c of S.contacts.values()) { const v = c.u; if (v.dead || v.kind !== 'air' || c.conf < .35 || G.time - c.t > 3) continue; const d = hyp(v.x - u.x, v.z - u.z); if (d < bd) { bd = d; b = v; } }
  if (b) { const a = Math.abs(angDiff(u.yaw, Math.atan2(-(b.x - u.x), -(b.z - u.z)))); if (m && a < 1 && m.next <= 0 && !(b.t.drone && Math.random() < .7)) { fireAt(u, m, b.x, b.y, b.z, b); m.next = 5; } else if (g && left(u, g) && bd < 300 && a < .12) for (let i = 0; i < 4; i++) fireAt(u, g, b.x, b.y, b.z, b); }
  // A loitering drone or strike fighter on fire-at-will picks its own armor and guns.
  if (u.order.k !== 'rtb' && !u.order.u && u.roe === 'free' && (u.type === 'reaper' || u.type === 'f35') && ground(u) && (!u.auto || u.auto.dead || u.auto.gone)) { u.auto = null; let s = 0; const cx = u.order.x ?? u.x, cz = u.order.z ?? u.z; for (const c of S.contacts.values()) { const v = c.u; if (v.dead || v.kind === 'air' || c.conf < .5 || c.err > 5) continue; const q = (v.kind === 'veh' ? 3 : v.kind === 'emp' ? 2 : u.type === 'f35' ? 0 : .6) / (60 + hyp(v.x - cx, v.z - cz)); if (hyp(v.x - cx, v.z - cz) < 240 && q > s && !units.some(z => z.side === u.side && !z.dead && z.kind !== 'air' && hyp(z.x - v.x, z.z - v.z) < 22)) { s = q; u.auto = v; } } }
};
G.driveFixed = (u, dt, L, kx, ky, up, zoom) => {
  // On the ground the plane taxis and rolls by itself; throttle up starts the take-off run.
  if (u.st !== 'air' || nav.auto === 'home') { L.y += angDiff(L.y, u.yaw) * Math.min(1, dt * 2); L.p = lerp(L.p, -.05, dt * 2); if (nav.auto === 'home' && u.order.k !== 'rtb') nav.auto = 0; if (u.st === 'park' && !(u.wait > 0) && (ky > .3 || up > 0 || nav.auto)) { const f = field(u.side); if (f) { u.x = f.x - f.ax * (f.L / 2 - 10); u.z = f.z - f.az * (f.L / 2 - 10); u.yaw = Math.atan2(-f.ax, -f.az); u.y = f.y + GEAR; u.st = 'roll'; u.spd = 4; L.y = u.yaw; G.audio?.boom(u.x, u.y, u.z, 2, 'jet'); } else { u.st = 'air'; u.spd = u.t.speed * .7; u.y += 14; } } return; }
  u.thr = clamp((u.thr ?? .8) + ky * dt * .5, .45, 1.25); u.spd = lerp(u.spd, u.t.speed * u.thr, dt); const T = u.t.turn * PT; L.y -= kx * dt * T; L.p = clamp(L.p + up * dt * .7, -1.1, 1.1); nav.edge = Math.max(Math.abs(u.x), Math.abs(u.z)) > 430 && (u.x * -Math.sin(u.yaw) + u.z * -Math.cos(u.yaw)) > 0; if (nav.edge) L.y = turnTo(L.y, Math.atan2(u.x, u.z), dt * T * 1.3); const da = angDiff(u.yaw, L.y); u.yaw += clamp(da * Math.min(1, dt * 5), -T * dt, T * dt); u.bank = lerp(u.bank || 0, clamp(da * 2.2, -1.15, 1.15), Math.min(1, dt * 5)); u.vy = lerp(u.vy || 0, Math.sin(clamp(L.p, -.9, .8)) * u.spd, Math.min(1, dt * 3.4)); go(u, dt); u.y = Math.min(u.y, 320); const h = height(clamp(u.x, -(H2 - 1), H2 - 1), clamp(u.z, -(H2 - 1), H2 - 1)); if (u.y < h + 2) kill(u, 'flew into the ground');
};

// ---------- Chinook ----------
const mates = u => (u.hold_ ||= []);
export function loadLift(u) {
  if (u.y - height(u.x, u.z) > 7) return G.toast?.('Land or hover low first: order it to move, and it sets down there'); let room = Math.round(u.t.lift * (W.b.thin ? .5 : 1)) - mates(u).reduce((a, q) => a + (q.members ? q.alive : 0), 0), n = 0;
  for (const q of [...units]) if (q !== u && q.side === u.side && !q.dead && q.kind === 'inf' && !q.post && q.alive && q.alive <= room && hyp(q.x - u.x, q.z - u.z) < 38) { room -= q.alive; n++; stow(u, q); }
  if (!mates(u).some(q => q.kind === 'veh')) { const v = units.find(q => q.side === u.side && !q.dead && q.kind === 'veh' && q.t.mass <= 14 && !q.t.boat && hyp(q.x - u.x, q.z - u.z) < 30); if (v) { stow(u, v); n++; } } G.toast?.(n ? `${n} loaded. ${room} seats left` : 'No troops or light vehicles within 38 m');
}
const stow = (u, q) => { mates(u).push(q); units.splice(units.indexOf(q), 1); G.selection?.delete(q); if (q.m) q.m.visible = q.kind === 'veh'; };
export function unloadLift(u) { const h = u.y - height(u.x, u.z), l = mates(u); if (!l.length) return; if (h > 24) return G.toast?.('Too high: fly lower than 24 m to drop troops by rope'); l.forEach((q, i) => { const a = i / l.length * TAU, r = 9 + (q.kind === 'veh' ? 5 : 0); q.x = clamp(u.x + Math.sin(a) * r, -(H2 - 4), H2 - 4); q.z = clamp(u.z + Math.cos(a) * r, -(H2 - 4), H2 - 4); q.y = height(q.x, q.z); q.order = { k: 'hold' }; q.path = null; if (q.members) { for (const m of q.members) if (m.st !== 2) { m.x = q.x; m.z = q.z; m.y = q.y; } layout(q, 99); } if (q.m) q.m.visible = true; units.push(q); if (h > 7 && q.members) q.wait = 3; }); u.hold_ = []; G.say(u.side, `${u.call}: ${l.length} units ${h > 7 ? 'down the ropes' : 'unloaded'}`, 'good', u); }
export function pickWounded(u) { let n = 0; for (const q of units) if (q.side === u.side && !q.dead && q.members && hyp(q.x - u.x, q.z - u.z) < 45) for (const m of q.members) if (m.st === 1 && (u.wia ||= []).length < 24) { m.st = 3; u.wia.push([q, m]); n++; } G.toast?.(n ? `${n} wounded aboard. Land near an aid station` : 'No wounded within 45 m'); }
export function liftTick(dt) {
  for (const u of units) { if (u.dead || !u.t.lift) continue; const v = mates(u).find(q => q.kind === 'veh'); if (v?.m) { v.m.position.set(u.x, u.y - 9, u.z); v.m.rotation.set(0, u.yaw, 0); if (u.y - height(u.x, u.z) < 10) v.m.position.y = height(u.x, u.z); }
    if (u.order.k === 'move' && hyp(u.order.x - u.x, u.order.z - u.z) < 5) { u.home = { x: u.order.x, z: u.order.z }; u.order = { k: 'hold' }; } if (u.unl && u.y - height(u.x, u.z) < 4 && hyp(u.vx, u.vz) < 2) { u.unl = 0; unloadLift(u); }
    if (u.wia?.length && u.y - height(u.x, u.z) < 5) { let aid = 0; near(u.x, u.z, 45, p => { if (p.def.role === 'aid' && p.side === u.side && p.built >= 1) aid = 1; }); if (aid) { for (const [q, m] of u.wia) { m.st = 0; m.x = q.x; m.z = q.z; m.y = q.y; q.alive = q.members.filter(k => !k.st).length; G.stat?.('heal', q); } G.say(u.side, `${u.wia.length} wounded evacuated and treated`, 'good', u); u.wia = []; } } }
}

// ---------- shot down, rescue, EMP ----------
G.downed = u => {
  for (const q of u.hold_ || []) { q.dead = true; G.sides[u.side].lost++; if (q.m) G.scene?.remove(q.m); } for (const [q, m] of u.wia || []) { m.st = 2; void q; }
  if (!u.t.pilot || Math.random() < .25) return; const x = clamp(u.x + rnd(-15, 15), -(H2 - 15), H2 - 15), z = clamp(u.z + rnd(-15, 15), -(H2 - 15), H2 - 15), p = spawn('pilot', x, z, u.side, { call: 'Pilot of ' + u.call }); p.roe = 'return'; p.sar = G.time; G.say(0, u.side ? 'Enemy pilot ejected. Capture them for intelligence' : `${u.call} is down but the pilot ejected. Send troops or a helicopter within 12 m`, u.side ? 'intel' : 'warn', p);
};
export function rescueTick() { for (const p of units) { if (p.type !== 'pilot' || p.dead) continue; const r = units.find(q => q !== p && !q.dead && q.type !== 'pilot' && q.alive > 0 && !q.t.fixed && !q.t.drone && q.kind !== 'emp' && hyp(q.x - p.x, q.z - p.z) < 12); if (!r) continue; p.dead = true; if (r.side === p.side) { G.sides[p.side].stock.req = (G.sides[p.side].stock.req || 0) + 12; G.say(p.side, `Pilot rescued by ${r.call}: 12 requisition returned`, 'good', r); } else { G.sides[r.side].pow++; G.say(0, r.side ? 'Our pilot was captured' : 'Enemy pilot captured', r.side ? 'loss' : 'good', p); if (!r.side) G.intel?.(); } } }
G.empAt = (x, z, r, side) => {
  G.flash = Math.max(G.flash || 0, .5); const y = height(x, z); G.audio?.boom(x, y + 10, z, 4, 'thunder'); for (let i = 0; i < 70; i++) { const a = i / 70 * TAU; part(x, y + 5, z, { vx: Math.cos(a) * r * 1.1, vy: rnd(-1, 2), vz: Math.sin(a) * r * 1.1, l: .9, s0: 1.2, s1: 3, c: 0x8fc7ff, add: 1, a: 1.2 }); } let n = 0;
  for (const p of pieces.values()) if (p.side !== side && hyp(p.x - x, p.z - z) < r && !G.shielded(p.x, p.z, p.side) && (p.def.power || p.def.gen || p.def.crew === 0)) { p.emp = G.time + 45; p.on = p.live = false; if (p.unit) p.unit.emp = p.emp; n++; } for (const u of units) if (u.side !== side && !u.dead && hyp(u.x - x, u.z - z) < r && !G.shielded(u.x, u.z, u.side)) { if (u.t.drone) kill(u, 'electronics burned out'); else if (u.kind === 'veh') { u.emp = G.time + 30; u.spd = 0; n++; } } G.say(side, `EMP burst: ${n} systems and vehicles disabled for 30 to 45 seconds`, 'good', { x, z });
};
export { AMMO, losClear, UNIT };
