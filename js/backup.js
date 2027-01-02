// Squads in trouble call for help on the radio. What they may ask for depends on how experienced they are.
// Both sides follow the same rules: every off-map call uses up support, which comes back with time, and a jammer makes it slow.
import { G, rnd, hyp, clamp } from './util.js';
import { UNIT, WPN } from './data.js';
import { H2, W, height, depthAt } from './world.js';
import { units, spawn, order } from './units.js';
import { lob } from './ballistics.js';
import { addSmoke } from './fx.js';
import { batteries, callFire, callStrike } from './game.js';
import { ABIL } from './systems.js';

export const LEVEL = ['Recruits', 'Regulars', 'Experienced', 'Veterans', 'Special forces'];
// How much experience each level starts at, seconds on the radio before help moves, and how far off-map shells may land from the target.
const FROM = [0, .3, .5, .75], WAIT = [9, 7, 5.5, 4, 3], CEP = [14, 12, 9, 7, 5];
export const level = u => { if (!u?.members) return 0; if (u.t.elite) return 4; if (u.lvl !== undefined) return u.lvl; let l = u.vet ? 3 : 0; for (let i = 1; i < 4; i++) if (u.xp >= FROM[i]) l = Math.max(l, i); return Math.min(3, l + (u.t.leads ? 1 : 0)); };
export const MAX = 5, REFILL = 35; // points of off-map support a side can hold, seconds for each to come back
const pools = new Map(); export const pool = s => { let p = pools.get(s); if (!p) pools.set(s, p = { n: s ? 2 : 3, next: 0 }); return p; };

const free = s => !s && !!G.opts.free, owned = () => G.mode === 'challenge'; // a scored challenge allows only what is on the map
const fit = u => !u.dead && u.alive > 0 && !u.gone, tell = (u, t, k = 'info', at = u) => G.say(u.side, `${u.call}: ${t}`, k, at);
const near = (x, z, s, r, not) => units.some(q => q.side === s && !q.dead && q !== not && q.kind !== 'air' && (q.members ? q.members.some(m => m.st < 2 && hyp(m.x - x, m.z - z) < r) : hyp(q.x - x, q.z - z) < r));
// The enemy this squad is most worried about: the one it is shooting at, or the nearest it knows of.
export function threat(u) {
  const t = u.tgt; if (t && !t.isPiece && !t.dead && t.kind !== 'air') return t; let b = null, bd = 320;
  for (const c of G.sides[u.side].contacts.values()) { const q = c.u; if (!q || q.dead || q.t.civ || q.kind === 'air' || c.conf < .4 || G.time - c.t > 12) continue; const d = hyp(q.x - u.x, q.z - u.z); if (d < bd) { bd = d; b = q; } } return b;
}
// Units of this side that stand idle and can be lent to somebody else. Posted troops and units the player is holding stay.
const idle = (u, f, r) => { let b = null, bd = r; for (const q of units) { if (q === u || q.side !== u.side || q.dead || q.order.k !== 'hold' || q.tgt || q.post || q.piece || q.mission || q.lent || q.tmp || q.arc || q.roe !== 'free' || q.emp > G.time || q.asleep || q.cargo !== undefined || G.possess === q || !q.side && G.selection.has(q) || q.comp && (q.comp.hull < .5 || q.comp.trk <= 0 || q.comp.eng <= 0) || q.members && q.alive < 3 && !q.t.medic || !f(q)) continue; const d = hyp(q.x - u.x, q.z - u.z); if (d < bd) { bd = d; b = q; } } return b; };
const go = (q, u, t) => { const a = t || u; order(q, { k: q.t.medic ? 'move' : 'attack', x: q.t.medic ? u.x + rnd(-4, 4) : a.x + rnd(-5, 5), z: q.t.medic ? u.z + rnd(3, 7) * (u.side ? -1 : 1) : a.z + rnd(-5, 5), ...(q.kind === 'air' && t ? { u: t } : {}), now: 1 }); };
const lend = (q, u, t) => { q.lent = { x: q.x, z: q.z, till: G.time + 100, o: null }; go(q, u, t); q.lent.o = q.order; };
// The edge of the map behind a squad, seen from the enemy.
function rear(u, t) { const b = G.base(u.side); let dx = t ? u.x - t.x : b.x - u.x, dz = t ? u.z - t.z : b.z - u.z, l = hyp(dx, dz); if (l < 1) { dx = 0; dz = u.side ? -1 : 1; l = 1; } dx /= l; dz /= l; const E = H2 - 9, k = Math.min(Math.abs(dx) < .01 ? 1e9 : (Math.sign(dx) * E - u.x) / dx, Math.abs(dz) < .01 ? 1e9 : (Math.sign(dz) * E - u.z) / dz); return [clamp(u.x + dx * k, -E, E), clamp(u.z + dz * k, -E, E)]; }
const may = (k, s) => !!UNIT[k] && !G.locked?.(UNIT[k], s) && !owned();
function send(k, u, t, n = 1, stay = 110) {
  let [x, z] = rear(u, t), q = null; const air = UNIT[k].kind === 'air'; if (!air && W.hasWater && depthAt(x, z) > .5) { const b = G.base(u.side); x = b.x; z = b.z; }
  for (let i = 0; i < n; i++) { const X = clamp(x + (i - (n - 1) / 2) * 8, -(H2 - 8), H2 - 8); q = spawn(k, X, z, u.side, { xp: clamp(u.xp, .3, .8), yaw: Math.atan2(-(u.x - x), -(u.z - z)), ...(air ? { alt: UNIT[k].alt * .7 } : {}) }); q.tmp = G.time + stay; q.ex = [X, z]; go(q, u, t); } return q;
}
const room = n => !G.allow || units.reduce((a, q) => a + (q.dead || q.kind === 'emp' ? 0 : 1), 0) + n <= (G.unitCap?.() ?? 1e9);
const guns = (u, t, heavy) => batteries(u.side).filter(q => !q.mission && hyp(q.x - t.x, q.z - t.z) < q.w[0].d.range && (heavy ? ['how155', 'mlrs', 'how203'].includes(q.w[0].k) : q.w[0].k === 'mortar'));
// Shells from guns beyond the map.
const shells = (u, t, w, n, gap, cep) => { const x = t.x, z = t.z, d = u.side ? -1 : 1; if (!u.side) G.target?.(x, z, w.name); for (let i = 0; i < n; i++) G.later(i * gap, () => { if (near(x, z, u.side, w.he > 5 ? 34 : 18)) return; lob({ ...w, ammo: null }, x + rnd(-40, 40), 210, z + d * 380, x, z, { side: u.side, src: u, tof: w.he > 5 ? 5 : 4, cep }); }); };
const heli = q => q.kind === 'air' && !q.t.drone && !q.t.fixed && q.w.length && q.batt > 120, armor = q => q.kind === 'veh' && q.track !== 0 && ['mbt', 'ifv', 'gxv', 'med44', 'hvy44'].includes(q.type);

// lvl: who may ask. cost: support used when it has to come from outside the map. safe: how far our own people must be from the target.
// own(): something already on the map that will do. off(): send it from outside.
export const CALLS = {
  smoke: { say: 'smoke', n: 'Smoke screen', t: 'Hides the squad so it can move or treat its wounded', lvl: 0, cost: 1, blind: 1, off(u, t) { const a = t ? Math.atan2(t.x - u.x, t.z - u.z) : u.yaw + Math.PI, d = t ? Math.min(20, hyp(t.x - u.x, t.z - u.z) * .5) : 14; for (let i = -1; i < 2; i++) G.later((i + 1) * .5, () => { const b = a + i * .6, x = u.x + Math.sin(b) * d, z = u.z + Math.cos(b) * d; addSmoke(x, height(x, z) + 2, z, 10, 32); }); } },
  squad: { say: 'the nearest squad', n: 'Nearest squad', t: 'Infantry close by comes over. A gun truck if nobody is free', lvl: 0, cost: 1, own: u => idle(u, q => q.kind === 'inf' && !q.t.medic && !q.t.civ && !q.t.build && !q.indirect && q.type !== 'pilot' && q.w.length, 130), ok: u => may('tech', u.side), off: (u, t) => send('tech', u, t) },
  medic: { say: 'medics', n: 'Medics', t: 'A medic team or an ambulance comes to the wounded', lvl: 1, cost: 1, blind: 1, own: u => idle(u, q => q.t.medic, 220), ok: u => may('amb', u.side), off: (u, t) => send('amb', u, t, 1, 130) },
  mortar: { say: 'mortar fire', n: 'Mortar fire', t: 'Four to six rounds on the enemy', lvl: 1, cost: 1, sky: 1, safe: 26, gun: 0, ok: () => !owned(), off: (u, t) => shells(u, t, WPN.mortar, 4 + (level(u) > 2 ? 2 : 0), 1.3, CEP[level(u)]) },
  drones: { say: 'strike drones', n: 'Strike drones', t: 'Two drones dive on the target', lvl: 2, cost: 1, sky: 1, safe: 9, own: u => idle(u, q => q.t.strike && !q.t.arad && !q.t.emp, 260), ok: u => may('fpv', u.side) && room(2), off: (u, t) => send('fpv', u, t, 2, 200) },
  armor: { say: 'armor', n: 'Armor', t: 'A tank or fighting vehicle drives up to support the squad', lvl: 2, cost: 2, own: u => idle(u, armor, 260), ok: u => may('ifv', u.side), off: (u, t) => send(level(u) > 2 && t?.kind === 'veh' ? 'mbt' : 'ifv', u, t, 1, 130) },
  guns: { say: 'heavy artillery', n: 'Heavy artillery', t: 'Six heavy shells. Needs a wide gap between you and the enemy', lvl: 3, cost: 2, sky: 1, safe: 46, gun: 1, ok: () => !owned(), off: (u, t) => shells(u, t, WPN.how155, 6, 1.6, CEP[level(u)] + 2) },
  helo: { say: 'an attack helicopter', n: 'Attack helicopter', t: 'Flies in, hunts for about ninety seconds, then leaves', lvl: 3, cost: 3, sky: 1, own: u => idle(u, heli, 400), ok: u => may('helo', u.side), off: (u, t) => send('helo', u, t, 1, 95) },
  jet: { say: 'an air strike', n: 'Air strike', t: 'One 500 lb bomb. Air defenses can turn it away', lvl: 4, cost: 3, sky: 1, safe: 58, ok: () => !owned(), off: (u, t) => callStrike('cas', t.x, t.z, u.side, 1) },
};
// Why a squad cannot have something right now. Empty when it can.
export function why(u, k, t = threat(u)) {
  const c = CALLS[k]; if (!fit(u)) return 'Nobody is left to call'; if (level(u) < c.lvl) return `Needs ${LEVEL[c.lvl].toLowerCase()}`; if (u.bkT > G.time) return 'Still on the radio'; if (c.sky && W.b.roof) return 'Not underground'; if (!c.blind && !t) return 'No enemy in sight';
  if (c.safe && t && near(t.x, t.z, u.side, c.safe)) return 'Too close to our own troops'; if (!u.side && c.safe && t && G.zones.nfa.some(q => hyp(q.x - t.x, q.z - t.z) < q.r + 8)) return 'Inside a no-fire area';
  if (c.own?.(u) || c.gun !== undefined && t && guns(u, t, c.gun).length) return ''; if (c.ok && !c.ok(u)) return owned() ? 'Only what is on the map' : 'Not available now'; if (!free(u.side) && pool(u.side).n < c.cost) return 'No support left. It comes back with time'; return '';
}
export const slow = s => (G.sides[s].jam ? 2 : 1) * (G.sides[s].cp === false && G.mode !== 'sandbox' ? 1.5 : 1);
export function call(u, k, auto) {
  const c = CALLS[k]; if (!c || why(u, k)) return false; let t = threat(u); const own = c.own?.(u), gun = c.gun !== undefined && t && guns(u, t, c.gun).length, off = !own && !gun, s = u.side, lv = level(u), sec = Math.round(WAIT[lv] * slow(s)); if (off && !free(s)) { if (pool(s).n >= MAX) pool(s).next = G.time + REFILL; pool(s).n -= c.cost; }
  u.bkT = G.time + (auto ? 45 : 14) + sec; u.bkN = (u.bkN || 0) + 1; if (own) own.lent = { x: own.x, z: own.z, till: G.time + 100, o: own.order, wait: 1 }; G.stat?.('backup', { side: s });
  tell(u, `calling for ${c.say}, ${sec} seconds${G.sides[s].jam ? '. The radio is jammed' : ''}`, 'info'); if (s === 1 && !['smoke', 'medic', 'squad'].includes(k) && !owned()) G.say(0, `Radio intercept: the enemy is calling for ${c.say}`, 'warn', c.safe && t ? { x: t.x, z: t.z } : u);
  const undo = m => { if (own) own.lent = null; if (off && !free(s)) pool(s).n = Math.min(MAX, pool(s).n + c.cost); if (m && fit(u)) tell(u, m, 'warn'); };
  G.later(sec, () => {
    if (!fit(u)) return undo(); t = threat(u) || (t && !t.dead ? t : null); if (!t && !c.blind) return undo('target is gone, help called off'); if (c.safe && near(t.x, t.z, s, c.safe * .85)) return undo('too close to our own troops, fire called off');
    if (own && fit(own) && own.order.k === 'hold') { lend(own, u, t); tell(own, `on the way to ${u.call}`, 'good'); } else if (gun && guns(u, t, c.gun).length && callFire(t.x, t.z, 'he', s, c.gun ? 2 : 3)) return; else if (off) c.off(u, t); else return undo('help is not free any more');
  }); return true;
}
// What suits the trouble a squad is in, best first.
export function wish(u, t = threat(u)) {
  const hurt = u.members.filter(m => m.st === 1).length, out = 1 - u.alive / u.members.length, hard = t?.kind === 'veh' && t.t.arm?.[1] > 20, d = t ? hyp(t.x - u.x, t.z - u.z) : 0, l = [];
  if (hard) l.push('helo', 'drones', 'armor', 'jet', 'guns'); else if (t) { let n = 0; for (const q of units) if (q.side === t.side && !q.dead && q.kind !== 'air' && hyp(q.x - t.x, q.z - t.z) < 30) n++; if (n > 2 || t.piece) l.push('jet', 'guns', 'helo'); l.push('mortar', ...(d < 60 ? ['squad', 'armor'] : ['armor', 'drones', 'squad']), 'drones'); if (out > .4) l.unshift('helo'); }
  if (hurt > 1 && u.supp < .6) l.unshift('medic'); l.push('squad'); if (u.supp > .5 && out > .3) l.push('smoke'); return [...new Set(l)];
}
export function best(u, auto) { const t = threat(u); for (const k of wish(u, t)) if (!why(u, k, t)) return call(u, k, auto) ? k : null; return null; }
const say = (u, t) => u.side ? G.say(u.side, t, 'warn', u) : G.toast?.(t);
export const caller = u => !!u.members && u.kind === 'inf' && !u.t.civ;
// The choices travel as abilities so that a guest in a shared game can use them too. The card shows one button for all of them.
for (const k in CALLS) ABIL['bk_' + k] = { hid: 1, name: CALLS[k].n, ok: caller, run(u) { const w = why(u, k); if (w) return say(u, w); call(u, k); } };
G.backup = u => { if (!caller(u)) return false; const k = best(u); return k ? CALLS[k].n : ''; };
G.lvlOf = u => u.members ? level(u) : 0;

// ---------- squads that call by themselves, experience, and sending help home ----------
function home(u) {
  if (G.possess === u) return; const L = u.lent;
  if (u.tmp) { if (G.time < u.tmp) { if (u.order.k === 'hold' && !u.tgt && u.kind !== 'air' && G.time > u.tmp - 60) u.tmp = Math.min(u.tmp, G.time + 12); return; } const [x, z] = u.ex ||= rear(u, null); if (u.t.strike && u.tgt) return; if (!u.bye) { u.bye = G.time + 90; } if (u.order.x !== x || u.order.k === 'hold') { u.tgt = null; order(u, { k: 'move', x, z, now: 1 }); } if (hyp(u.x - x, u.z - z) < 14 || G.time > u.bye) { u.dead = true; u.diedAt = -999; if (u.m) G.scene?.remove(u.m); G.selection.delete(u); if (G.sel === u) G.select?.(null); } return; }
  if (!L || L.wait) return; if (u.order !== L.o && u.order.k !== 'hold') { u.lent = null; return; } // somebody gave it new orders
  if (G.time > L.till || !u.tgt && G.time > L.till - 70) { if (u.tgt && G.time < L.till + 40) return; u.lent = null; order(u, { k: 'move', x: L.x, z: L.z, now: 1 }); }
}
let tT = 0; G.ticks.push(dt => {
  if ((tT += dt) < 1) return; const d = tT; tT = 0; for (const s of G.sides.keys()) { const p = pool(s); if (p.n < MAX && G.time > p.next) { if (p.next) p.n++; p.next = G.time + REFILL * (s ? 1.5 : 1); } }
  for (const u of [...units]) {
    if (u.dead) continue; if (u.tmp || u.lent) home(u); if (!caller(u) || u.dead || !u.alive) continue; const hot = G.time - (u.lastHit ?? -99) < 5;
    // A squad that comes through a fight has learned something.
    if (hot || u.tgt && u.supp > .1) u.fought = (u.fought || 0) + d; else if (u.fought > 0 && G.time - (u.lastHit ?? -99) > 12) { if (u.fought > 10) { const was = level(u); u.xp = Math.min(1, u.xp + Math.min(.08, u.fought * .002)); if (level(u) > was && !u.side) tell(u, `now ${LEVEL[level(u)].toLowerCase()}. They can call for more`, 'good'); } u.fought = 0; }
    if (G.possess === u || G.truce > G.time || (u.side ? G.sop.foeBackup === false : !G.sop.backup) || G.net?.pvp && u.side) continue;
    const need = (1 - u.alive / u.members.length) * 1.6 + Math.max(0, u.supp - .25) + (u.tgt?.kind === 'veh' && !u.w.some(w => w.d.pen > 200 && u.ammo[w.d.ammo] > 0) ? .6 : 0);
    u.worry = hot && need > .5 ? (u.worry || 0) + d : Math.max(0, (u.worry || 0) - d * .5); const p = pool(u.side); if (u.worry > 3 && !(u.bkT > G.time) && !(p.hush > G.time)) { p.hush = G.time + 8; if (!best(u, 1)) u.bkT = G.time + 6; }
  }
});
G.resets.push(() => { pools.clear(); tT = 0; });
G.saving.backup = { save: () => [...pools].map(([s, p]) => [s, p.n]), load: l => { pools.clear(); if (Array.isArray(l)) for (const [s, n] of l) if (Number.isInteger(s) && Number.isFinite(n)) pools.set(s, { n: clamp(n, 0, MAX), next: 0 }); } };
