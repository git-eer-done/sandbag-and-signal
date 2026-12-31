// Soldiers, vehicles, drones and helicopters: movement, combat, wounds, morale, supply.
import * as T from '../vendor/three.module.min.js';
import { G, clamp, lerp, rnd, pick, gauss, hyp, angDiff, turnTo, TAU } from './util.js';
import { UNIT, WPN, NAMES, TRAITS, PIECE, MAT, AMMO } from './data.js';
import { W, height, findPath, depthAt, slope, wx, daylight, S, H2, normal } from './world.js';
import { pieces, near, blockAt, floorAt, damage, remove, rayPieces } from './build.js';
import { vehicleGeo, soldierGeo, TURRET_Y, MATS } from './models.js';
import { shoot, lob, losClear, boom, intercept } from './ballistics.js';
import { contact, sighting, los } from './sensors.js';
import { fx, part, addSmoke, addFire } from './fx.js';

export const units = G.units = []; let uid = 1; const calls = [0, 0]; export const wrecks = [];
const PH = ['Alpha', 'Bravo', 'Charlie', 'Delta', 'Echo', 'Foxtrot', 'Golf', 'Hotel', 'India', 'Juliet', 'Kilo', 'Lima', 'Mike', 'November', 'Oscar', 'Papa', 'Quebec', 'Romeo', 'Sierra', 'Tango'];
let solM, vehMat, wreckMat; const _m = new T.Matrix4(), _q = new T.Quaternion(), _e = new T.Euler(0, 0, 0, 'YXZ'), _v = new T.Vector3(), _s = new T.Vector3(1, 1, 1), _c = new T.Color(), MAXS = 700;
export function initUnits(scene) {
  solM = new T.InstancedMesh(soldierGeo(), new T.MeshStandardMaterial({ vertexColors: true, roughness: .95 }), MAXS); solM.castShadow = true; solM.frustumCulled = false; for (let i = 0; i < MAXS; i++) solM.setColorAt(i, _c.setHex(0xffffff)); solM.count = 0; scene.add(solM);
  vehMat = [0xffffff, 0xd8b98c].map(c => new T.MeshStandardMaterial({ vertexColors: true, roughness: .78, metalness: .12, color: c })); wreckMat = new T.MeshStandardMaterial({ color: 0x1c1916, roughness: 1 }); G.heatMat = new T.MeshBasicMaterial({ color: new T.Color(4, 4, 4), fog: false }); G.coolMat = new T.MeshBasicMaterial({ color: 0x555555 });
}
export function spawn(type, x, z, side = 0, o = {}) {
  const t = o.t || UNIT[type], u = { id: uid++, type, t, kind: t.kind, side, x, z, y: o.y ?? height(x, z), yaw: o.yaw ?? (side ? Math.PI : 0), tur: 0, pitch: 0, vx: 0, vz: 0, order: o.order || { k: 'hold' }, path: null, tgt: null, supp: 0, morale: .85, fat: 0, xp: o.xp ?? rnd(.1, .4), heat: t.heat ?? .55, flashT: 0, ammo: { ...t.ammo }, w: (t.wpn || []).map(k => ({ k, d: WPN[k], next: rnd(1), hot: 0 })), think: rnd(.5), kills: 0, dead: false, alive: 1, roe: o.roe || 'free', indirect: (t.wpn || []).some(k => WPN[k].indirect), home: { x, z }, spd: 0, trait: pick(TRAITS), stuck: 0 };
  u.call = o.call || `${PH[calls[side] % 20]} ${(calls[side]++ / 20 | 0) + 1}`;
  if (t.n) { u.members = []; for (let i = 0; i < t.n; i++) { const a = u.members[i] = { st: 0, name: pick(NAMES), trait: pick(TRAITS), x, y: u.y, z, kills: 0, ph: rnd(6), dx: rnd(-.6, .6), dz: rnd(-.6, .6) }; if (!i) a.lead = 1; } u.alive = t.n; layout(u, 99); }
  else { u.comp = { hull: 1, eng: 1, tur: 1, opt: 1, trk: 1 }; u.crew = t.crew ?? 0; u.alive = 1; u.hp = t.hp || 1; u.era = t.era || 0; u.aps = t.aps || 0; u.flares = t.flares || 0; }
  if (u.kind === 'air') { u.y = height(x, z) + (o.alt ?? 2); u.batt = t.batt; }
  if (!u.members && G.scene) model(u); units.push(u); G.stat?.('spawn', u); return u;
}
function model(u) {
  const [h, t] = vehicleGeo(u.type), g = new T.Group(); g.rotation.order = 'YXZ'; const m = vehMat[u.side], a = new T.Mesh(h, m); a.castShadow = a.receiveShadow = true; g.add(a); if (t) { const b = new T.Mesh(t, m); b.castShadow = true; b.position.y = TURRET_Y[u.type] ?? 1.5; b.position.z = u.type === 'helo' ? -2.9 : u.type === 'tech' ? 1.4 : 0; b.rotation.order = 'YXZ'; g.add(b); u.turM = b; }
  if (u.kind === 'air') { const r = new T.Mesh(u.type === 'helo' ? new T.BoxGeometry(13, .05, .4) : new T.BoxGeometry(.01, .01, .01), new T.MeshStandardMaterial({ color: 0x20221f })); r.position.set(0, 1.7, -.3); const r2 = r.clone(); r2.rotation.y = Math.PI / 2; const rr = new T.Group(); rr.add(r, r2); g.add(rr); u.rot = rr; if (u.t.drone) g.scale.setScalar(1.7); }
  G.scene.add(g); u.m = g;
}
G.crewPiece = p => { const d = p.def; const u = spawn('emp', p.x, p.z, p.side, { y: p.y, yaw: p.r, t: { name: d.name, short: 'Gun', kind: 'emp', cat: 'Weapons', n: d.crew, wpn: d.wpn, sight: d.wpn[0] === 'sam' ? 360 : 290, thermal: !d.look, ammo: Object.fromEntries(d.wpn.map(k => [WPN[k].ammo, { hmg: 800, ac30: 400, atgm: 8, mortar: 40, how155: 30, sam: 10, mg: 1500, rail: 999 }[k] || 100])), heat: .5 } }); u.piece = p; u.hp = 1; p.unit = u; u.alive = 1; if (!d.crew) { u.members = null; u.comp = { hull: 1, eng: 1, tur: 1, opt: 1, trk: 1 }; } return u; };
G.dropUnit = u => { if (!u.dead) kill(u, 'position destroyed'); };
export function clearUnits() { for (const u of units) if (u.m) G.scene.remove(u.m); for (const w of wrecks) G.scene.remove(w.m); units.length = wrecks.length = 0; calls[0] = calls[1] = 0; uid = 1; }

// ---------- damage ----------
G.suppress = (u, a) => { if (u.members) { u.supp = Math.min(1.2, u.supp + a * (1 - u.xp * .4) * (u.piece ? .6 : 1)); u.morale -= a * .035 * (1 - u.xp * .5); } u.lastHit = G.time; };
export function kill(u, why) {
  if (u.dead) return; u.dead = true; u.diedAt = G.time; G.sides[u.side].lost++; G.stat?.('kill', { u, why });
  if (u.m) { if (u.t.drone) { G.scene.remove(u.m); fx.sparks(u.x, u.y, u.z, 5); } else { if (u.kind === 'air') { boom(u.x, height(u.x, u.z) + .5, u.z, 6, { side: 1 - u.side }); u.m.position.y = height(u.x, u.z) + .6; u.m.rotation.set(.2, u.yaw, .6); } u.m.traverse(o => { if (o.isMesh) o.material = wreckMat; }); wrecks.push({ m: u.m, x: u.x, z: u.z, steel: (u.t.mass || 6) * .4, side: u.side, name: u.t.name }); addFire(u.x, u.z, 1.8, 55); if (u.turM && why === 'cook-off') { u.turM.position.y += 1.6; u.turM.position.x += 1.5; u.turM.rotation.z = .8; boom(u.x, u.y + 1.6, u.z, 5, { nocrater: 1 }); } } }
  if (u.piece) u.piece.unit = null; if (G.possess === u) G.release?.(); G.selection?.delete(u); G.say(u.side, `${u.call}, ${u.t.name.toLowerCase()}: ${why || 'lost'}`, 'loss', u); G.unitLost?.(u);
}
G.hitUnit = (u, h) => {
  if (u.dead || G.opts.godUnits && u.side === 0) return; const by = h.src; u.lastHit = G.time; if (by && h.side !== undefined && h.side !== u.side) { contact(u.side, by, .4, 'incoming fire', 8); G.stat?.('hit', { x: u.x, z: u.z, side: u.side }); }
  if (u.members) {
    const m = h.m || u.members.find(q => q.st < 2); if (!m || m.st === 2) return; const p = h.dmg >= 4 ? .92 : m.st ? .75 : .34 * h.dmg; if (Math.random() < p) { m.st = 2; m.t = 0; } else { m.st = 1; m.t = 0; } m.pose = rnd(TAU); G.suppress(u, .22); u.morale -= m.lead ? .22 : .09; if (by) { by.kills++; by.xp = Math.min(1, by.xp + .02); } G.stat?.('cas', { u, m, side: u.side, x: u.x, z: u.z, dead: m.st === 2, name: m.name });
    u.alive = u.members.filter(q => !q.st).length; if (!u.alive) { if (!u.members.some(q => q.st === 1)) kill(u, by ? 'wiped out' : 'all casualties'); } return;
  }
  if (u.kind === 'air' || u.kind === 'emp') { u.hp -= h.dmg / 6; if (u.t.drone || u.hp <= 0) { kill(u, 'shot down'); if (by) by.kills++; } return; }
  const A = u.t.arm, f = { front: 0, side: 1, rear: 2, top: 3 }[h.face] ?? 1; let arm = A[f] / Math.max(.3, h.cos ?? 1);
  if (h.w.heat_ && u.era > 0 && f < 2) { u.era--; arm *= h.w.tandem ? 1.05 : 2; fx.sparks(u.x, u.y + 1.5, u.z, 14); }
  if (h.pen < arm) { if (h.dmg >= 4 && Math.random() < .3) { const k = Math.random() < .55 ? 'trk' : 'opt'; u.comp[k] -= .5; if (u.comp[k] <= 0) G.say(u.side, `${u.call}: ${k === 'trk' ? 'track lost, cannot move' : 'optics out'}`, 'loss', u); } fx.sparks(h.x ?? u.x, h.y ?? u.y + 1.4, h.z ?? u.z, 6); return 'bounce'; }
  const over = Math.min(3, h.pen / Math.max(5, arm)), n = h.dmg >= 9 ? 3 : h.dmg >= 4 ? 2 : 1; for (let i = 0; i < n; i++) { const r = Math.random(), a = h.dmg * .05 * over; if (r < .25) { u.crew = Math.max(0, u.crew - 1); } else u.comp[r < .45 ? 'eng' : r < .6 ? 'tur' : r < .7 ? 'opt' : r < .8 ? 'trk' : 'hull'] -= a; } u.comp.hull -= h.dmg * .022 * over;
  if (h.dmg >= 9 && (u.ammo.a120 || u.ammo.a30) && Math.random() < .28) { kill(u, 'cook-off'); if (by) by.kills++; return; } if (u.comp.hull <= 0 || u.t.crew && u.crew <= 0) { kill(u, u.crew <= 0 && u.t.crew ? 'crew lost' : 'destroyed'); if (by) by.kills++; }
};
G.crush = (x, z, r, y, e) => { for (const u of units) if (!u.dead && hyp(u.x - x, u.z - z) < r + 6) { if (u.members) { for (const m of u.members) if (m.st < 2 && hyp(m.x - x, m.z - z) < r * .8 && m.y < y + 2 && Math.random() < .7) G.hitUnit(u, { m, dmg: 5, w: {} }); } else if (u.kind === 'veh' && hyp(u.x - x, u.z - z) < r) G.hitUnit(u, { dmg: 5, pen: e / 9000, face: 'top', cos: 1, w: {} }); } };

// ---------- orders ----------
export function order(u, o) {
  if (u.dead || u.kind === 'emp' && !['fire', 'hold'].includes(o.k)) return; const s = G.sides[u.side], lag = o.now ? 0 : (s.cp ? 0 : 5) + (s.jam ? 3 : 0) + (u.trait === 'Quick loader' ? 0 : 0);
  if (lag && G.mode !== 'sandbox') { G.later(lag, () => { if (!u.dead) apply(u, o); }); } else apply(u, o);
}
function apply(u, o) { u.order = o; u.path = null; u.breach = null; u.climb = 0; u.strike = null; if (o.u) u.tgt = o.u; if (o.x !== undefined && u.kind !== 'air' && o.k !== 'fire') repath(u); }
const strength = p => Math.min(...p.def.size) * MAT[p.mat].str / 1000 * p.integ;
function repath(u) {
  const veh = u.kind === 'veh', cost = id => { const p = pieces.get(id); if (!p) return 0; const own = p.side === u.side; if (p.def.role === 'gate' && own) return 0; const h = p.top - height(p.x, p.z); if (p.def.slow) return veh ? 1 : 14; if (veh) return own ? 400 : p.def.at ? 150 : h < 1.3 ? 6 : 50 + strength(p) * 4; if (h < 1.5) return 5; return own ? 50 : 35 + strength(p) * 2; };
  u.path = findPath(u.x, u.z, u.order.x, u.order.z, cost, veh); u.pi = 0; u.pathT = G.time;
}

// ---------- per-tick update ----------
function layout(u, dt) {
  const L = u.members; let k = 0; const up = u.y - height(u.x, u.z) > .9, gap = u.piece ? .55 : up ? .85 : u.order.k === 'hold' || u.supp > .4 ? 2.6 : 3.2, c = Math.cos(u.yaw), s = Math.sin(u.yaw), wide = u.piece ? 2 : up ? 4 : u.path && !u.tgt ? 2 : 8;
  for (const m of L) {
    if (m.st) { m.t += dt; if (m.st === 1 && dt < 5) { const aid = u.alive > 0 && u.supp < .6; if (m.t > (aid ? 260 : 120)) { m.st = 2; m.t = 0; G.stat?.('cas', { u, m, side: u.side, x: m.x, z: m.z, dead: 1, name: m.name }); } } continue; }
    const col = k % wide, row = k / wide | 0, lx = (col - (Math.min(wide, L.length) - 1) / 2) * gap + m.dx * (up || u.piece ? .2 : 1), lz = row * gap + (u.piece ? .7 : 0) + m.dz * (up || u.piece ? .2 : 1), tx = u.x + lx * c + lz * s, tz = u.z - lx * s + lz * c, dx = tx - m.x, dz = tz - m.z, d = hyp(dx, dz), v = Math.min(d, dt * (u.supp > .75 ? .5 : 4.6)); if (d > .02) { m.x += dx / d * v; m.z += dz / d * v; } m.sp = lerp(m.sp || 0, v / Math.max(dt, .001), .2); let y = floorAt(m.x, m.z, Math.max(u.y, m.y)); if (up && y < u.y - .8) y = u.y; m.y = dt > 5 ? y : lerp(m.y, y, Math.min(1, dt * 9)); k++;
  }
}
const barrelOK = w => w.hot < 1;
function muzzle(u) {
  if (u.piece) { const p = u.piece, b = p.def.barrel || 1, a = u.yaw + u.tur, e = u.pitch; return [p.x - Math.sin(a) * Math.cos(e) * b, p.y + p.def.muz + Math.sin(e) * b, p.z - Math.cos(a) * Math.cos(e) * b]; }
  if (u.members) { const l = u.members.filter(m => !m.st), m = pick(l) || u.members[0]; return [m.x, m.y + (u.supp > .55 || u.prone ? .45 : 1.38), m.z]; }
  const a = u.yaw + u.tur, l = { mbt: 5.6, ifv: 3.4, tech: 1.8, ugv: 1.2, helo: 4 }[u.type] || 2; return [u.x - Math.sin(a) * l, u.y + (u.type === 'helo' ? -1.1 : (TURRET_Y[u.type] || 1.4) + .4), u.z - Math.cos(a) * l];
}
export function fireAt(u, w, x, y, z, tgt, free) {
  const d = w.d, a = u.ammo; if (!G.opts.infAmmo && !(a[d.ammo] > 0)) return false; const [mx, my, mz] = muzzle(u); let dx = x - mx, dy = y - my, dz = z - mz; const D = hyp(dx, dy, dz) || 1; if (tgt && !d.guided && tgt.vx !== undefined) { const t = D / d.v; dx += tgt.vx * t; dz += tgt.vz * t; dy += (tgt.vy || 0) * t; }
  if (!d.guided && !free) { const v = d.v * Math.exp(-(d.k || 0) * D * .5), t = D / v; dy += .5 * 9.81 * (G.opts.gravity ?? 1) * t * t; } const l = hyp(dx, dy, dz); dx /= l; dy /= l; dz /= l;
  const sp = d.spread / 1000 * (G.possess === u ? .5 : 1 + u.supp * 3 + u.fat + (hyp(u.vx, u.vz) > 1 ? (u.kind === 'inf' ? 2.5 : .6) : 0) + w.hot * 1.4 - u.xp * .35 + (u.comp ? (1 - u.comp.opt) * 3 : 0)); dx += gauss() * sp; dy += gauss() * sp; dz += gauss() * sp;
  if (!G.opts.infAmmo) a[d.ammo]--; w.hot = Math.max(0, w.hot + (d.heat || 0)); w.next = 1 / d.rof * rnd(.75, 1.25) * (1 + u.supp * 1.5) / Math.max(.4, u.members ? u.alive / u.members.length : 1); shoot(d, mx, my, mz, dx, dy, dz, { side: u.side, src: u, tgt: d.guided ? tgt : null }); u.flashT = 1.2; fx.muzzle(mx, my, mz, dx, dy, dz, d.dmg >= 9 ? 3 : d.dmg >= 2 ? 1.3 : .7); G.audio?.shot(d.snd, mx, my, mz); if (Math.random() < .25 || d.dmg > 3) G.noise(u.x, u.z, 130 + d.dmg * 45, 1 - u.side, u); G.stat?.('shot', { k: d.ammo, side: u.side, x: u.x, z: u.z }); return true;
}
// Fire mission: { x, z, kind, n }
export function mission(u, m) { if (u.dead || !u.indirect) return false; u.mission = { ...m }; return true; }
function runMission(u, dt) {
  const w = u.w[0], M = u.mission, dx = M.x - u.x, dz = M.z - u.z, yaw = Math.atan2(-dx, -dz); u.tur = turnTo(u.tur, angDiff(u.yaw, yaw), dt * .8); u.pitch = w.k === 'mortar' ? 1.1 : .75; if (Math.abs(angDiff(u.yaw + u.tur, yaw)) > .05 || w.next > 0) return; if (!G.opts.infAmmo && !(u.ammo[w.d.ammo] > 0)) { u.mission = null; G.say(u.side, `${u.call}: out of ${AMMO[w.d.ammo]}`, 'warn', u); return; }
  if (!G.opts.infAmmo) u.ammo[w.d.ammo]--; const [x, y, z] = muzzle(u); lob(w.d, x, y, z, M.x, M.z, { side: u.side, src: u, kind: M.kind === 'smoke' || M.kind === 'illum' ? M.kind : 'he', prec: M.kind === 'prec', cep: M.trp ? w.d.spread * .5 : undefined }); w.next = 1 / w.d.rof / (M.kind === 'tot' ? 2 : 1); u.flashT = 2; fx.muzzle(x, y, z, 0, 1, 0, 3); G.audio?.shot(w.d.snd, x, y, z); G.noise(u.x, u.z, 420, 1 - u.side, u); G.stat?.('shot', { k: w.d.ammo, side: u.side, x: u.x, z: u.z }); if (--M.n <= 0) u.mission = null;
}
const isHard = q => q.isPiece || q.kind === 'veh' && q.t.arm[1] > 20;
function choose(u) {
  let best = null, bs = 0; const S = G.sides[u.side], aa = u.w.some(w => w.d.aa), only = u.w.every(w => w.d.aaOnly);
  for (const c of S.contacts.values()) { const v = c.u; if (v.dead || c.conf < .42 || c.err > 5 || G.time - c.t > 2.5) continue; const air = v.kind === 'air'; if (air && !aa && !(u.kind === 'inf' && v.t.drone) || only && !air) continue; if (u.side === 0 && air && G.sop.drone400 && v.t.drone && hyp(v.x - u.x, v.z - u.z) > 200) continue; const d = hyp(v.x - u.x, v.z - u.z); if (d > maxR(u, v)) continue; let s = 300 / (d + 40) * (v === u.tgt ? 1.4 : 1) * (v.indirect ? 1.3 : 1); if (isHard(v) && u.w.some(w => w.d.pen > 200)) s *= 2.6; else if (isHard(v)) s *= .25; if (air) s *= aa ? 2 : .5; if (v.members && !v.alive) s *= .05; if (s > bs) { bs = s; best = v; } } return best;
}
const maxR = (u, v) => { let r = 0; for (const w of u.w) if (!w.d.indirect && (u.ammo[w.d.ammo] > 0 || G.opts.infAmmo)) r = Math.max(r, w.d.range); return r; };
function pickW(u, t, d) {
  const hard = isHard(t), air = t.kind === 'air'; let b = null, bs = -1; for (const w of u.w) { const q = w.d; if (q.indirect || !(u.ammo[q.ammo] > 0 || G.opts.infAmmo) || d > q.range || q.minR > d || q.aaOnly && !air || air && !q.aa && !(u.kind === 'inf' && !q.he)) continue; let s; if (t.isPiece) s = q.he ? q.he * 10 + 1 : .1; else if (hard) s = q.pen > t.t.arm[1] ? q.pen : q.pen * .1; else s = air ? q.rof * 10 + (q.aaOnly && !t.t.drone ? 99 : 0) : q.he && q.dmg >= 9 ? (q.k === undefined || q.guided ? .2 : 6) : q.rof * q.dmg * 4; if (q.guided && !hard && !air) s = .01; if (s > bs) { bs = s; b = w; } } return b;
}
function combat(u, dt) {
  for (const w of u.w) { w.next -= dt; w.hot = Math.max(0, w.hot - dt * .07); if (w.hot > 1.1) w.next = Math.max(w.next, 2.5); } u.flashT -= dt; if (u.comp && u.comp.tur <= 0 || !u.alive) return;
  if (G.possess === u) return; if (u.mission) return runMission(u, dt); if (u.roe === 'hold' && !u.order.u) return; if (u.roe === 'return' && !(G.time - (u.lastHit ?? -99) < 12) && !u.order.u) return;
  let t = u.tgt; if (t && (t.dead || t.gone)) t = u.tgt = null; if (!t || !u.w.length) { u.tur = turnTo(u.tur, 0, dt * .4); return; }
  const tx = t.x, tz = t.z, ty = t.isPiece ? t.y + t.def.size[1] * .5 : t.y + (t.kind === 'air' ? 0 : t.kind === 'inf' ? (t.supp > .55 ? .4 : 1) : t.t.dim ? t.t.dim[1] * .55 : 1), d = hyp(tx - u.x, tz - u.z), w = pickW(u, t, d); if (!w) { if (u.order.u !== t) u.tgt = null; return; }
  const yaw = Math.atan2(-(tx - u.x), -(tz - u.z)); if (u.members && !u.piece) { u.yaw = turnTo(u.yaw, yaw, dt * 3); u.tur = 0; } else { u.tur = turnTo(u.tur, angDiff(u.yaw, yaw), dt * (u.kind === 'air' ? 2 : .9)); u.pitch = Math.atan2(ty - u.y - 1.5, d); } if (Math.abs(angDiff(u.yaw + u.tur, yaw)) > .09 || w.next > 0 || u.supp > .85 && Math.random() < .9) return;
  if ((u.losT = (u.losT || 0) - dt) <= 0 || u.losU !== t) { u.losU = t; u.losT = .35; const [x, y, z] = muzzle(u); u.losOK = losClear(x, y, z, tx, ty, tz, t.isPiece ? t : t.piece) || t.kind === 'air'; if (!u.losOK && t.members) { const m = pick(t.members.filter(q => q.st < 2)); if (m) u.losOK = losClear(x, y, z, m.x, m.y + 1.1, m.z, t.piece); } } if (!u.losOK) { w.next = .3; if (!u.order.u) { u.blk = (u.blk || 0) + .3; if (u.blk > 3) { u.tgt = null; u.blk = 0; } } return; } u.blk = 0;
  if (u.side === 0 && t.members && G.zones.nfa.some(q => hyp(q.x - tx, q.z - tz) < q.r)) return; let X = tx, Y = ty, Z = tz; if (t.members) { const m = pick(t.members.filter(q => !q.st)) || t.members.find(q => q.st < 2); if (m) { X = m.x; Z = m.z; Y = m.y + (t.supp > .55 ? .3 : 1.05); } } fireAt(u, w, X, Y, Z, t);
}
function think(u) {
  u.think = rnd(.35, .6); const S = G.sides[u.side]; if (u.order.u && !u.order.u.dead && !u.order.u.gone) u.tgt = u.order.u; else if (!u.indirect || u.w.length > 1) { const c = choose(u); if (c) u.tgt = c; else if (u.tgt && !u.tgt.isPiece) u.tgt = null; }
  // An assault that has nobody to shoot turns on the objective itself.
  if (!u.tgt && u.order.obj && !u.order.obj.gone && hyp(u.order.obj.x - u.x, u.order.obj.z - u.z) < (u.kind === 'veh' ? 150 : 60)) u.tgt = u.order.obj;
  // Resupply, treatment, rest and repair from whatever support is nearby.
  let mag = 0, rest = 0, food = 0, aid = 0, shop = 0; near(u.x, u.z, 70, p => { if (p.side !== u.side || p.built < 1) return; const r = p.def.role, d = hyp(p.x - u.x, p.z - u.z); if (r === 'ammo') mag = 1; if (r === 'rest') rest = 1; if (r === 'food' || r === 'water') food = 1; if (r === 'aid' && p.on) aid = 1; if (r === 'shop' && d < 14 && p.on) shop = 1; if (r === 'farp' && d < 14) mag = 1; if (r === 'train' && d < 40) u.xp = Math.min(.6, u.xp + .0008); });
  for (const v of units) if (v !== u && v.side === u.side && !v.dead) { const d = hyp(v.x - u.x, v.z - u.z); if (d < 26) { if (v.t.supply && v.cargo !== 0) mag = 1; if (v.t.medic && v.alive) aid = Math.max(aid, .7); if (v.t.breach && u.kind === 'veh') shop = Math.max(shop, .3); if (d < 22 && v.xp > .55) u.morale = Math.min(1, u.morale + .004); } }
  if (mag && !G.opts.infAmmo) for (const k in u.t.ammo) if (u.ammo[k] < u.t.ammo[k] && S.stock[k] > 0) { const n = Math.min(Math.max(1, u.t.ammo[k] * .06 | 0), u.t.ammo[k] - u.ammo[k], S.stock[k]); u.ammo[k] += n; S.stock[k] -= n; }
  if (aid && u.members) for (const m of u.members) if (m.st === 1 && (m.care = (m.care || 0) + aid * .5) > 22) { m.st = 0; m.care = 0; u.alive = u.members.filter(q => !q.st).length; G.stat?.('heal', u); break; }
  if (shop && u.comp) { for (const k in u.comp) u.comp[k] = Math.min(1, u.comp[k] + .014 * shop); if (shop === 1) { if (u.era < (u.t.era || 0) && Math.random() < .1) u.era++; if (u.aps < (u.t.aps || 0) && Math.random() < .03) u.aps++; } }
  const act = u.path ? 1.5 : 1; u.fat = clamp(u.fat + (rest && !u.tgt ? -.004 : .0002 * act * (food ? .6 : 1) * (u.trait === 'Tireless' ? .5 : 1)) * (u.t.robot ? 0 : 1)); if (!u.members) return;
  if (!u.piece) u.prone = !u.path && (u.tgt || u.supp > .3) && u.order.k !== 'attack'; u.morale = clamp(u.morale + (u.supp < .2 ? .006 : 0), 0, 1);
  if (u.morale < .16 && u.alive > 0 && u.alive < u.members.length * .5 && !G.opts.godUnits) { let e = null, ed = 1e9; for (const v of units) if (v.side !== u.side && !v.dead && v.kind !== 'air') { const d = hyp(v.x - u.x, v.z - u.z); if (d < ed) { ed = d; e = v; } } if (e && ed < 45 && Math.random() < .25) { u.dead = true; G.sides[e.side].pow += u.alive; G.say(e.side, `${u.alive} soldiers surrendered to ${e.call}`, 'good', u); if (e.side === 0 && Math.random() < .5) G.intel?.(); G.stat?.('pow', { u }); G.unitLost?.(u); if (u.piece) u.piece.unit = null; } else if (!u.rout && !u.piece) { u.rout = 1; const b = G.base(u.side); order(u, { k: 'move', x: b.x + rnd(-20, 20), z: b.z + rnd(-10, 10), now: 1 }); G.say(u.side, `${u.call} is falling back`, 'warn', u); } }
  else if (u.morale > .5) u.rout = 0;
}
function arrive(u) { const o = u.order; u.path = null; if (o.next) { const n = o.next; apply(u, n); return; } if (o.k === 'patrol') { o.i = (o.i + 1) % o.pts.length; o.x = o.pts[o.i].x; o.z = o.pts[o.i].z; u.wait = rnd(4, 14); return; } if (o.y !== undefined && u.kind === 'inf' && o.y > u.y + 1) { u.climb = 3.5; return; } if (o.k === 'move') u.order = { k: 'hold' }; else if (o.k === 'attack') u.atObj = 1; }
function move(u, dt) {
  const T_ = u.t; let sp = T_.speed; u.vx = u.vz = 0;
  if (u.climb) { if ((u.climb -= dt) <= 0) { u.climb = 0; u.y = floorAt(u.x, u.z, u.order.y + .5); u.order = { k: 'hold' }; for (const m of u.members) m.y = u.y; } return; }
  if (u.kind === 'veh' && (u.comp.trk <= 0 || u.comp.eng <= 0 || !G.opts.infAmmo && u.fuel === 0)) { u.spd = 0; return; } if (u.kind === 'inf' && (u.supp > .75 || !u.alive)) return; if (u.order.k === 'hold' || u.order.x === undefined || u.order.k === 'fire') { u.spd = 0; u.path = null; return; } if (u.wait > 0) { u.wait -= dt; return; }
  // Assaulting troops stop to shoot, then bound forward again.
  if (u.order.k === 'attack' && u.tgt && !u.order.fast) { u.bound = (u.bound ?? rnd(2, 5)) - dt; const d = hyp(u.tgt.x - u.x, u.tgt.z - u.z); if (u.bound > 0 && u.losOK && d < (u.kind === 'veh' ? 170 : 130)) { u.spd = 0; return; } if (u.bound < -rnd(3, 6)) u.bound = rnd(3, 7); }
  if (!u.path) { if (hyp(u.order.x - u.x, u.order.z - u.z) < 3) return arrive(u); repath(u); if (!u.path.length) { u.path = null; u.wait = 2; if (++u.stuck > 4) { u.order = { k: 'hold' }; u.stuck = 0; } return; } }
  const n = u.path[u.pi]; if (!n) return arrive(u); const dx = n.x - u.x, dz = n.z - u.z, d = hyp(dx, dz); if (d < (u.kind === 'veh' ? 2.6 : .9)) { if (++u.pi >= u.path.length) return arrive(u); return; }
  const dep = depthAt(u.x, u.z), sl = slope(u.x, u.z); sp *= clamp(1 - sl * 2.2, .25, 1) * (dep > .15 ? .45 : 1) * (1 - (W.wet || 0) * (T_.track ? .15 : u.kind === 'veh' ? .5 : .2)) * (1 - (W.snowCover || 0) * (T_.track ? .1 : .35)) * (1 - u.fat * .35) * (1 - u.supp * .5); if (u.comp) sp *= .35 + .65 * Math.min(u.comp.eng, u.comp.trk);
  const yaw = Math.atan2(-dx, -dz); if (u.kind === 'veh') { const a = Math.abs(angDiff(u.yaw, yaw)); u.yaw = turnTo(u.yaw, yaw, dt * (T_.track ? 1.3 : 1.7)); u.spd = lerp(u.spd, a > .7 ? sp * .18 : sp * (d < 5 && u.pi >= u.path.length - 1 ? .5 : 1), Math.min(1, dt * 1.4)); sp = u.spd; } else if (!u.tgt) u.yaw = turnTo(u.yaw, yaw, dt * 4);
  const mx = u.kind === 'veh' ? -Math.sin(u.yaw) : dx / d, mz = u.kind === 'veh' ? -Math.cos(u.yaw) : dz / d, look = u.kind === 'veh' ? T_.dim[2] / 2 + .4 : .7, b = blockAt(u.x + mx * look, u.z + mz * look, floorAt(u.x, u.z, u.y), u.kind === 'veh' ? .7 : .15);
  if (b && !b.gone) { const k = obstacle(u, b, dt); if (k === 0) { u.spd = 0; return; } sp *= k; } else u.breach = null;
  u.vx = mx * sp; u.vz = mz * sp; u.x = clamp(u.x + u.vx * dt, -H2 + 2, H2 - 2); u.z = clamp(u.z + u.vz * dt, -H2 + 2, H2 - 2);
  if (u.kind === 'veh') { if (Math.random() < dt * 6 * Math.min(1, sp / 6) * (1 - (W.wet || 0))) part(u.x - mx * 3, u.y + .3, u.z - mz * 3, { vx: rnd(-1, 1), vy: rnd(.3, 1.2), vz: rnd(-1, 1), l: rnd(1, 2.4), s0: .6, s1: 2.2, c: W.b.dirt, a: .3, w: .5 }); if (!((u.trackT = (u.trackT || 0) - dt) > 0)) { u.trackT = .5; rut(u.x, u.z); } }
}
function rut(x, z) { const N = S / 1.5 + 1, k = Math.round((z + H2) / 1.5) * N + Math.round((x + H2) / 1.5); if (W.road[k] < .55) { W.road[k] = Math.min(.55, W.road[k] + .18); const c = W.chunks[Math.min(7, Math.floor((z + H2) / 60)) * 8 + Math.min(7, Math.floor((x + H2) / 60))]; if (c) W.dirty.add(c); } }
// Returns a speed multiplier: 0 means held up by the piece.
function obstacle(u, p, dt) {
  const own = p.side === u.side, h = p.top - u.y; if (p.def.role === 'gate' && own) return p.open ? 1 : .15; if (u.breach?.p !== p) u.breach = { p, t: 0 }; const B = u.breach; B.t += dt;
  if (u.kind === 'veh') { if (p.def.slow || h < 1.3 && !p.def.at) { damage(p, 2, 'crush'); return .6; } if (u.t.mineclear && p.def.at) { damage(p, dt * .5, 'crush'); return 0; } if (own) { if (B.t > 2) { u.path = null; B.t = 0; u.x += rnd(-1, 1); u.z += rnd(-1, 1); } return .1; } if (u.w.length) { u.tgt = p; u.order.u = null; } if (B.t > 22) { damage(p, .5, 'crush'); B.t = 0; } return 0; }
  if (p.def.slow) { if (u.t.breach) damage(p, dt * .5, 'cut'); return .16; } if (h < 1.6) return .4; if (own) { return B.t > 4 ? 1 : 0; }
  if (u.t.breach && u.supp < .6) { if (B.t > 5) { B.t = 0; const x = p.x, z = p.z; G.say(u.side, `${u.call}: breaching charge placed`, 'info', u); G.later(1.5, () => { if (!p.gone) { const q = Math.max(6, strength(p) * .9); boom(clamp(u.x, x - 2, x + 2), u.y + 1, clamp(u.z, z - 2, z + 2), Math.min(26, q), { side: u.side, src: u, nocrater: 1 }); } }); u.supp = 0; u.x -= u.vx; u.wait = 2.2; u.y = height(u.x, u.z); for (const m of u.members) m.dx *= 1; back(u, p, 9); } return 0; }
  if (h < 3.6) return B.t > 9 ? 1 : 0; if (B.t > 18) { damage(p, .35, 'cut'); B.t = 0; } return 0;
}
function back(u, p, d) { const a = Math.atan2(u.x - p.x, u.z - p.z); u.x += Math.sin(a) * d; u.z += Math.cos(a) * d; for (const m of u.members) { m.x += Math.sin(a) * d * .8; m.z += Math.cos(a) * d * .8; } }
function fly(u, dt) {
  const t = u.t, o = u.order; u.batt -= dt * (u.y > height(u.x, u.z) + 3 ? 1 : -4); u.batt = Math.min(u.batt, t.batt); if (G.possess === u) return; const J = !t.fibre && t.drone && jammed(u); if (J) { u.link = (u.link || 0) + dt; if (u.link > 2.2) { u.y -= dt * 9; u.x += u.vx * dt; u.z += u.vz * dt; if (u.y < height(u.x, u.z) + .4) kill(u, 'lost to jamming'); return; } } else u.link = Math.max(0, (u.link || 0) - dt);
  let tx = u.x, tz = u.z, alt = t.alt; const tg = u.order.u || u.strike;
  if (t.strike && tg && !tg.dead && !tg.gone) { tx = tg.x; tz = tg.z; const d = hyp(tx - u.x, tz - u.z); if (d < 45) alt = Math.max(tg.isPiece ? tg.y + tg.def.size[1] - height(tx, tz) : 1, d * .45); if (d < 2.6 || blockedAir(u)) return strike(u, tg); if (intercept(u.x, u.y, u.z, u.side) && Math.random() < .9) return kill(u, 'intercepted'); }
  else if (o.k === 'patrol') { const p = o.pts[o.i]; tx = p.x; tz = p.z; if (hyp(tx - u.x, tz - u.z) < 8) o.i = (o.i + 1) % o.pts.length; } else if (o.x !== undefined) { tx = o.x; tz = o.z; if (t.strike && hyp(tx - u.x, tz - u.z) < 25) { const c = near1(u, 60); if (c) u.strike = c; } }
  if (u.type === 'helo' && u.tgt) { const d = hyp(u.tgt.x - u.x, u.tgt.z - u.z); if (d < 170) { tx = u.x + Math.cos(G.time * .4 + u.id) * 9; tz = u.z + Math.sin(G.time * .4 + u.id) * 9; } }
  if (u.batt < (t.strike ? 0 : 30) || o.k === 'hold' && !tg) { if (o.k === 'hold') { tx = u.home.x; tz = u.home.z; if (hyp(tx - u.x, tz - u.z) < 3) alt = 0; } else if (u.batt < 30) { order(u, { k: 'hold', now: 1 }); if (u.side === 0) G.say(0, `${u.call}: battery low, returning`, 'info', u); } if (u.batt <= 0) return kill(u, 'battery exhausted'); }
  const dx = tx - u.x, dz = tz - u.z, d = hyp(dx, dz), v = Math.min(t.speed * (1 - clamp(wx.wind / 45) * (t.drone ? .5 : .15)), d * .8), k = Math.min(1, dt * 1.6), ax = d > .1 ? dx / d * v : 0, az = d > .1 ? dz / d * v : 0; u.vx += (ax - u.vx) * k; u.vz += (az - u.vz) * k; u.x += u.vx * dt; u.z += u.vz * dt; const gy = Math.max(height(u.x, u.z), height(u.x + u.vx, u.z + u.vz), W.hasWater ? W.water : -99) + (alt || .3), vy = clamp((gy - u.y) * 1.2, -14, 9); u.vy = vy; u.y += vy * dt; if (d > 4) u.yaw = turnTo(u.yaw, Math.atan2(-dx, -dz), dt * 2.2); else if (u.tgt) u.yaw = turnTo(u.yaw, Math.atan2(-(u.tgt.x - u.x), -(u.tgt.z - u.z)), dt);
  if (u.type === 'helo' && u.y - height(u.x, u.z) < 22 && Math.random() < dt * 22) { const a = rnd(TAU); part(u.x + Math.cos(a) * 5, height(u.x, u.z) + .3, u.z + Math.sin(a) * 5, { vx: Math.cos(a) * 11, vy: .7, vz: Math.sin(a) * 11, l: 1.8, s0: 1, s1: 3.4, c: W.b.dirt, a: .36, k: 1.4 }); }
}
const blockedAir = u => { const v = hyp(u.vx, u.vy || 0, u.vz) || 1, h = rayPieces(u.x, u.y, u.z, u.vx / v, (u.vy || 0) / v, u.vz / v, v * .06 + .4); return h; };
export const jammed = u => { for (const p of pieces.values()) if (p.def.jam && p.side !== u.side && p.on && p.built >= 1 && hyp(p.x - u.x, p.z - u.z) < p.def.jam) return true; return G.sides[u.side].emp > 0; };
const near1 = (u, r) => { let b = null, bd = r; for (const c of G.sides[u.side].contacts.values()) { const d = hyp(c.u.x - u.x, c.u.z - u.z); if (d < bd && !c.u.dead && c.u.kind !== 'air') { bd = d; b = c.u; } } return b; };
export function strike(u, tg) { const w = WPN.fpvHit, h = rayPieces(u.x, u.y, u.z, 0, -1, 0, 3); if (h && h.p.def.cage) { boom(u.x, u.y, u.z, w.he, { side: u.side, src: u, nocrater: 1 }); damage(h.p, .25, 'blast'); } else { if (tg && !tg.isPiece && !tg.gone) { const m = tg.members?.find(q => q.st < 2); G.hitUnit(tg, { w, pen: w.pen, face: 'top', cos: .9, side: u.side, src: u, dmg: 9, m }); } else if (tg?.isPiece) damage(tg, .3, 'blast'); boom(u.x, Math.max(u.y, height(u.x, u.z) + .3), u.z, w.he, { side: u.side, src: u }); } u.dead = true; if (u.m) G.scene.remove(u.m); if (G.possess === u) G.release?.(); G.selection?.delete(u); G.stat?.('strike', u); }
function mines(u) { near(u.x, u.z, 2.5, p => { const m = p.def.mine; if (!m || p.side === u.side || p.left <= 0 || p.built < 1 || hyp(p.x - u.x, p.z - u.z) > 2.6) return; if (m.veh !== (u.kind === 'veh' ? 1 : 0) || Math.random() > .5) return; if (u.t.mineclear) { p.left = 0; boom(u.x, u.y, u.z - 4, m.he * .3, {}); } else { p.left--; boom(u.x, u.y + .1, u.z, m.he, { side: p.side }); if (u.kind === 'veh') { u.comp.trk -= .8; G.say(u.side, `${u.call} hit a mine`, 'loss', u); } } if (p.left <= 0) remove(p); }); }
let mineT = 0;
export function updateUnits(dt) {
  const mt = (mineT -= dt) < 0; if (mt) mineT = .5;
  for (let i = units.length - 1; i >= 0; i--) {
    const u = units[i]; if (u.dead) { if (!(G.time - (u.diedAt ??= G.time) < 90)) { units.splice(i, 1); } continue; }
    u.supp = Math.max(0, u.supp - dt * (.11 + u.xp * .1)); if ((u.think -= dt) < 0) think(u); if (u.dead) continue;
    if (u.kind === 'air') { fly(u, dt); if (u.dead) continue; combat(u, dt); } else { if (u.kind !== 'emp' && G.possess !== u) move(u, dt); if (u.dead) continue; combat(u, dt); if (u.kind !== 'emp') { const f = floorAt(u.x, u.z, u.y); u.y = f < u.y - .4 ? Math.max(f, u.y - dt * 9) : lerp(u.y, f, Math.min(1, dt * 10)); if (mt) mines(u); } if (u.members) layout(u, dt); }
    if (u.kind === 'veh') u.heat = lerp(u.heat, (u.t.heat || .6) * (u.spd > 1 ? 1 : .55), dt * .05);
  }
}
export function drawUnits(rdt) {
  let n = 0; const th = G.opts.vision === 'thermal', nowS = G.time;
  for (const u of units) {
    const see = u.dead ? true : sighting(u); u.see = see;
    if (u.members) { for (const m of u.members) { if (n >= MAXS || !see && m.st !== 2 || G.eye === u && u.fp) continue; if (u.dead && m.st === 0) continue; const low = m.st || u.prone || u.supp > .55; if (m.st) { _e.set(-1.5, m.pose || 0, 0); _v.set(m.x, m.y + .16, m.z); } else { const w = (m.sp || 0) > .4; _e.set(low ? -1.42 : w ? -.12 : u.piece ? -.1 : 0, u.yaw + (u.piece ? u.tur : 0), w ? Math.sin(nowS * 9 + m.ph) * .05 : 0); _v.set(m.x, m.y + (low ? .16 : w ? Math.abs(Math.sin(nowS * 9 + m.ph)) * .06 : 0), m.z); } _q.setFromEuler(_e); solM.setMatrixAt(n, _m.compose(_v, _q, _s)); if (th) _c.setScalar(m.st === 2 ? .8 : 7); else if (m.st) _c.setRGB(.7, .5, .45); else if (u.side) _c.setRGB(1.25, 1, .72); else _c.setRGB(.92, 1.02, .92); if (G.selection?.has(u) && !th) _c.multiplyScalar(1.5); solM.setColorAt(n, _c); n++; } }
    if (u.m && !u.dead) { const g = u.m; g.visible = see && !(G.eye === u && u.fp); if (!g.visible) continue; g.position.set(u.x, u.y, u.z); if (u.kind === 'veh') { const nn = normal(u.x, u.z), c = Math.cos(u.yaw), s = Math.sin(u.yaw); g.rotation.set(lerp(g.rotation.x, Math.atan2(nn[0] * s + nn[2] * c, nn[1]), .15), u.yaw, lerp(g.rotation.z, -Math.atan2(nn[0] * c - nn[2] * s, nn[1]), .15)); } else { const c = Math.cos(u.yaw), s = Math.sin(u.yaw); g.rotation.set(clamp((u.vx * s + u.vz * c) * .018, -.4, .4), u.yaw, clamp(-(u.vx * c - u.vz * s) * .018, -.4, .4)); if (u.rot) u.rot.rotation.y += rdt * 26; } if (u.turM) { u.turM.rotation.y = u.tur; if (u.kind !== 'veh' || u.type !== 'mbt') u.turM.rotation.x = clamp(u.pitch, -.2, 1); } const hot = th ? G.heatMat : vehMat[u.side]; g.children.forEach(o => { if (o.isMesh) o.material = hot; }); }
    if (u.piece?.obj) { u.piece.obj.rotation.y = u.yaw + u.tur; if (u.tgt || u.mission || G.possess === u) u.piece.obj.rotation.x = u.pitch; }
  }
  solM.count = n; solM.instanceMatrix.needsUpdate = true; solM.instanceColor.needsUpdate = true;
}
export { muzzle, repath, layout };
