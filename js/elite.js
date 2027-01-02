// Special forces, ours and theirs. Each team pairs with one from another country: same training, similar arms, the same kind of trick.
// The computer uses these abilities for its own teams by the same rules the player has.
import { G, rnd, hyp, clamp, pick } from './util.js';
import { UNIT } from './data.js';
import { H2, height, W } from './world.js';
import { near, damage, remove } from './build.js';
import { units, spawn, order } from './units.js';
import { boom } from './ballistics.js';
import { part, flash, fx } from './fx.js';
import { contact } from './sensors.js';
import { ABIL } from './systems.js';
import { callFire } from './game.js';

export const PAIR = { delta: 'alfa', sf: 'spetsnaz', seal: 'jiaolong' };
export const BANG = 24, STUN = 7, CHUTE = 8; // meters a flashbang is thrown, seconds it stuns, seconds until the jump
const fit = u => !u.dead && u.alive > 0, foes = u => units.filter(q => q.side !== u.side && !q.dead && !q.t.civ), known = (u, q) => { const c = G.sides[u.side]?.contacts.get(q.id); return c && G.time - c.t < 6; };
// What every one of these teams starts with.
G.eliteUp = u => { u.xp = Math.max(u.xp, rnd(.78, .95)); u.morale = .98; for (const m of u.members || []) m.trait = pick(['Steady', 'Bold', 'Field medic', 'Quick loader']); if (u.members) u.trait = u.members[0].trait; u.quiet = true; u.nv = true; u.bangs = u.t.raid ? 4 : 0; u.chg = 3; u.mil = u.t.train ? 1 : 0; u.jump = u.t.train ? 1 : 0; };
// Plates stop some of the small fire that would wound somebody else.
G.plate = (u, h) => !!(u.t.elite || u.t.mech) && h.dmg < 4 && Math.random() < (u.t.mech ? .5 : .35);

const wait = (u, s, text, done) => { u.order = { k: 'hold' }; u.path = null; u.busyT = G.time + s; const x = u.x, z = u.z; if (!u.side) G.say(0, `${u.call}: ${text}, ${s} seconds`, 'info', u); G.later(s, () => { if (!fit(u)) return; if (hyp(u.x - x, u.z - z) > 6) { if (!u.side) G.say(0, `${u.call} moved off before finishing`, 'warn', u); return; } done(); }); };
// The nearest enemy soldiers within a throw.
export function mark(u, r = BANG) { let b = null, bd = r; for (const q of foes(u)) { if (!q.members || q.t.mech) continue; const d = hyp(q.x - u.x, q.z - u.z); if (d < bd && (known(u, q) || d < 12)) { bd = d; b = q; } } return b; }
export function bang(u) {
  const t = mark(u); if (!t || !(u.bangs > 0)) return false; u.bangs--; const x = t.x, z = t.z, y = t.y; for (const m of u.members) if (!m.st) { m.thr = performance.now() / 1000 + .6; break; }
  G.later(.9, () => { for (let i = 0; i < 2; i++) G.later(i * .25, () => { const a = x + rnd(-2, 2), b = z + rnd(-2, 2); flash(a, y + 1, b, 3); fx.sparks(a, y + .6, b, 16); part(a, y + 1, b, { l: .22, s0: 3, s1: 7, c: 0xffffff, add: 1, a: 1.4 }); part(a, y + 1, b, { vy: .6, l: 2.6, s0: 1, s1: 3.4, c: 0xdcdcd4, a: .5 }); G.audio?.blast?.(a, b, 1); });
    let n = 0; for (const q of foes(u)) if (q.members && !q.t.mech && hyp(q.x - x, q.z - z) < 10) { const s = STUN * (q.t.elite ? .5 : 1); q.emp = Math.max(q.emp || 0, G.time + s); q.supp = Math.max(q.supp, q.t.elite ? .6 : 1.1); q.morale -= .12; q.daze = G.time + s; n++; } if (!u.side) G.say(0, `${u.call}: flashbangs out, ${n} ${n === 1 ? 'team' : 'teams'} stunned`, 'good', { x, z }); else if (n) G.say(0, 'Flashbangs! Our troops are stunned', 'loss', { x, z }); });
  return true;
}
const wall = (u, r) => { let b = null, bd = r; near(u.x, u.z, r + 9, p => { if (p.side === u.side || p.def.mine || p.def.trap || p.def.slow && !p.def.solid) return; const d = hyp(p.x - u.x, p.z - u.z) - p.rad * .75; if (d < bd) { bd = d; b = p; } }); return b; };
// A cutting frame: a hole for the team in four seconds, and nobody behind it ready to shoot.
export function breach(u) { const p = wall(u, 7); if (!p) return false; wait(u, 4, 'placing a breaching frame', () => { if (p.gone) return; const big = p.def.bldg || p.mass > 60000; boom(p.x, p.y + 1, p.z, big ? 9 : 4, { side: u.side, src: u, nocrater: 1 }); if (!p.gone && !big) damage(p, 1.5, 'cut'); for (const q of foes(u)) if (q.members && hyp(q.x - p.x, q.z - p.z) < 13) { q.supp = Math.max(q.supp, 1); q.emp = Math.max(q.emp || 0, G.time + 3); } if (!u.side) G.say(0, `${u.call}: we are through`, 'good', p); }); return true; }
// Advisers turn villagers into a squad that will hold a line.
export function raise(u) { if (!(u.mil > 0)) return false; u.mil--; wait(u, 15, 'training local fighters', () => { const q = spawn('militia', clamp(u.x + rnd(-7, 7), -(H2 - 6), H2 - 6), clamp(u.z + rnd(5, 9) * (u.side ? -1 : 1), -(H2 - 6), H2 - 6), u.side, { xp: rnd(.25, .4) }); if (u.side) { q.camp = u.camp; if (u.goal) order(q, { ...u.goal, now: 1 }); } else G.say(0, `${u.call} raised a militia squad`, 'good', q); }); return true; }
export function jump(u, x, z) { if (!(u.jump > 0) || !fit(u)) return false; u.jump--; if (u.post) order(u, { k: 'move', x: u.x, z: u.z, now: 1 }); x = clamp(x, -(H2 - 14), H2 - 14); z = clamp(z, -(H2 - 14), H2 - 14); if (!u.side) G.say(0, `${u.call}: boarding, jump in ${CHUTE} seconds`, 'info', { x, z }); G.later(CHUTE, () => { if (!fit(u)) return; u.order = { k: 'hold' }; u.path = null; u.x = x; u.z = z; u.y = height(x, z) + 90; u.chute = 1; u.post = null; for (const m of u.members) { m.x = x + rnd(-6, 6); m.z = z + rnd(-6, 6); m.y = u.y + rnd(0, 9); } }); return true; }
// A magnetic charge, set by hand and timed.
export function limpet(u) {
  if (!(u.chg > 0)) return false; let t = null, bd = 10; for (const q of foes(u)) if (q.kind === 'veh') { const d = hyp(q.x - u.x, q.z - u.z) - q.t.dim[2] * .4; if (d < bd) { bd = d; t = q; } } t ||= wall(u, 8); if (!t) return false; u.chg--; wait(u, 4, 'setting a limpet charge', () => { if (!u.side) G.say(0, `${u.call}: charge set, twelve seconds`, 'info', t); G.later(12, () => { if (t.gone || t.dead) return; boom(t.x, t.y + (t.isPiece ? .8 : 1), t.z, t.isPiece ? 26 : 14, { side: u.side, src: u }); if (t.comp) { t.comp.eng = 0; t.comp.trk = 0; if (t.t.boat) t.comp.hull -= .7; } }); }); return true;
}
const say = t => G.toast?.(t);
Object.assign(ABIL, {
  flashb: { top: 1, name: 'Flashbangs', ok: u => !!u.t.raid, run(u) { if (!(u.bangs > 0)) return say('No flashbangs left'); if (!bang(u)) say(`Get within ${BANG} m of enemy soldiers you can see`); } },
  frame: { top: 1, name: 'Explosive entry', ok: u => !!u.t.raid, run(u) { if (!breach(u)) say('Move within 7 m of an enemy wall or building first'); } },
  train: { top: 1, name: 'Raise a militia squad', ok: u => !!u.t.train, run(u) { if (!raise(u)) say('This team has already raised its squad'); } },
  halo: { top: 1, name: 'Parachute to a point', ok: u => !!u.t.train && !G.net, run(u) { if (!(u.jump > 0)) return say('This team has already used its jump'); if (G.time - (u.lastHit ?? -99) < 8) return say('Not while under fire'); if (W.b.roof) return say('We are underground: nobody can jump in here'); G.setTool?.({ k: 'halo', u }); } },
  limpet: { top: 1, name: 'Limpet charge', ok: u => !!u.t.frog, run(u) { if (!(u.chg > 0)) return say('No limpet charges left'); if (!limpet(u)) say('Get within 8 m of an enemy vehicle, boat or structure'); } },
});
// The older tricks these teams also know.
for (const k of ['sab', 'quiet', 'pick', 'hack', 'therm', 'hand']) { const was = ABIL[k].ok; ABIL[k].ok = k === 'hand' ? u => was(u) || !!u.t.elite && !u.pocket : u => was(u) || !!u.t.elite; }
{ const was = ABIL.disg.ok; ABIL.disg.ok = u => was(u) || !!u.t.train; }
G.toolDone = (t, h) => { if (t.k !== 'halo') return false; if (W.hasWater && height(h.x, h.z) < W.water - .5) { say('Pick dry ground to land on'); return true; } jump(t.u, h.x, h.z); G.setTool?.(null); return true; };

// ---------- what the computer's teams do with them ----------
export function think(u) {
  if (u.busyT > G.time || u.emp > G.time || u.supp > .8 || u.post) return; if (['attack', 'move'].includes(u.order.k)) u.goal = { k: u.order.k, x: u.order.x, z: u.order.z, obj: u.order.obj };
  const back = () => { const g = u.goal; if (g) G.later(5.5, () => { if (fit(u) && u.order.k === 'hold' && !u.post) order(u, { ...g, now: 1 }); }); };
  if (u.t.raid) { const t = mark(u); if (t && u.bangs > 0 && !(t.daze > G.time) && G.time - (u.bT ?? -99) > 12) { u.bT = G.time; bang(u); return; } if (u.goal && G.time - (u.fT ?? -99) > 25 && breach(u)) { u.fT = G.time; back(); } }
  else if (u.t.train) { if (u.mil > 0 && G.time - u.born > 20 && !u.tgt && raise(u)) { const g = u.goal; if (g) G.later(16, () => { if (fit(u) && u.order.k === 'hold') order(u, { ...g, now: 1 }); }); return; } if (u.tgt && G.time - (u.cT ?? -99) > 70) { u.cT = G.time; callFire(u.tgt.x, u.tgt.z, 'he', u.side, 2); } }
  else if (u.t.frog && u.chg > 0 && G.time - (u.fT ?? -99) > 20 && limpet(u)) { u.fT = G.time; back(); }
}
let tT = 0; G.ticks.push(dt => { if ((tT += dt) < .7) return; tT = 0; for (const u of units) { if (!u.t.elite || !fit(u)) continue; u.born ??= G.time; u.morale = Math.max(u.morale, .45); if (u.side && G.possess !== u && !G.net?.pvp) think(u); if (u.t.raid) for (const q of foes(u)) if (q.members && known(u, q) === undefined && hyp(q.x - u.x, q.z - u.z) < 15) contact(u.side, q, .6, 'close quarters', 1); } });
G.resets.push(() => { tT = 0; });
// Which of their teams may join an attack of this size.
export const rival = G.rivals = (budget, wet) => budget < 95 ? {} : { alfa: .22, spetsnaz: .24, ...(wet ? { jiaolong: .22 } : {}) };
G.eliteSeen = l => { const n = [...new Set(l.filter(k => UNIT[k]?.elite))]; if (n.length) G.later(6, () => G.say(0, `Intelligence: ${n.map(k => UNIT[k].name).join(' and ')} with this attack`, 'warn', G.base(1))); }; void remove;
