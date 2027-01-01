// What a target is, what can hurt it, where it is weak, and who should deal with it.
import { G, clamp, hyp } from './util.js';
import { WPN, MAT, FIRES, STRIKES, AMMO, UNIT } from './data.js';
import { pieces, near } from './build.js';
import { units, order, mission } from './units.js';
import { sighting } from './sensors.js';

export const foe = s => s !== 0 && s !== 'n' && s !== undefined;
export const visible = o => o.isPiece ? !!(o.k0 || G.opts.reveal) : sighting(o);
const hardness = p => { const s = p.def.size, t = Math.max(.1, Math.min(...s.filter(v => v > .05)) * (p.def.solid ?? (p.def.thin ? .05 : 1))); return Math.min(t, 6) * (MAT[p.mat]?.rha || 20); };
// Broad class of a target, in words a player can act on.
export function classOf(o) {
  if (o.isPiece) { const n = hardness(o), r = o.def.role; if (['fuel', 'ammo', 'refine'].includes(r)) return { k: 'soft', need: n, n: 'Explosive store' }; if (o.def.wpn && o.def.cat === 'Weapons') return { k: 'soft', need: Math.min(n, 30), n: 'Gun or missile position' }; if (o.def.thin || n < 25) return { k: 'soft', need: n, n: 'Light structure' }; if (n > 380 || o.def.bury) return { k: 'hard', need: n, n: 'Hardened structure' }; return { k: 'mid', need: n, n: 'Fortified structure' }; }
  if (o.kind === 'air') return o.t.drone ? { k: 'drone', need: 0, n: 'Small drone' } : { k: 'air', need: 0, n: o.t.rcs < .2 ? 'Stealth aircraft' : 'Aircraft' };
  if (o.kind === 'veh') { const a = o.t.arm, f = a[0]; return { k: f >= 90 ? 'armor' : 'light', need: f, side: a[1], top: a[3], era: o.era > 0, n: f >= 400 ? 'Heavy armor' : f >= 90 ? 'Medium armor' : f >= 25 ? 'Light armor' : 'Unarmored vehicle' }; }
  if (o.kind === 'emp') return { ...classOf(o.piece || { isPiece: 1, def: { size: [3, 1.5, 3] }, mat: 'sandbag' }), crew: 1 }; return { k: 'inf', need: 0, n: o.post ? 'Infantry in a fortified post' : 'Infantry' };
}
// 2 = effective, 1 = marginal, 0 = useless.
export function match(w, o) {
  if (typeof w === 'string') w = WPN[w]; if (!w) return 0; const c = classOf(o), he = w.he || 0;
  if (w.sonic) return c.k === 'inf' ? 2 : 0; if (w.foam) return c.k === 'armor' || c.k === 'light' ? 2 : 0; if (w.emp) return c.k === 'drone' || c.k === 'light' || c.k === 'armor' ? 2 : 0; if (w.net) return c.k === 'drone' ? 2 : 0;
  if (c.k === 'drone') return w.aa ? 2 : w.rof >= 4 || w.shot ? 1 : 0; if (c.k === 'air') return w.aaOnly ? 2 : w.aa ? 1 : 0; if (w.aaOnly) return 0;
  if (c.k === 'inf') return he >= .3 && !w.heat_ || w.rof >= 1.2 || w.dmg < 4 || w.thermo || w.fire ? 2 : 1;
  if (c.k === 'armor' || c.k === 'light') { if (w.top) return w.pen > c.top ? 2 : 0; if (w.heat_ && c.era && !w.tandem) return w.pen > c.need ? 1 : 0; if (w.pen > c.need) return 2; if (w.pen > c.side) return 1; if (w.indirect) return (w.pen || 0) > (c.top || 0) && he >= 3 ? c.k === 'light' ? 2 : 1 : 0; return he >= 60 ? 2 : 0; }
  if (w.bomb && w.delay || he >= 200) return 2; if (c.k === 'hard') return w.pen > c.need && he > 1 ? 2 : he >= 60 || w.pen > c.need ? 1 : 0; if (c.k === 'mid') return he >= 8 || he > 1 && w.pen > c.need ? 2 : he >= .8 || w.pen > c.need && w.dmg >= 4 ? 1 : 0; return he >= .3 || w.dmg >= 3 || w.fire ? 2 : w.dmg >= 1.5 ? 1 : 0;
}
const SHELL = { he: WPN.how155, tot: WPN.how155, prec: { ...WPN.how155, pen: 900, top: 1 }, cluster: { he: .5, pen: 70, top: 1, rof: 9, dmg: 4 }, flech: { he: .5, rof: 9, dmg: 1 }, wp: { fire: 1, he: .2, rof: 9, dmg: 1 }, burst: { he: 3, rof: 9, dmg: 2 }, top: { ...WPN.how155, pen: 900, top: 1, he: 2 } };
const AIRW = { cas: WPN.bomb, buster: WPN.buster, naval: WPN.how155, cruise: WPN.buster, wcruise: WPN.buster, cbu: { he: .5, pen: 70, top: 1, rof: 9, dmg: 4 }, glide: WPN.buster, mlrs: { ...WPN.how155, rof: 9 }, rods: { he: 400, pen: 4000, bomb: 1, delay: 1, dmg: 40 } };
export function matchFire(kind, o) { if (['harm', 'arad'].includes(kind)) return o.isPiece && o.def.emit ? 2 : 0; if (['cyber', 'emp'].includes(kind)) return o.isPiece && (o.def.power || o.def.gen) ? 2 : 0; const w = SHELL[kind] || AIRW[kind]; return w ? match(w, o) : -1; }
// Everything on hand, sorted by how well it suits the target.
export function compat(o) {
  const own = new Map(); for (const u of units) if (u.side === 0 && !u.dead && u.alive) { for (const w of u.w) if (G.opts.infAmmo || u.ammo[w.d.ammo] > 0) own.set(w.d.name, Math.max(own.get(w.d.name) ?? 0, match(w.d, o))); if (u.t.strike && !u.t.emp) own.set('Strike drones', o.kind === 'air' ? 0 : match(WPN.fpvHit, o) || 1); }
  const k = G.sides[0].stock; for (const s of ['cas', 'buster', 'cruise']) if (STRIKES[s] && (G.opts.free || k.req >= STRIKES[s].req)) own.set(STRIKES[s].name.split(',')[0], matchFire(s, o)); return [...own].sort((a, b) => b[1] - a[1]);
}
export const wordFor = (v, o) => { const c = classOf(o); return v === 2 ? 'Will destroy it' : v === 1 ? c.k === 'armor' || c.k === 'light' ? 'Only from the side or rear' : 'Damages it slowly' : v === 0 ? c.k === 'air' || c.k === 'drone' ? 'Cannot reach aircraft' : 'Will not get through' : ''; };
// How sure we are, in three words.
export function sure(o) { if (G.opts.reveal || o.isPiece) return ['Confirmed', 2]; const c = G.sides[0].contacts.get(o.id); if (!c) return ['Unidentified', 0]; return c.id && c.conf > .7 ? ['Confirmed', 2] : c.conf > .42 ? ['Probable', 1] : ['Unidentified', 0]; }
export function threat(o) {
  const ws = (o.isPiece ? o.def.wpn || [] : o.t.wpn || []).map(k => WPN[k]).filter(Boolean), r = { gun: 0, air: 0, min: 0, radar: 0 }; for (const w of ws) { if (w.aaOnly) r.air = Math.max(r.air, w.range); else r.gun = Math.max(r.gun, Math.min(w.range || 0, 900)); if (w.aa) r.air = Math.max(r.air, w.range); if (w.minR) r.min = Math.max(r.min, w.minR); }
  const s = o.isPiece ? o.def.sensor : null; if (s) r.radar = s.r; else if (!o.isPiece) r.see = o.t.sight; if (o.isPiece && o.def.jam) r.jam = o.def.jam; return r;
}
const KIND = o => { if (o.isPiece) { const d = o.def, r = d.role; if (d.wpn?.some(k => WPN[k]?.aa)) return 'aa'; if (d.emit || d.sensor?.t === 'radar' || d.jam) return 'aa'; if (r === 'cp') return 'cmd'; if (['fuel', 'refine'].includes(r)) return 'fuel'; if (r === 'gen' || r === 'pole') return 'pow'; if (d.wpn?.some(k => WPN[k]?.indirect)) return 'arty'; if (d.wpn) return 'gun'; if (r === 'ammo') return 'fuel'; return null; } if (o.t.civ) return null; if (o.t.cp || o.t.leads) return 'cmd'; if (o.w?.some(w => w.d.aaOnly)) return 'aa'; if (o.indirect) return 'arty'; if (o.kind === 'veh') return o.t.supply ? 'fuel' : 'armor'; if (o.kind === 'air') return 'air'; return o.kind === 'emp' ? null : 'inf'; };
export const FILTERS = { all: 'All', aa: 'Anti-air', armor: 'Armor', arty: 'Artillery', cmd: 'Command', fuel: 'Fuel and stores', pow: 'Power', gun: 'Guns', inf: 'Infantry', air: 'Aircraft' };
export function ledger(f = 'all') {
  const l = []; for (const p of pieces.values()) if (foe(p.side) && visible(p)) { const k = KIND(p); if (k && (f === 'all' || f === k)) l.push({ o: p, k, n: p.def.name, x: p.x, z: p.z, age: 0, conf: 'Confirmed', camp: p.camp }); }
  if (G.opts.reveal) { for (const u of units) if (foe(u.side) && !u.dead && u.kind !== 'emp') { const k = KIND(u); if (k && (f === 'all' || f === k)) l.push({ o: u, k, n: u.t.name, x: u.x, z: u.z, age: 0, conf: 'Confirmed' }); } }
  else for (const c of G.sides[0].contacts.values()) { if (c.u.dead || c.u.kind === 'emp' || c.conf < .15) continue; const k = c.id ? KIND(c.u) : 'inf'; if (!k || f !== 'all' && f !== k) continue; l.push({ o: c.u, c, k, n: c.id ? c.u.t.name : 'Unidentified contact', x: c.x, z: c.z, age: Math.max(0, G.time - c.t), conf: sure(c.u)[0] }); }
  const b = G.base(0); for (const q of l) q.d = hyp(q.x - b.x, q.z - b.z); return l.sort((a, b) => a.d - b.d);
}
// Exposed fuel, doors, thin walls and the pillars that carry a building.
export function weakPoints(max = 60) {
  const out = []; for (const p of pieces.values()) { if (!foe(p.side) || !visible(p) || p.built < 1 || out.length >= max) continue; const d = p.def, r = d.role; let t = '', v = 1;
    if (['fuel', 'refine'].includes(r)) { t = 'Fuel: burns'; v = 3; } else if (r === 'ammo') { t = 'Magazine: explodes'; v = 3; } else if (r === 'gen') { t = 'Generator'; v = 2; } else if (r === 'gate') { t = 'Gate'; v = 2; } else if (d.emit) { t = 'Radar: transmits'; v = 2; } else if (p.stress > .55) { t = 'Overloaded'; v = 2; } else if (['pillar', 'column'].includes(p.t) && p.load > p.mass * 2) { t = `Carries ${Math.round((p.load - p.mass) / 1000)} t`; v = 3; } else if (['Walls', 'Structure'].includes(d.cat) && p.integ < .5) { t = 'Cracked wall'; v = 2; } else if (d.cat === 'Structure' && d.size[1] > 2 && hardness(p) < 60 && !d.thin) { t = 'Thin wall'; } else if (d.role === 'vent') { t = 'Vent'; v = 2; } if (t) out.push({ p, t, v }); } return out.sort((a, b) => b.v - a.v);
}
// The best free unit, gun or drone for this target.
export function counter(o) {
  let b = null, bs = 0; for (const u of units) { if (u.side !== 0 || u.dead || !u.alive || u.emp > G.time || u.t.supply || u.t.medic || G.possess === u) continue; const d = hyp(u.x - o.x, u.z - o.z);
    if (u.t.strike) { if (o.kind === 'air' || u.t.emp) continue; const s = (match(WPN.fpvHit, o) + .6) * 60 - d * .05 - (classOf(o).k === 'inf' ? 30 : 0); if (s > bs) { bs = s; b = { u, how: 'drone' }; } continue; }
    for (const w of u.w) { if (!(G.opts.infAmmo || u.ammo[w.d.ammo] > 0)) continue; const m = match(w.d, o); if (!m || w.d.minR > d) continue; if (w.d.indirect && u.mission || w.d.indirect && o.kind === 'air') continue; const fixed = u.kind === 'emp', reach = d <= (w.d.range || 300); if (fixed && !reach) continue; const s = m * 100 - (reach ? 0 : (d - w.d.range) * .25) - d * .06 - (u.order.k !== 'hold' ? 25 : 0) - u.supp * 30 + (w.d.indirect ? -12 : 0); if (s > bs) { bs = s; b = { u, w, how: w.d.indirect ? 'fire' : 'attack', m }; } } }
  return b;
}
export function assign(o) {
  const b = counter(o); if (!b) { G.toast?.('Nothing on hand can hurt that. Look at the card for what would'); return null; } const u = b.u;
  if (b.how === 'fire') { const M = G.aimed?.('fire', 'he', o.x, o.z, { lag: 0, n: 4, guns: [u] }); mission(u, { mk: M?.id, x: o.x, z: o.z, kind: 'he', n: 4, trp: 1 }); } else if (u.kind !== 'emp' && G.ordering) { u.tgt = o; G.ordering({ x: o.x, z: o.z, tgt: o, attack: 1 }, () => order(u, { k: 'attack', x: o.x, z: o.z, u: o, obj: o.isPiece ? o : null })); } else { u.tgt = o; if (u.kind !== 'emp') order(u, { k: 'attack', x: o.x, z: o.z, u: o, obj: o.isPiece ? o : null }); }
  G.say(0, `${u.call || u.t.name} assigned to the ${o.isPiece ? o.def.name.toLowerCase() : o.t.name.toLowerCase()}${b.w ? ` with its ${b.w.d.name.toLowerCase()}` : ''}`, 'good', o); return b;
}
// Verdict under the crosshair for the tool in hand, the selected units or the unit being driven.
export function verdict(o) {
  if (!o) return null; let v = -1, by = ''; const t = G.tool; if (t) { if (t.k === 'fire' || t.k === 'strike') { v = matchFire(t.kind, o); by = (FIRES[t.kind] || STRIKES[t.kind])?.name || ''; } else return null; }
  else if (G.possess) { const u = G.possess, w = u.t.strike ? WPN.fpvHit : u.w[u.wi]?.d; if (!w) return null; v = match(w, o); by = w.name; } else for (const u of G.selection) { if (u.dead) continue; if (u.t.strike) { const m = o.kind === 'air' ? 0 : match(WPN.fpvHit, o); if (m > v) { v = m; by = u.t.name; } } for (const w of u.w) { if (!(G.opts.infAmmo || u.ammo[w.d.ammo] > 0)) continue; const m = match(w.d, o); if (m > v) { v = m; by = w.d.name; } } }
  return v < 0 ? null : { v, by, text: wordFor(v, o) };
}
void [clamp, near, AMMO, UNIT];
