// Why something fell, hints that get plainer only when asked, and battles recorded so that another fortress can face them.
import { G, clamp, hyp } from './util.js';
import { PIECE, UNIT, WPN, defOf } from './data.js';
import { pieces, rayPieces } from './build.js';
import { units, spawn, order } from './units.js';
import { BASE, H2 } from './world.js';
import { aar, dir, cmd } from './game.js';

const SIDE8 = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'], dirOf = (dx, dz) => SIDE8[Math.round(((Math.atan2(dx, -dz) + Math.PI * 2) % (Math.PI * 2)) / (Math.PI / 4)) % 8];
// ---------- why did that fail? ----------
export const falls = []; G.resets.push(() => { falls.length = 0; });
const kind = b => !b ? 'other' : b.why === 'magazine' ? 'magazine' : b.src?.t?.drone ? 'drone' : b.src?.kind === 'air' || b.w?.bomb ? 'air' : b.src?.indirect || b.w?.indirect || !b.src && b.kg > 2 ? 'arty' : b.src?.kind === 'veh' ? 'armor' : b.src?.t?.build ? 'sapper' : b.w?.heat_ ? 'missile' : b.src ? 'guns' : 'other';
const BY = { drone: 'a drone', air: 'an air strike', arty: 'artillery', armor: 'an armored vehicle', sapper: 'engineers with charges', missile: 'a missile', guns: 'gunfire', magazine: 'the explosion of stored ammunition next to it', other: 'damage' };
const big = d => ['cp', 'gun', 'ammo', 'gen', 'fuel', 'gate', 'aid'].includes(d.role) || d.sensor || d.posts || d.cat === 'Buildings' || d.cat === 'Walls' || d.cat === 'Towers';
{ const s0 = G.stat; G.stat = (k, d) => { s0(k, d); if (k === 'hurt' && d.side === 0 && G.by && G.time - G.by.t < .2) { d.by = G.by; if (d.t0 === undefined) d.t0 = G.time; } }; const p0 = G.pieceLost; G.pieceLost = (p, why) => { p0(p, why); if (p.side !== 0 || G.title || p.def.mine || !big(p.def)) return; falls.push(study(p, why)); if (falls.length > 200) falls.splice(0, 50); }; }
export function study(p, why) {
  const b = p.by && G.time - p.by.t < 20 ? p.by : null, k = why === 'crush' || why === 'load' || why === 'fall' ? (b ? kind(b) : 'load') : why === 'fire' ? 'fire' : kind(b), from = b?.src && !b.src.isPiece ? dirOf(b.src.x - p.x, b.src.z - p.z) : b && b.w ? dirOf(b.x - p.x, b.z - p.z) : '', roof = !!rayPieces(p.x, p.top + .1, p.z, .001, 1, .001, 14, q => q === p), U = units.filter(u => u.side === 0 && !u.dead && u.alive !== 0), near_ = (x, z, r, f) => U.some(u => hyp(u.x - x, u.z - z) < r && f(u)), can = w => u => u.w?.some(q => w(q.d) && (G.opts.infAmmo || (u.ammo[q.d.ammo] || 0) > 0)), src = b?.src, miss = [], t = [...pieces.values()].filter(q => q.side === 0 && q.built >= 1);
  const watched = src && ([...G.sides[0].contacts.values()].some(c => c.u === src && G.time - c.t < 12));
  if (k === 'drone') { if (!t.some(q => q.def.jam && q.on !== false && hyp(q.x - p.x, q.z - p.z) < (q.def.jam || 0)) && !near_(p.x, p.z, 90, can(d => d.aa && d.rof > 3))) miss.push(['ammo', 'Nothing nearby could stop a small drone: no jammer and no fast gun within 90 m.']); if (!roof) miss.push(['cover', 'It had no roof or drone cage over it.']); }
  else if (k === 'arty' || k === 'air') { if (!roof && p.def.cat !== 'Walls') miss.push(['cover', 'It had no roof, so the blast met nothing on the way down.']); if (k === 'arty' && !t.some(q => q.def.sensor && /radar/.test(q.def.sensor.t) && q.live !== false)) miss.push(['blind', 'No radar was running, so the guns that did it were never located.']); if (k === 'air' && !near_(p.x, p.z, 260, can(d => d.aa || d.aaOnly))) miss.push(['ammo', 'No anti-air weapon could reach the aircraft.']); }
  else if (k === 'armor') { const near2 = U.filter(u => src && hyp(u.x - src.x, u.z - src.z) < 320), pen = Math.max(0, ...near2.flatMap(u => (u.w || []).filter(w => (w.d.range || 0) >= hyp(u.x - src.x, u.z - src.z) && (G.opts.infAmmo || (u.ammo[w.d.ammo] || 0) > 0)).map(w => w.d.pen || 0))), arm = src?.t?.arm?.[0] || 60; if (pen < arm) miss.push(['ammo', pen ? `The best weapon in reach goes through ${Math.round(pen)} mm. That vehicle has ${arm} mm in front.` : 'Nothing in reach could fire at that vehicle at all.']); }
  else if (k === 'sapper' || k === 'guns' || k === 'missile') { if (src && !near_(src.x, src.z, 200, u => u.w?.some(w => !w.d.aaOnly && !w.d.indirect && (w.d.range || 0) > hyp(u.x - src.x, u.z - src.z)))) miss.push(['blind', `No gun of ours covered the spot it came from, to the ${from || 'outside'}.`]); }
  else if (k === 'load') miss.push(['cover', 'What held it up was gone or too weak. Add a second support, or a stronger material.']); else if (k === 'magazine') miss.push(['cover', 'It stood too close to ammunition. Keep 10 m between them, or bury the magazine.']); else if (k === 'fire') miss.push(['cover', 'Fire spread to it. Keep fuel and timber apart.']);
  if (src && !watched && k !== 'drone') miss.push(['blind', `Nobody had seen the attacker to the ${from || 'outside'}.`]); if (!miss.length) miss.push(['force', 'It was covered and watched. There was simply more coming than it could take. A thicker material or a second line would help.']);
  return { t: G.time, t0: p.t0 ?? G.time, n: p.def.name, role: p.def.role || '', cat: p.def.cat, x: p.x, z: p.z, by: k, from, miss, src: src?.t?.name || '' };
}
// The moments that mattered, worst first: the command post, then what shoots, sees or powers, then the first break in the wall.
export function moments(n = 6) { const R = f => f.role === 'cp' ? 9 : f.role === 'ammo' ? 7 : ['gun', 'gen'].includes(f.role) ? 6 : f.cat === 'Towers' || f.cat === 'Buildings' ? 5 : 2, out = []; let wall = 0; for (const f of falls) { let r = R(f); if (f.cat === 'Walls' && !wall) { wall = 1; r = 8; } const q = out.find(o => o.cat === f.cat && Math.abs(o.t - f.t) < 6 && hyp(o.x - f.x, o.z - f.z) < 20); if (q) { q.more = (q.more || 0) + 1; if (r > q.r) Object.assign(q, { ...f, r, more: q.more }); continue; } out.push({ ...f, r }); } return out.sort((a, b) => b.r - a.r).slice(0, n).sort((a, b) => a.t - b.t); }
export const tell = f => `${f.n} fell to ${f.src && f.by !== 'magazine' ? `${/^[aeiou]/i.test(f.src) ? 'an' : 'a'} ${f.src.replace(/^[A-Z](?=[a-z])/, c => c.toLowerCase())}` : BY[f.by] || (f.by === 'load' ? 'its own weight' : 'damage')}${f.from ? ` from the ${f.from}` : ''}${f.more ? `, along with ${f.more} more nearby` : ''}.`;

// ---------- three hints, each plainer than the last ----------
// It looks at what is hurting you now, or at what the next wave will be if nothing is.
const PLAY = {
  drone: ['Look up, and listen.', 'Small drones die to many cheap rounds, to jamming, or against a net before the target. Missiles are wasted on them.', ['jam', 'net', 'lzDes'], 'Airburst 30 mm, or a shotgun'],
  armor: ['Watch the ford and the open ground on the', 'Armor is thickest in front. Hit it from the side, from above, or stop it on an obstacle first.', ['eAtgm', 'hedgehog', 'bCase'], 'Tandem anti-tank missile, or 155 mm howitzer'],
  arty: ['The danger is not at your walls. It sits far to the', 'Guns that fire can be located, and a gun that has been located should be fired upon within a minute. Until then, put roofs over what matters.', ['radar', 'slab', 'eMortar'], 'High explosive, all tubes landing together'],
  inf: ['Count the quiet side. People on foot like the', 'Wire slows them, machine guns hold them, mortars finish them. None of these does it alone.', ['wire', 'eHmg', 'eMortar'], '12.7 mm machine gun, then 120 mm mortar'],
  air: ['Something fast is coming over the', 'Aircraft turn away from a radar that works together with missiles. Either one alone is easily fooled.', ['eSam', 'radar', 'eAc'], 'Surface-to-air missile, 30 mm close in'],
  recon: ['Your first problem is what you do not see, to the', 'Look with two kinds of eye: one that hears or feels, and one that sees. Then move.', ['acou', 'tower', 'seis'], 'None yet. A quadcopter or a scout team first'],
  quiet: ['Stay away from the front of the camp. Go wide, to the', 'Cameras and ears see less in fog. Radar does not care, but hills stop it. Walk behind them, hold fire, and let a drone do the last look.', ['quad', 'scout'], 'None. Firing gives you away'],
};
export function hint() {
  const b = G.base(0), E = units.filter(u => u.side > 0 && !u.dead && hyp(u.x - b.x, u.z - b.z) < 340), last = falls.at(-1), score = { drone: 0, armor: 0, arty: 0, inf: 0, air: 0 }, seen = [...G.sides[0].contacts.values()].filter(c => !c.u.dead && c.conf > .3), at = { x: 0, z: 0, n: 0 }; const cls = u => u.t.drone ? 'drone' : u.kind === 'air' ? 'air' : u.indirect ? 'arty' : u.kind === 'veh' ? 'armor' : 'inf';
  let k = ''; if (G.mode === 'challenge' && G.fogScout?.()) k = 'quiet'; else if (G.mode === 'assault' && seen.length < 3) k = 'recon'; else { for (const u of E) score[cls(u)] += u.t.req || 4; if (last && G.time - last.t < 90) { const m = { drone: 'drone', armor: 'armor', arty: 'arty', air: 'air', guns: 'inf', missile: 'inf', sapper: 'inf' }[last.by]; if (m) score[m] += 40; } if (!E.length) { const w = (G.script?.[dir.n] || G.waves?.at(-1))?.l || []; for (const t of w) score[cls({ t: UNIT[t], kind: UNIT[t].kind, indirect: false })] += UNIT[t].req || 4; } const q = Object.entries(score).sort((a, c) => c[1] - a[1])[0]; k = q[1] > 3 ? q[0] : 'recon'; }
  for (const u of E) if (cls(u) === k) { at.x += u.x; at.z += u.z; at.n++; } const d = at.n ? dirOf(at.x / at.n - b.x, at.z / at.n - b.z) : last && G.time - last.t < 90 && last.from ? last.from : G.blindDir?.() || 'north', p = PLAY[k], l = p[2].filter(t => PIECE[t] || UNIT[t]);
  return { k, steps: [['Direction', k === 'drone' ? `${p[0]} They come from the ${d}.` : `${p[0]} ${d}.`], ['Doctrine', p[1]], ['Exact answer', `${l.map(t => (PIECE[t] || UNIT[t]).name).join(', ')}. Best munition: ${p[3]}.`, l]] };
}

// ---------- recorded attacks ----------
// An attack on somebody's base, kept as who was there and what they were told. It can be sent against any other fortress on the same map.
export const rec = { on: false, t0: 0, u: [], o: [], ids: new Map() }; let ghost = null; G.resets.push(() => { rec.on = false; rec.u = []; rec.o = []; rec.ids = new Map(); ghost = null; });
const note = u => { if (rec.ids.has(u)) return rec.ids.get(u); if (rec.u.length > 120) return -1; const i = rec.u.length; rec.u.push([u.type, Math.round(u.x), Math.round(u.z), +(G.time - rec.t0).toFixed(1)]); rec.ids.set(u, i); return i; };
export function recordOn() { Object.assign(rec, { on: true, t0: G.time, u: [], o: [], ids: new Map() }); for (const u of units) if (u.side === 0 && !u.dead && u.kind !== 'emp' && !u.t.civ && !u.t.supply) note(u); }
{ const m0 = G.om; G.om = (u, o) => { m0?.(u, o); if (!rec.on || u.side !== 0 || u.kind === 'emp' || u.t.civ || u.t.supply || !['move', 'attack'].includes(o.k) || o.x === undefined) return; const i = note(u); if (i < 0 || rec.o.length > 900) return; const t = +(G.time - rec.t0).toFixed(1), p = rec.o.at(-1); if (p && p[0] === t && p[1] === i) return; rec.o.push([t, i, o.k === 'attack' ? 1 : 0, Math.round(o.x), Math.round(o.z)]); }; }
export const ghostOf = () => rec.o.length ? { u: rec.u, o: rec.o, by: 0 } : null;
// Turned half way round, because the other player's base stands at the far end.
export function ghostIn(g) { ghost = { ...g, i: 0, j: 0, t0: G.time, map: [], left: 1 }; dir.on = false; if (cmd[1]) cmd[1].attack = false; }
G.ticks.push(() => {
  const g = ghost; if (!g || G.over) return; const t = G.time - g.t0, f = v => clamp(-v, 12 - H2, H2 - 12); while (g.i < g.u.length && g.u[g.i][3] <= t) { const q = g.u[g.i], u = UNIT[q[0]] ? spawn(q[0], f(q[1]), f(q[2]), 1) : null; if (u) { u.ghost = 1; u.group = 'ghost'; } g.map[g.i++] = u; } while (g.j < g.o.length && g.o[g.j][0] <= t) { const o = g.o[g.j++], u = g.map[o[1]]; if (!u || u.dead) continue; const x = f(o[3]), z = f(o[4]), c = G.base(0); order(u, { k: o[2] ? 'attack' : 'move', x, z, now: 1, ...(o[2] && hyp(x - c.x, z - c.z) < 40 && c.isPiece ? { obj: c } : {}) }); }
  g.left = g.map.filter(u => u && !u.dead && u.alive !== 0 && !u.rout).length + g.u.length - g.i; if (g.j >= g.o.length && g.i >= g.u.length) { g.end ??= G.time; if (G.time - g.end > 25) { g.end = G.time; const c = G.base(0); for (const u of g.map) if (u && !u.dead && u.order.k === 'hold' && u.w?.length) order(u, { k: 'attack', x: c.x, z: c.z, obj: c.isPiece ? c : null, now: 1 }); } }
});
export const ghostLeft = () => ghost ? ghost.left : -1; export const ghostTime = () => ghost ? G.time - ghost.t0 : 0;
void [WPN, defOf, aar, BASE];
