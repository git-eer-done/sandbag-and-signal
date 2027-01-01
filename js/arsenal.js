// Newer weapons and what makes each one different: airburst fuses, foam, flame, nets, microwaves, smart mines and drawn cruise missiles.
import { G, clamp, rnd, gauss, pick, hyp, TAU, angDiff } from './util.js';
import { WPN, FIRES, STRIKES } from './data.js';
import { W, H2, height, windVec, treesNear } from './world.js';
import { pieces, near, damage, remove, place } from './build.js';
import { units, kill, posted } from './units.js';
import { boom, shoot, lob, projs, losClear } from './ballistics.js';
import { contact } from './sensors.js';
import { fx, part, addSmoke, addFire } from './fx.js';
import { STRIKE, ABIL } from './systems.js';

const live = p => p.built >= 1 && !p.cut && !(p.emp > G.time) && (!p.def.power || p.live !== false && p.on !== false), L0 = s => s.toLowerCase(), base = o => (o.isPiece ? o.def.name : o.t.name).toLowerCase();
const burnMen = (x, z, r, side, src, k) => { for (const u of [...units]) if (u.members && !u.dead && !u.ug && hyp(u.x - x, u.z - z) < r + 9) { let n = 0; for (const m of u.members) if (!m.st && hyp(m.x - x, m.z - z) < r && Math.random() < k) { G.hitUnit(u, { m, w: { name: 'fire', dmg: 1.5 }, dmg: 1.5, pen: 9, side, src }); n = 1; } if (n || hyp(u.x - x, u.z - z) < r) G.suppress(u, .4); } };
const ignite = (x, z, r) => { near(x, z, r + 3, p => { const d = p.def; if (p.gone || hyp(p.x - x, p.z - z) > r + p.rad) return; if (['timber', 'fabric'].includes(p.mat) && !d.foamy) p.burn = Math.max(p.burn || 0, .5); if (d.role === 'fuel' && Math.random() < .5) damage(p, .35, 'fire'); }); addFire(x, z, 1.8, 30); };

// ---------- what special shells do when they arrive. Returns true when nothing else should happen ----------
G.special = (p, hit) => {
  const w = p.w, s = p.side, y = height(p.x, p.z);
  if (w.foam) { foam(p, hit); return true; }
  if (p.kind === 'emp') { G.empAt(p.x, p.z, 24, s); return true; }
  if (p.kind === 'wp') { addSmoke(p.x, y + 2, p.z, 13, 60, 1); for (let i = 0; i < 34; i++) { const a = rnd(TAU), v = rnd(4, 17); part(p.x, y + 2, p.z, { vx: Math.cos(a) * v, vy: rnd(4, 13), vz: Math.sin(a) * v, l: rnd(1, 2.4), s0: .35, s1: 1.1, c: i % 3 ? 0xffffff : 0xffd890, add: i % 3 ? 0 : 1, a: .9, g: 7 }); } G.audio?.boom(p.x, y, p.z, 1.4); burnMen(p.x, p.z, 7.5, s, p.src, .35); for (let i = 0; i < 5; i++) { const a = rnd(TAU), d = rnd(0, 9); ignite(p.x + Math.cos(a) * d, p.z + Math.sin(a) * d, 2); } return true; }
  if (p.kind === 'mines') { scatter(p.x, p.z, s); return true; }
  if (w.fire) { ignite(p.x, p.z, w.he > 5 ? 7 : 2); burnMen(p.x, p.z, w.he > 5 ? 11 : 3.4, s, p.src, w.he > 5 ? .5 : .3); if (w.he > 5) for (let i = 0; i < 4; i++) { const a = rnd(TAU); addFire(p.x + Math.cos(a) * 5, p.z + Math.sin(a) * 5, 2, 34); } else near(p.x, p.z, 4, q => { if (q.def.posts && q.side !== s && hyp(q.x - p.x, q.z - p.z) < q.rad + 1.5) for (const u of posted(q)) if (Math.random() < .35) { const m = u.members.find(a => !a.st); if (m) G.hitUnit(u, { m, w: { name: 'fire', dmg: 1.5 }, dmg: 1.5, pen: 9, side: s, src: p.src }); G.suppress(u, .6); } }); }
  return false;
};
// Eight small mines around the point; they make themselves safe after four minutes.
function scatter(x, z, s) { fx.sparks(x, height(x, z) + 9, z, 10); G.audio?.boom(x, 8, z, .8); let n = 0; for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + rnd(.8), d = rnd(4, 12), X = clamp(x + Math.cos(a) * d, -H2 + 4, H2 - 4), Z = clamp(z + Math.sin(a) * d, -H2 + 4, H2 - 4); if (W.hasWater && height(X, Z) < W.water) continue; let busy = 0; near(X, Z, 2.4, () => { busy = 1; }); if (busy) continue; const q = place({ t: i % 2 ? 'minesAP' : 'minesAT', x: X, z: Z, r: rnd(3), side: s }); if (q) { q.until = G.time + 240; q.built = 1; n++; } } return n; }
function foam(p, hit) {
  const s = p.side; for (let i = 0; i < 16; i++) part(p.x, p.y, p.z, { vx: rnd(-3, 3), vy: rnd(0, 3), vz: rnd(-3, 3), l: rnd(.6, 1.4), s0: .4, s1: 1.5, c: 0xf0e8c2, a: .9, g: 5 });
  const v = hit || units.find(u => u.side !== s && !u.dead && u.kind === 'veh' && hyp(u.x - p.x, u.z - p.z) < 3.4);
  if (v) { const was = v.foam > G.time; v.foam = G.time + (v.kind === 'veh' ? 45 : 10); if (v.kind === 'veh') v.spd = 0; if (!was) G.say(s, `Foam jammed ${v.side ? 'an enemy' : 'our'} ${base(v)} for 45 seconds`, 'good', v); return; }
  let t = null, bd = 9; near(p.x, p.z, 4, q => { const r = q.def.role, d = hyp(q.x - p.x, q.z - p.z) - q.rad; if (q.side !== s && d < bd && d < 1.5 && (r === 'gate' || r === 'gun' || r === 'tunnel' || q.def.posts)) { bd = d; t = q; } });
  if (t) { if (!(t.foam > G.time)) G.say(s, `${t.def.name} sealed with foam for two minutes`, 'good', t); t.foam = G.time + 120; t.open = false; foamed.add(t); return; }
  let busy = 0; near(p.x, p.z, 1.6, () => { busy = 1; }); if (busy || W.hasWater && height(p.x, p.z) < W.water) return; const q = place({ t: 'foamB', x: p.x, z: p.z, r: Math.atan2(-p.vx, -p.vz), side: s }); if (q) q.built = 1;
}
const foamed = new Set(), gate0 = G.gateNear; G.gateNear = p => p.foam > G.time ? false : gate0?.(p); const ground0 = G.ground; G.ground = u => (ground0?.(u) ?? 1) * (u.foam > G.time ? u.kind === 'veh' ? .02 : .4 : 1);
// A heavy rifle round wrecks anything delicate it touches.
const mark0 = G.markHit; G.markHit = (p, h) => { mark0?.(p, h); const q = h.p, d = q.def; if (p.w.am && !q.gone && (d.sensor || d.gen || d.emit || d.role === 'fuel' || d.role === 'laser' || d.jam)) { damage(q, .2, 'hit'); if (q.integ < .5 && (d.sensor || d.emit)) q.emp = Math.max(q.emp || 0, G.time + 20); } };

// ---------- who can guide a bomb onto this spot ----------
G.marked = (x, z, side) => G.desig(x, z, side) || side === 0 && G.lased && G.time - G.lased.t < 60 && hyp(G.lased.x - x, G.lased.z - z) < 15 || units.some(u => u.side === side && !u.dead && u.alive && (u.t.laser || u.type === 'quad' || u.type === 'reaper') && hyp(u.x - x, u.z - z) < u.t.sight && losClear(u.x, u.y + (u.kind === 'air' ? 0 : 1.5), u.z, x, height(x, z) + 1.6, z, u.post || null));

// ---------- off-map support ----------
const sayIn = (s, t, k, x, z) => G.say(s, t, k, { x, z });
const waved = (x, z, s, R, k) => { const a = units.find(u => !u.dead && u.side !== s && u.alive && !(u.emp > G.time) && u.w?.some(w => w.d.aa && (w.d.aaOnly || w.d.rof > 4) && (G.opts.infAmmo || u.ammo[w.d.ammo] > 0)) && hyp(u.x - x, u.z - z) < R); return a && Math.random() < k ? a : null; };
Object.assign(STRIKE, {
  glide(x, z, s) { const l = []; near(x, z, 26, p => { if (p.side !== s && !p.gone && !p.def.thin) l.push(p); }); l.sort((a, b) => (b.def.role === 'cp' ? 9e9 : b.mass) - (a.def.role === 'cp' ? 9e9 : a.mass)); const d = s ? -1 : 1, y = height(x, z); for (let i = 0; i < 2; i++) G.later(i * 1.4, () => { const t = l[i] && !l[i].gone ? l[i] : l[0] && !l[0].gone ? l[0] : { x, z, y: y - 1, pt: 1 }; shoot({ ...WPN.gbu27, v: 190, name: 'Glide bomb' }, x + (i ? 60 : -60), y + 210, z + d * 330, 0, -.3, -d * .95, { side: s, tgt: t, tr: 1, life: 20 }); }); },
  mlrs(x, z, s) { for (let i = 0; i < 18; i++) G.later(i * .32, () => lob({ ...WPN.mlrs, ammo: null }, x + rnd(-60, 60), 160, z + (s ? -520 : 520), x, z, { side: s, tof: 5, cep: 21 })); },
  barrel(x, z, s) { const a = waved(x, z, s, 220, .6); G.audio?.boom(x, 70, z, 1.2, 'jet'); if (a) return sayIn(s, 'The helicopter turned back: air defenses are still working there', 'loss', a.x, a.z); for (let i = 0; i < 4; i++) G.later(i * .9, () => lob({ ...WPN.barrel, he: 45, ammo: null }, x + rnd(-6, 6), height(x, z) + 95, z + (s ? -12 : 12) * (2 - i), x, z + (s ? 9 : -9) * (i - 1.5), { side: s, tof: 4.2, cep: 7 })); },
  empw(x, z, s) { G.empAt(x, z, 75, s); },
  rods(x, z, s) { for (let i = 0; i < 3; i++) G.later(i * .5, () => { const X = x + gauss() * 5, Z = z + gauss() * 5, y = height(X, Z); for (let k = 0; k < 26; k++) part(X, y + 20 + k * 22, Z, { l: 1.6, s0: 1.6, s1: .3, c: 0xffe2b0, add: 1, a: 1.4 }); G.flash = Math.max(G.flash || 0, .7); G.quake = Math.max(G.quake || 0, 1.2); shoot({ name: 'Orbital rod', v: 3000, pen: 9000, he: 380, dmg: 40, delay: 1, k: 0, spread: 0, supp: 1, trail: 0 }, X, y + 700, Z, 0, -1, 0, { side: s, tr: 1 }); }); },
});

// ---------- cruise missiles that fly the route you draw ----------
const birds = G.birds = [];
G.cruise = (pts, s = 0) => {
  const e = pts.at(-1); if (!e) return false; if (G.netCmd?.('t', 'cruise', e.x, e.z)) { G.aimed?.('strike', 'cruise', e.x, e.z, { far: 1 }); return true; } if (W.b.roof) { if (!s) G.toast?.('We are underground: nothing from the sky gets in here'); return false; } const k = G.sides[s].stock, c = STRIKES.cruise.req; if (!s && !G.opts.free) { if (k.req < c) { G.toast?.(`Not enough requisition: a cruise missile costs ${c}`); return false; } k.req -= c; }
  const b = G.base(s), a = { x: clamp(b.x + rnd(-20, 20), -H2, H2), z: clamp(b.z + (s ? -50 : 50), -H2 + 5, H2 - 5) }; let L = 0, q = a; for (const p of pts) { L += hyp(p.x - q.x, p.z - q.z); q = p; } const f = pts[0], l = hyp(f.x - a.x, f.z - a.z) || 1, v = 92;
  const mk = s ? null : G.aimed?.('strike', 'cruise', e.x, e.z, { lag: 0, due: L / v }), go = f => mk ? G.under(mk, f) : f(); if (mk) mk.route = 1;
  const m = go(() => shoot({ ...WPN.gbu27, v, he: 240, trail: 1, name: 'Cruise missile' }, a.x, height(a.x, a.z) + 16, a.z, (f.x - a.x) / l, .1, (f.z - a.z) / l, { side: s, tr: 1, life: L / v * 1.4 + 20, tgt: { x: f.x, z: f.z, y: 0, pt: 1 } })); m.soft = 1; birds.push({ m, pts: pts.map(p => ({ ...p })), i: 0, t: 0 }); if (!s) { G.say(0, `Cruise missile launched on a ${Math.round(L / 10) * 10} m route`, 'info', e); G.target?.(e.x, e.z, 'Cruise missile'); } return m;
};
function guide(d) {
  for (let i = birds.length - 1; i >= 0; i--) {
    const q = birds[i], m = q.m; if (m.gone || !projs.includes(m)) { birds.splice(i, 1); continue; } const p = q.pts[q.i], last = q.i === q.pts.length - 1, D = hyp(p.x - m.x, p.z - m.z); if (!last && D < 26) { q.i++; continue; }
    if (last && D < 75) { m.tgt = { x: p.x, z: p.z, y: height(p.x, p.z) - 2, pt: 1 }; continue; } const k = Math.min(1, 34 / (D || 1)), x = m.x + (p.x - m.x) * k, z = m.z + (p.z - m.z) * k; let y = height(x, z); for (const e of [.6, 2, 3]) y = Math.max(y, height(clamp(m.x + (x - m.x) * e, -H2, H2), clamp(m.z + (z - m.z) * e, -H2, H2))); if (W.hasWater) y = Math.max(y, W.water); near(x, z, 9, o => { y = Math.max(y, o.y + o.def.size[1]); }); m.tgt = { x, z, y: y + 12, pt: 1 };
    if ((q.t += d) > .5) { q.t = 0; const a = units.find(u => !u.dead && u.alive && u.side !== m.side && !(u.emp > G.time) && u.w?.some(w => w.d.aaOnly || w.d.aa && w.d.rof > 9) && hyp(u.x - m.x, u.z - m.z) < 190 && losClear(u.x, u.y + 2.4, u.z, m.x, m.y, m.z, u.piece || u.post)); if (a) { if (!q.warn) { q.warn = 1; G.say(m.side, 'Air defenses can see the cruise missile', 'warn', m); } if (Math.random() < .14) { m.gone = true; fx.explode(m.x, m.y, m.z, 3); projs.splice(projs.indexOf(m), 1); G.say(m.side, 'The cruise missile was shot down. Route the next one behind hills', 'loss', a); G.say(G.vs(m.side), 'We shot down a cruise missile', 'good', a); } } }
  }
}

// ---------- abilities ----------
Object.assign(ABIL, {
  door: { name: 'Breach the door', ok: u => u.type === 'breach' || u.type === 'eng', run(u) { let b = null, bd = 8; near(u.x, u.z, 12, p => { const d = hyp(p.x - u.x, p.z - u.z) - p.rad; if (p.side !== u.side && p.def.role === 'gate' && d < bd) { bd = d; b = p; } }); if (!b) return G.toast?.('Move within 8 m of an enemy gate or door first'); G.later(1.2, () => { if (b.gone || u.dead) return; b.picked = u.side + 1; b.locked = 0; b.foam = 0; fx.sparks(b.x, b.y + 1.2, b.z, 12); G.audio?.shot('tank', b.x, b.y, b.z); for (const q of units) if (q.side !== u.side && q.members && hyp(q.x - b.x, q.z - b.z) < 10) G.suppress(q, .8); G.noise(b.x, b.z, 220, G.vs(u.side), u); G.say(u.side, `${u.call}: hinges gone, the door is open`, 'good', b); }); } },
  empg: { name: 'EMP grenade', ok: u => ['rifle', 'eng', 'scout', 'breach'].includes(u.type), run(u) { if ((u.empn ?? 1) <= 0) return G.toast?.('No EMP grenades left'); let b = null, bd = 36; const see = (o, x, z) => { const d = hyp(x - u.x, z - u.z); if (d < bd) { bd = d; b = o; } }; for (const q of units) if (q.side !== u.side && !q.dead && (q.kind === 'veh' || q.t.drone && q.y - u.y < 25)) see(q, q.x, q.z); near(u.x, u.z, 36, p => { if (p.side !== u.side && (p.def.power || p.def.gen)) see(p, p.x, p.z); }); if (!b) return G.toast?.('No vehicle, drone or powered system within 36 m'); u.empn = (u.empn ?? 1) - 1; G.say(u.side, `${u.call}: EMP grenade out`, 'info', b); G.later(1.6, () => G.empAt(b.x, b.z, 7, u.side)); } },
});

// ---------- pieces that act on their own ----------
let gear = [], slow = 0, fast = 0; const ROLES = new Set(['net', 'hpm', 'lrad', 'efp']);
const cone = (p, x, z, r, a) => { const dx = x - p.x, dz = z - p.z, d = hyp(dx, dz); return d < r && Math.abs(angDiff(Math.atan2(-dx, -dz), p.r)) < a; };
function act(p, d) {
  const s = p.side, D = p.def;
  if (D.net) { p.shots ??= D.net.n; p.rt = (p.rt || 0) - d; if (p.shots < D.net.n && (p.ld = (p.ld || 0) + d) > 14) { p.ld = 0; p.shots++; } if (p.rt > 0 || p.shots <= 0) return; const u = units.find(q => q.side !== s && !q.dead && q.t.drone && q.kind === 'air' && hyp(q.x - p.x, q.y - p.y, q.z - p.z) < D.net.r); if (!u) return; p.rt = 2.2; p.shots--; for (let i = 0; i < 18; i++) part(u.x, u.y, u.z, { vx: rnd(-3, 3), vy: rnd(-4, 1), vz: rnd(-3, 3), l: .9, s0: .1, s1: .7, c: 0xe8e2cc, a: .8 }); G.audio?.shot('rocket', p.x, p.y, p.z); if (Math.random() < .2) return; kill(u, 'caught in a net'); const op = units.find(q => q.side !== s && !q.dead && (q.t.pilots || q.t.cp) && !G.sides[s].contacts.has(q.id)); if (op) { contact(s, op, .8, 'captured drone', 6); G.say(s, 'Captured a drone whole. Its memory shows where its pilots are', 'intel', op); } else { G.say(s, 'Captured a drone whole', 'good', p); if (!s && Math.random() < .5) G.intel(); } return; }
  if (D.hpm) { p.cap = Math.min(1, (p.cap ?? 1) + d / 5); if (p.cap < 1) return; const l = units.filter(u => u.side !== s && !u.dead && u.t.drone && !(u.y < p.y) && cone(p, u.x, u.z, D.hpm.r, D.hpm.a)); if (!l.length) return; p.cap = 0; for (let i = 0; i < 40; i++) { const a = p.r + rnd(-D.hpm.a, D.hpm.a), v = rnd(60, 150); part(p.x, p.y + 3, p.z, { vx: -Math.sin(a) * v, vy: rnd(0, 30), vz: -Math.cos(a) * v, l: .7, s0: .5, s1: 4, c: 0x9fd2ff, add: 1, a: .7 }); } G.audio?.boom(p.x, p.y, p.z, 1.4, 'thunder'); let n = 0; for (const u of l) if (Math.random() < (u.t.emp ? .5 : .92)) { kill(u, 'burned out by microwaves'); n++; } if (n) G.say(s, `Microwave pulse dropped ${n} drone${n > 1 ? 's' : ''}`, 'good', p); return; }
  if (D.lrad) { let n = 0; for (const u of units) if (u.side !== s && u.members && !u.dead && !u.post && !u.ug && !u.t.civ && cone(p, u.x, u.z, D.lrad.r, D.lrad.a)) { G.suppress(u, .5 * d * 2); u.morale -= .035 * d; if (u.t.k9) u.morale -= .1 * d; n++; } if (n) { if (Math.random() < .6) { const a = p.r + rnd(-.5, .5); part(p.x, p.y + 1.9, p.z, { vx: -Math.sin(a) * 60, vz: -Math.cos(a) * 60, vy: 0, l: 1, s0: .6, s1: 6, c: 0xdfe6ea, a: .12 }); } if (!(p.said > G.time - 40)) { p.said = G.time; G.say(s, `Sound array is pinning ${n} enemy ${n > 1 ? 'squads' : 'squad'}`, 'good', p); } } return; }
  if (D.efp) { const u = units.find(q => q.side !== s && !q.dead && q.kind === 'veh' && !q.t.boat && !q.off && (q.t.mass || 0) > 3 && hyp(q.vx, q.vz) > .6 && hyp(q.x - p.x, q.z - p.z) < D.efp && losClear(p.x, p.y + .6, p.z, q.x, q.y + 1.2, q.z, p)); if (!u) return; const x = p.x, y = p.y + .6, z = p.z, l = hyp(u.x - x, u.z - z) || 1; remove(p); fx.muzzle(x, y, z, (u.x - x) / l, 0, (u.z - z) / l, 3); G.audio?.boom(x, y, z, 1.6); const c = Math.abs(angDiff(Math.atan2(-(x - u.x), -(z - u.z)), u.yaw)); G.hitUnit(u, { w: WPN.efp, pen: WPN.efp.pen, face: c < .7 ? 'front' : c > 2.4 ? 'rear' : 'side', cos: 1, dmg: 11, side: s }); fx.sparks(u.x, u.y + 1.4, u.z, 14); G.say(s, `Smart mine fired at ${u.side ? 'an enemy' : 'our'} ${base(u)}`, 'good', u); }
}
const linked = p => { let ok = 0; near(p.x, p.z, p.def.rws, q => { if (q.side === p.side && q !== p && q.built >= 1 && (q.def.role === 'cp' || q.def.cat === 'Buildings' && q.def.posts)) ok = 1; }); return ok || units.some(u => u.side === p.side && !u.dead && u.t.cp && hyp(u.x - p.x, u.z - p.z) < p.def.rws); };
G.ticks.push(d => {
  if (kept) timers(); if (birds.length) guide(d);
  for (const p of projs) if (p.kind === 'lgm' && p.vy < 0 && p.t > p.tof * .55) { p.home ??= units.filter(u => u.side !== p.side && !u.dead && u.kind !== 'air' && hyp(u.x - p.x - p.vx * (p.tof - p.t), u.z - p.z - p.vz * (p.tof - p.t)) < 24).sort((a, b) => (b.kind === 'veh') - (a.kind === 'veh'))[0] || 0; const u = p.home, T = Math.max(.08, p.tof - p.t); if (u && !u.dead) { p.vx = clamp((u.x + u.vx * T - p.x) / T, -90, 90); p.vz = clamp((u.z + u.vz * T - p.z) / T, -90, 90); } }
  if ((fast += d) > .25) { for (const p of gear) if (!p.gone && live(p)) act(p, fast); fast = 0; }
  if ((slow += d) < 1) return; const e = slow; slow = 0; gear = []; for (const s of G.sides) for (const k in G.startStock) if (s.stock && s.stock[k] === undefined) s.stock[k] = G.startStock[k];
  for (const p of [...pieces.values()]) { const D = p.def; if (ROLES.has(D.role)) gear.push(p); if (D.foamy) p.until ??= G.time + D.foamy; if (p.until && G.time > p.until) { remove(p); continue; } if ((D.rws || D.needs) && p.unit && !p.unit.dead) { p.idle = p.live === false || p.on === false ? 'No power' : D.rws && !linked(p) ? 'No operator: needs a command post or bunker within 60 m' : ''; if (p.idle) p.unit.emp = G.time + 1.4; } }
  for (const p of foamed) { if (p.gone || p.foam < G.time) { foamed.delete(p); continue; } if (p.unit) p.unit.emp = G.time + 1.4; if (p.def.posts) for (const u of posted(p)) u.emp = G.time + 1.4; }
  for (const u of units) if (u.t.arad && !u.dead && !(u.strike && !u.strike.gone) && u.y > height(u.x, u.z) + 15) { let b = null, bd = u.t.arad; for (const p of pieces.values()) if (p.side !== u.side && p.def.emit && live(p)) { const q = hyp(p.x - u.x, p.z - u.z); if (q < bd) { bd = q; b = p; } } if (b) { u.strike = b; b['k' + u.side] = 1; G.say(u.side, `${u.call}: radar found, diving on the ${base(b)}`, 'good', b); } } void e;
});
G.frames.push(d => { if (!d) return; for (const p of projs) if (p.w.fire && !p.w.indirect) part(p.x, p.y, p.z, { vx: p.vx * .4 + rnd(-1, 1), vy: rnd(0, 1.5), vz: p.vz * .4 + rnd(-1, 1), l: rnd(.25, .6), s0: .35, s1: 1.9, c: Math.random() < .3 ? 0xfff0a0 : 0xff7a22, add: 1, a: 1 }); });
G.resets.push(() => { gear = []; foamed.clear(); birds.length = 0; });
G.saving.temp = { save: () => [...pieces.values()].filter(p => p.until || p.foam > G.time).map(p => [+p.x.toFixed(2), +p.z.toFixed(2), Math.round((p.until || 0) && p.until - G.time), Math.round(p.foam > G.time ? p.foam - G.time : 0)]), load: l => { kept = Array.isArray(l) ? l.slice(0, 400) : null; } };
// Pieces are placed after this part of a save is read, so the timers are handed out on the next tick.
let kept = null; function timers() { for (const q of kept) near(+q[0] || 0, +q[1] || 0, .5, p => { if (q[2] > 0) p.until = G.time + q[2]; if (q[3] > 0) { p.foam = G.time + q[3]; foamed.add(p); } }); kept = null; }
G.radarOn = () => [...pieces.values()].some(p => p.side === 0 && p.def.emit && live(p));
export { scatter, guide, act, linked };
void [pick, windVec, treesNear, boom, FIRES, L0];
