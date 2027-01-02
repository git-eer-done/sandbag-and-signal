// Looking after a fortress: repair and restock queues, a sweep for weak spots, a building timeline, copying whole sectors, material lists and comparing two versions.
import { G, clamp, hyp } from './util.js';
import { PIECE, MAT, WPN, AMMO, UNIT, defOf } from './data.js';
import { height, H2, W, S } from './world.js';
import { B, pieces, place, remove, near, act, spec, blockAt, levelRect, rayPieces } from './build.js';
import { units, order } from './units.js';

const mine = f => [...pieces.values()].filter(p => p.side === 0 && (!f || f(p))), R2 = v => Math.round(v * 100) / 100;
const inBox = (o, b) => !b || o.x >= b.x0 && o.x <= b.x1 && o.z >= b.z0 && o.z <= b.z1;
export const box = (ax, az, bx, bz) => ({ x0: Math.min(ax, bx), x1: Math.max(ax, bx), z0: Math.min(az, bz), z1: Math.max(az, bz) });

// ---------- repair all, restock all ----------
// Command post first, then what shoots, powers and protects, then plain walls.
const RANK = p => ({ cp: 0, gun: 1, aps: 1, ammo: 2, gen: 2, gate: 2, aid: 3, fuel: 3 }[p.def.role] ?? (p.def.sensor ? 3 : p.def.posts ? 3 : ['Walls', 'Structure'].includes(p.def.cat) ? 4 : 5));
export const queue = [], lost = []; let t0 = 0;
const need = p => p.def.aps && (p.shots ?? p.def.aps.n) < p.def.aps.n || p.def.shots && (p.shots ?? p.def.shots) < p.def.shots || p.def.mine && p.left < p.def.mine.n;
const short = u => { let m = 1; for (const k in u.t.ammo || {}) if (u.t.ammo[k]) m = Math.min(m, (u.ammo[k] ?? 0) / u.t.ammo[k]); return m; };
export function survey(b) { return { fix: mine(p => p.built >= 1 && p.integ < .98 && inBox(p, b)), ammo: units.filter(u => u.side === 0 && !u.dead && u.alive !== 0 && u.kind !== 'air' && inBox(u, b) && short(u) < .7), load: mine(p => need(p) && inBox(p, b)), lost: lost.filter(q => inBox(q, b)) }; }
export function dispatch(b, o = {}) {
  const s = survey(b); let n = 0; const has = new Set(queue.map(q => q.p || q.u));
  for (const p of s.fix) if (!has.has(p)) { queue.push({ k: 'fix', p, r: RANK(p) + p.integ * .9 }); n++; } for (const p of s.load) if (!queue.some(q => q.k === 'load' && q.p === p)) { queue.push({ k: 'load', p, r: 2 }); n++; } for (const u of s.ammo) if (!has.has(u)) { queue.push({ k: 'ammo', u, r: 1 + short(u) }); n++; }
  if (o.lost !== false) for (const q of s.lost.slice()) { lost.splice(lost.indexOf(q), 1); if (G.ban?.rebuild?.(q)) continue; let hit = null; near(q.x, q.z, .3, p => { if (p.t === q.t && hyp(p.x - q.x, p.z - q.z) < .3 && Math.abs(p.y - q.y) < .4) hit = p; }); if (hit) continue; queue.push({ k: 'new', s: q, x: q.x, z: q.z, r: 3 }); n++; }
  queue.sort((a, c) => a.r - c.r); return { n, ...s };
}
const at = q => q.p || q.u || q, gone = q => q.p ? q.p.gone || (q.k === 'fix' ? q.p.integ >= .999 : !need(q.p)) : q.u ? q.u.dead || short(q.u) > .97 : false;
const idle = u => !u.dead && u.alive !== 0 && u.side === 0 && !u.tgt && !u.ug && !u.post && G.possess !== u && (u.order.k === 'hold' || u.upk);
function pay(c, f) { if (G.opts.free) return true; const k = G.sides[0].stock; for (const q in c) if ((c[q] || 0) * f > (k[q] || 0) + 1e-6) return false; for (const q in c) k[q] -= (c[q] || 0) * f; return true; }
function fill(u) { const k = G.sides[0].stock; for (const a in u.t.ammo || {}) { const w = Math.max(0, u.t.ammo[a] - (u.ammo[a] || 0)), g = G.opts.infAmmo ? w : Math.min(w, k[a] || 0); u.ammo[a] = (u.ammo[a] || 0) + g; if (!G.opts.infAmmo) k[a] -= g; } }
// Engineers take the repairs, supply trucks the ammunition. Without them the garrison does it by hand, one job at a time and slower.
export function work(dt) {
  if ((t0 += dt) < .5) return; const d = t0; t0 = 0; for (let i = queue.length - 1; i >= 0; i--) if (gone(queue[i])) { const q = queue.splice(i, 1)[0]; if (q.by) { q.by.upk = null; } } if (!queue.length) { for (const u of units) if (u.upk) u.upk = null; return; }
  const eng = units.filter(u => u.t.build && idle(u)), tr = units.filter(u => u.t.supply && !u.t.rail && u.cargo === undefined && idle(u)), any = { eng: units.some(u => u.side === 0 && !u.dead && u.t.build), tr: units.some(u => u.side === 0 && !u.dead && u.t.supply && u.cargo === undefined) };
  for (const q of queue) if (q.by && (q.by.dead || q.by.upk !== q)) q.by = null;
  for (const [l, f] of [[eng, q => q.k === 'fix' || q.k === 'new' || q.k === 'load'], [tr, q => q.k === 'ammo']]) for (const u of l) { if (u.upk && queue.includes(u.upk)) { const o = at(u.upk), D = hyp(u.x - o.x, u.z - o.z); if (D > 12 + (o.rad || 0) && u.order.k === 'hold') order(u, { k: 'move', x: o.x + (u.x > o.x ? 5 : -5), z: o.z + 6, now: 1 }); continue; } let b = null, bs = 1e9; for (const q of queue) { if (q.by || !f(q)) continue; const o = at(q), s = Math.floor(q.r) * 60 + hyp(u.x - o.x, u.z - o.z); if (s < bs) { bs = s; b = q; } } if (b) { b.by = u; u.upk = b; const o = at(b); if (hyp(u.x - o.x, u.z - o.z) > 11 + (o.rad || 0)) order(u, { k: 'move', x: clamp(o.x + (u.x > o.x ? 5 : -5), 6 - H2, H2 - 6), z: clamp(o.z + 6, 6 - H2, H2 - 6), now: 1 }); } }
  let hand = 0; for (const q of queue.slice()) {
    const o = at(q), u = q.by, close = u && hyp(u.x - o.x, u.z - o.z) < 15 + (o.rad || 0); let r = close ? u.t.build ? .5 + u.t.build * .35 : 1.6 : 0; if (!r && !u && !hand && !(q.k === 'ammo' ? any.tr : any.eng)) { hand = 1; r = .45; } if (!r) continue;
    if (q.k === 'fix') { const a = Math.min(1 - q.p.integ, d * r * 1.1 / Math.max(2, q.p.def.hours || 2)), cap = G.iron ? .85 : 1; if (q.p.integ >= cap) { q.p.hurtAt = 0; queue.splice(queue.indexOf(q), 1); if (u) u.upk = null; continue; } if (!pay(q.p.def.cost, a * .6)) { stall(); continue; } q.p.integ = Math.min(cap, q.p.integ + a); G.tintPiece?.(q.p); if (q.p.integ >= .75) B.dirty = true; }
    else if (q.k === 'new') { if (!pay(defOf(q.s.t).cost, 1)) { stall(); continue; } place({ ...q.s, integ: 1, built: .05 }); queue.splice(queue.indexOf(q), 1); if (u) u.upk = null; }
    else if ((q.t = (q.t || 0) + d * r) > 3) { if (q.k === 'ammo') { fill(q.u); if (short(q.u) < .97) { queue.splice(queue.indexOf(q), 1); stall(1); } } else { if (q.p.def.aps) q.p.shots = q.p.def.aps.n; else if (q.p.def.shots) q.p.shots = q.p.def.shots; if (q.p.def.mine) q.p.left = q.p.def.mine.n; } if (u) u.upk = null; }
  }
  if (!queue.length) G.say(0, 'Repairs and resupply are finished', 'good', G.base(0));
}
let stalled = -99; const stall = a => { if (G.time >= stalled && G.time - stalled < 30) return; stalled = G.time; G.say(0, a ? 'Resupply is held up: that ammunition has run out' : 'Repairs are waiting for material', 'warn'); };
export const calloff = () => { for (const q of queue) if (q.by) { q.by.upk = null; if (q.by.order.k === 'move') order(q.by, { k: 'hold' }); } queue.length = 0; };
{ const was = G.pieceLost; G.pieceLost = (p, why) => { was?.(p, why); if (p.side === 0 && !p.def.mine && !p.def.trap && !G.title) { lost.push(spec(p)); if (lost.length > 400) lost.shift(); } }; }

// ---------- sweep for weak spots ----------
const DIR = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'], dirOf = a => DIR[Math.round(a / (Math.PI / 4)) % 8];
export function audit() {
  const b = G.base(0), P = mine(p => p.built >= 1), U = units.filter(u => u.side === 0 && !u.dead && u.alive !== 0), out = [], add = (k, sev, x, z, t, o = {}) => out.push({ k, sev, x, z, t, ...o }); if (!P.length) return out;
  const spin = (n, r, bad) => { const l = []; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, x = b.x + Math.sin(a) * r, z = b.z - Math.cos(a) * r; l.push(Math.abs(x) < H2 - 4 && Math.abs(z) < H2 - 4 && bad(x, z, a)); } const o = []; let s = l.findIndex(v => !v); if (s < 0) return l[0] ? [[0, n, 0]] : []; for (let j = 0; j < n;) { const i = (s + j) % n; if (!l[i]) { j++; continue; } let e = 0; while (e < n && l[(i + e) % n]) e++; o.push([i, e, (i + (e - 1) / 2) / n * Math.PI * 2]); j += e; } return o.sort((p, q) => q[1] - p[1]); };
  const sees = (x, z) => P.some(p => p.def.sensor && p.live !== false && hyp(p.x - x, p.z - z) < p.def.sensor.r * .6) || U.some(u => hyp(u.x - x, u.z - z) < u.t.sight * .5);
  for (const [, n, a] of spin(16, 95, (x, z) => !sees(x, z)).slice(0, 3)) add('blind', n > 3 ? 3 : 2, b.x + Math.sin(a) * 70, b.z - Math.cos(a) * 70, `Nobody is watching the ${dirOf(a)}`, { fix: 'tower', p: 'intel' });
  const guns = U.filter(u => !u.indirect && u.kind !== 'air' && u.w.some(w => !w.d.aaOnly)).map(u => [u.x, u.z, Math.max(...u.w.filter(w => !w.d.aaOnly && !w.d.indirect).map(w => w.d.range || 0), 0)]);
  for (const [, n, a] of spin(16, 80, (x, z) => !guns.some(g => hyp(g[0] - x, g[1] - z) < g[2] * .8)).slice(0, 2)) add('guns', 3, b.x + Math.sin(a) * 55, b.z - Math.cos(a) * 55, `No gun reaches the ${dirOf(a)}${n > 5 ? ', a wide gap' : ''}`, { fix: 'eHmg', p: 'guns' });
  for (const [, n, a] of spin(36, 1, (x, z, c) => { for (let r = 8; r < 75; r++) { const X = b.x + Math.sin(c) * r, Z = b.z - Math.cos(c) * r, p = blockAt(X, Z, height(X, Z), .5); if (p && p !== b && p.side === 0) return false; } return true; }).filter(q => q[1] > 2).slice(0, 3)) add('wall', n > 9 ? 3 : 2, b.x + Math.sin(a) * 34, b.z - Math.cos(a) * 34, `The perimeter is open to the ${dirOf(a)}, about ${Math.round(n / 36 * 6.28 * 34)} m wide`, { fix: 'ws12', p: 'struct' });
  for (const p of P) {
    const r = p.def.role; if ((r === 'ammo' || r === 'fuel') && p.top > height(p.x, p.z) + .5 && !p.def.hall && p.def.cat !== 'Buildings') { const h = rayPieces(p.x, p.top + .1, p.z, .001, 1, .001, 14, q => q === p); if (!h) add('roof', r === 'ammo' ? 3 : 2, p.x, p.z, `${p.def.name}: no roof over it, so one drone or shell sets it off`, { fix: 'slab', o: p, p: 'struct' }); }
    if (r === 'ammo') { let f = 0; near(p.x, p.z, 9, q => { if (q.def.role === 'fuel' && q.side === 0) f = 1; }); if (f) add('mix', 3, p.x, p.z, 'Fuel and ammunition are side by side. One hit sets off both', { o: p, p: 'struct' }); }
    if (p.def.power && !p.live) add('power', p.def.role === 'cp' || p.def.sensor || p.def.wpn ? 3 : 2, p.x, p.z, `${p.def.name} ${p.cut ? 'is switched off' : G.cableRule ? 'has no power: no generator or pole within 30 m' : 'has no power'}`, { fix: p.cut ? '' : G.cableRule ? 'cable' : 'gen', o: p, p: 'struct' });
    if (p.def.wpn && p.def.crew && !p.unit) add('crew', 3, p.x, p.z, `${p.def.name} has no crew`, { o: p, p: 'guns' });
  }
  if (P.some(p => p.def.power) && P.filter(p => p.def.gen).length === 1) { const g = P.find(p => p.def.gen); add('spare', 2, g.x, g.z, 'One generator runs everything. Lose it and the base goes dark', { fix: 'gen', o: g, p: 'struct' }); }
  // Lanes where one gun would fire through another position.
  const em = U.filter(u => u.kind === 'emp' && u.piece && !u.indirect && u.w.some(w => !w.d.aaOnly)); let n = 0; for (const u of em) { const p = u.piece, sx = -p.s, sz = -p.c; for (const v of U) { if (v === u || n > 3 || v.kind === 'air') continue; const dx = v.x - u.x, dz = v.z - u.z, k = dx * sx + dz * sz, side = Math.abs(dx * sz - dz * sx); if (k > 6 && k < 70 && side < 2.5 && Math.abs((v.piece?.y ?? v.y) - p.y) < 1.5) { n++; add('lane', 2, (u.x + v.x) / 2, (u.z + v.z) / 2, `${p.def.name} fires straight through ${v.piece ? 'the ' + v.piece.def.name.toLowerCase() : v.call}`, { line: [u.x, u.z, v.x, v.z], o: p, p: 'guns' }); break; } } }
  const mag = P.filter(p => p.def.role === 'ammo'); if (!G.opts.infAmmo) for (const u of em) if (!mag.some(p => hyp(p.x - u.x, p.z - u.z) < 70)) { add('mag', 2, u.x, u.z, `${u.piece.def.name} is too far from a magazine to rearm`, { fix: 'ammo', o: u.piece, p: 'guns' }); if (out.filter(q => q.k === 'mag').length > 2) break; }
  const cp = P.find(p => p.def.role === 'cp'); if (!cp) add('cp', 3, b.x, b.z, 'There is no command post, so orders arrive late', { fix: 'cp', p: 'intel' }); else for (const u of U) if (u.kind !== 'emp' && u.kind !== 'air' && hyp(u.x - cp.x, u.z - cp.z) > 150 && !P.some(p => p.def.role === 'relay' && hyp(p.x - u.x, p.z - u.z) < 150)) { add('comms', 1, u.x, u.z, `${u.call} is beyond radio range: orders take longer`, { fix: 'mast', p: 'intel' }); break; }
  return out.sort((p, q) => q.sev - p.sev).slice(0, 24).map((q, i) => ({ ...q, n: i + 1 }));
}

// ---------- building timeline ----------
// Each step keeps only what was added and taken away, so hours of building stay small.
export const line = { f: [], t: 0 }; let have = new Set();
const key = p => [p.t, R2(p.x), R2(p.y), R2(p.z), +p.r.toFixed(3), p.mat].join('|'); export const unkey = k => { const q = k.split('|'); return { t: q[0], x: +q[1], y: +q[2], z: +q[3], r: +q[4], mat: q[5], side: 0, integ: 1, built: 1, loaded: 1 }; };
export function snap(min = 3) { const now = new Set(mine(p => p.built > .5).map(key)), a = [...now].filter(k => !have.has(k)), d = [...have].filter(k => !now.has(k)); if (a.length + d.length < min) return false; line.f.push({ t: Math.round(G.time), a, d }); have = now; if (line.f.length > 90) { const [p, q] = line.f.splice(0, 2), del = new Set(q.d); line.f.unshift({ t: q.t, a: [...p.a.filter(k => !del.has(k)), ...q.a], d: [] }); } return true; }
export function frameAt(i) { const s = new Set(); for (const f of line.f.slice(0, i + 1)) { for (const k of f.d) s.delete(k); for (const k of f.a) s.add(k); } return [...s]; }
// Goes back to a step. It is one undoable change.
export function rollback(i) { const want = new Set(frameAt(i)), del = [], add = []; for (const p of mine()) { const k = key(p); if (want.has(k)) want.delete(k); else { del.push(spec(p)); remove(p); } } for (const k of want) { const q = unkey(k); if (!defOf(q.t)) continue; const p = place(q); if (p) add.push(spec(p)); } act({ add, del }); return { add: add.length, del: del.length }; }
G.resets.push(() => { line.f = []; line.t = 4; have = new Set(); queue.length = lost.length = 0; });
G.saving.line = { save: () => line.f.length ? line.f.slice(-40).length === line.f.length ? line.f : [{ t: line.f.at(-40).t, a: frameAt(line.f.length - 40), d: [] }, ...line.f.slice(-39)] : [], load: f => { if (!Array.isArray(f)) return; const ok = k => typeof k === 'string' && k.split('|').length === 6; line.f = f.slice(-90).map(q => ({ t: +q.t || 0, a: (q.a || []).filter(ok), d: (q.d || []).filter(ok) })); have = new Set(frameAt(line.f.length - 1)); } };
G.ticks.push(dt => { work(dt); if ((line.t -= dt) < 0) { line.t = 15; if (!G.title) snap(); } });

// ---------- copy a sector ----------
// Pieces that touch are kept together as one structure on one floor; anything standing alone follows the ground.
export function copySector(b) {
  const l = mine(p => inBox(p, b) && p.built > .5); if (!l.length) return null; const id = new Map(); let n = 0; for (const p of l) { if (id.has(p)) continue; const q = [p]; id.set(p, ++n); while (q.length) { const a = q.pop(); near(a.x, a.z, a.rad + .3, c => { if (!id.has(c) && l.includes(c) && hyp(c.x - a.x, c.z - a.z) < c.rad + a.rad + .2 && c.y < a.top + .4 && c.top > a.y - .4 && (c.y > a.top - .5 || a.y > c.top - .5 || c.def.cat === 'Structure' && a.def.cat === 'Structure')) { id.set(c, n); q.push(c); } }); } }
  const cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2, size = {}; for (const v of id.values()) size[v] = (size[v] || 0) + 1; return { n: l.length, w: b.x1 - b.x0, d: b.z1 - b.z0, l: l.map(p => ({ t: p.t, dx: p.x - cx, dz: p.z - cz, r: p.r, mat: p.mat, up: p.y + (p.def.bury || 0) - height(p.x, p.z), y: p.y, g: size[id.get(p)] > 1 ? id.get(p) : 0 })) };
}
export const sectorCost = c => { const o = {}; for (const q of c.l) for (const [k, v] of Object.entries(defOf(q.t).cost)) o[k] = (o[k] || 0) + v; return o; };
export function pasteSector(c, x, z, r = 0, built = 1) {
  const C = Math.cos(r), N = Math.sin(r), rec = new Map(), add = [], spot = q => [x + q.dx * C + q.dz * N, z - q.dx * N + q.dz * C], G_ = new Map(); let skip = 0; for (const q of c.l) if (q.g) (G_.get(q.g) || G_.set(q.g, []).get(q.g)).push(q);
  for (const l of G_.values()) { const lo = Math.min(...l.map(q => q.y)), foot = l.filter(q => q.y < lo + .7); let s = 0; for (const q of foot) { const [X, Z] = spot(q); s += height(clamp(X, 1 - H2, H2 - 1), clamp(Z, 1 - H2, H2 - 1)); } const base = Math.max(s / foot.length, W.hasWater ? W.water + .4 : -99); for (const q of foot) { const [X, Z] = spot(q), d = defOf(q.t); if (Math.abs(X) < H2 - 8 && Math.abs(Z) < H2 - 8) levelRect(X, Z, q.r + r, d.size[0], d.size[2], base, rec, 4); } for (const q of l) q.to = base + q.y - lo; }
  for (const q of [...c.l].sort((a, e) => a.y - e.y)) { const [X, Z] = spot(q); let hit = 0; near(X, Z, .4, p => { if (p.t === q.t && hyp(p.x - X, p.z - Z) < .4) hit = 1; }); if (hit) { skip++; continue; } const p = place({ t: q.t, x: X, z: Z, r: q.r + r, mat: q.mat, side: 0, y: q.g ? q.to : undefined, built, rec }); if (p) add.push({ ...spec(p), built: 1 }); else skip++; } act({ add, ter: rec.size ? rec : null }); return { n: add.length, skip };
}

// ---------- material list ----------
const START_ = () => G.startStock || {};
export function bill(l) { // l: things with a t, and a mat if it differs
  const o = { n: 0, tons: {}, cost: {}, gen: 0, use: 0, crew: 0, hours: 0, ammo: {}, wave: {}, fuel: 0, beds: 0 }; for (const q of l) { const d = defOf(q.t); if (!d) continue; const m = MAT[q.mat] || MAT[d.mat]; o.n++; o.tons[m.name] = (o.tons[m.name] || 0) + d.mass * m.dens / MAT[d.mat].dens / 1000; for (const k in d.cost) o.cost[k] = (o.cost[k] || 0) + d.cost[k]; o.gen += d.gen || 0; o.use += d.power || 0; o.hours += d.hours || 0; o.beds += d.beds || 0; if (d.gen) o.fuel += 30; if (d.wpn && d.crew) { o.crew += d.crew; for (const k of d.wpn) { const w = WPN[k]; if (!w?.ammo) continue; const r = (w.rof || 1); o.ammo[w.ammo] = (o.ammo[w.ammo] || 0) + (d.ammo?.[w.ammo] || Math.round(Math.min(900, Math.max(2, r * 60)))); o.wave[w.ammo] = (o.wave[w.ammo] || 0) + Math.max(1, Math.round(r * 60 * .35 * (r > 9 ? .5 : 1))); } } } return o;
}
export const shortOf = o => { const k = G.sides[0].stock, l = []; if (G.opts.free) return l; for (const q of ['concrete', 'steel', 'timber', 'req']) if ((o.cost[q] || 0) > (k[q] || 0)) l.push([q, o.cost[q] - (k[q] || 0)]); return l; };

// ---------- what changed between two versions ----------
const rel = l => { const c = l.find(q => defOf(q.t)?.role === 'cp') || { dx: l.reduce((a, q) => a + q.dx, 0) / l.length, dz: l.reduce((a, q) => a + q.dz, 0) / l.length }; return l.map(q => ({ ...q, dx: q.dx - c.dx, dz: q.dz - c.dz, mat: q.mat || defOf(q.t).mat })); };
const ORDER = ['fabric', 'mesh', 'timber', 'sandbag', 'earth', 'brick', 'concrete', 'steel', 'composite'];
export function compare(a, b) {
  const A = rel(a), C = rel(b), used = new Set(), out = { same: [], hard: [], soft: [], moved: [], gone: [], new: [] }, find = (q, f) => { let r = -1, d = f.m; C.forEach((c, i) => { if (used.has(i) || !f.ok(c)) return; const e = hyp(c.dx - q.dx, c.dz - q.dz, (c.dy || 0) - (q.dy || 0)); if (e < d) { d = e; r = i; } }); if (r >= 0) used.add(r); return C[r]; }, rest = [];
  for (const q of A) { const c = find(q, { m: .35, ok: e => e.t === q.t }); if (!c) { rest.push(q); continue; } const u = ORDER.indexOf(c.mat) - ORDER.indexOf(q.mat); out[u > 0 ? 'hard' : u < 0 ? 'soft' : 'same'].push(c); }
  const left = []; for (const q of rest) { const c = find(q, { m: .9, ok: e => defOf(e.t).cat === defOf(q.t).cat && defOf(e.t).mass > defOf(q.t).mass * 1.15 }); c ? out.hard.push(c) : left.push(q); } for (const q of left) { const c = find(q, { m: 14, ok: e => e.t === q.t }); c ? out.moved.push({ ...c, from: [q.dx, q.dz] }) : out.gone.push(q); } C.forEach((c, i) => { if (!used.has(i)) out.new.push(c); }); return out;
}
void [AMMO, UNIT, S, START_];
