// Leases and taxes, missions you make yourself, a fortress inspection, instant perimeters and kilometer viaducts.
import { G, clamp, hyp } from './util.js';
import { pieces, FORTS, ring, seg, blockAt } from './build.js';
import { units } from './units.js';
import { WPN, PIECE } from './data.js';
import { height, W } from './world.js';
import { civ } from './systems.js';
import { village } from './village.js';
import { cmd, objective, compose, sendGroup } from './game.js';

// ---------- who runs the quarry, the depot and the power line ----------
export const TAX = [['None', 0, 0], ['Light', 1.5, 1.8], ['Medium', 3, 3.6], ['Heavy', 5, 8]], econ = { tax: 0, grid: 0, lease: [0, 0] };
const spare = () => { const p = G.sides[0].power || {}; return (p.gen || 0) - (p.use || 0); };
G.siteRate = (s, d) => { const i = G.sites.indexOf(s); if (!econ.lease[i]) return d / 15; if (G.time >= econ.lease[i]) { econ.lease[i] = 0; G.say(0, `The lease on the ${s.n.toLowerCase()} has ended. You run it again`, 'info', s); return 0; } return d / 60; };
export function lease(i) { const s = G.sites?.[i]; if (!s || s.o !== 0 || econ.lease[i]) return false; econ.lease[i] = G.time + 360; G.sides[0].stock.req += 16; G.say(0, `${s.n} leased for six minutes: 16 requisition now, 1 a minute after`, 'good', s); return true; }
export const taxNow = () => TAX[econ.tax][1] * clamp(civ.standing / 60, .1, 1.2);
let et = 0; function tickEcon(dt) {
  if ((et += dt) < 1) return; const d = et; et = 0; if (G.title || G.opts.free || G.mode === 'war' || G.net?.guest) return; const k = G.sides[0].stock;
  G.sites?.forEach((s, i) => { if (econ.lease[i] && s.o === 1) { econ.lease[i] = 0; k.req = Math.max(0, k.req - 8); G.say(0, `The tenant of the ${s.n.toLowerCase()} was driven out and claims 8 requisition back`, 'loss', s); } });
  if (econ.tax && village.on) { k.req += taxNow() * d / 60; civ.standing = clamp(civ.standing - TAX[econ.tax][2] * d / 60, 0, 100); village.m = clamp(village.m - TAX[econ.tax][2] * d / 90, -100, 100); if (civ.standing < 18) { econ.tax = 0; G.say(0, 'The village refuses to pay any more tax', 'loss', village); } }
  if (econ.grid && village.on && spare() >= 10) { k.req += d / 30; civ.standing = clamp(civ.standing + d / 80, 0, 100); }
}

// ---------- missions ----------
export const GOAL = { cp: 'Destroy the enemy command post', kills: 'Destroy a number of enemy units', aa: 'Destroy every enemy air defense', reach: 'Bring a unit to the enemy command post', hold: 'Hold out for some minutes' }, LOSE = { cp: 'Your command post falls', time: 'Time runs out', men: 'You lose too many units', none: 'Nothing, play until it is done' };
export const mission = { title: '', text: '', goal: 'cp', n: 10, lose: 'cp', m: 5, atk: 0, on: 0, t0: 0, k0: 0, l0: 0, next: 0, a0: 0 };
const isAA = p => p.def.wpn?.some(w => WPN[w]?.aa), foeAA = () => [...pieces.values()].filter(p => p.side === 1 && p.built > .5 && isAA(p)).length, foeCp = () => [...pieces.values()].some(p => p.side === 1 && p.def.role === 'cp' && p.integ > .05), myCp = () => [...pieces.values()].some(p => p.side === 0 && p.def.role === 'cp' && p.integ > .05);
export function missionReady(m = mission) { if (m.goal === 'cp' || m.goal === 'reach') { if (!foeCp()) return 'Add an enemy base with a command post first, under Forces'; } if (m.goal === 'aa' && !foeAA()) return 'The enemy has no air defenses. Add a base with them under Forces'; if (m.goal === 'kills' && !units.some(u => u.side === 1 && !u.dead) && !m.atk) return 'There is nobody to fight. Add an enemy base or turn on attacks'; if (m.lose === 'cp' && !myCp()) return 'Build a command post of your own first'; return ''; }
export function beginMission() { Object.assign(mission, { on: 1, t0: G.time, k0: G.sides[1].lost, l0: G.sides[0].lost, a0: foeAA(), next: G.time + 25 }); G.opts.reveal = false; G.phase = 'fight'; if (mission.atk && !cmd[1]) G.newCmd?.(1, 'armor', 0); }
const left = () => Math.max(0, mission.m * 60 - (G.time - mission.t0)), clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
function end(win, why) { mission.on = 0; G.missionOver?.(win, why, { t: G.time - mission.t0, kills: G.sides[1].lost - mission.k0, lost: G.sides[0].lost - mission.l0 }); }
export function missionText() { const m = mission, k = G.sides[1].lost - m.k0; objective.text = m.title || GOAL[m.goal]; objective.sub = [m.goal === 'kills' ? `${Math.min(k, m.n)} of ${m.n} destroyed` : m.goal === 'aa' ? `${foeAA()} air defenses left` : m.title ? GOAL[m.goal] : '', m.goal === 'hold' || m.lose === 'time' ? `${clock(left())} left` : '', m.lose === 'men' ? `${Math.max(0, m.n - (G.sides[0].lost - m.l0))} losses allowed` : ''].filter(Boolean).join(', ') || 'Mission under way'; }
let mt = 0; function tickMission(dt) {
  const m = mission; if (!m.on || (mt += dt) < .5) return; mt = 0;
  if (m.atk && G.time > m.next && cmd[1]) { m.next = G.time + 80; sendGroup(cmd[1], compose(cmd[1].P, 30 + m.atk * 30), { edge: true }); G.say(0, 'The enemy is sending another attack', 'warn'); }
  if (m.lose === 'cp' && !myCp()) return end(false, 'Your command post was destroyed'); if (m.lose === 'men' && G.sides[0].lost - m.l0 >= m.n) return end(false, 'You lost too many units');
  if (m.goal === 'cp' && !foeCp()) return end(true, 'The enemy command post is destroyed'); if (m.goal === 'kills' && G.sides[1].lost - m.k0 >= m.n) return end(true, `${m.n} enemy units destroyed`); if (m.goal === 'aa' && !foeAA()) return end(true, 'The enemy has no air defenses left');
  if (m.goal === 'reach') { const c = G.base(1); if (c.def && units.some(u => u.side === 0 && !u.dead && !u.ug && u.alive !== 0 && hyp(u.x - c.x, u.z - c.z) < 16 && u.y - height(u.x, u.z) < 9)) return end(true, 'You reached the enemy command post'); }
  if (left() <= 0) { if (m.goal === 'hold') return end(true, `You held for ${m.m} minutes`); if (m.lose === 'time') return end(false, 'Time ran out'); }
}

// ---------- inspection ----------
export function grade(side = 0) {
  const b = G.base(side), P = [...pieces.values()].filter(p => p.side === side && p.built > .5 && p.integ > .1), U = units.filter(u => u.side === side && !u.dead && u.alive !== 0), out = [], add = (n, v, tip) => out.push({ n, v: clamp(Math.round(v), 0, 100), tip });
  let shut = 0; const open = []; for (let i = 0; i < 36; i++) { const a = i / 36 * Math.PI * 2; let hit = 0; for (let r = 8; r < 75 && !hit; r += 1) { const x = b.x + Math.sin(a) * r, z = b.z - Math.cos(a) * r, h = height(x, z), p = blockAt(x, z, h, .5); if (p && p !== b && p.side === side && p.def.role !== 'cp') hit = 1; } if (hit) shut++; else open.push(i); }
  const dir = i => ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest'][Math.round(i / 36 * 8) % 8], where = l => { const c = {}; for (const i of l) c[dir(i)] = (c[dir(i)] || 0) + 1; return Object.entries(c).sort((a, b) => b[1] - a[1])[0]?.[0]; };
  add('Walls all the way round', shut / 36 * 100, open.length ? `The widest gap is to the ${where(open)}.` : 'Closed on every side.');
  const guns = [...P.filter(p => p.def.wpn).map(p => ({ x: p.x, z: p.z, w: p.def.wpn })), ...U.filter(u => u.kind !== 'air').map(u => ({ x: u.x, z: u.z, w: u.t.wpn || [] }))], cover = f => { let n = 0; const miss = []; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, x = b.x + Math.sin(a) * 90, z = b.z - Math.cos(a) * 90, c = guns.filter(g => g.w.some(w => WPN[w] && f(WPN[w]) && (WPN[w].range || 0) >= hyp(g.x - x, g.z - z))).length; n += Math.min(1, c / 3); if (c < 3) miss.push(i * 3); } return [n / 12 * 100, miss]; };
  { const [v, m] = cover(w => !w.indirect); add('Firepower on every side', v, m.length ? `Fewest weapons reach the ${where(m)}.` : 'At least three weapons reach every direction.'); } { const [v, m] = cover(w => (w.pen || 0) >= 350); add('Stopping tanks', v, m.length ? 'Add anti-tank missiles or tanks. Three should reach each side.' : 'Tanks meet three weapons from any side.'); }
  const aa = P.filter(isAA).length + U.filter(u => (u.t.wpn || []).some(w => WPN[w]?.aa)).length * .5, aps = P.filter(p => p.def.aps || p.def.role === 'aps' || p.def.role === 'laser').length; add('Aircraft and drones', aa * 22 + aps * 12, aa * 22 + aps * 12 >= 100 ? 'Several layers cover the sky.' : 'Add missiles, fast guns, or anti-drone lasers.');
  const sn = new Set(P.filter(p => p.def.sensor && p.live !== false).map(p => p.def.sensor.t)); add('Seeing them first', sn.size * 25 + Math.min(25, P.filter(p => p.def.sensor).length * 5), sn.size >= 4 ? 'Four or more kinds of sensor.' : 'Mix radar, cameras, sound and seismic sensors.');
  const pw = G.sides[side].power || {}, big = Math.max(0, ...P.map(p => p.def.gen || 0)); add('Power with a spare', !pw.use ? (pw.gen ? 100 : 60) : pw.gen >= pw.use + big ? 100 : pw.gen >= pw.use ? 65 : pw.gen / pw.use * 50, !pw.use ? 'Nothing here needs power yet.' : pw.gen >= pw.use + big ? 'You can lose your largest generator and stay on.' : pw.gen >= pw.use ? 'Losing one generator would cause a blackout.' : 'You are short of power now.');
  const need = ['ammo', 'fuel', 'aid'], has = need.filter(r => P.some(p => p.def.role === r)); add('Ammunition, fuel and medics', has.length / 3 * 100, has.length === 3 ? 'All three are on site.' : `Missing: ${need.filter(r => !has.includes(r)).map(r => ({ ammo: 'a magazine', fuel: 'fuel storage', aid: 'an aid station' }[r])).join(', ')}.`);
  const obs = P.filter(p => ['Obstacles', 'Traps'].includes(p.def.cat) || p.def.mine).length; add('Slowing them down', obs * 4, obs >= 25 ? 'Attackers have a lot to get through.' : 'Lay wire, mines and tank obstacles outside the walls.');
  const total = Math.round(out.reduce((a, q) => a + q.v, 0) / out.length); return { total, mark: total >= 94 ? 'A' : total >= 84 ? 'B' : total >= 68 ? 'C' : total >= 48 ? 'D' : 'E', rows: out };
}

// ---------- layouts made on the spot ----------
export function perimeter({ wall = 'ws12', tower = '', size = 40, gate = true } = {}) {
  const o = [], w = PIECE[wall].size[0], n = Math.max(2, Math.round(size * 2 / w)), h = n * w / 2; const line = (ax, az, bx, bz, cut) => { const L = hyp(bx - ax, bz - az); if (cut) { const ux = (bx - ax) / L, uz = (bz - az) / L, m = L / 2; seg(o, wall, ax, az, ax + ux * (m - 7), az + uz * (m - 7)); seg(o, wall, ax + ux * (m + 7), az + uz * (m + 7), bx, bz); o.push({ t: 'gateH', dx: (ax + bx) / 2, dz: (az + bz) / 2, r: Math.atan2(-uz, ux) }); } else seg(o, wall, ax, az, bx, bz); };
  line(-h, -h, h, -h); line(h, -h, h, h); line(h, h, -h, h, gate); line(-h, h, -h, -h); const t = tower && PIECE[tower] ? tower : ''; for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) if (t) o.push({ t, dx: x * h, dz: z * h, r: z > 0 ? Math.PI : 0 });
  if (t && h > 45) for (const [x, z] of [[0, -1], [1, 0], [-1, 0]]) o.push({ t, dx: x * h, dz: z * h, r: 0 }); return o;
}
export const UP = 14, viaduct = (ramps = true) => { const o = []; for (let i = -21; i < 21; i++) { const j = ramps && (i === -4 || i === 3); o.push({ t: j ? 'viaJ' : 'viaD', dx: (i + .5) * 24, dz: 0, dy: UP - 61.2, r: 0 }); if (j) for (let k = 0; k < 11; k++) o.push({ t: 'viaR', dx: (i + .5) * 24, dz: 18 + k * 24, dy: UP - 61.2 - k * 3.24, r: -Math.PI / 2 }); } return o; };
FORTS.viaduct = { name: 'Viaduct, 1 km, with ramps', r: 0, sand: 1, via: 1, make: () => viaduct(true) };

// ---------- save, load, tick ----------
G.saveMore = () => ({ econ: { ...econ, lease: econ.lease.map(t => Math.max(0, Math.round(t - G.time))) }, mission: { ...mission, on: 0 }, add: Object.fromEntries(Object.entries(G.saving).map(([k, v]) => [k, v.save()])) });
export function setMission(q) { if (!q || typeof q !== 'object') return; const s = (v, n) => String(v ?? '').slice(0, n); Object.assign(mission, { title: s(q.title, 50), text: s(q.text, 400), goal: Object.hasOwn(GOAL, q.goal) ? q.goal : 'cp', lose: Object.hasOwn(LOSE, q.lose) ? q.lose : 'cp', n: clamp(+q.n || 10, 1, 200), m: clamp(+q.m || 5, 1, 60), atk: clamp(+q.atk || 0, 0, 3), on: 0 }); }
G.loadMore = o => { if (!o) return; if (o.econ) { econ.tax = clamp(o.econ.tax | 0, 0, 3); econ.grid = o.econ.grid ? 1 : 0; econ.lease = [0, 1].map(i => +o.econ.lease?.[i] > 0 ? G.time + +o.econ.lease[i] : 0); } setMission(o.mission); if (o.add) for (const k in G.saving) if (o.add[k] !== undefined) G.saving[k].load(o.add[k]); };
export function resetMore() { Object.assign(econ, { tax: 0, grid: 0, lease: [0, 0] }); setMission({}); }
export function tickMore(dt) { tickEcon(dt); tickMission(dt); }
Object.assign(G, { tickMore, resetMore, missionText: () => { if (mission.on) missionText(); } }); void [ring, W];
