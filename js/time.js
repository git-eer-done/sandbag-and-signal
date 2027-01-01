// Day Mode, automatic pauses and chained orders. No interface code here, so the rules can be tested on their own.
import { G, hyp } from './util.js';
import { pieces } from './build.js';
import { units, order } from './units.js';
import { projs } from './ballistics.js';
import { height } from './world.js';

// ---------- Day Mode ----------
export const SUN = { noon: ['High noon', 12.2], morning: ['Crisp morning', 8.1], golden: ['Golden hour', 17.1] };
export const PALS = { std: ['Blue and red', '#8fbbe0', '#f08a70', '#1f4f7d', '#c22d12'], deut: ['Blue and orange', '#6db3ff', '#ffb01f', '#0b4f9e', '#b56a00'], trit: ['Teal and magenta', '#4fd6c8', '#ff6fb0', '#0b7468', '#b3195f'], high: ['White and yellow', '#ffffff', '#ffe02e', '#30343a', '#8a7400'] };
export const day = G.day = { on: false, sun: 'noon', dusk: false, lock: true, hi: false, glare: false, studio: false, pal: 'std', hour() { return this.dusk ? 12.55 + 4.75 * Math.sin(G.time / 110 - .9) : SUN[this.sun]?.[1] ?? 12.2; } };
const KEEP = ['on', 'sun', 'dusk', 'lock', 'hi', 'glare', 'studio', 'pal'];
export const dayState = () => Object.fromEntries(KEEP.map(k => [k, day[k]]));
export function setDay(o) { if (!o || typeof o !== 'object') return; for (const k of KEEP) if (o[k] !== undefined) day[k] = k === 'sun' ? (Object.hasOwn(SUN, o.sun) ? o.sun : 'noon') : k === 'pal' ? (Object.hasOwn(PALS, o.pal) ? o.pal : 'std') : !!o[k]; }
G.pal = () => PALS[day.pal];
G.saving.day = { save: dayState, load: setDay };

// ---------- automatic pauses ----------
export const WATCH = { base: 'A new enemy base is spotted', wall: 'A wall is breached', ammo: 'A unit drops below 20% ammunition', drone: 'A drone battery is critical', arty: 'Artillery is incoming' };
export const auto = { base: true, wall: true, ammo: false, drone: false, arty: false, why: '', at: null };
const last = {}; let known = [], t = 0, wallT = -1; const low = new Set();
G.resets.push(() => { known = []; low.clear(); wallT = -1; auto.why = ''; for (const k in last) delete last[k]; });
function stop(k, why, at) {
  if (!auto[k] || G.time - (last[k] ?? -99) < 25 || G.title || G.net?.on || G.rehearsal || G.mode === 'war' || !G.speed) return; last[k] = G.time; auto.why = why; auto.at = at ? { x: at.x, z: at.z } : null;
  G.runSpeed = G.speed; G.speed = 0; G.say(0, 'Paused: ' + why, 'warn', at); G.speedUI?.();
}
export function watch() {
  if (!G.opts.reveal) for (const p of pieces.values()) if (p.side === 1 && p.k0 && !p.def.trap && !p.def.mine && !known.some(q => hyp(q.x - p.x, q.z - p.z) < 130)) { known.push({ x: p.x, z: p.z }); stop('base', 'a new enemy base has been spotted', p); }
  if (G.wallLost && G.wallLost.t > wallT) { if (G.time - G.wallLost.t < 2) stop('wall', 'a wall has been breached', G.wallLost); wallT = G.wallLost.t; }
  for (const u of units) { if (u.side !== 0 || u.dead) continue;
    if (!G.opts.infAmmo && !u.t.fixed && u.w.length) { const a = u.w[0].d.ammo, k = (u.ammo[a] ?? 1) / (u.t.ammo?.[a] || 1); if (k < .2 && !low.has(u.id)) { low.add(u.id); stop('ammo', `${u.call} has under 20% ammunition`, u); } else if (k > .5) low.delete(u.id); }
    if (u.t.drone && u.batt < 45 && u.y > height(u.x, u.z) + 3 && !low.has(-u.id)) { low.add(-u.id); stop('drone', `${u.call} has ${Math.round(u.batt)} seconds of battery left`, u); } else if (u.t.drone && u.batt > 90) low.delete(-u.id); }
  if (auto.arty) { const b = G.base(0); for (const p of projs) if (p.side === 1 && p.w.indirect && p.tof && p.t < 1.2 && hyp(p.x + p.vx * (p.tof - p.t) - b.x, p.z + p.vz * (p.tof - p.t) - b.z) < 90) { stop('arty', 'incoming artillery', b); break; } }
}
G.ticks.push(dt => { if ((t -= dt) < 0) { t = .4; watch(); } });
G.saving.auto = { save: () => Object.fromEntries(Object.keys(WATCH).map(k => [k, auto[k]])), load: o => { for (const k in WATCH) if (o?.[k] !== undefined) auto[k] = !!o[k]; } };

// ---------- orders one after another ----------
// Adds a stop to whatever the unit is already doing. Works while paused, for ground troops, drones and helicopters.
export function chain(u, o) { let q = u.order; if (!q || q.k === 'hold' || q.x === undefined || q.k === 'patrol' || q.k === 'man') return order(u, o); let n = 0; while (q.next && n++ < 24) q = q.next; if (n < 24) q.next = { ...o, now: 1 }; }
export const stops = u => { const l = []; for (let q = u.order; q && q.x !== undefined && q.k !== 'hold' && l.length < 26; q = q.next) l.push(q); return l; };
