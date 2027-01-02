// Navigation and fire control for whatever the player is driving: finding targets, locking, bomb release, tracking and autopilot.
import { G, clamp, hyp, angDiff, turnTo, lerp } from './util.js';
import { height, BASE, W, H2 } from './world.js';
import { pieces } from './build.js';
import { units, order, route } from './units.js';
import { sighting } from './sensors.js';
import { losClear } from './ballistics.js';

export const PT = 2.1; // a player turns a jet harder than its autopilot does
export const nav = { t: null, wp: null, list: [], lock: 0, los: 1, auto: 0, track: 0, armed: 0, sol: null, route: null, out: 0, note: '', noteT: 0, edge: 0, pull: 0, msl: 0, tv: null };
const VAL = { cp: 100, gun: 62, ammo: 56, gen: 52, fuel: 52, radar: 60, runway: 46, shop: 30, aid: -200, rest: 26 };
export const isAir = o => !o.isPiece && o.kind === 'air';
export const okT = o => !!o && (o.pt || !(o.dead || o.gone));
export const posOf = o => o.isPiece ? [o.x, o.y + (o.def.deck > 1 ? o.def.deck - .2 : o.def.size[1] * (o.def.size[1] > 6 && o.def.size[0] < 4 ? .84 : .5)), o.z] : o.pt ? [o.x, o.y, o.z] : [o.x, o.y + (o.kind === 'air' ? 0 : 1.2), o.z];
export const nameOf = o => o.isPiece ? o.def.name : o.pt ? o.n : o.t.name;
export const cls = (u, w = u.w[u.wi]) => u.t.strike ? 'dive' : u.type === 'quad' ? 'mark' : !w ? 'none' : w.d.bomb ? 'bomb' : w.d.aaOnly ? 'aam' : w.d.guided ? 'msl' : w.d.indirect ? 'arty' : 'gun';
const fits = (o, k, w) => { const a = isAir(o); return k === 'aam' ? a : a ? k === 'none' || (k === 'gun' || k === 'msl') && !!w?.d.aa : true; };
const seen = (o, s) => s !== 0 || G.opts.reveal || G.opts.free || (o.isPiece ? !!o.k0 : sighting(o));
// Everything worth hitting that this side knows about, best first.
export function scan(u) {
  const w = u.w[u.wi], k = cls(u, w), f = u.side > 0 ? 0 : 1, l = [], near_ = k === 'gun' || k === 'msl' || k === 'aam';
  const soft = k === 'gun' && w.d.pen < 150 && !(w.d.he > .5), add = (o, v) => { if (soft && o.isPiece) v *= .35; if (!fits(o, k, w) || !seen(o, u.side)) return; const d = hyp(o.x - u.x, o.z - u.z), a = Math.abs(angDiff(G.stickLook?.y ?? u.yaw, Math.atan2(-(o.x - u.x), -(o.z - u.z)))); l.push({ o, d, s: near_ ? v * .5 - d * .25 - a * 18 : v - d / 14 }); };
  for (const p of pieces.values()) if (p.side === f && p.built > .3) { const r = p.def.role, v = p.def.wpn ? (p.def.sam ? 82 : 62) : p.def.sensor?.t === 'radar' ? 66 : VAL[r] ?? (p.def.sensor ? 40 : p.def.bldg ? 28 : 0); if (v > 0) add(p, v); }
  for (const q of units) if (q.side === f && !q.dead && q.kind !== 'emp' && !q.t.civ && (q.alive || q.members?.some(m => m.st < 2))) add(q, q.kind === 'veh' ? 54 : q.kind === 'air' ? 50 : 22);
  l.sort((a, b) => b.s - a.s); if (near_ && u.kind !== 'air') { l.slice(0, 14).forEach(q => { q.v = clearTo(u, q.o); if (!q.v) q.s -= 60; }); l.sort((a, b) => b.s - a.s); nav.vis = l[0]?.v ? l[0].o : null; }
  return nav.list = l.slice(0, 40).map(q => q.o);
}
const clearTo = (u, o) => { const [x, y, z] = posOf(o), h = u.kind === 'emp' ? u.piece.def.muz : u.t.dim ? u.t.dim[1] * .7 : 1.4, b = u.kind === 'emp' ? u.piece : u; return isAir(o) || !!o.pt || losClear(u.x, b.y + h, u.z, x, y + .4, z, o.isPiece ? o : o.post, u.piece || u.post); };
const say = (t, s = 2.4) => { nav.note = t; nav.noteT = s; };
export function setTarget(o, quiet) { if (nav.t !== o) { nav.lock = 0; nav.out = 0; nav.route = null; nav.armed = 0; nav.hid = 0; } nav.mine = !quiet; nav.t = o || null; if (o && G.possess) load(G.possess); if (o && !quiet) { G.audio?.click(900); say('Target: ' + nameOf(o)); } }
export function cycle(n = 1) { const u = G.possess; if (!u) return; const l = scan(u); if (!l.length) { setTarget(null); return say(anyFoe(u) ? 'Nothing this weapon can hit has been found yet' : 'There is no enemy on this map', 4); } const i = l.indexOf(nav.t); setTarget(l[(i + n + l.length) % l.length]); }
export const anyFoe = u => { const f = u.side > 0 ? 0 : 1; for (const p of pieces.values()) if (p.side === f) return true; return units.some(q => q.side === f && !q.dead); };
const hot = (u, o) => { const c = G.camera.position, [x, y, z] = posOf(o), L = G.stickLook, l = hyp(x - c.x, y - c.y, z - c.z) || 1, cp = Math.cos(L.p); return Math.acos(clamp(((x - c.x) * -Math.sin(L.y) * cp + (y - c.y) * Math.sin(L.p) + (z - c.z) * -Math.cos(L.y) * cp) / l, -1, 1)); };
// Lock whatever is nearest the crosshair, or the ground there.
export function lockAim(a) { const u = G.possess; if (!u) return; if (a?.unit?.side === (u.side > 0 ? 0 : 1)) return setTarget(a.unit); if (a?.piece?.side === (u.side > 0 ? 0 : 1)) return setTarget(a.piece); let b = null, bs = .22; for (const o of scan(u)) { const q = hot(u, o); if (q < bs) { bs = q; b = o; } } if (b) return setTarget(b); if (a && a.t < 495 && cls(u) !== 'aam') return setTarget({ pt: 1, n: 'Marked ground', x: a.x, y: a.y, z: a.z }); say('Nothing there to lock'); }
export function waypoint(x, z) { nav.wp = { pt: 1, n: 'Waypoint', x, z, y: height(clamp(x, -(H2 - 2), H2 - 2), clamp(z, -(H2 - 2), H2 - 2)) }; nav.route = null; say('Waypoint set. Autopilot will go there', 3); }
export function reset(u) { Object.assign(nav, { t: null, wp: null, lock: 0, auto: 0, track: 0, armed: 0, sol: null, route: null, out: 0, tv: null, los: 1, losT: 0, scanT: 0, was: null }); if (!u) return; const s = G.navWant; G.navWant = null; const l = scan(u); setTarget(okT(s) && l.includes(s) ? s : l[0] || null, 1); }

// Ground crews load the round that suits the target.
function load(u) { const o = nav.t; if (!o || u.kind === 'air' || u.w.length < 2) return; let b = u.wi, bs = -1; u.w.forEach((w, i) => { const d = w.d; if (d.indirect && u.w[u.wi].d.indirect) return; if (!(u.ammo[d.ammo] > 0 || G.opts.infAmmo)) return; const s = isAir(o) ? d.aaOnly ? 99 : d.aa ? 50 : 0 : o.kind === 'veh' && o.t.arm[1] > 20 ? d.pen : o.isPiece ? (d.he || 0) * 10 + (d.guided ? 3 : 1) : d.guided ? 0 : (d.he && d.dmg >= 9 ? 20 : d.rof * d.dmg); if (s > bs) { bs = s; b = i; } }); if (b !== u.wi) { u.wi = b; say(`Loaded: ${u.w[b].d.name}`, 3); } }

// ---------- firing solution ----------
export const dropRange = h => Math.max(95, 60 + h * 1.3);
export function solution(u) {
  const o = nav.t; if (!okT(o)) return null; const w = u.w[u.wi], k = cls(u, w), [x, y, z] = posOf(o), dx = x - u.x, dz = z - u.z, d = hyp(dx, dz), D = hyp(d, y - u.y), brg = Math.atan2(-dx, -dz), da = angDiff(u.t.fixed ? u.yaw : G.stickLook.y, brg), deg = Math.round(Math.abs(da) * 57.3), s = { k, d, D, brg, da, ang: hot(u, o), ok: false, msg: '' }, turn = `Turn ${da > 0 ? 'left' : 'right'} ${deg}°`;
  if (k === 'bomb') { const R = dropRange(u.y - y), v = Math.max(20, u.spd || 0); s.rel = R; s.eta = (d - R) / v; s.ok = d < R && (Math.abs(da) < .65 || d < 45); s.msg = s.ok ? 'In range: drop now' : d < R * 1.1 && Math.abs(da) > 1.2 ? 'Passed it: fly on, then turn back' : deg > 14 ? turn : `Release in ${Math.max(0, s.eta).toFixed(s.eta < 9.5 ? 1 : 0)} s`; }
  else if (k === 'arty') { const lo = w.d.minR || 40, hi = w.d.range || 470; s.ok = d > lo && d < hi; s.msg = s.ok ? 'In range: fire, and the gun aims itself' : d <= lo ? 'Too close for this gun' : 'Out of range'; }
  else if (k === 'dive') { s.eta = D / Math.max(6, u.t.speed); s.ok = D < 9; s.msg = deg > 14 ? turn : `Impact in ${Math.round(s.eta)} s`; }
  else if (k === 'mark') { s.ok = d < 160; s.msg = deg > 14 ? turn : s.ok ? 'Fire marks it for the guns' : 'Fly closer'; }
  else if (k === 'none') { s.msg = deg > 14 ? turn : `${Math.round(d)} m ahead`; }
  else { const r = w.d.range, far = D - r; s.far = far; s.msg = deg > 25 ? turn : far > 0 ? `Out of range: ${Math.ceil(far / 10) * 10} m closer` : w.d.minR && D < w.d.minR ? 'Too close for this weapon' : !nav.los ? 'Line of fire is blocked' : k === 'gun' ? (s.ang < assist(u) ? (o.isPiece && w.d.pen < 60 && !w.d.he ? 'On target, but too light to knock this down' : 'On target: fire') : 'Bring the crosshair onto the target') : nav.lock >= 1 ? 'Locked: fire' : s.ang < .3 ? 'Locking on' : 'Bring the target nearer the crosshair'; s.ok = far <= 0 && !(w.d.minR && D < w.d.minR) && !!nav.los && (k === 'gun' ? s.ang < assist(u) : nav.lock >= 1); }
  return s;
}
// How far off the crosshair may be while the gun computer still hits the target. Riflemen aim for themselves.
const assist = u => u.kind === 'inf' ? 0 : u.t.fixed ? .11 : u.kind === 'air' ? .09 : .06;
export function navTick(u, dt, L) {
  G.stickLook = L; nav.noteT -= dt; if (!okT(nav.t)) { if (nav.t && nav.was === nav.t) { say(`Destroyed: ${nameOf(nav.t)}`, 4); G.audio?.click(1200); } nav.t = null; } nav.was = nav.t;
  if ((nav.scanT -= dt) < 0) { nav.scanT = .7; const l = scan(u); if (nav.t && !nav.t.pt && !fits(nav.t, cls(u), u.w[u.wi])) setTarget(l[0] || null, 1); if (!nav.t && l.length) setTarget(l[0], 1); if (nav.t && !nav.mine && !nav.los && nav.vis && nav.vis !== nav.t && (nav.hid = (nav.hid || 0) + 1) > 2) setTarget(nav.vis, 1); }
  const w = u.w[u.wi], s = nav.sol = solution(u); if (s && ['gun', 'msl', 'aam'].includes(s.k)) { if ((nav.losT -= dt) < 0) { nav.losT = .3; nav.los = clearTo(u, nav.t) ? 1 : 0; } if (s.k !== 'gun') { const was = nav.lock, on = s.ang < (nav.lock >= 1 ? .5 : .3) && s.far <= 0 && nav.los && !(w.d.minR && s.D < w.d.minR); nav.lock = clamp(nav.lock + (on ? dt / .7 : -dt), 0, 1); if (was < 1 && nav.lock >= 1) { nav.lock = 1; G.audio?.click(1500); } } }
  nav.msl = 0; for (const p of G.projs) if (p.tgt === u && p.side !== u.side && p.w.guided) { nav.msl++; if (Math.abs(u.bank || 0) > .8 && hyp(p.x - u.x, p.z - u.z) < 130 && Math.random() < dt * .7) { p.tgt = null; say('Missile evaded'); } }
  if (u.kind === 'air') { const h = height(clamp(u.x, -(H2 - 2), H2 - 2), clamp(u.z, -(H2 - 2), H2 - 2)), up = u.y - h; nav.pull = u.t.fixed && u.st === 'air' && (u.vy || 0) < -6 && up + u.vy * 3 < 14; }
}
// What the trigger does with a bomb: drop on the target, wait for the release point, or drop where the player looks.
export function trigger(u, aim) { const s = nav.sol; if (nav.armed === 2) { if (G.time < nav.again) return null; nav.armed = 0; } if (s && s.k === 'bomb') { if (s.ok) { nav.armed = 2; nav.again = G.time + 4; return nav.t; } nav.armed = 1; return null; } if (aim && aim.t < 495) { nav.armed = 2; nav.again = G.time + 4; return aim; } say('No target: press Target, or look at the ground'); return null; }
export function flares(u) { if (!u || u.kind !== 'air' || !(u.flares > 0)) return say('No flares left'); u.flares--; let n = 0; for (const p of G.projs) if (p.tgt === u && Math.random() < .8) { p.tgt = null; n++; } G.flareFx?.(u); say(n ? 'Flares: missile lost you' : 'Flares away'); }
// Send everything else that can reach it at the same target.
export function support() { const u = G.possess, o = nav.t; if (u?.members && G.backup && u.kind === 'inf') { const n = G.backup(u); return say(n ? 'Call sent' : 'No backup can help here now', 3); } if (!u || !okT(o)) return say('Choose a target first'); let a = 0, g = 0; if (!isAir(o)) { const b = units.filter(q => q !== u && !q.dead && q.side === u.side && q.indirect && q.alive && !q.mission).length; if (b && G.callFire(o.x, o.z, 'he', u.side)) g = b; } for (const q of units) if (q !== u && q.side === u.side && !q.dead && q.kind === 'air' && !q.t.drone && q.w.length && (!isAir(o) || q.w.some(w => w.d.aa || w.d.aaOnly))) { order(q, { k: 'attack', x: o.x, z: o.z, u: o.pt ? null : o, obj: o.isPiece ? o : null, now: 1 }); a++; } say(a || g ? `Sent: ${[a && a + ' aircraft', g && g + (g > 1 ? ' guns' : ' gun')].filter(Boolean).join(' and ')}` : 'No other aircraft or guns are free', 3); }

// ---------- tracking and autopilot ----------
G.locked = () => okT(nav.t) && !!nav.sol?.ok;
export const goal = u => nav.auto === 'home' ? { pt: 1, n: 'Home', ...(({ x, z }) => ({ x: x + 14, z: z + 26, y: height(x, z) }))(G.base(u.side)) } : nav.wp || nav.t || { pt: 1, n: 'Enemy side', x: BASE[u.side > 0 ? 0 : 1].x, z: BASE[u.side > 0 ? 0 : 1].z, y: 7 };
export function setAuto(v) { const u = G.possess; if (!u || u.kind === 'emp') return say('This gun cannot move'); nav.auto = nav.auto === v ? 0 : v; nav.route = null; nav.out = 0; if (u.t.fixed) { if (v === 'home' && nav.auto) { u.leg = 0; u.order = { k: 'rtb' }; } else if (u.order.k === 'rtb') u.order = { k: 'hold' }; } say(!nav.auto ? 'You have control' : v === 'home' ? (u.t.fixed ? 'Autopilot: landing to rearm' : 'Autopilot: going home') : `Autopilot: ${u.kind === 'veh' ? 'driving' : u.kind === 'inf' ? 'walking' : 'flying'} to ${nameOf(goal(u)).toLowerCase()}`, 3); }
export function look(u, dt, L) { // keep the crosshair on the target
  if (!nav.track || !okT(nav.t) || u.t.fixed) return; const c = G.camera.position, [x, y, z] = posOf(nav.t), d = hyp(x - c.x, z - c.z), k = Math.min(1, dt * 9); L.y += angDiff(L.y, Math.atan2(-(x - c.x), -(z - c.z))) * k; if (d > 2) L.p = clamp(lerp(L.p, Math.atan2(y - c.y, d), k), -1.5, 1.2);
}
export function autopilot(u, dt, L) {
  if (!nav.auto) return null; const g = goal(u), [gx, gy, gz] = posOf(g), dx = gx - u.x, dz = gz - u.z, d = hyp(dx, dz), brg = Math.atan2(-dx, -dz), w = u.w[u.wi], k = cls(u, w), hostile = g === nav.t && !g.pt;
  if (u.t.fixed) { if (nav.auto === 'home') return [0, 0, 0]; const da = angDiff(u.yaw, brg), R = u.spd / (u.t.turn * PT); let want = brg; if (nav.out > 0) { nav.out -= dt; want = L.y; } else if (d < R * 2 && Math.abs(da) > 1.1) nav.out = Math.max(1.2, (R * 2.6) / Math.max(20, u.spd)); L.y = turnTo(L.y, want, dt * u.t.turn * PT); const ay = hostile && isAir(g) ? gy : Math.max(0, height(clamp(u.x, -(H2 - 2), H2 - 2), clamp(u.z, -(H2 - 2), H2 - 2))) + u.t.alt; L.p = lerp(L.p, hostile && k !== 'bomb' && !isAir(g) && d < 330 && d > 130 && Math.abs(da) < .5 && u.y - height(clamp(u.x, -(H2 - 2), H2 - 2), clamp(u.z, -(H2 - 2), H2 - 2)) > 48 ? clamp(Math.atan2(gy - u.y, d), -.5, 0) : clamp((ay - u.y) * .012, -.3, .45), Math.min(1, dt * 2)); u.thr = lerp(u.thr ?? .8, 1, dt); return [0, 0, 0]; }
  const s = Math.sin(L.y), c = Math.cos(L.y), rel = (vx, vz) => [c * vx - s * vz, -(s * vx + c * vz)];
  if (u.kind === 'air') { const strike = u.t.strike && hostile, stand = strike || !hostile ? 0 : u.t.drone ? 40 : Math.min(190, (w?.d.range || 160) * .55), g0 = Math.max(height(u.x, u.z), W.hasWater ? W.water : -99), v = clamp((d - stand) / 14, -.6, 1) * clamp((u.y - g0) / (u.t.alt || 20) * 1.8 - .5, .02, 1), [kx, ky] = rel(dx / (d || 1) * v, dz / (d || 1) * v), alt = strike && d < 60 ? gy + Math.max(0, d - 8) * .4 : nav.auto === 'home' && d < 6 ? 0 : Math.max(height(u.x, u.z), height(clamp(u.x + u.vx * 2, -(H2 - 2), H2 - 2), clamp(u.z + u.vz * 2, -(H2 - 2), H2 - 2)), W.hasWater ? W.water : -99) + (u.t.alt || 20); if (strike && v > .5) { L.y += angDiff(L.y, brg) * Math.min(1, dt * 6); L.p = lerp(L.p, 0, dt * 4); const r2 = [0, 1]; return [r2[0], r2[1], clamp((alt - u.y) / 4, -1, 1)]; } return [kx, ky, clamp((alt - u.y) / 6, -1, 1)]; }
  const stand = hostile ? (u.kind === 'veh' ? Math.min(150, (w?.d.range || 150) * .6) : Math.min(70, (w?.d.range || 80) * .5)) : 3; if (d < stand && (nav.los || !hostile || d < stand * .6)) { nav.auto = 0; nav.route = null; say(hostile ? 'In firing position' : 'Arrived', 3); return [0, 0, 0]; }
  if (!nav.route || (nav.rT -= dt) < 0) { nav.route = route(u, gx, gz) || []; nav.ri = 0; nav.rT = 6; if (!nav.route.length) { nav.auto = 0; nav.route = null; say('No way through to there', 3); return [0, 0, 0]; } } let n = nav.route[nav.ri]; while (n && hyp(n.x - u.x, n.z - u.z) < (u.kind === 'veh' ? 4 : 1.4)) n = nav.route[++nav.ri]; if (!n) { nav.route = null; return [0, 0, 0]; }
  const a = Math.atan2(-(n.x - u.x), -(n.z - u.z)); if (u.kind === 'veh') { const da = angDiff(u.yaw, a); return [clamp(-da * 2.2, -1, 1), Math.abs(da) > .8 ? .12 : 1, 0]; } const [kx, ky] = rel(-Math.sin(a), -Math.cos(a)); return [kx, ky, 0];
}
