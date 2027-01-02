// Daily and weekly challenges, the fortress report card, a rival who learns, sieges without a second chance, and a base that lives when nothing is happening.
import { G, clamp, hyp, mulberry, pick, rnd } from './util.js';
import { PIECE, UNIT, WPN, PERSON, WEATHER, defOf } from './data.js';
import { B, pieces, place, near, FORTS, stamp, solve } from './build.js';
import { units, spawn, order } from './units.js';
import { W, H2, BASE, height, K, S, wx, setWeather } from './world.js';
import { SCEN, aar, cmd, compose, dir, garrison, makeCommander, save, stock, finish } from './game.js';
import { audit } from './upkeep.js';
import { layTraps } from './defense.js';
import { fx } from './fx.js';

const mine = f => [...pieces.values()].filter(p => p.side === 0 && (!f || f(p)));
// Everything random inside f comes out the same for everybody who uses the same number.
export function seeded(n, f) { const r = Math.random; Math.random = mulberry(n); try { return f(); } finally { Math.random = r; } }

// ---------- daily and weekly challenges ----------
const day0 = d => Math.floor(d.getTime() / 864e5);
export const keyOf = (kind, d = new Date()) => kind === 'w' ? 'w' + Math.floor((day0(d) + 3) / 7) : 'd' + day0(d);
const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
const MAPS = ['valley', 'arid', 'alpine', 'marsh', 'coast', 'mesa', 'taiga', 'quarry', 'terraces', 'boneyard', 'hoodoo'], DRONE = t => UNIT[t]?.drone, CONC = s => (defOf(s.t)?.cost.concrete || 0) > .01;
const KINDS = {
  ridge: { n: 'No concrete', t: (c) => `Hold the command post for ${c.min} minutes with zero concrete and ${c.dr} drones.`, set: (r, c) => { c.min = 6 + r() * 5 | 0; c.dr = 1 + r() * 3 | 0; }, ban: c => ({ piece: s => CONC(s) && 'No concrete today', unit: t => DRONE(t) && c.used >= c.dr && `Only ${c.dr} drones today` }) },
  scout: { n: 'Quiet eyes', t: c => `Plot ${c.find} enemy positions in the fog without putting their camp on red alert.`, set: (r, c) => { c.find = 12 + r() * 9 | 0; c.wx = 'fog'; c.min = 12; }, quiet: 1 },
  dark: { n: 'Lights out', t: c => `Stop ${c.w} waves without a single generator.`, set: (r, c) => { c.w = 3 + r() * 3 | 0; }, ban: () => ({ piece: s => defOf(s.t)?.gen && 'No generators today' }) },
  thin: { n: 'Short rations', t: c => `Stop ${c.w} waves with a third of the usual supplies.`, set: (r, c) => { c.w = 4 + r() * 2 | 0; }, go: () => { const k = stock(); for (const q of ['concrete', 'steel', 'timber', 'req']) k[q] = Math.round(k[q] / 3); } },
  swarm: { n: 'Swarm day', t: c => `The enemy brings little but drones. Stop ${c.w} waves of them.`, set: (r, c) => { c.w = 4; c.mix = { inf: .25, armor: .1, drone: 5 }; } },
  armor: { n: 'Tank day', t: c => `Nothing but armor is coming. Stop ${c.w} waves without tanks of your own.`, set: (r, c) => { c.w = 4; c.mix = { inf: .25, armor: 5, drone: .2 }; }, ban: () => ({ unit: t => (UNIT[t]?.arm?.[0] || 0) > 400 && 'No tanks today' }) },
  few: { n: 'A handful', t: c => `Stop ${c.w} waves and lose no more than ${c.loss} units.`, set: (r, c) => { c.w = 4; c.loss = 2 + r() * 3 | 0; } },
};
export function challenge(key) { const r = mulberry(hash('sbs' + key)), week = key[0] === 'w', l = Object.keys(KINDS), k = l[r() * l.length | 0], c = { key, k, week, seed: hash(key + 'x'), biome: MAPS[r() * MAPS.length | 0], wx: ['clear', 'clear', 'rain', 'fog', 'snow', 'dust'][r() * 6 | 0], clock: 7 + r() * 10 | 0, persona: Object.keys(PERSON)[r() * Object.keys(PERSON).length | 0], used: 0, w: 0 }; KINDS[k].set(r, c); if (week) { if (c.w) c.w += 3; if (c.min) c.min += 5; c.hard = 1.35; } if (!c.w) c.w = c.min ? Math.ceil(c.min * 60 / 70) : 4; c.name = `${week ? 'Weekly' : 'Daily'}: ${KINDS[k].n}`; c.text = KINDS[k].t(c); return c; }
let C = null; export const current = () => C; G.ban = null;
const found = () => [...pieces.values()].filter(p => p.side > 0 && p.k0).length;
G.fogScout = () => !!(C && KINDS[C.k].quiet); SCEN.challenge = { name: 'Challenges', time: 'New every day', text: 'One short battle with a twist, the same for everybody.', biome: 'valley', hide: 1,
  run(o) {
    C = o.ch ? { ...challenge(o.ch) } : challenge(keyOf('d')); G.clock = C.clock; setWeather(C.wx); G.snapWx = 1; wx.fog = WEATHER[C.wx].fog; const q = KINDS[C.k]; setBan(); makeCommander(1, C.persona, 40, .12);
    if (q.quiet) { stamp(FORTS.fob.make(), BASE[0].x, BASE[0].z, 0, { side: 0 }); garrison(0, ['scout', 'scout', 'rifle', 'eng'], 30); spawn('quad', 6, BASE[0].z + 14, 0); stock().req = 30; seeded(C.seed, () => { stamp(FORTS.camp.make(), BASE[1].x, BASE[1].z, 0, { side: 1 }); garrison(1, ['rifle', 'mg', 'rifle'], 12); layTraps(1, 8); }); for (const [x, z] of [[-18, 26], [20, 30]]) place({ t: 'radar', x: BASE[1].x + x, z: BASE[1].z + z, side: 1 }); G.phase = 'fight'; }
    else { G.phase = 'build'; G.buildLeft = 200; stamp([{ t: 'cp', dx: 0, dz: 6 }, { t: 'ammo', dx: 16, dz: 12 }, { t: 'tower', dx: -14, dz: -8 }, { t: 'hesco', dx: -8, dz: -22 }, { t: 'hesco', dx: 8, dz: -22 }, { t: 'eHmg', dx: 0, dz: -20 }], BASE[0].x, BASE[0].z, 0, { side: 0 }); garrison(0, ['rifle', 'rifle', 'mg', 'eng', 'atgm', 'medic'], 12); stamp(FORTS.camp.make(), BASE[1].x, BASE[1].z, 0, { side: 1 }); q.go?.(); Object.assign(dir, { total: C.w, budget: 32 * (C.hard || 1), step: 8, next: 4, gap: C.min ? 62 : 80 }); G.script = seeded(C.seed, () => Array.from({ length: C.w }, (_, i) => ({ l: compose(PERSON[C.persona], dir.budget + dir.step * i, C.mix), f: pick([0, 0, 40, -40]) }))); }
  },
  rules(end, has) { if (!C) return; const q = KINDS[C.k]; if (!has(0)) return end(false, 'The command post was destroyed.'); if (q.quiet) { if (cmd[1]?.alert > 1) return end(false, 'The camp went to red alert. They know you are here.'); if (found() >= C.find) return end(true, `${found()} positions are on the map, and they never knew.`); if (G.time > C.min * 60) return end(false, 'Dawn broke before you had seen enough.'); return; } if (C.loss && G.sides[0].lost > C.loss) return end(false, 'Too many units were lost.'); if (C.min && G.fightAt !== undefined && G.time - G.fightAt > C.min * 60 || dir.done) end(true, C.min ? `You held for ${C.min} minutes.` : `All ${C.w} waves were stopped.`); },
  goal(o) { if (!C) return; const q = KINDS[C.k]; o.text = C.name; o.sub = q.quiet ? `${found()} of ${C.find} positions, alert ${['green', 'amber', 'red'][cmd[1]?.alert || 0]}, ${Math.max(0, Math.ceil(C.min - G.time / 60))} min left` : G.phase === 'build' ? `${C.text} First wave in ${Math.ceil(G.buildLeft)} s` : C.min ? `${Math.max(0, Math.ceil(C.min * 60 - (G.time - (G.fightAt ?? G.time))))} s to hold` : `Wave ${dir.n} of ${C.w}${C.loss ? `, ${Math.max(0, C.loss - G.sides[0].lost)} losses allowed` : ''}`; } };
function setBan() {
  const b = C && G.mode === 'challenge' ? KINDS[C.k].ban?.(C) || {} : {}, told = (f, x) => { const w = f?.(x); if (w) G.toast?.(w); return !!w; }; G.ban = { piece: s => told(b.piece, s) || !!(G.iron && dead.some(q => q.t === s.t && hyp(q.x - s.x, q.z - s.z) < 14) && (G.toast?.('Ironman: that radar or sensor is gone for good here'), 1)), unit: t => told(b.unit, t) || (C && DRONE(t) && C.used++, false), rebuild: q => !!(b.piece?.(q) || G.iron && defOf(q.t)?.sensor), dig: h => !!(G.iron && scars.some(q => hyp(q[0] - h.x, q[1] - h.z) < q[2] * 1.3) && (G.time > (G.scarT || 0) && ((G.scarT = G.time + 3), G.toast?.('Ironman: craters stay')), 1)) };
}
export function challengeScore(win) { if (!win) return 0; const c = C, lost = G.sides[0].lost, kills = G.sides[1].lost; return Math.max(100, Math.round(1000 * (c.week ? 1.5 : 1) + kills * 12 - lost * 35 - B.stats.collapsed * 2 + (KINDS[c.k].quiet ? Math.max(0, c.min * 60 - G.time) : Math.min(300, stock().req)))); }
// A result small enough to send in a message. The check catches typing mistakes; it cannot stop a determined cheat.
export const resultCode = (key, score, name) => { const n = String(name || 'Player').replace(/[^\w-]/g, '').slice(0, 14) || 'Player', s = `${key}.${(+score | 0).toString(36)}.${n}`; return `SBR1.${s}.${(hash('sbr' + s) % 46656).toString(36)}`; };
export function readResult(t) { const m = /SBR1\.([dw]\d+)\.([0-9a-z]+)\.([\w-]{1,14})\.([0-9a-z]{1,3})\b/.exec(String(t || '')); if (!m) return null; const s = `${m[1]}.${m[2]}.${m[3]}`; return (hash('sbr' + s) % 46656).toString(36) === m[4] ? { key: m[1], score: parseInt(m[2], 36), name: m[3] } : null; }

// ---------- report card ----------
const val = c => (c.req || 0) + (c.steel || 0) * .45 + (c.concrete || 0) * .12 + (c.timber || 0) * .12, worth = o => o.def ? val(o.def.cost) : o.t.req || 4, SHOT = { a120: .35, m120: .25, h155: .7, sam: 3, atgm: 2, rpg: .2, hell: 3, aam: 4, jdam: 5, gbu27: 9, mk82: 2, a30: .01, a20: .01, a127: .004, g40: .02, rkt: .4 };
export const LET = v => v >= 92 ? 'S' : v >= 80 ? 'A' : v >= 65 ? 'B' : v >= 50 ? 'C' : 'D';
export const PIL = { cost: ['Cost-to-kill', 'Losses and ammunition against what the enemy lost'], intel: ['Intel coverage', 'How much of the enemy near your base you could see'], res: ['Structural resilience', 'How much of the fortress is still standing'], blind: ['Zero blind spots', 'Gaps in watch, fire, walls, power and roofs'] };
export let T = null; G.fightAt = undefined; let snapAt = null, sT = 0, aT = 0;
G.resets.push(() => { T = null; G.fightAt = undefined; G.waves = []; if (!G.keepScript) G.script = null; G.keepScript = 0; C = null; G.ban = null; sT = aT = 0; dead.length = scars.length = 0; adapt.length = 0; duty.on = false; duty.jobs.clear(); setTimeout(setBan, 0); });
export const penalty = l => l.reduce((a, q) => a + ({ blind: 9, guns: 9, wall: 7, roof: 6, mix: 6, power: 5, crew: 5, spare: 4, lane: 3, mag: 3, cp: 12, comms: 2 }[q.k] || 3) * (q.sev > 2 ? 1.3 : 1), 0);
function begin() { const P = mine(p => p.built > .5); T = { t: G.time, had: P.reduce((a, p) => a + worth(p), 0), ids: new Set(P.map(p => p.id)), lost: 0, kill: 0, see: 0, n: 0, pen: penalty(audit()), pn: 1, heavy: 0, steel: stock().steel, kills: G.sides[1].lost, cp: P.some(p => p.def.role === 'cp'), shots: { ...aar.n.shots[0] } }; G.fightAt = G.time; try { snapAt = save(); snapAt.more = G.saveMore?.(); } catch { snapAt = null; } }
const ammo = () => { let v = 0, h = 0; for (const k in aar.n.shots[0]) { const n = (aar.n.shots[0][k] || 0) - (T.shots[k] || 0), a = WPN[k]?.ammo || k; v += n * (SHOT[a] || 0); if (['a120', 'm120', 'h155', 'atgm', 'hell'].includes(a)) h += n; } return [v, h]; };
export const par = (o = {}) => { const lvl = { casual: 6, real: -4 }[G.level] ?? 0, big = (o.size || 480) > 1500 ? -4 : 0, wx = { fog: -8, dust: -7, snow: -3, rain: -3 }[o.wx] || 0, mode = { hold: 0, challenge: -3, theater: -6, sandbox: 2, assault: -4 }[o.mode] || 0, n = -Math.min(10, (o.wave || 0) * .8); return { cost: 68 + lvl + mode + n, intel: 66 + lvl + big + wx, res: 72 + lvl + mode + n, blind: 70 + lvl + big }; };
export function report() {
  if (!T) return null; const [av, heavy] = ammo(), kills = G.sides[1].lost - T.kills, ratio = (T.lost + av) / Math.max(1, T.kill), cp = !T.cp || mine(p => p.def.role === 'cp').length, left = mine(p => p.built > .5).reduce((a, p) => a + worth(p) * (.35 + .65 * p.integ), 0), v = { cost: kills ? 100 / (1 + .85 * ratio ** 1.1) : 40, intel: T.n ? clamp(T.see / T.n * 118, 0, 100) : 50, res: clamp(left / Math.max(1, T.had + (T.add || 0)), 0, 1) ** 1.3 * 100 * (cp ? 1 : .4), blind: clamp(100 - T.pen / T.pn, 0, 100) };
  for (const k in v) v[k] = Math.round(v[k]); const mods = []; const over = heavy / Math.max(1, kills); if (kills && over > 5) mods.push(['Overkill', -Math.min(8, Math.round(over - 4)), `${Math.round(over)} heavy rounds for each kill`]); const sal = T.sal || 0; if (sal > 2) mods.push(['Salvage', Math.min(6, 1 + Math.round(sal / 6)), `${Math.round(sal)} t of steel cut from wrecks`]); const avg = (v.cost + v.intel + v.res + v.blind) / 4, total = clamp(Math.round(avg + mods.reduce((a, m) => a + m[1], 0)), 0, 100), low = Object.keys(v).sort((a, b) => v[a] - v[b])[0], pr = par({ mode: G.mode, size: S, wx: wx.id, wave: dir.n });
  const fpv = (aar.by?.drone || 0), art = aar.by?.arty || 0, all = Math.max(1, kills), title = !kills ? 'Watcher of Quiet Fields' : fpv / all > .5 ? 'Drone Doctrine' : art / all > .45 ? 'King of Battle' : v.res > 91 && v.blind > 85 ? 'Stonewright' : v.intel > 91 ? 'The All-Seeing' : v.cost > 88 ? 'Economist of War' : (aar.by?.mine || 0) / all > .35 ? 'Gardener of Mines' : 'Combined Arms'; return { v, total, mark: LET(total), low, mods, par: pr, kills, ratio, title, adapt: adapt.slice(), key: `${G.mode}|${W.biome}|${S}` };
}
export const MEDAL = { cost: ['Quartermaster', 'An S in cost-to-kill'], intel: ['Hawkeye', 'An S in intel coverage'], res: ['Unbroken', 'An S in structural resilience'], blind: ['No Way In', 'An S in zero blind spots'] };
export const medals = r => Object.keys(r.v).filter(k => r.v[k] >= 92);
// The same waves again, against a base you have just mended.
export function rerun() { if (!snapAt) return null; const s = structuredClone(snapAt), w = G.waves.map(q => ({ l: q.l.slice(), f: q.f })); return { s, w }; }
export const scriptIt = w => { if (!w.length) return; G.script = w; dir.on = false; dir.done = false; dir.n = 0; dir.live = []; if (dir.total) dir.total = Math.max(dir.total, w.length); else dir.total = w.length; G.phase = 'build'; G.buildLeft = 240; };

// Which gap matters most for the weakest score.
export const WHY = { cost: ['roof', 'mix', 'guns', 'crew', 'mag'], intel: ['blind', 'power', 'comms', 'cp'], res: ['roof', 'wall', 'mix', 'guns'], blind: ['blind', 'guns', 'wall', 'power', 'roof'] };
export const fixFor = (low, l = audit()) => { for (const k of WHY[low]) { const q = l.find(p => p.k === k); if (q) return q; } return l[0] || null; };

// ---------- who killed what, and the rival who remembers ----------
const HOW = u => { const s = u.by_, w = u.byW; if (u.dieWhy && /mine|trap|trip/i.test(u.dieWhy)) return 'mine'; if (!s) return w === 'arty' ? 'arty' : 'other'; if (s.t?.drone) return 'drone'; if (s.indirect) return 'arty'; if (s.kind === 'air') return 'air'; if (s.kind === 'veh') return 'armor'; if ((s.t?.wpn || []).some(k => ['atgm', 'jav', 'rcl'].includes(k))) return 'missile'; return 'guns'; };
{ const h0 = G.hitUnit; G.hitUnit = (u, h) => { if (h.src) u.by_ = h.src; else if (h.side !== undefined && h.side !== u.side) u.byW = 'arty'; return h0(u, h); }; const s0 = G.stat; G.stat = (k, d) => { s0(k, d); if (k === 'kill' && d.u.side > 0) { const u = d.u; u.dieWhy = d.why || ''; const w = HOW(u); (aar.by ||= {})[w] = (aar.by[w] || 0) + 1; if (T) T.kill += worth(u); } if (k === 'kill' && d.u.side === 0 && T && d.u.kind !== 'emp') T.lost += worth(d.u); if (k === 'boom' && G.iron && d.kg > 2) { scars.push([d.x, d.z, Math.cbrt(d.kg)]); if (scars.length > 300) scars.shift(); } }; const p0 = G.pieceLost; G.pieceLost = (p, w) => { p0(p, w); if (p.side === 0) { if (T) T.lost += worth(p) * (T.ids.has(p.id) ? 1 : .6); if (G.iron && p.def.sensor) { dead.push({ t: p.t, x: p.x, z: p.z }); setBan(); } } }; const u0 = G.unitLost; G.unitLost = u => { u0(u); if (G.iron && u.side === 0 && u.members && !u.t.civ) fallen.push({ n: u.call, t: u.t.name, xp: +(u.xp || 0).toFixed(2), k: u.kills || 0, at: Math.round(G.time) }); }; }
G.resets.push(() => { aar.by = {}; });
export const adapt = [];
// How they answer each way of losing: a name, the score it presses on, and what they bring.
export const ANSWER = {
  drone: ['jammers and drone cages', 'intel', lv => { const b = G.base(1); for (const [x, z] of [[-14, 10], [16, 12], [0, -14]].slice(0, lv)) put('jam', b.x + x, b.z + z); put('net', b.x + 6, b.z - 6); G.cages = lv; }],
  arty: ['dispersed troops and counter-battery guns', 'res', lv => { const c = cmd[1]; if (c) { c.P = { ...c.P, arty: (c.P.arty || 1) * (1 + lv * .3) }; G.spread = 1 + lv * .5; } }],
  armor: ['more missiles and mines', 'cost', lv => { more(['atgm', 'atgm', 'jav'].slice(0, lv)); layTraps(1, lv * 4); }],
  missile: ['infantry ahead of the tanks, and smoke', 'res', lv => { mixIn({ inf: 1 + lv * .35, armor: 1 - lv * .15 }); G.smokeUp = lv; }],
  guns: ['more armor', 'res', lv => mixIn({ inf: 1 - lv * .12, armor: 1 + lv * .4 })],
  mine: ['engineers with mine detectors', 'blind', lv => { G.sweepers = lv; }],
  air: ['anti-air missiles around the camp', 'cost', lv => { const b = G.base(1); for (const [x, z] of [[-22, 6], [22, 6]].slice(0, lv)) put('eSam', b.x + x, b.z + z); more(['manpad', 'manpad', 'manpad'].slice(0, lv)); }],
};
const put = (t, x, z) => { if (PIECE[t] && Math.abs(x) < H2 - 8 && Math.abs(z) < H2 - 8) return place({ t, x, z, side: 1 }); }, more = l => garrison(1, l.filter(t => UNIT[t]), 20), mixIn = m => { const c = cmd[1]; if (c) { const o = c.mix || { inf: 1, armor: 1, drone: 1 }; c.mix = { inf: o.inf * (m.inf || 1), armor: o.armor * (m.armor || 1), drone: o.drone * (m.drone || 1) }; } };
const NAMES = ['Colonel Varga', 'General Okonjo', 'Commander Silas Rook', 'Brigadier Hale', 'Colonel Ostrova', 'Marshal Denholm'];
export const fresh = () => ({ name: pick(NAMES), met: 0, lost: 0, won: 0, how: {}, lv: {} });
// After a battle the rival counts what hurt most and answers it next time, a step stronger each time it works again.
export function learn(r, by, win) { r.met++; win ? r.lost++ : r.won++; for (const k in r.how) r.how[k] *= .55; for (const k in by) if (ANSWER[k]) r.how[k] = (r.how[k] || 0) + by[k]; const l = Object.entries(r.how).sort((a, b) => b[1] - a[1]), sum = l.reduce((a, q) => a + q[1], 0); const lv = {}; l.slice(0, 2).forEach(([k, n]) => { if (n / sum > .28 && n >= 2) lv[k] = Math.min(3, (r.lv[k] || 0) + 1); }); for (const k in r.lv) if (!lv[k] && r.lv[k] > 1) lv[k] = r.lv[k] - 1; r.lv = lv; return r; }
export function bringRival(r) { adapt.length = 0; G.cages = G.spread = G.smokeUp = G.sweepers = 0; if (!r?.met || !cmd[1]) return; for (const k in r.lv) { ANSWER[k][2](r.lv[k]); adapt.push({ k, lv: r.lv[k], t: ANSWER[k][0], on: ANSWER[k][1] }); } solve(); G.say(0, `${r.name} is back${adapt.length ? ', and has learned: ' + adapt.map(a => a.t).join('; ') : ''}`, 'warn', G.base(1)); }
const s_ = G.saving; s_.rival = { save: () => adapt.length ? [adapt, G.cages, G.spread, G.smokeUp, G.sweepers] : 0, load: v => { adapt.length = 0; if (Array.isArray(v)) { for (const a of v[0] || []) if (ANSWER[a.k]) adapt.push({ k: a.k, lv: a.lv, t: ANSWER[a.k][0], on: ANSWER[a.k][1] }); [, G.cages, G.spread, G.smokeUp, G.sweepers] = v; } else G.cages = G.spread = G.smokeUp = G.sweepers = 0; } };
// Waves are dressed the way the rival learned to dress them.
let seen = 0; function dress() { if (!(G.cages || G.spread || G.smokeUp || G.sweepers)) return; for (const u of units) { if (!(u.side > 0) || u.dressed || u.dead) continue; u.dressed = 1; if (G.cages && u.kind === 'veh') u.cage_ = G.cages; if (G.sweepers && u.t.build) u.sweep = 1; if (G.spread && u.order?.x !== undefined && dir.live.includes(u)) { u.x = clamp(u.x + rnd(-18, 18) * G.spread, 12 - H2, H2 - 12); } } void seen; }
{ const h1 = G.hitUnit; G.hitUnit = (u, h) => u.cage_ && h.src?.t?.drone && Math.random() < .22 * u.cage_ ? (fx?.sparks?.(u.x, u.y + 2, u.z, 10), G.stat?.('cage', u), 'bounce') : h1(u, h); }

// ---------- sieges without a second chance ----------
export const dead = [], scars = [], fallen = []; G.iron = 0; G.resets.push(() => { G.iron = 0; fallen.length = 0; });
G.saving.iron = { save: () => G.iron ? { d: dead, s: scars.map(q => q.map(v => +v.toFixed(1))), f: fallen } : 0, load: v => { G.iron = v ? 1 : 0; if (v) { dead.splice(0, 99, ...(v.d || [])); scars.splice(0, 999, ...(v.s || [])); fallen.splice(0, 999, ...(v.f || [])); } setBan(); } };
G.saving.contest = { save: () => G.mode === 'challenge' && C ? { ch: C.key, used: C.used, f: G.fightAt, w: G.script } : 0, load: v => { if (v?.ch) { C = { ...challenge(v.ch), used: v.used || 0 }; G.fightAt = v.f; if (Array.isArray(v.w)) G.script = v.w; } setBan(); } };
export function ironOn() { G.iron = 1; B.undo.length = B.redo.length = 0; setBan(); }

// ---------- off duty ----------
// When nothing threatens the base its people find something to do. Everyone runs back to where they were the moment there is a contact.
export const duty = { on: false, want: false, jobs: new Map(), t: 0, calm: 0 };
const home = u => { const j = duty.jobs.get(u); duty.jobs.delete(u); if (!u.dead && j) order(u, { k: 'move', x: j.x, z: j.z, now: 1 }); };
const danger = () => { const b = G.base(0); return dir.on && dir.live.length || [...G.sides[0].contacts.values()].some(c => !c.u.dead && c.conf > .35 && G.time - c.t < 15 && hyp(c.x - b.x, c.z - b.z) < 210) || units.some(u => u.side === 0 && !u.dead && G.time - (u.lastHit ?? -99) < 12); };
export function offDuty(on) { duty.want = on; if (!on) { for (const u of [...duty.jobs.keys()]) home(u); duty.on = false; } else duty.calm = 99; }
function live(dt) {
  if (!duty.want || (duty.t -= dt) > 0) return; duty.t = 1; if (danger()) { duty.calm = 0; if (duty.on) { duty.on = false; for (const u of [...duty.jobs.keys()]) home(u); G.say(0, 'Contact: everyone back to their posts', 'warn'); } return; } duty.calm++; if (duty.calm < 20) return; if (!duty.on) { duty.on = true; G.say(0, 'All quiet. The garrison is off duty', 'info'); }
  const b = G.base(0), free = u => u.side === 0 && !u.dead && u.alive !== 0 && !u.post && !u.ug && !u.tgt && !u.upk && u.order.k === 'hold' && !G.selection.has(u) && G.possess !== u, P = mine(p => p.built >= 1 && p.def.cat !== 'Structure' && !p.def.mine);
  for (const [u, j] of duty.jobs) { if (u.dead || G.selection.has(u)) { duty.jobs.delete(u); continue; } const near_ = hyp(u.x - j.tx, u.z - j.tz) < 9; if (near_ || u.order.k === 'hold') j.w = (j.w || 0) + 1; if (near_ && j.k === 'weld' && !u.dead) { for (let i = 0; i < 3; i++) G.later(i * .3, () => fx?.sparks?.(j.p.x + rnd(-1, 1), j.p.y + rnd(.5, 2), j.p.z + rnd(-1, 1), 5)); if (Math.random() < .3) G.audio?.hit?.('steel', j.p.x, j.p.y + 1, j.p.z); } if (j.w > j.stay) { if (j.next?.length) { const q = j.next.shift(); j.tx = q[0]; j.tz = q[1]; j.w = 0; order(u, { k: 'move', x: q[0], z: q[1], now: 1 }); } else home(u); } }
  if (duty.jobs.size > 7 || Math.random() < .55) return; const l = units.filter(u => free(u) && !duty.jobs.has(u)); if (!l.length) return; const u = pick(l), go = (k, x, z, o = {}) => { duty.jobs.set(u, { k, x: u.x, z: u.z, tx: x, tz: z, stay: 8, ...o }); order(u, { k: 'move', x, z, now: 1 }); };
  if (u.t.build && P.length) { const p = pick(P); go('weld', p.x + p.s * (p.def.size[2] / 2 + 2.5), p.z + p.c * (p.def.size[2] / 2 + 2.5), { p, stay: 14 }); } else if (u.t.supply) { const p = P.find(q => ['ammo', 'fuel', 'store'].includes(q.def.role)) || P[0]; if (p) go('unload', p.x + 7, p.z + 5, { stay: 12 }); } else if (u.kind === 'air' && !u.t.drone && !u.t.fixed) { const pad = P.find(q => /heli|pad|farp/i.test(q.def.name)), x = pad?.x ?? b.x + 30, z = pad?.z ?? b.z + 20; go('touch', x + 60, z - 20, { stay: 3, next: [[x, z], [x - 60, z + 30], [x, z]] }); } else if (u.members && !u.t.civ) { const a = rnd(6.28), R = 34; go('patrol', b.x + Math.sin(a) * R, b.z + Math.cos(a) * R, { stay: 3, next: [1, 2, 3].map(i => [b.x + Math.sin(a + i * 1.1) * R, b.z + Math.cos(a + i * 1.1) * R]) }); }
}
G.ticks.push(dt => {
  live(dt); if (G.title) return; dress(); const fight = dir.n > 0 || ['assault', 'theater'].includes(G.mode) && G.time > 2 || G.mode === 'challenge' && G.phase === 'fight' && G.time > 1; if (!T && (fight || dir.on && dir.n === 0 && dir.next < 1)) begin(); if (!T || G.over) return;
  if ((sT -= dt) < 0) { sT = 2; const b = G.base(0); for (const u of units) { if (!(u.side > 0) || u.dead || u.kind === 'emp' || hyp(u.x - b.x, u.z - b.z) > 230) continue; T.n++; const c = G.sides[0].contacts.get(u.id) || [...G.sides[0].contacts.values()].find(q => q.u === u); if (c && G.time - c.t < 7 || G.opts.reveal && !G.opts.free) T.see++; } for (const p of mine(p => p.built > .5)) if (!T.ids.has(p.id)) { T.ids.add(p.id); T.add = (T.add || 0) + worth(p); } const k = stock().steel; if (units.some(u => u.side === 0 && u.t.build && !u.dead) && k > T.steel && k - T.steel < 2.5) T.sal = (T.sal || 0) + k - T.steel; T.steel = k; } if ((aT -= dt) < 0) { aT = 45; if (G.time - T.t > 20) { T.pen += penalty(audit()); T.pn++; } }
});
void [near, height, K, finish];
