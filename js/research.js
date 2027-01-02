// The research laboratory. Each project passes through a concept, a prototype and a field test, then can be used in the game at once.
// The projects follow real programs of the American research agency DARPA; each one names the work it is based on.
import { G, rnd, hyp, clamp, pick } from './util.js';
import { PIECE, UNIT, STRIKES, WPN } from './data.js';
import { H2, height, wx } from './world.js';
import { pieces, tintPiece, rayPieces } from './build.js';
import { units, spawn, order } from './units.js';
import { shoot } from './ballistics.js';
import { contact } from './sensors.js';
import { STRIKE } from './systems.js';
import { stock } from './game.js';

export const STEPS = ['Concept', 'Prototype', 'Field test'], FIELDS = ['Machines', 'Weapons', 'Soldiers', 'Structures and sensing'];
// id: name, field, requisition, seconds with one lab, what it gives, what the lab learns at each step, and the real work behind it.
export const PROJECTS = {
  atlas: { n: 'Humanoid robot squad', f: 0, req: 30, t: 150, e: 'Four walking robots with machine guns. They feel no fear and never tire', s: ['Balance software keeps a walking frame upright after a hard push.', 'The robot climbs stairs, opens a door and turns a valve without help.', 'Four robots cross rubble under fire and hold a position.'], b: 'The DARPA Robotics Challenge, 2012 to 2015', give: ['unit', 'atlas'] },
  gxv: { n: 'Shape-shifting scout vehicle', f: 0, req: 26, t: 120, e: 'A very fast, light vehicle that dodges instead of carrying heavy armor', s: ['Speed and agility can protect a crew better than another ton of steel.', 'A wheel folds into a track in two seconds while the vehicle is moving.', 'The crew drives with the windows covered, by cameras alone.'], b: 'Ground X-Vehicle Technologies, which tested wheels that turn into tracks', give: ['unit', 'gxv'] },
  hunter: { n: 'Crewless patrol ship', f: 0, req: 30, t: 130, e: 'A three-hulled ship that patrols without anyone on board', s: ['A slim center hull with two outriggers stays level in rough water.', 'Software follows the rules of the road at sea by itself.', 'The ship sails for weeks and trails a submarine with nobody on board.'], b: 'The Sea Hunter, built for a DARPA anti-submarine program', give: ['unit', 'hunter'] },
  hive: { n: 'Drone hive', f: 0, req: 34, t: 140, e: 'A launcher that sends out strike drones by itself when enemies come near', s: ['One operator can direct a whole swarm with gestures and plain words.', 'Drones land, change batteries and take off again without help.', 'A swarm finds and surrounds a building in a mock city.'], b: 'The OFFSET program, which flew swarms of up to 250 small robots', give: ['piece', 'rdHive'] },
  hel: { n: 'High-energy laser turret', f: 1, req: 40, t: 160, e: 'A laser that burns drones, shells, aircraft and vehicles at 320 m', s: ['Many fiber lasers are combined into one clean beam.', 'Liquid cooling makes the weapon light enough to move.', 'The beam destroys mortar shells in flight.'], b: 'HELLADS, a program for a 150-kilowatt laser', give: ['piece', 'rdHel'] },
  hyper: { n: 'Hypersonic glide weapon', f: 1, req: 45, t: 180, e: 'A strike that arrives in five seconds and goes through thick roofs', s: ['A wind tunnel shows how the nose can survive 2,000 degrees.', 'A scramjet lights and burns in flight.', 'The weapon flies faster than five times the speed of sound.'], b: 'The Tactical Boost Glide and HAWC programs', give: ['strike', 'hyper'] },
  grem: { n: 'Air-launched drone pack', f: 1, req: 28, t: 120, e: 'A cargo plane drops seven drones over the target', s: ['Small drones can ride under the wing of a large aircraft.', 'A cargo plane releases drones and keeps them in formation.', 'A drone is caught in flight and pulled back on board.'], b: 'Gremlins, which caught a drone in midair in 2021', give: ['strike', 'grem'] },
  exact: { n: 'Self-guided bullets', f: 1, req: 24, t: 110, e: 'Sniper bullets steer toward the target: a quarter of the usual spread', s: ['An optical sensor is made small enough to fit in a bullet nose.', 'The bullet turns in flight and follows a light spot.', 'A new shooter hits a moving target on the first try.'], b: 'EXACTO, a guided .50-caliber bullet fired in 2014', give: ['up'] },
  exo: { n: 'Powered exosuit', f: 2, req: 26, t: 120, e: 'Your infantry moves 18% faster and tires half as quickly', s: ['Sensors read how a knee and an ankle share the load.', 'A soft suit adds a pull at each step instead of a heavy frame.', 'Soldiers march 12 km with full packs and use less energy.'], b: 'Warrior Web, a soft suit worn under the uniform', give: ['up'] },
  foam: { n: 'Wound foam', f: 2, req: 18, t: 90, e: 'Wounded soldiers last three times as long, and fewer hits are fatal', s: ['Two liquids mix inside the body and turn into a foam.', 'The foam presses on a wound that no bandage can reach.', 'A medic gives it in under a minute and a surgeon removes it in one piece.'], b: 'The Wound Stasis System', give: ['up'] },
  cloak: { n: 'Adaptive camouflage', f: 2, req: 28, t: 130, e: 'Your troops and vehicles are much harder to spot while they stand still', s: ['Squid skin changes color with tiny plates that bend light.', 'A thin film copies the trick and hides heat as well.', 'A covered vehicle fades into the hillside behind it.'], b: 'DARPA-funded research into materials that copy squid skin', give: ['up'] },
  heal: { n: 'Self-healing concrete', f: 3, req: 22, t: 110, e: 'Concrete closes its own cracks when nobody has hit it for 15 seconds', s: ['Dormant bacteria inside the mix wake up when water gets in.', 'Cracked samples seal themselves within days.', 'A damaged runway slab carries a full load again.'], b: 'BRACE, a program to give old concrete a living repair system', give: ['up'] },
  sats: { n: 'Low-orbit satellite net', f: 3, req: 32, t: 140, e: 'A pass every 40 seconds shows enemies in the open, if the clouds allow', s: ['Many cheap satellites are harder to stop than one expensive one.', 'Two satellites talk to each other by laser.', 'The net tracks a moving column and passes it to the guns.'], b: 'Blackjack, a network of small low-orbit satellites', give: ['up'] },
};
for (const [id, p] of Object.entries(PROJECTS)) p.id = id;
export const L = G.labs = { on: null, got: {}, done: {}, wait: [], n: 0, dark: 0 };
export const SPEED = 8; // how much faster the sandbox works
export const has = id => !!L.done[id];
// Whether something still has to be developed. The other side of a match between two players never gets it.
G.locked = (d, side = 0) => !!d?.lab && (side > 0 && G.net ? true : side === 0 && !L.done[d.lab]);
const working = () => [...pieces.values()].filter(p => p.def.role === 'rnd' && p.side === 0 && !p.gone && p.built >= 1), powered = p => p.live !== false && !p.cut && !(p.emp > G.time) && p.integ > .35;
export const rate = () => (L.n ? Math.min(2.2, 1 + .6 * (L.n - 1)) : 0) * (G.opts.free ? SPEED : 1);
export const part_ = id => clamp((L.got[id] || 0) / PROJECTS[id].t), stepOf = id => Math.min(2, Math.floor(part_(id) * 3)), left = id => Math.ceil((PROJECTS[id].t - (L.got[id] || 0)) / (rate() || (G.opts.free ? SPEED : 1)));
// Starts a project, or puts it in line behind the one that is running. Work already done on it is kept.
export function begin(id) {
  const p = PROJECTS[id]; if (!p || L.done[id] || L.on === id || L.wait.includes(id)) return false; if (G.net) { G.toast?.('The laboratory rests while you play together'); return false; } if (!working().length) { G.toast?.('Build a research laboratory first'); return false; }
  if (!G.opts.free && !L.got[id]) { if (stock().req < p.req) { G.toast?.(`Not enough requisition: this project costs ${p.req}`); return false; } stock().req -= p.req; L.got[id] = .01; } if (L.on) L.wait.push(id); else L.on = id; return true;
}
export function stop(id) { if (L.on === id) L.on = L.wait.shift() || null; else L.wait = L.wait.filter(q => q !== id); }
export function finish(id) { const p = PROJECTS[id]; if (!p || L.done[id]) return; L.got[id] = p.t; L.done[id] = 1; if (L.on === id) L.on = L.wait.shift() || null; L.wait = L.wait.filter(q => q !== id); G.say(0, `The laboratory has finished: ${p.n}`, 'good', working()[0]); G.audio?.click?.(1500); G.researched?.(p); }
function work(d) {
  const l = working(), on = l.filter(powered); L.n = on.length; L.built = l.length; L.dark = l.length && !on.length ? 1 : 0; if (!L.on || !L.n || G.net) return;
  const id = L.on, p = PROJECTS[id], a = stepOf(id); L.got[id] = (L.got[id] || 0) + d * rate(); if (L.got[id] >= p.t) return finish(id); const b = stepOf(id); if (b > a) G.say(0, `Laboratory: ${p.n}, ${STEPS[b].toLowerCase()} stage`, 'info', on[0]);
}

// ---------- what the finished work does ----------
const mine = u => u.side === 0;
G.boost = u => L.done.exo && u.side === 0 && u.members && !u.t.mech ? 1.18 : 1;
G.trueShot = (u, d) => L.done.exact && mine(u) && (d === WPN.marksman || d === WPN.m82) ? .25 : 1;
G.sigOf = u => L.done.cloak && mine(u) && u.kind !== 'air' && hyp(u.vx || 0, u.vz || 0) < .4 && !(u.flashT > 0) ? .5 : 1;
G.fatal = u => L.done.foam && mine(u) ? .6 : 1;
let satT = 0;
function gains(d) {
  for (const u of units) { if (u.dead) continue; if (u.t.mech) { u.supp = Math.min(u.supp, .15); u.morale = 1; u.fat = 0; u.mask = true; } if (!mine(u) || !u.members) continue; if (L.done.exo) u.fat = Math.max(0, u.fat - .0012 * d); if (L.done.foam) for (const m of u.members) if (m.st === 1) m.t = Math.max(0, m.t - d * .67); }
  if (L.done.heal) for (const p of pieces.values()) if (p.side === 0 && p.mat === 'concrete' && p.built >= 1 && p.integ < 1 && G.time - (p.hurtAt ?? -99) > 15) { p.integ = Math.min(1, p.integ + .008 * d); tintPiece(p); }
  if (L.done.sats && (satT += d) > 40) { satT = 0; let n = 0; for (const u of units) if (u.side > 0 && !u.dead && !u.t.civ && u.kind !== 'air' && !roofed(u.x, u.y + 1, u.z) && Math.random() > wx.cloud * .7) { contact(0, u, .7, 'satellite', 3); n++; } if (n && !G.opts.reveal) G.say(0, `Satellites over the area: ${n} enemy units seen`, 'intel'); }
  for (const p of pieces.values()) if (p.def.role === 'hive' && p.built >= 1) hive(p, d);
}
// The hive sends a drone at the nearest known enemy, and never has more than six in the air.
function hive(p, d) {
  if (p.live === false || p.cut || p.emp > G.time) return; p.hT = (p.hT ?? 4) - d; if (p.hT > 0) return; let b = null, bd = 260; for (const c of G.sides[p.side]?.contacts.values() || []) { const v = c.u; if (v.dead || v.t.civ || v.kind === 'air' || v.under || G.time - c.t > 8 || c.conf < .4) continue; const q = hyp(v.x - p.x, v.z - p.z); if (q < bd) { bd = q; b = v; } } if (!b) { p.hT = 1; return; }
  if (units.filter(u => u.hive === p.id && !u.dead).length >= 6) { p.hT = 3; return; } const k = stock(p.side); if (!G.opts.free && !G.opts.infAmmo) { if (!(k.batt > 0)) { p.hT = 6; return; } k.batt--; } p.hT = 11; const u = spawn('fpv', p.x + rnd(-1, 1), p.z + rnd(-1, 1), p.side, { y: p.y + p.def.size[1] + .6 }); u.hive = p.id; order(u, { k: 'attack', x: b.x, z: b.z, u: b, now: 1 });
}
STRIKE.hyper = (x, z, s) => { const d = s ? -1 : 1, y = height(x, z); G.audio?.blast?.(x, z, 2); shoot({ ...WPN.gbu27, v: 620, he: 230, pen: 2600, trail: 1, name: 'Hypersonic glide weapon' }, x + rnd(-30, 30), y + 420, z + d * 380, 0, -.74, -d * .67, { side: s, tgt: { x, z, y: y - 1, pt: 1 }, tr: 1 }); };
STRIKE.grem = (x, z, s) => { const d = s ? -1 : 1, l = []; for (const c of G.sides[s].contacts.values()) if (!c.u.dead && !c.u.t.civ && c.u.kind !== 'air' && hyp(c.u.x - x, c.u.z - z) < 110) l.push(c.u); for (let i = 0; i < 7; i++) G.later(i * .5, () => { const u = spawn(i ? 'fpv' : 'quad', clamp(x + rnd(-25, 25), -(H2 - 8), H2 - 8), clamp(z + d * 90 + rnd(-8, 8), -(H2 - 8), H2 - 8), s, { y: height(x, z) + 95 }), t = l.length ? pick(l) : null; order(u, i ? { k: 'attack', x: t?.x ?? x + rnd(-12, 12), z: t?.z ?? z + rnd(-12, 12), u: t, now: 1 } : { k: 'move', x, z, now: 1 }); }); };
let wT = 0; G.ticks.push(dt => { if ((wT += dt) < .5) return; const d = wT; wT = 0; work(d); gains(d); });
const wipe = () => { Object.assign(L, { on: null, got: {}, done: {}, wait: [], n: 0, dark: 0, built: 0 }); satT = wT = 0; }; G.resets.push(wipe);
G.saving.lab = { save: () => L.on || Object.keys(L.got).length ? { on: L.on, w: L.wait, g: Object.fromEntries(Object.entries(L.got).map(([k, v]) => [k, Math.round(v * 10) / 10])), d: Object.keys(L.done) } : 0, load: o => { wipe(); if (!o) return; const ok = k => typeof k === 'string' && Object.hasOwn(PROJECTS, k); for (const k in o.g || {}) if (ok(k)) L.got[k] = clamp(+o.g[k] || 0, 0, PROJECTS[k].t); for (const k of Array.isArray(o.d) ? o.d : []) if (ok(k)) L.done[k] = 1; L.on = ok(o.on) && !L.done[o.on] ? o.on : null; L.wait = (Array.isArray(o.w) ? o.w : []).filter(k => ok(k) && !L.done[k]); } };
void [PIECE, UNIT, STRIKES];
const roofed = (x, y, z) => !!rayPieces(x, y + .8, z, 0, 1, 0, 9, q => q.def.thin && q.mat !== 'steel');
