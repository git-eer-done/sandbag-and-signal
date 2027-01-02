// Who knows what. Each side holds its own contact list; nothing is visible until a sensor finds it.
import { G, clamp, lerp, rnd, hyp, bearing } from './util.js';
import { height, rayTerrain, W, wx, daylight, treesNear, recolor } from './world.js';
import { rayPieces, near, pieces } from './build.js';
import { smokeBlocks } from './fx.js';

export const newSide = () => ({ contacts: new Map(), stock: {}, met: 0, sat: 0, pow: 0, lost: 0, cp: true, known: 0, power: { gen: 0, use: 0 }, jam: 0, emp: 0 });
export function los(ax, ay, az, bx, by, bz, o = {}) {
  const dx = bx - ax, dy = by - ay, dz = bz - az, l = hyp(dx, dy, dz); if (l < 1) return 1; const x = dx / l, y = dy / l, z = dz / l;
  if (rayTerrain(ax, ay, az, x, y, z, l - 1) < Infinity) return 0; if (!o.radar && rayPieces(ax, ay, az, x, y, z, l - .6, p => p.def.thin || p === o.skip || p === o.skip2)) return 0; if (!o.radar && smokeBlocks(ax, ay, az, bx, by, bz, o.thermal)) return 0;
  let f = 1; if (!o.radar) for (let t = 9; t < l - 3; t += 6) { const h = ay + y * t - height(ax + x * t, az + z * t); if (h > 7) continue; const c = treesNear(ax + x * t, az + z * t); if (c) for (const q of c) if (q.up && q.s) f *= .93; if (f < .1) return 0; } return f;
}
export function camoAt(u) { let c = 0; near(u.x, u.z, 1, p => { if (p.def.camo && hyp(p.x - u.x, p.z - u.z) < p.def.camo * .7 && p.side === u.side) c = Math.max(c, p.def.thermal ? 2 : 1); }); return c; }
export function contact(side, u, conf, src, err = 0) {
  const S = G.sides[side], c = S.contacts.get(u.id); const X = u.x + rnd(-err, err), Z = u.z + rnd(-err, err);
  if (!c) { const n = { u, x: X, z: Z, y: u.y, conf: Math.min(.98, conf), err, t: G.time, src, first: G.time, id: conf > .6 }; S.contacts.set(u.id, n); if (conf > .45) report(side, n); return n; }
  const was = c.conf; c.conf = Math.min(1, Math.max(c.conf, conf * .6) + conf * .25); if (err <= c.err + (G.time - c.t) * 2 + .5) { c.x = X; c.z = Z; c.y = u.y; c.err = err; c.t = G.time; c.src = src; } else c.t = Math.max(c.t, G.time - 3); if (c.conf > .6) c.id = true; if (was < .45 && c.conf >= .45) report(side, c); return c;
}
let lastRep = 0;
function report(side, c) { if (side || c.told || Math.abs(G.time - lastRep) < 1.6) return; lastRep = G.time; c.told = 1; const b = G.base(0), n = c.u.members ? c.u.members.filter(m => m.st < 2).length : 1; G.say(0, `Contact ${bearing(c.x - b.x, c.z - b.z)}, ${Math.round(hyp(c.x - b.x, c.z - b.z) / 10) * 10} m: ${c.id ? G.low(c.u.t) + (c.u.kind === 'inf' ? ', about ' + n : '') : 'unidentified, found by ' + c.src}`, 'contact', c); }
export function sighting(u) { return u.ug && u.side ? !!G.ugView && (G.opts.reveal || G.units.some(v => v.ug && !v.side && !v.dead && hyp(v.x - u.x, v.z - u.z) < 26)) : u.side === 0 || G.opts.reveal || (() => { const c = G.sides[0].contacts.get(u.id); return c && c.conf > .5 && G.time - c.t < 1.6 && c.err < 6; })(); }

function visual(side, s, u) {
  const d = hyp(u.x - s.x, u.z - s.z, u.y - s.y); let r = s.r, th = s.th; if (u.kind === 'air' && u.t.drone && d > r * .75) return 0; if (d > r * 1.3) return 0;
  const day = daylight(), lit = Math.max(G.lit(u.x, u.z), G.irl?.(u.x, u.z, side) ? .7 : 0), light = clamp(day + lit + (s.nv ? .35 : 0) + (u.nv && day < .3 && (s.nv || s.th) ? .5 : 0) + (G.moon ?? .7) * .12 * (1 - wx.cloud)), vis = 1.9 / Math.max(.0012, wx.fog);
  const B = W.b; if (B.sight) r *= B.sight; let e, sig = (u.t.stealth ?? 1) * (G.sigOf?.(u) ?? 1) * (u.disg ? .15 : 1) * (u.under ? .04 : 1); const heat = u.dead ? 0 : u.heat, moving = hyp(u.vx || 0, u.vz || 0) > .6, camo = u.kind === 'air' ? 0 : camoAt(u);
  const eo = r * lerp(.36, 1, light) * (camo ? .32 : 1) * (moving ? 1.12 : .85) * (G.day?.on ? .9 : 1) * (u.flashT > 0 ? 1.7 : 1) * (B.canopy && s.air && u.kind !== 'air' && treesNear(u.x, u.z)?.some(t => t.up && t.s) ? .2 : 1) * (u.kind === 'inf' ? (u.prone || u.supp > .5 ? .6 : .85) : 1.15);
  const ir = th ? r * (G.day?.on ? .8 : 1) * (B.mirage && day > .5 ? .6 : 1) * (B.cold ? 1.15 : 1) * (.5 + .6 * heat) * (camo === 2 ? .3 : 1) : 0; e = Math.max(Math.min(eo, vis), Math.min(ir, vis * 2)) * lerp(1, sig, .75); if (d > e) return 0;
  const f = los(s.x, s.y, s.z, u.x, u.y + (u.kind === 'air' ? 0 : u.kind === 'inf' ? 1.1 : 1.6), u.z, { thermal: ir > eo, skip: s.piece || s.post, skip2: u.piece || u.post }); return f ? clamp((1.15 - d / e) * f * 1.3, .08, 1) : 0;
}
let cur = 0;
function sensorsOf() {
  const l = []; for (const u of G.units) if (!u.dead && !u.ug && u.alive > 0 && !(u.comp && u.comp.opt <= 0)) l.push({ side: u.side, x: u.x, y: u.y + (u.kind === 'air' ? 0 : u.kind === 'inf' ? 1.5 : 2.4), z: u.z, nv: u.nv, r: u.t.sight * (u.asleep ? .35 : 1) * (1 - Math.min(.4, (u.supp || 0) * .4)) * (u.trait === 'Night-blind' && daylight() < .3 ? .6 : 1) * (u.trait === 'Sharp-eyed' ? 1.15 : 1) * (1 - (u.fat || 0) * .35), th: u.t.thermal || u.kind === 'veh' && !u.t.supply, piece: u.piece, post: u.post, k9: u.t.k9, t: 'eo', what: u.call, air: u.kind === 'air' });
  for (const p of pieces.values()) { const s = p.def.sensor; if (s && p.built >= 1 && (p.def.sentry ? p.on !== false : p.live !== false)) l.push({ side: p.side, x: p.x, y: p.y + s.h, z: p.z, r: s.r * (.4 + .6 * p.integ), th: s.t === 'thermal', t: s.t, relay: s.t === 'passive' && [...pieces.values()].some(q => q.def.role === 'relay' && hyp(q.x - p.x, q.z - p.z) < 160), piece: p, what: p.def.name.toLowerCase() }); } return l;
}
let list = [], sweepT = 0;
export function updateSensors(dt) {
  if (cur >= list.length) { list = sensorsOf(); cur = 0; } const n = Math.max(1, Math.ceil(list.length * dt / .45));
  for (let q = 0; q < n && cur < list.length; q++, cur++) {
    const s = list[cur]; if (s.t === 'acoustic') continue; const S = G.sides[s.side]; if (!S) continue;
    for (const u of G.units) {
      if (u.side === s.side || u.dead || u.ug) continue; const c = S.contacts.get(u.id); if (c && c.conf > .9 && G.time - c.t < .35) continue;
      const d = hyp(u.x - s.x, u.z - s.z), v = hyp(u.vx || 0, u.vz || 0);
      if (s.t === 'radar') { if (d < s.r * (u.t.rcs ? .25 + u.t.rcs * .75 : 1) && (u.kind === 'air' || u.kind === 'veh' && v > 1.5) && los(s.x, s.y, s.z, u.x, u.y + 1, u.z, { radar: 1 })) contact(s.side, u, u.t.drone ? .5 : .7, 'radar', u.kind === 'air' ? 2 : 6); }
      else if (s.t === 'passive') { if (d < s.r * (u.t.rcs ? .6 : 1) * (s.relay ? 1.4 : 1) && u.kind === 'air') contact(s.side, u, .6, 'passive radar', 5); }
      else if (s.t === 'seismic') { if (d < s.r && v > .5 && u.kind !== 'air') contact(s.side, u, u.kind === 'veh' ? .5 : .35, 'seismic sensor', 12); }
      else if (s.t === 'sigint') { if (d < s.r && (u.t.drone && !u.t.fiber || u.kind === 'veh') && Math.random() < .12) contact(s.side, u, .35, 'signals intercept', 22); }
      else { if (s.k9 && d < 42) { contact(s.side, u, .7, 'dog patrol', 2); continue; } const q = visual(s.side, s, u); if (q) contact(s.side, u, q, s.what, 0); }
    }
    if (s.t === 'eo' || s.t === 'thermal') near(s.x, s.z, Math.min(s.r, 1.9 / wx.fog), p => { if (p.side !== s.side && !p['k' + s.side] && Math.random() < (p.def.trap ? 0 : .3) && !(p.def.camo) && !(p.def.pop && !(p.rise > .3)) && los(s.x, s.y, s.z, p.x, p.top + .3, p.z, { skip: s.piece, skip2: p }) > .25) { p['k' + s.side] = 1; S.known++; } });
    if (s.t === 'sigint') for (const p of pieces.values()) if (p.side !== s.side && (p.def.emit || p.def.role === 'cp') && p.on && !p['k' + s.side] && hyp(p.x - s.x, p.z - s.z) < s.r && Math.random() < .1) { p['k' + s.side] = 1; G.say(s.side, `Signals intercept: ${p.def.emit ? 'emitter' : 'command radio'} located ${bearing(p.x - s.x, p.z - s.z)}`, 'intel', p); }
  }
  if ((sweepT -= dt) < 0) { sweepT = .5; for (const S of G.sides) for (const [k, c] of S.contacts) { const age = G.time - c.t; if (c.u.dead) { if (age > 1) S.contacts.delete(k); continue; } if (age > 2) { c.conf -= .5 * (S.cp ? .025 : .06); c.err = Math.min(60, c.err + .5 * (hyp(c.u.vx || 0, c.u.vz || 0) > .3 ? 1.6 : .4)); } if (c.conf < .08) S.contacts.delete(k); } }
}
// A loud event. Listeners on the given side may place it by sound.
export function noise(x, z, loud, side, u) {
  const S = G.sides[side]; if (!S) return; const mask = 1 - wx.rain * .3 - clamp(wx.wind / 60) * .4;
  if (!u) return; let e = 999, src = ''; for (const p of pieces.values()) if (p.side === side && p.def.sensor?.t === 'acoustic' && p.on && p.built >= 1) { const d = hyp(p.x - x, p.z - z); if (d < Math.min(p.def.sensor.r, loud * 1.6) * mask) { const q = d * .035 + 2; if (q < e) { e = q; src = 'acoustic array'; } } if (p.side === side && p.def.sensor?.t === 'radar' && p.on && u.indirect) { e = Math.min(e, 4); src = 'counter-battery radar'; } }
  if (e > 900) for (const v of G.units) if (v.side === side && !v.dead && v.kind === 'inf') { const d = hyp(v.x - x, v.z - z); if (d < loud * .55 * mask) { const q = 6 + d * .16; if (q < e) { e = q; src = 'sound of firing'; } } } if (e < 900) contact(side, u, clamp(.62 - e / 60, .12, .55), src, e);
}
export function satPass(side) { let n = 0; for (const p of pieces.values()) if (p.side !== side && !p['k' + side] && !(p.def.camo) && !(p.def.pop && !(p.rise > .3))) { p['k' + side] = 1; n++; } for (const u of G.units) if (u.side !== side && u.kind === 'veh' && !camoAt(u)) { contact(side, u, .7, 'satellite', 3); n++; } return n; }
G.noise = noise;
