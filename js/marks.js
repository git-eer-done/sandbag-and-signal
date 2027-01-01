// Keeps track of every strike, fire mission, bomb and order the player gives: where it is going, how many rounds, when it lands and how it ended.
import { G, clamp, hyp, angDiff } from './util.js';
import { STRIKES, FIRES, WPN } from './data.js';
import { height, H2 } from './world.js';

export const marks = [], pulses = []; let uid = 1;
// Rounds each strike should put down. Strikes without a number finish when their time is up.
const ROUNDS = { cas: 1, buster: 1, naval: 6, harm: 1, cruise: 1, glide: 2, mlrs: 18, barrel: 4, rods: 3 };
const LAST = { cas: 150 / WPN.bomb.v, buster: 150 / WPN.buster.v, naval: 4, harm: 1.1, cruise: 3, glide: 2, mlrs: 5, barrel: 4.2, rods: .3 };
const SIZE = { cas: 18, buster: 14, naval: 26, harm: 14, cruise: 24, glide: 24, mlrs: 45, barrel: 22, rods: 30, cbu: 30, empw: 75, sap: 28, leaf: 65, para: 16, drop: 20, smoke: 16, illum: 60, emp: 24 };
const SAFE = new Set(['tanker', 'sat', 'leaf', 'para', 'drop', 'smoke', 'illum', 'cyber']);
const THING = { cbu: 'Bomblets', para: 'Squads', drop: 'Crates' }, COUNT = { para: 2, drop: 3 };
export const markOf = G.markOf = id => marks.find(m => m.id === id);
const short = s => s.split(',')[0];
const add = m => { Object.assign(m, { id: uid++, t0: G.time, age: 0, landed: 0, fired: 0, fl: [], end: 0 }); marks.push(m); if (marks.length > 60) marks.splice(marks.findIndex(q => q.type === 'order') < 0 ? 0 : marks.findIndex(q => q.type === 'order'), 1); return m; };
export const pulse = G.pulse = (x, z, kind = 'ok', o = {}) => { pulses.push({ x, z, kind, age: 0, ...o }); if (pulses.length > 90) pulses.shift(); };

// Anything that is fired while a mark is in hand belongs to that mark.
G.under = (m, f) => { const was = G.mk; G.mk = m || null; try { return f(); } finally { G.mk = was; } };
G.aimed = (type, kind, x, z, o = {}) => {
  if (G.title) return null; const S = type === 'strike' ? STRIKES[kind] : type === 'fire' ? FIRES[kind] : null, n = o.n ?? ROUNDS[kind] ?? 0; G.tr = 'hit';
  let due = o.due; if (due === undefined) due = type === 'strike' ? S.delay + (LAST[kind] || 0) : 0;
  const m = add({ type, kind, x, z, n, lag: o.lag ?? S?.delay ?? 0, name: o.name || short(S.name), r: o.r || SIZE[kind] || 20, safe: SAFE.has(kind), squads: COUNT[kind], guns: o.guns, far: o.far, due: G.time + due });
  if (o.guns) { const t = o.guns.map(u => { const d = hyp(x - u.x, z - u.z), turn = Math.abs(angDiff(u.yaw + u.tur, Math.atan2(u.x - x, u.z - z))) / .8; return Math.max(turn, u.w[0].next || 0) + u.w[0].d.g + d / 260; }); m.due = G.time + m.lag + (kind === 'tot' ? 8 + Math.max(...o.guns.map(u => u.w[0].d.g + hyp(x - u.x, z - u.z) / 260)) : Math.min(...t)); }
  m.span = Math.max(1, m.due - G.time); pulse(x, z, m.safe ? 'ok' : 'hit', { r: m.r }); return m;
};
G.launched = (m, p) => { m.fired++; m.fl.push(p); p.mk = m; };
// A round arrived.
G.landed = p => { const m = p.mk; if (p.hitMk) return; p.hitMk = 1; m.landed++; m.fl = m.fl.filter(q => q !== p); pulse(p.x, p.z, 'boom', { r: 9 }); if (m.landed === 1) G.buzz?.('land'); };
const say0 = G.say; G.say = (side, text, kind, at) => { if (G.mk && side === 0 && (kind === 'loss' || kind === 'warn')) G.mk.off = text; say0?.(side, text, kind, at); };

const left = p => p.tof ? p.tof - p.t : hyp((p.tgt?.x ?? p.mk.x) - p.x, (p.tgt?.z ?? p.mk.z) - p.z, p.y - height(clamp(p.x, 1 - H2, H2 - 1), clamp(p.z, 1 - H2, H2 - 1))) / (hyp(p.vx, p.vy, p.vz) || 1);
// Seconds until the next round lands.
export function eta(m) { let b = Infinity; if (!m.route) for (const p of m.fl) if (!p.gone) b = Math.min(b, left(p)); return Math.max(0, b < Infinity ? b : m.due - G.time); }

// ---------- troops, vehicles, aircraft and drones ----------
const kindOf = u => u.t.strike ? 'drone' : u.t.drone ? 'drone' : u.kind === 'air' ? 'aircraft' : u.t.boat ? 'boat' : u.kind === 'veh' ? (u.t.arm?.[0] > 400 ? 'tank' : 'vehicle') : u.kind === 'emp' ? 'gun' : 'squad';
export const crowd = l => { const c = {}; for (const u of l) { const k = kindOf(u); c[k] = (c[k] || 0) + 1; } return Object.entries(c).map(([k, n]) => `${n} ${k}${n > 1 && k !== 'aircraft' ? 's' : ''}`).join(', '); };
// Runs an order and remembers which units took it.
G.ordering = (o, f) => {
  const got = [], was = G.om; G.om = (u, q) => got.push({ u, o: q, x: q.x, z: q.z }); try { f(); } finally { G.om = was; }
  const l = got.filter(q => !q.u.dead && q.x !== undefined); for (const q of got) pulse(q.u.x, q.u.z, o.attack ? 'hit' : 'ok', { u: q.u, r: q.u.t.dim ? q.u.t.dim[2] * .8 : 5 });
  if (!l.length) { pulse(o.x, o.z, 'ok', { r: 5, text: o.empty || '' }); G.tr = 'ok'; return null; }
  for (const m of marks) if (m.us) { m.us = m.us.filter(q => !l.some(k => k.u === q.u)); if (!m.us.length && !m.end) m.gone = 1; }
  const us = l.map(q => q.u), dr = us.every(u => u.t.strike); G.tr = o.attack ? 'hit' : 'ok'; pulse(o.x, o.z, G.tr, { r: 7 });
  return add({ type: 'order', kind: o.attack ? 'attack' : 'move', x: o.x, z: o.z, tgt: o.tgt || null, us: l, n: dr ? us.length : 0, drones: dr, name: crowd(us), word: o.word || (o.attack ? 'Attack' : 'Move'), r: o.tgt?.t?.dim ? o.tgt.t.dim[2] * .8 : 5, safe: !o.attack, due: 0, span: 1 });
};
G.droneHit = u => { const m = marks.find(q => q.us?.some(k => k.u === u)); if (!m || !m.drones) return; m.landed++; pulse(u.x, u.z, 'boom', { r: 8 }); G.buzz?.('land'); };
const road = q => { const u = q.u; if (!u.path || !u.path.length || u.kind === 'air') return hyp(u.x - q.x, u.z - q.z); let d = 0, a = u; for (let i = u.pi || 0; i < u.path.length; i++) { d += hyp(u.path[i].x - a.x, u.path[i].z - a.z); a = u.path[i]; } return d; };
const fin = (m, how, text) => { m.end = G.time; m.ended = 0; m.how = how; m.text = text; if (m.type === 'order' || how === 'off') pulse(m.x, m.z, how, { r: 7 }); };
function follow(m) {
  const t = m.tgt, dead = t && (t.dead || t.gone); if (t && !dead) { m.x = t.x; m.z = t.z; }
  if (dead) return fin(m, 'done', 'Target destroyed');
  let best = Infinity, near = Infinity, sent = 0, fight = 0; m.us = m.us.filter(q => {
    const u = q.u; if (t && !dead) { q.x = t.x; q.z = t.z; } const d = hyp(u.x - q.x, u.z - q.z); if (u.dead) { q.lost = 1; return false; } if (u.order === q.o) { q.seen = 1; sent++; } else if (q.seen || q.o.p && u.post === q.o.p) { if (u.post && u.post === q.o.p || d < 16 || q.o.k === 'tun') m.came = 1; return false; } else if (G.time - m.t0 > 14) return false;
    if (q.seen && d < (u.t.fixed ? 130 : u.kind === 'air' ? 16 : 5) && !t) { m.came = 1; return false; }
    const R = Math.max(0, ...u.w.map(w => w.d.range || 0)); if (t && !u.t.strike && d < R && (u.tgt === t || u.kind === 'air')) fight = 1; near = Math.min(near, d); best = Math.min(best, road(q) / Math.max(1, (u.t.speed || 2) * (u.t.strike ? 1 : .85))); return true;
  });
  m.sent = sent; m.fight = fight; m.dist = near; m.left = best; if (m.us.length) return;
  if (m.drones) return m.landed ? fin(m, 'done', `${m.landed} of ${m.n} drone${m.n > 1 ? 's' : ''} hit`) : m.came ? fin(m, 'done', 'Arrived') : fin(m, 'off', m.n > 1 ? 'Drones lost' : 'Drone lost'); if (m.came) return fin(m, 'done', m.kind === 'attack' ? 'In position' : 'Arrived'); m.gone = 1;
}
const was = { strike: 'Complete', bomb: 'Complete', fire: 'Complete' };
function tick() {
  for (const m of marks) {
    if (m.end) continue; if (m.type === 'order') { follow(m); continue; } m.fl = m.fl.filter(p => !p.gone); const T = G.time - m.t0;
    if (m.off && !m.fl.length && !m.landed) { fin(m, 'off', m.off); continue; } if (m.far) { if (G.time > m.due) fin(m, 'done', 'On target'); continue; } if (T < m.lag || m.fl.length) { m.last = G.time; continue; }
    if (!m.n) { if (T > m.lag + .1) { fin(m, 'done', THING[m.kind] ? `${THING[m.kind]} away` : was[m.type]); G.buzz?.('land'); } continue; }
    if (m.fired >= m.n || m.guns && T > m.lag + .2 && m.guns.every(u => u.dead || u.mission?.mk !== m.id) || G.time - (m.last ?? m.t0) > (m.guns ? 45 : 6)) { if (G.time - m.last < .1) continue; m.landed ? fin(m, 'done', m.n > 1 ? `${m.landed} of ${m.n} landed` : 'Impact') : fin(m, 'off', m.fired ? 'Shot down or missed' : 'No rounds fired'); }
  }
  for (let i = marks.length - 1; i >= 0; i--) if (marks[i].gone || marks[i].end && G.time > marks[i].end + 4) marks.splice(i, 1);
}
G.ticks.push(tick); G.resets.push(() => { marks.length = pulses.length = 0; G.mk = null; });
// What to write beside a mark.
export function status(m) {
  if (m.end) return m.text; if (m.type === 'order') { const far = m.dist < Infinity ? `${Math.round(m.dist)} m` : ''; if (!m.sent) return 'Order sent'; if (m.fight) return 'Engaging'; return m.left < Infinity ? `${m.drones ? '' : 'about '}${clock(m.left)}, ${far}` : far; }
  const s = clock(eta(m)); if (m.landed) return m.fl.length || m.fired < m.n ? `${m.landed} of ${m.n} landed` : `${m.landed} landed`; if (m.fl.length) return `Incoming, ${s}`; if (m.guns && G.time - m.t0 > m.lag && m.due <= G.time) return 'Guns aiming'; return m.n > 1 ? `${m.n} rounds in ${s}` : m.squads ? `${m.squads === 2 ? '2 squads' : '3 crates'} in ${s}` : `In ${s}`;
}
export const clock = s => s < 90 ? `${Math.ceil(s)} s` : `${Math.round(s / 60)} min`;
