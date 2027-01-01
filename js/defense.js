// Traps, trip wires, lasers and countermeasures, for both sides.
import * as T from '../vendor/three.module.min.js';
import { G, clamp, rnd, pick, hyp, TAU } from './util.js';
import { W, height, wx, BASE, depthAt } from './world.js';
import { pieces, near, remove, place, local, toWorld, damage } from './build.js';
import { units, kill } from './units.js';
import { boom, projs, losClear } from './ballistics.js';
import { contact } from './sensors.js';
import { part, addSmoke, fx, smokeBlocks } from './fx.js';
import { FIRES, PIECE } from './data.js';

const on = p => p.built >= 1 && !p.cut && !(p.emp > G.time) && (!p.def.power || p.live !== false);
const hot = new Set(['laser', 'cm', 'sweep', 'spray', 'decon', 'siren', 'desig', 'range', 'lidar', 'irl', 'faraday']);
let traps = [], gear = [], listT = 0;
const relist = () => { traps = []; gear = []; for (const p of pieces.values()) { if (p.def.trap) traps.push(p); else if (hot.has(p.def.role)) gear.push(p); } };
export function resetDefense() { traps = []; gear = []; listT = 0; W.gas = []; shots.length = 0; G.tripped = null; }

// ---------- traps ----------
function fan(p, x, z, dx, dz, R, side) { // a fan of steel balls, 60 degrees wide
  fx.muzzle(x, height(x, z) + .5, z, dx, .1, dz, 3); G.audio?.boom(x, 1, z, 1.2); G.noise(x, z, 260, G.vs(side), null);
  for (let i = 0; i < 16; i++) part(x, height(x, z) + .5, z, { vx: dx * 45 + rnd(-14, 14), vy: rnd(0, 4), vz: dz * 45 + rnd(-14, 14), l: .3, s0: .1, s1: .05, c: 0xffd080, add: 1, a: 1.4 });
  for (const u of [...units]) { if (u.dead || !u.members || u.side === side || u.post) continue; for (const m of u.members) { if (m.st) continue; const ax = m.x - x, az = m.z - z, d = hyp(ax, az); if (d > R || (ax * dx + az * dz) / (d || 1) < .82) continue; if (Math.random() < .85 * (1 - d / R * .7) * (u.prone ? .5 : 1) && losClear(x, height(x, z) + .5, z, m.x, m.y + .8, m.z, p)) G.hitUnit(u, { m, w: { name: 'claymore', dmg: 1.6 }, dmg: 1.6, pen: 6, side }); } if (!u.dead) G.suppress(u, .5); }
}
function spring(p, u) {
  const d = p.def, k = d.trap, s = p.side; p.left ??= d.left; const say = (t, kind = 'good') => G.say(s, t, kind, u); G.tripped = { x: u.x, z: u.z, t: G.time, u, side: s };
  const what = u.side ? 'enemy ' + u.t.name.toLowerCase() : u.call;
  if (k === 'fence') { if (u.members) { const m = u.members.find(q => q.st < 2); if (m && Math.random() < .3) G.hitUnit(u, { m, w: { name: 'laser fence', dmg: 1.4 }, dmg: 1.4, pen: 9, side: s }); G.suppress(u, .25); } else if (u.t.drone) kill(u, 'burned by a laser fence'); else if (u.comp) { u.comp.opt = Math.max(0, u.comp.opt - .02); } if (!(p.said > G.time - 12)) { p.said = G.time; say(`Laser fence: ${what} is trying to cross`, 'warn'); } return; }
  contact(s, u, 1, d.beam ? 'laser trip beam' : 'trip wire', 0); if (k === 'bell' || k === 'beam') { say(`${d.beam ? 'Laser beam broken' : 'Trip-wire alarm'}: ${what}`, 'warn'); if (s === 0) G.audio?.click(1400); }
  else if (k === 'flare') { G.flares.push({ x: u.x, y: height(u.x, u.z) + 34, z: u.z, l: 30 }); say(`Trip flare: ${what}`, 'warn'); }
  else if (k === 'nade') { boom(u.x, height(u.x, u.z) + .2, u.z, d.he, { side: s, nocrater: 1 }); say(`Trip-wire grenade caught ${what}`); }
  else if (k === 'clay') { const [x, z] = toWorld(p, 0, .6); fan(p, x, z, -p.s, -p.c, d.cone, s); say(`Claymore fired at ${what}`); }
  else if (k === 'emp') { G.empAt(p.x, p.z, 11, s); }
  else if (k === 'sea') { boom(p.x, W.water, p.z, d.he, { side: s, nocrater: 1 }); if (!u.dead && !u.members) kill(u, 'hit a river mine'); say(`River mine hit ${what}`); }
  else if (k === 'pit') { if (u.comp) { u.comp.trk = Math.min(u.comp.trk, .05); u.spd = 0; } else { const m = u.members.find(q => !q.st); if (m) G.hitUnit(u, { m, w: { name: 'pit', dmg: .8 }, dmg: .8, side: s }); u.wait = 6; } say(`${what[0].toUpperCase() + what.slice(1)} fell into a covered pit`); }
  if (u.side === 0) G.say(0, `${u.call} set off ${d.beam ? 'a laser-triggered trap' : 'a ' + d.name.toLowerCase()}`, 'loss', u);
  if (--p.left <= 0 && d.left < 50) remove(p);
}
G.setOff = p => { const s = p.side; boom(p.x, p.y + .2, p.z, p.def.he, { side: s }); remove(p); };
function trapTick(d) {
  for (const p of traps) {
    if (p.gone || p.def.trap === 'remote' || !on(p)) continue; const k = p.def.trap, R = p.rad + 9; if (p.def.power && p.live === false) continue;
    for (const u of units) {
      if (u.dead || u.side === p.side || u.kind === 'emp' || u.post || u.t.civ || !u.alive || Math.abs(u.x - p.x) > R || Math.abs(u.z - p.z) > R) continue; if (u.kind === 'air' && (k !== 'fence' || u.y - p.y > 2.4)) continue;
      const near8 = hyp(u.x - p.x, u.z - p.z) < 8 + p.rad;
      if (near8 && (u.t.build || u.t.mineclear || u.sweep || p['k' + u.side] && u.kind === 'inf') && !u.supp) { p['k' + u.side] = 1; if (u.t.build || u.t.mineclear || u.sweep) { if ((p.dis = (p.dis || 0) + d) > 5) { G.say(u.side, `${u.call} disarmed a ${p.def.name.toLowerCase()}`, 'good', p); remove(p); break; } u.wait = Math.max(u.wait || 0, .4); } continue; }
      if (k === 'sea') { if (u.t.boat || u.under) if (hyp(u.x - p.x, u.z - p.z) < 5) { spring(p, u); break; } continue; }
      if (p.def.veh && !u.comp) continue; if (hyp(u.vx, u.vz) < .1 && k !== 'fence') continue;
      const l = u.members && k !== 'pit' ? u.members.filter(m => !m.st) : [u]; let hit = 0; for (const m of l) { const [a, b] = local(p, m.x, m.z); if (Math.abs(a) < p.def.size[0] / 2 + (u.comp ? 1.5 : .2) && Math.abs(b - (k === 'clay' && !p.def.beam ? -.6 : 0)) < (k === 'pit' || k === 'emp' ? 1.9 : .45) + hyp(u.vx, u.vz) * d * .6) { hit = 1; break; } } if (!hit) continue;
      p.seen ||= new Map(); const t = p.seen.get(u.id) || -99; if (k !== 'fence' && G.time - t < 14) continue; p.seen.set(u.id, G.time);
      if (k !== 'fence' && !p.def.beam && u.members && (u.trait === 'Sharp-eyed' || u.t.k9 || u.xp > .7) && Math.random() < .6) { p['k' + u.side] = 1; G.say(u.side, `${u.call} spotted a ${p.def.name.toLowerCase()} and stepped over it`, 'intel', p); continue; }
      spring(p, u); if (p.gone) break;
    }
  }
}

// ---------- lasers that burn ----------
const shots = []; const clearAir = () => clamp(1 - wx.rain * .45 - wx.snow * .35 - wx.dust * .5 - Math.max(0, wx.fog - .002) * 45, .12, 1);
function burn(p, d) {
  const L = p.def.laser, y = p.y + p.def.size[1] - .9, sky = clearAir(); if (G.truce > G.time) return; if (L.cool) { p.temp = Math.max(0, (p.temp || 0) - d * .05); if (p.hotT) { if (p.temp < .25) p.hotT = 0; else { p.lt = null; return; } } } let b = null, bs = 1e9;
  if (p.lt && !(p.lt.dead || p.lt.gone) && hyp(p.lt.x - p.x, p.lt.z - p.z) < L.r) b = p.lt;
  if (!b) { p.lh = 0; if (L.shell) for (const q of projs) if (q.side !== p.side && !q.gone && (q.w.indirect || q.w.guided || q.w.bomb)) { const s = hyp(q.x - p.x, q.y - y, q.z - p.z); if (s < L.r * .8 && s < bs) { bs = s; b = q; } }
    for (const u of units) { if (u.dead || u.side === p.side) continue; const dr = u.t.drone && L.drone, ai = u.kind === 'air' && !u.t.drone && L.air, ve = u.kind === 'veh' && L.veh; if (!dr && !ai && !ve) continue; const s = hyp(u.x - p.x, u.y - y, u.z - p.z) + (ve ? 120 : ai ? 40 : 0); if (s < Math.min(bs, L.r + (ve ? 40 : 0)) && (G.sides[p.side].contacts.has(u.id) || s < 60)) { bs = s; b = u; } } }
  p.lt = b; if (!b) return; const ty = b.y + (b.kind === 'veh' ? 1.4 : 0), dd = hyp(b.x - p.x, ty - y, b.z - p.z);
  if (!losClear(p.x, y, p.z, b.x, ty, b.z, p) || smokeBlocks(p.x, y, p.z, b.x, ty, b.z)) { p.lt = null; return; }
  shots.push([p.x, y, p.z, b.x, ty, b.z, p.side]); if (Math.random() < .5) part(b.x, ty, b.z, { vy: 1.5, l: .5, s0: .3, s1: 1, c: 0xfff0c0, add: 1, a: .8 }); if (L.cool && (p.temp += d * .5) > 1) { p.hotT = 1; if (!(p.said2 > G.time - 30)) { p.said2 = G.time; G.say(p.side, `${p.def.name} overheated and is cooling down`, 'warn', p); } } p.lh = (p.lh || 0) + d * L.kw * sky / (1 + dd / L.r);
  if (!b.kind || b.w && !b.t?.name) { if (p.lh > .32) { b.gone = true; fx.explode(b.x, b.y, b.z, .4); projs.splice(projs.indexOf(b), 1); p.lt = null; G.stat?.('aps', b); if (!(p.said > G.time - 20)) { p.said = G.time; G.say(p.side, 'Laser burned an incoming round out of the air', 'good', p); } } }
  else if (b.t.drone) { if (p.lh > .9) { kill(b, 'burned down by a laser'); p.lt = null; } }
  else if (b.kind === 'air') { b.hp -= d * .3 * L.kw * sky; if (b.hp <= 0) { kill(b, 'burned down by a laser'); p.lt = null; } }
  else { b.comp.opt = Math.max(0, b.comp.opt - d * .12 * sky); if (Math.max(...b.t.arm) < 90) b.comp.eng = Math.max(0, b.comp.eng - d * .06 * L.kw * sky); if (p.lh > 9) p.lt = null; if (b.comp.eng <= 0 && Math.max(...b.t.arm) < 90) { kill(b, 'burned out by a laser'); p.lt = null; } }
}

// ---------- countermeasures ----------
const soft0 = () => false; let inner = soft0;
export function wrapSoft() { inner = G.softKill || soft0; G.softKill = p => { const T_ = p.tgt; if (T_) for (const q of gear) { if (q.side === p.side || q.gone || !on(q) || !(q.def.cmf || q.def.cms)) continue; q.shots ??= q.def.shots; const R = q.def.cmf || q.def.cms; if (q.shots <= 0 || hyp(q.x - T_.x, q.z - T_.z) > R) continue; if (q.def.cms && (p.w.bomb || p.w.aaOnly)) continue; q.shots--;
  if (q.def.cmf) { for (let i = 0; i < 12; i++) part(q.x, q.y + 1.4, q.z, { vx: rnd(-14, 14), vy: rnd(12, 26), vz: rnd(-14, 14), l: rnd(1.4, 2.6), s0: .8, s1: .2, c: 0xfff0b0, add: 1, a: 2, g: 9 }); if (Math.random() < .6) { G.say(q.side, 'Flares lured a guided weapon away', 'good', q); return true; } }
  else { const v = hyp(p.vx, p.vz) || 1; for (let i = -1; i < 2; i++) addSmoke(T_.x - p.vx / v * 9 + i * 6 * p.vz / v, (T_.y || 0) + 2, T_.z - p.vz / v * 9 - i * 6 * p.vx / v, 8, 22, 1); if (Math.random() < .65) { G.say(q.side, 'Laser warning: smoke broke the missile lock', 'good', q); return true; } } } return inner(p); }; }
G.shielded = (x, z, side) => gear.some(p => p.def.faraday && p.side === side && !p.gone && p.built >= 1 && hyp(p.x - x, p.z - z) < p.def.faraday);
G.irl = (x, z, side) => gear.some(p => p.def.role === 'irl' && p.side === side && !p.gone && on(p) && hyp(p.x - x, p.z - z) < 60);
G.desig = (x, z, side) => gear.some(p => p.def.desig && p.side === side && !p.gone && on(p) && hyp(p.x - x, p.z - z) < p.def.desig && losClear(p.x, p.y + 1.6, p.z, x, height(x, z) + 1.4, z, p));
G.gasAt = (x, z, r = 13, l = 50) => { (W.gas ||= []).push({ x, z, r, l }); };
function gearTick(d) {
  for (const p of gear) {
    if (p.gone || !on(p)) continue; const q = p.def, s = p.side;
    if (q.sweep || q.scan) { const R = q.sweep || q.scan; let n = 0; near(p.x, p.z, R, t => { if (t.side !== s && !t['k' + s] && (q.scan || t.def.trap || t.def.mine || t.def.smart)) { t['k' + s] = 1; n++; } }); if (n) G.say(s, `${q.name}: ${n} hidden ${n > 1 ? 'items' : 'item'} found`, 'intel', p); }
    else if (q.spray) { for (const f of W.fires) if (hyp(f.x - p.x, f.z - p.z) < q.spray) { f.l -= 9 * d; if (Math.random() < .4) part(f.x, height(f.x, f.z) + 2, f.z, { vy: 1, l: 1.2, s0: .6, s1: 2.4, c: 0xeef4f4, a: .5 }); } near(p.x, p.z, q.spray, t => { if (t.burn) t.burn = 0; }); }
    else if (q.decon) { for (const g of W.gas || []) if (hyp(g.x - p.x, g.z - p.z) < q.decon + g.r) g.l -= 8 * d; for (const u of units) if (u.side === s && u.gassed && hyp(u.x - p.x, u.z - p.z) < q.decon) { u.gassed = 0; u.fat *= .5; } }
    else if (q.role === 'siren') { if (projs.some(t => t.side !== s && t.w.indirect && t.vy < 0 && hyp(t.x - p.x, t.z - p.z) < 90)) { p.wail = G.time; for (const u of units) if (u.side === s && u.kind === 'inf' && !u.dead && !u.post && u.order.k !== 'attack' && hyp(u.x - p.x, u.z - p.z) < 100) u.duck = G.time + 3; if (!(p.said > G.time - 25)) { p.said = G.time; G.say(s, 'Incoming: siren has troops taking cover', 'warn', p); if (s === 0) G.audio?.siren?.(p.x, p.y, p.z); } } }
    else if (q.desig) { let b = null; for (const c of G.sides[s].contacts.values()) if (!c.u.dead && c.u.kind !== 'air' && c.u.kind !== 'inf' && hyp(c.x - p.x, c.z - p.z) < q.desig && (!b || c.conf > b.conf)) b = c; if (b && losClear(p.x, p.y + 1.6, p.z, b.u.x, b.u.y + 1.4, b.u.z, p, b.u.piece)) { contact(s, b.u, 1, 'laser designator', 0); p.mark = b.u; if (s === 0) G.lased = { x: b.u.x, z: b.u.z, t: G.time }; } else p.mark = null; }
    else if (q.role === 'range') for (const u of units) if (u.side === s && !u.members !== !u.piece && hyp(u.x - p.x, u.z - p.z) < 40 || u.side === s && u.piece && hyp(u.x - p.x, u.z - p.z) < 40) u.rf = G.time + 1.5;
  }
}
function gasTick(d) { const l = W.gas || []; for (let i = l.length - 1; i >= 0; i--) { const g = l[i]; g.l -= d; g.x += Math.cos(wx.windA) * wx.wind * d * .12; g.z += Math.sin(wx.windA) * wx.wind * d * .12; if (g.l <= 0) { l.splice(i, 1); continue; } for (let k = 0; k < 3; k++) part(g.x + rnd(-g.r, g.r) * .8, height(g.x, g.z) + rnd(.3, 2), g.z + rnd(-g.r, g.r) * .8, { vy: .15, l: 3, s0: 2, s1: 5, c: 0xc8cf9a, a: .3, w: .1 }); for (const u of units) if (u.members && !u.dead && !u.mask && hyp(u.x - g.x, u.z - g.z) < g.r) { G.suppress(u, .22 * d * 4); u.fat = clamp(u.fat + .02 * d); u.gassed = 1; } } }

// Enemy camps get their own traps, and more of them later in a campaign.
export function layTraps(side, n = 8) {
  const b = BASE[side], dir = side ? 1 : -1, kinds = ['trFlare', 'trNade', 'trBell', 'trClay', 'minesAP', 'minesBO', 'minesAT', 'lzTrip', 'trPit']; for (let i = 0, k = 0; k < n && i < n * 6; i++) { const a = rnd(-1.25, 1.25), R = rnd(44, 74), x = b.x + Math.sin(a) * R, z = b.z + dir * Math.cos(a) * R; if (depthAt(x, z) > .05 || Math.abs(x) < 7) continue; let busy = 0; near(x, z, 6, () => { busy = 1; }); if (busy) continue; if (place({ t: pick(kinds), x, z, r: Math.atan2(x - b.x, z - b.z) + (side ? Math.PI : 0), side })) k++; }
  const eq = side ? [['cmSmoke', 9, 9], ['cmFlare', -10, 7]] : []; for (const [t, dx, dz] of eq) { let busy = 0; near(b.x + dx, b.z + dz, 1.4, () => { busy = 1; }); if (!busy) place({ t, x: b.x + dx, z: b.z + dz, side }); }
}

// ---------- ticks ----------
let tT = 0, gT = 0; export function tickDefense(dt) {
  shots.length = 0; if ((listT -= dt) < 0) { listT = .6; relist(); } if ((tT += dt) >= .12) { trapTick(tT); tT = 0; } for (const p of gear) if (p.def.laser && !p.gone && on(p)) burn(p, dt); if ((gT += dt) >= .8) { gearTick(gT); gasTick(gT); gT = 0; }
  // Attacking armor hides behind smoke when a missile is on the way.
  for (const u of units) if (u.duck > G.time) u.prone = true;
}
let beam = null, lines = null; const m4 = new T.Matrix4(), a3 = new T.Vector3(), b3 = new T.Vector3(), up = new T.Vector3(0, 1, 0), q4 = new T.Quaternion(), s3 = new T.Vector3(), zz = new T.Vector3(0, 0, 1);
export function drawDefense() {
  if (!G.scene) return; if (!beam) { beam = new T.InstancedMesh(new T.CylinderGeometry(1, 1, 1, 6, 1, true).rotateX(Math.PI / 2), new T.MeshBasicMaterial({ transparent: true, opacity: .85, blending: T.AdditiveBlending, depthWrite: false, fog: false }), 48); beam.frustumCulled = false; for (let i = 0; i < 48; i++) beam.setColorAt(i, new T.Color(1, 1, 1)); G.scene.add(beam); const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(1800), 3)); lines = new T.LineSegments(g, new T.LineBasicMaterial({ color: 0xff3a2a, transparent: true, opacity: .5, blending: T.AdditiveBlending, depthWrite: false, fog: false })); lines.frustumCulled = false; G.scene.add(lines); }
  let n = 0; for (const s of shots) for (const [w, c] of [[.05, 0xffffff], [.17, s[6] ? 0x40ff60 : 0xff5030]]) { if (n >= 48) break; a3.set(s[0], s[1], s[2]); b3.set(s[3], s[4], s[5]).sub(a3); const l = b3.length() || 1; q4.setFromUnitVectors(zz, b3.clone().divideScalar(l)); beam.setMatrixAt(n, m4.compose(a3.addScaledVector(b3, .5), q4, s3.set(w, w, l))); beam.setColorAt(n, new T.Color(c).multiplyScalar(w > .1 ? .6 : 1.4)); n++; } beam.count = n; beam.instanceMatrix.needsUpdate = true; beam.instanceColor.needsUpdate = true; void up;
  const P = lines.geometry.attributes.position.array; let k = 0; const nv = G.opts.vision !== 'day'; for (const p of traps) { if (!p.def.beam || p.gone || !on(p) || p.side && !p.k0 && !nv && !G.opts.reveal) continue; const w = p.def.size[0] / 2 - .1; for (let i = 0; i < p.def.beam && k < 1790; i++) { const y = p.y + (p.def.beam > 1 ? .35 + i * .4 : .75), [a, b] = toWorld(p, -w, 0), [c, d] = toWorld(p, w, 0); P.set([a, y, b, c, y, d], k); k += 6; } } for (const p of gear) if (p.mark && !p.mark.dead && !p.gone && nv && k < 1790) { P.set([p.x, p.y + 1.6, p.z, p.mark.x, p.mark.y + 1.4, p.mark.z], k); k += 6; } lines.geometry.setDrawRange(0, k / 3); lines.geometry.attributes.position.needsUpdate = true;
}
FIRES.gas = { name: 'Riot gas', n: 2 }; void [TAU, damage, PIECE];
