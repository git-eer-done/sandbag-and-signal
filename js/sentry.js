// Sentries: guns and cameras that stand guard with nobody behind them. They doze until something comes near, run on a battery when the
// power fails, and keep to the distance and direction they are given. Each setting is stored on the piece, so it is saved and copied with it.
import { G, clamp, rnd, hyp, angDiff, lerp, bearing, TAU } from './util.js';
import { WPN } from './data.js';
import { W, H2, height } from './world.js';
import { pieces } from './build.js';
import { units, order } from './units.js';
import { ABIL } from './systems.js';

export const AWAKE = 180, DOZE = 1800, LINK = 120, EYE = 190, MEND = 12; // seconds on battery while tracking, seconds while dozing, meters, meters, seconds to refit a gun
export const DIST = [[1, 'full range'], [.5, 'half range'], [.25, 'close range']], WAY = [['all around', null], ['the front half', Math.PI / 2], ['the front only', Math.PI / 4]];
const list = []; let lT = 0, tT = 0, fT = 0;
const relist = () => { list.length = 0; for (const p of pieces.values()) if (p.def.sentry) list.push(p); };
const reachOf = p => Math.max(0, ...(p.def.wpn || []).map(k => WPN[k].range));
export function setSentry(p, k) { if (k === 'gd') p.gd = ((p.gd || 0) + 1) % DIST.length; else if (k === 'ga') p.ga = ((p.ga || 0) + 1) % WAY.length; aim(p); } G.setSentry = setSentry;
// What the gun behind a sentry may look at. units.js picks its targets within these.
function aim(p) { const u = p.unit; if (!u) return; u.reach = p.gd ? reachOf(p) * DIST[p.gd][0] : 0; const w = WAY[p.ga || 0][1]; u.arc = w ? { a: p.r, w } : null; }
// The nearest enemy this side knows about, within r.
function nearest(p, r) { let b = null, bd = r; for (const c of G.sides[p.side]?.contacts.values() || []) { const v = c.u; if (v.dead || v.t.civ || G.time - c.t > 2.5 || c.conf < .3) continue; const d = hyp(v.x - p.x, v.z - p.z); if (d < bd && !(p.ga && Math.abs(angDiff(p.r, Math.atan2(-(v.x - p.x), -(v.z - p.z)))) > WAY[p.ga][1])) { bd = d; b = v; } } return b; }
// One message for a whole line of sentries, not one each.
const told = {}; const tell = (k, t, ...a) => { if (G.time - (told[k] ?? -99) < 45 && G.time >= told[k]) return; told[k] = G.time; G.say(0, t, ...a); };
export function power(p, d, busy) {
  p.bat ??= 1; const was = p.bat, mine = p.side === 0 && !G.title; if (p.live) { p.bat = Math.min(1, p.bat + d / 90); if (p.onB) p.onB = 0; return; } if (p.cut || p.emp > G.time || G.opts.infAmmo) return;
  p.bat = Math.max(0, p.bat - d / (busy ? AWAKE : DOZE)); if (!p.onB) { p.onB = 1; if (mine && G.time > 20) tell('on', 'Sentries are running on their batteries', 'warn', p); }
  if (mine && was > .2 && p.bat <= .2) tell('low', 'A sentry has little battery left', 'warn', p); if (was > 0 && !p.bat) { p.on = false; if (mine) tell('flat', 'A sentry has a flat battery. It is blind until power returns', 'loss', p); }
}
export function tickSentries(d) {
  for (const p of list) {
    if (p.gone || p.built < 1) continue; const u = p.unit, D = p.def, on = p.on !== false && !(p.emp > G.time), held = u && G.possess === u; let busy = false;
    // A gun that is shot up counts as damage to its mount, so engineers and Repair everything bring it back.
    if (D.wpn && !u) { if (!p.broke) { p.broke = 1; p.integ = Math.min(p.integ, .5); G.tintPiece?.(p); } else if (p.integ > (G.iron ? .83 : .96) && (p.mend = (p.mend || 0) + d) > MEND) { p.broke = p.mend = 0; G.crewPiece(p); aim(p); } p.wake = 0; if (D.pop) p.rise = 1; continue; }
    if (D.wpn && u && !u.dead) {
      if (u.reach === undefined) aim(p); const t = on ? u.tgt : null, near = D.pop && on && nearest(p, u.reach || reachOf(p) * .7); busy = !!t || held;
      // Waking takes a moment, unless a watch sentry has already raised the alarm.
      if (t && !p.wake) p.wake = G.time + (p.alT > G.time ? .15 : 1.1); if (t) p.seen = G.time; else if (p.wake && !(G.time - p.seen < 10)) p.wake = 0;
      if (D.pop) { const up = on && u.roe !== 'hold' && (t || near || held || p.alT > G.time || G.time - (p.seen ?? -99) < 12); p.rise = clamp((p.rise || 0) + (up ? d : -d) / 1.1); u.under = p.rise < .5; if (near) busy = true; }
      u.doze = !on || !held && !(p.wake && G.time >= p.wake) || D.pop && p.rise < .95;
    } else if (D.sensor && on) {
      const t = p.eye = nearest(p, EYE); busy = !!t; if (t) { for (const q of list) if (q !== p && q.side === p.side && hyp(q.x - p.x, q.z - p.z) < LINK) q.alT = G.time + 15; if (!(G.time - (p.told ?? -99) < 30)) { p.told = G.time; if (p.side === 0) { G.say(0, `Watch sentry: ${t.kind === 'air' ? 'something in the air' : t.kind === 'inf' ? 'movement' : 'a vehicle'} ${bearing(t.x - p.x, t.z - p.z)}`, 'warn', { x: t.x, z: t.z }); G.audio?.click?.(1200); } } }
    }
    power(p, d, busy);
  }
  // A walking sentry paces a ring around the spot it was told to hold.
  for (const u of units) { if (!u.t.guard || u.dead) continue; if (u.order.k !== 'hold') { if (!u.order.beat) u.gp = null; continue; } u.gp ||= { x: u.x, z: u.z, t: G.time + rnd(4, 9) }; if (u.still || u.tgt || G.possess === u || u.emp > G.time || u.roe === 'hold' || G.time < u.gp.t) continue; const g = u.gp, a = rnd(TAU), r = rnd(5, 12), x = clamp(g.x + Math.sin(a) * r, -(H2 - 4), H2 - 4), z = clamp(g.z + Math.cos(a) * r, -(H2 - 4), H2 - 4); g.t = G.time + rnd(7, 14); if (Math.abs(height(x, z) - height(g.x, g.z)) < 3 && !(W.hasWater && height(x, z) < W.water + .3)) { order(u, { k: 'move', x, z, beat: 1, now: 1 }); u.gp = g; } }
}
G.ticks.push(dt => { if ((lT -= dt) < 0) { lT = .8; relist(); } if ((tT += dt) < .12) return; const d = tT; tT = 0; tickSentries(d); });
G.resets.push(() => { for (const k in told) delete told[k]; list.length = 0; lT = tT = 0; });
// Heads droop when the power is gone, the watch sentry sweeps, and the pop-up gun rides its lift.
G.frames.push((sdt, rdt) => {
  if (!sdt && (fT -= rdt) < 0) { fT = .3; relist(); } // while paused, new sentries still show properly
  for (const p of list) { const o = p.obj; if (!o || p.gone) continue; const D = p.def, on = p.on !== false && !(p.emp > G.time) && (!D.wpn || !!p.unit); if (D.pop) o.position.y = p.y + D.muz - (1 - (p.rise || 0)) * 1.1; if (D.sensor) { const t = on && p.eye, a = t ? Math.atan2(-(t.x - p.x), -(t.z - p.z)) : on ? p.r + Math.sin(G.time * .45 + p.id) * (p.ga ? WAY[p.ga][1] : 2.4) : o.rotation.y; o.rotation.y += angDiff(o.rotation.y, a) * Math.min(1, rdt * 3); }
    if (!on || !(p.unit?.tgt) && D.wpn && G.possess !== p.unit) o.rotation.x = lerp(o.rotation.x, on ? 0 : -.34, Math.min(1, rdt * 2)); }
});
ABIL.pace = { name: 'Stand still', ok: u => !!u.t.guard, run(u) { u.still = !u.still; if (u.still && u.order.beat) order(u, { k: 'hold', now: 1 }); G.toast?.(u.still ? 'Stands still and watches' : 'Paces around its post'); } };
