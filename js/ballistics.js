// Projectiles, penetration, ricochet, spall, shaped charges, blast and craters.
import { G, clamp, rnd, gauss, hyp } from './util.js';
import { MAT, WPN, PIECE } from './data.js';
import { W, H2, height, rayTerrain, crater, windVec, depthAt, treesNear } from './world.js';
import { rayPieces, damage, near, local, floorAt } from './build.js';
import { fx, part, addSmoke, addFire } from './fx.js';

export const projs = G.projs = [];
export const pressure = (kg, d) => { const Z = Math.max(.5, d / Math.cbrt(kg)); return 85 / Z + 300 / Z ** 2 + 800 / Z ** 3; };   // kPa, Sadovsky form

// Extra damage when a shell or missile lands square on something. Full strength only for weapons a player is firing.
const nav_ = () => G.locked?.();
const direct = (p, q) => { const me = p.src && p.src === G.possess, m = (q.mass || 4e3) / 1000; return p.w.he * (me ? .3 : .1) / clamp(m, .4, me ? 6 : 1e9); };
export function shoot(w, x, y, z, dx, dy, dz, o = {}) {
  const v = o.v || w.v, wv = windVec();
  const p = { w, x, y, z, vx: dx * v, vy: dy * v, vz: dz * v, pen: w.pen, side: o.side ?? 0, src: o.src || null, t: 0, tgt: o.tgt || null, tr: o.tr ?? (w.dmg > 1.5 || w.trail || Math.random() < (w.rof >= 6 ? .5 : .2)), kind: o.kind || 'he', hop: 0, life: o.life || 14, wind: G.opts.noWind ? 0 : w.indirect ? .055 : .012, wv };
  if (G.mk) G.launched(G.mk, p); projs.push(p); if (projs.length > 900) projs.shift(); return p;
}
// Lob a shell so that it lands on a point after the weapon's flight time. Uncorrected wind makes it miss.
export function lob(w, x, y, z, tx, tz, o = {}) {
  const T = o.tof || w.g + hyp(tx - x, tz - z) / 260, g = 9.81, sp = (o.cep ?? w.spread) * (o.prec ? .12 : 1), a = rnd(6.283), r = Math.abs(gauss()) * sp, ty = height(tx, tz), wv = windVec(), corr = G.sides[o.side ?? 0]?.met > 0 ? 1 : .35, drift = .055 * T * T / 2;
  const X = tx + Math.cos(a) * r - wv[0] * drift * corr, Z = tz + Math.sin(a) * r - wv[1] * drift * corr;
  const p = shoot(w, x, y, z, 0, 0, 0, { ...o, v: 1, tr: 1, life: T + 6 }); p.vx = (X - x) / T; p.vz = (Z - z) / T; p.vy = (ty - y) / T + g * T / 2; p.tof = T; return p;
}
const hitUnits = (p, dx, dy, dz, max) => {
  let best = null;
  for (const u of G.units) {
    if (u.dead || u === p.src && p.t < .3) continue; const ax = u.x - p.x, ay = u.y + 1 - p.y, az = u.z - p.z, R = u.kind === 'inf' ? 11 : u.kind === 'emp' ? 4 : u.t.dim ? u.t.dim[2] * .7 : 1.2, t = clamp(ax * dx + ay * dy + az * dz, 0, max), q = hyp(ax - dx * t, ay - dy * t, az - dz * t);
    if (q > R + 4) continue;
    if (u.members) { for (const m of u.members) { if (m.st === 2) continue; const low = m.st || (m.ps ?? (u.supp > .55 || u.prone ? 2 : 0)) === 2, h = low ? .45 : 1.65, cx = m.x - p.x, cy = m.y + h / 2 - p.y, cz = m.z - p.z, s = clamp(cx * dx + cy * dy + cz * dz, 0, max), ex = cx - dx * s, ey = cy - dy * s, ez = cz - dz * s, d = hyp(ex, ez); if (d < 3.5 && Math.abs(ey) < 4 && p.side !== u.side && !p.near?.has(u.id)) { (p.near ||= new Set()).add(u.id); G.suppress(u, p.w.supp || .05); } if (d < (low ? .5 : .28) && Math.abs(ey) < h / 2 && (!best || s < best.t)) best = { t: s, u, m }; } }
    else if (u.t.dim) { const c = Math.cos(u.yaw), s = Math.sin(u.yaw), [w, h, l] = u.t.dim, by = u.kind === 'air' ? u.y - h / 2 : u.y, o = [(p.x - u.x) * c - (p.z - u.z) * s, p.y - by - h / 2, (p.x - u.x) * s + (p.z - u.z) * c], d = [dx * c - dz * s, dy, dx * s + dz * c], H = [w / 2, h / 2, l / 2]; let a = -1e9, b = 1e9, ax2 = 0, sg = 1; for (let k = 0; k < 3; k++) { if (Math.abs(d[k]) < 1e-9) { if (Math.abs(o[k]) > H[k]) a = 1e9; continue; } let e = (-H[k] - o[k]) / d[k], f = (H[k] - o[k]) / d[k], g = -1; if (e > f) { [e, f] = [f, e]; g = 1; } if (e > a) { a = e; ax2 = k; sg = g; } b = Math.min(b, f); } if (a <= b && b > 0 && a < max && (!best || a < best.t)) best = { t: Math.max(0, a), u, face: ax2 === 1 ? 'top' : ax2 === 0 ? 'side' : sg < 0 ? 'front' : 'rear', cos: Math.abs(d[ax2]) }; }
    else if (q < .55 && (!best || t < best.t)) best = { t, u };
  } return best;
};
// Active protection: posts and tanks with interceptors left stop rockets and drones close in.
export function intercept(x, y, z, side) {
  let done = false; near(x, z, 28, p => { if (!done && p.def.aps && p.side !== side && p.on && p.shots > 0 && hyp(p.x - x, p.y - y, p.z - z) < p.def.aps.r) { p.shots--; done = true; fx.sparks(p.x, p.y + 1.6, p.z, 8); } });
  if (!done) for (const u of G.units) if (!u.dead && u.side !== side && u.aps > 0 && hyp(u.x - x, u.y - y, u.z - z) < 14) { u.aps--; done = true; G.say?.(u.side, `${u.call}: active protection intercepted a round, ${u.aps} left`); break; }
  if (done) { fx.explode(x, y, z, .2); G.dbg?.('ap', x, y, z); G.stat?.('aps', { x, z }); } return done;
}
function step(p, dt) {
  const w = p.w; p.t += dt; p.life -= dt; if (p.life < 0) return p.gone = true;
  if (w.guided && p.tgt && !p.soft && (p.t > .3)) { p.soft = 1; if (G.softKill?.(p)) { p.tgt = null; p.vx += rnd(-30, 30); p.vz += rnd(-30, 30); } }
  if (w.bomb && !p.tgt) p.vy -= 9 * dt; if (w.torp) { p.y = W.water + .05; p.vy = 0; if (p.t > 1.6 && depthAt(p.x, p.z) < .4) { impact(p, 0, 0, 0); return p.gone = true; } }
  if (w.guided && p.tgt) { const T = p.tgt, tx = T.x, ty = T.isPiece ? T.y + (T.def.deck > 1 ? T.def.deck - .2 : T.def.size[1] * (T.def.size[1] > 6 && T.def.size[0] < 4 ? .84 : .5)) : T.y + (T.kind === 'air' ? 0 : 1.1), tz = T.z; if (T.dead || T.gone) p.tgt = null; else { const dx = tx - p.x, lv = w.top && !p.dive, fl = hyp(dx, tz - p.z), dz = tz - p.z; if (lv && fl < 40) p.dive = 1; const dy = w.torp ? 0 : ty - p.y + (lv ? Math.min(70, 12 + fl * .5) : 0), l = hyp(dx, dy, dz), v = hyp(p.vx, p.vy, p.vz), k = Math.min(1, dt * (p.dive ? 20 : 5)); if (l > 1) { p.vx += (dx / l * v - p.vx) * k; p.vy += (dy / l * v - p.vy) * k; p.vz += (dz / l * v - p.vz) * k; } if (T.kind === 'air' && l < v * dt + 3) { if (T.flares > 0 && Math.random() < .6) { T.flares--; p.tgt = null; for (let i = 0; i < 6; i++) part(T.x, T.y, T.z, { vx: rnd(-6, 6), vy: rnd(-2, 3), vz: rnd(-6, 6), l: 1.6, s0: .7, s1: .2, c: 0xfff0b0, add: 1, a: 2, g: 5 }); } else { boom(T.x, T.y, T.z, w.he || 1, { side: p.side, src: p.src }); G.hitUnit(T, { w, pen: 60, side: p.side, src: p.src, dmg: 9 }); return p.gone = true; } } } }
  else { p.vy -= 9.81 * (G.opts.gravity ?? 1) * dt; if (w.k) { const v = hyp(p.vx, p.vy, p.vz), q = Math.exp(-w.k * (G.opts.drag ?? 1) * v * dt); p.vx *= q; p.vz *= q; p.vy *= q; } if (!(w.indirect && p.src && p.src === G.possess && nav_())) { p.vx += p.wv[0] * p.wind * dt; p.vz += p.wv[1] * p.wind * dt; } }
  if (w.trail && Math.random() < .9) part(p.x, p.y, p.z, { l: rnd(.7, 1.6), s0: .16, s1: .8, c: 0xd8d4ca, a: .32, w: .5 });
  if (p.kind === 'illum' && p.vy < 0 && p.y < height(p.x, p.z) + 95) { if (p.mk) G.landed(p); G.flares.push({ x: p.x, y: p.y, z: p.z, l: 40 }); return p.gone = true; }
  if (p.kind === 'flech' && p.vy < 0 && p.y < height(p.x, p.z) + 14) { G.flech(p); return p.gone = true; }
  // Spin drift and the turn of the earth: tiny for rifles, meters for long artillery flights.
  if (!w.guided && !G.noSpin && !(w.indirect && p.src && p.src === G.possess && nav_())) { // a gun computer locked on a target corrects for drift
    const a = ((w.indirect ? .09 : .02) + 1.03e-4 * hyp(p.vx, p.vz)) * dt, v = hyp(p.vx, p.vz) || 1, X0 = p.vx; p.vx += -p.vz / v * a; p.vz += X0 / v * a; }
  if (G.camera && !p.crk && p.t > .05) { const c = G.camera.position, v = hyp(p.vx, p.vy, p.vz); if (v > 360) { const ax = c.x - p.x, ay = c.y - p.y, az = c.z - p.z, s = (ax * p.vx + ay * p.vy + az * p.vz) / v; if (s > 0 && s < v * dt) { const m = Math.sqrt(Math.max(0, ax * ax + ay * ay + az * az - s * s)); p.crk = 1; if (m < 14) G.audio?.crack?.(m); } } }
  let left = hyp(p.vx, p.vy, p.vz) * dt; const pop = p.fuse !== undefined && p.t >= p.fuse; if (pop) left *= clamp((p.fuse - p.t + dt) / dt);
  for (let g = 0; g < 7 && left > .001; g++) {
    const v = hyp(p.vx, p.vy, p.vz), dx = p.vx / v, dy = p.vy / v, dz = p.vz / v, own = p.t < .12 && (p.src?.piece || p.src?.post);
    if (w.trail && intercept(p.x, p.y, p.z, p.side)) return p.gone = true;
    let tt = p.y > 160 ? Infinity : rayTerrain(p.x, p.y, p.z, dx, dy, dz, left); const u = hitUnits(p, dx, dy, dz, Math.min(left, tt)), h = rayPieces(p.x, p.y, p.z, dx, dy, dz, Math.min(left, tt), q => q === own || q === p.skip && g > 0); p.skip = null;
    const X = t => { p.x += dx * t; p.y += dy * t; p.z += dz * t; };
    if (u && (!h || u.t < h.t)) {
      X(u.t); if (w.he && !w.heat_ || p.kind !== 'he') { impact(p, dx, dy, dz, u.u); return p.gone = true; }
      const s = G.hitUnit(u.u, { w, pen: p.pen, face: u.face, cos: u.cos, m: u.m, side: p.side, src: p.src, dmg: w.dmg, x: p.x, y: p.y, z: p.z });
      if (w.heat_) { boom(p.x, p.y, p.z, w.he, { side: p.side, src: p.src, nocrater: 1 }); return p.gone = true; }
      if (s === 'bounce') { reflect(p, [-dx, rnd(.1, .6), -dz], .45); left *= .4; continue; } p.pen -= u.m ? 3 : 1e3; if (p.pen <= 0) return p.gone = true; X(.6); left -= u.t + .6; continue;
    }
    if (h) {
      G.by = { side: p.side, src: p.src, w, x: p.x, y: p.y, z: p.z, dy, t: G.time }; const m = MAT[h.p.mat], cage = h.p.def.cage, thin = h.p.def.thin; X(h.t); left -= h.t; G.audio?.hit(h.p.mat, p.x, p.y, p.z); if (p.src && p.src === G.possess && w.dmg >= 1.5 && w.dmg < 9 && !w.he_ && ['timber', 'fabric', 'brick', 'bags', 'steel'].includes(h.p.mat)) damage(h.p, w.dmg * .005 / clamp((h.p.mass || 4e3) / 1000, .8, 9), 'hit');
      if (cage && w.heat_) { boom(p.x, p.y, p.z, w.he, { side: p.side, src: p.src, nocrater: 1 }); G.stat?.('cage', h.p); jet(p.x, p.y, p.z, dx, dy, dz, p.pen * .28, p, h.p); return p.gone = true; }
      if (thin) { if (h.p.def.role === 'target') G.targetHit?.(h.p, p); damage(h.p, h.p.def.role === 'target' ? 0 : w.dmg * .002, 'shot'); p.skip = h.p; X(.05); continue; }
      const cos = Math.abs(dx * h.n[0] + dy * h.n[1] + dz * h.n[2]);
      if (!w.he && !w.heat_ && cos < .4 && !G.opts.noRico && Math.random() < m.rico * (1.25 - cos * 2.4)) { reflect(p, h.n, .6); p.hop++; fx.sparks(p.x, p.y, p.z, 7); log(p, h, 'ricochet', cos, 0); if (p.hop > 3) return p.gone = true; left *= .5; X(.05); continue; }
      if (w.heat_) { damage(h.p, Math.min(.5, direct(p, h.p)), 'blast'); boom(p.x - dx * .1, p.y, p.z - dz * .1, w.he, { side: p.side, src: p.src, nocrater: 1 }); jet(p.x, p.y, p.z, dx, dy, dz, p.pen, p); return p.gone = true; }
      if (w.he && !w.delay) { if (w.dmg >= 9 && !w.bomb) damage(h.p, Math.min(.5, direct(p, h.p)), 'blast'); impact(p, dx, dy, dz); return p.gone = true; }
      const thick = Math.max(.01, (h.t1 - h.t) * (h.p.def.solid ? Math.min(1, h.p.def.solid * 2) : 1)), need = thick * m.rha * (.55 + .45 * h.p.integ); damage(h.p, w.dmg ** 2 * .0022 / Math.max(.25, h.p.vols) * (w.delay ? 1.2 : 1), 'shot'); G.markHit?.(p, h); if (w.dmg < 6 || Math.random() < .5) fx.dust(p.x, p.y, p.z, m.tint, w.dmg > 3 ? 7 : 2, w.dmg > 3 ? 1.6 : .7);
      if (p.pen > need) { const k = Math.sqrt((p.pen - need) / p.pen); log(p, h, 'penetrated', cos, need); p.pen -= need; const go = h.t1 - h.t + .02; X(go); left -= go; p.vx *= k; p.vy *= k; p.vz *= k; spall(p, dx, dy, dz, m.spall * Math.min(14, w.dmg * 2), h.p); if (w.delay && p.pen < 40) { impact(p, dx, dy, dz); return p.gone = true; } continue; }
      log(p, h, 'stopped', cos, need); if (w.delay) { X(thick * p.pen / need); impact(p, dx, dy, dz); } else if (need < p.pen * 1.35) spall({ ...p, x: p.x + dx * thick, y: p.y, z: p.z + dz * thick }, dx, dy, dz, m.spall * w.dmg, h.p); return p.gone = true;
    }
    if (tt < Infinity) {
      X(tt); if (p.y < W.water && W.hasWater && !w.he) { part(p.x, W.water, p.z, { vy: 5, l: .5, s0: .2, s1: .7, c: 0xdde8ea, a: .6, g: 9 }); return p.gone = true; }
      if (w.he || w.heat_) { impact(p, dx, dy, dz); return p.gone = true; } fx.dust(p.x, p.y + .05, p.z, W.b?.dirt, w.dmg > 3 ? 7 : 2, w.dmg > 3 ? 1.5 : .8);
      if (dy > -.14 && Math.random() < .45 && p.hop < 2) { reflect(p, [0, 1, 0], .5); p.hop++; left *= .4; p.y += .1; continue; } return p.gone = true;
    }
    X(left); left = 0;
  }
  if (pop && !p.gone) { impact(p, 0, 0, 0); p.gone = true; }
}
function log(p, h, res, cos, need) { if (G.hitlog) { G.hitlog.unshift({ w: p.w.name, mat: MAT[h.p.mat].name, res, ang: Math.round(Math.acos(clamp(cos)) * 57.3), pen: Math.round(p.pen), need: Math.round(need), x: p.x, y: p.y, z: p.z, t: G.time, d: (l => [p.vx / l, p.vy / l, p.vz / l])(hyp(p.vx, p.vy, p.vz) || 1) }); G.hitlog.length = Math.min(40, G.hitlog.length); } }
function reflect(p, n, k) { const d = p.vx * n[0] + p.vy * n[1] + p.vz * n[2]; p.vx = (p.vx - 2 * d * n[0] + rnd(-20, 20)) * k; p.vy = (p.vy - 2 * d * n[1]) * k; p.vz = (p.vz - 2 * d * n[2] + rnd(-20, 20)) * k; p.pen *= .5; }
// Interior fragments thrown off the far face of whatever was hit.
function spall(p, dx, dy, dz, n, from) {
  if (from.liner) n *= .2; if (n < 1) return; fx.dust(p.x, p.y, p.z, MAT[from.mat].tint, 3, 1);
  for (const u of G.units) { if (u.dead || !u.members || hyp(u.x - p.x, u.z - p.z) > 14) continue; for (const m of u.members) { if (m.st) continue; const ax = m.x - p.x, ay = m.y + 1 - p.y, az = m.z - p.z, l = hyp(ax, ay, az); if (l > 4.5 || l < .01) continue; if ((ax * dx + ay * dy + az * dz) / l > .75 && Math.random() < n * .05 * (1 - l / 5)) G.hitUnit(u, { m, w: { dmg: .8, name: 'spall' }, side: p.side, src: p.src, dmg: .8, pen: 5 }); } }
}
// Shaped-charge jet: punches on through whatever is behind the first surface.
function jet(x, y, z, dx, dy, dz, pen, p, skip) {
  let q = { x, y, z }, sk = skip;
  for (let i = 0; i < 4 && pen > 5; i++) {
    const h = rayPieces(q.x, q.y, q.z, dx, dy, dz, 5, k => k === sk), u = hitUnits({ ...q, side: p.side, w: p.w, t: 9 }, dx, dy, dz, h ? h.t : 5);
    if (u) { G.hitUnit(u.u, { w: p.w, pen, face: u.face, cos: u.cos, m: u.m, side: p.side, src: p.src, dmg: 9 }); return; } if (!h) return;
    const need = (h.t1 - h.t) * MAT[h.p.mat].rha; damage(h.p, .05 / Math.max(.3, h.p.vols / 3), 'shot'); q = { x: q.x + dx * (h.t1 + .03), y: q.y + dy * (h.t1 + .03), z: q.z + dz * (h.t1 + .03) }; if (pen <= need) return; pen -= need; sk = h.p; spall({ ...q, side: p.side, src: p.src }, dx, dy, dz, MAT[h.p.mat].spall * 12, h.p);
  }
}
function impact(p, dx, dy, dz, direct) {
  if (p.mk) G.landed(p);
  if (G.special?.(p, direct)) return;
  if (p.kind === 'gas') { G.gasAt(p.x, p.z); fx.dust(p.x, p.y, p.z, 0xc8cf9a, 8, 2); return; }
  if (p.kind === 'cluster') { G.cluster(p.x, p.z, p.side, p.src); return; }
  if (p.kind === 'smoke') { addSmoke(p.x, p.y + 2, p.z, 11, 45, p.ir); fx.dust(p.x, p.y, p.z, 0xdddddd, 8, 2); return; } if (p.kind === 'illum') return;
  if (p.w.bomb && p.tgt?.isPiece && !p.tgt.gone && hyp(p.tgt.x - p.x, p.tgt.z - p.z) < p.tgt.rad + 2.5) damage(p.tgt, p.w.he / 220 / Math.max(1, Math.cbrt((p.tgt.mass || 0) / 6e4)), 'blast');
  if (direct) G.hitUnit(direct, { w: p.w, pen: p.w.indirect ? 90 : p.pen, face: 'top', cos: 1, side: p.side, src: p.src, dmg: p.w.dmg, m: direct.members?.find(m => m.st < 2) });
  boom(p.x - dx * .15, p.y - dy * .15, p.z - dz * .15, p.w.he || .3, { side: p.side, src: p.src, thermo: p.w.thermo, delay: p.w.delay }); if (p.onHit) p.onHit(p);
}
const clear = (ax, ay, az, bx, by, bz, skip, skip2) => { const dx = bx - ax, dy = by - ay, dz = bz - az, l = hyp(dx, dy, dz); if (l < .6) return true; const h = rayPieces(ax, ay, az, dx / l, dy / l, dz / l, l - .25, q => q === skip || q === skip2 || q.def.thin); return !h && rayTerrain(ax, ay, az, dx / l, dy / l, dz / l, l - .4) === Infinity; };
export function boom(x, y, z, kg, o = {}) {
  kg *= G.opts.blast ?? 1; G.by = { side: o.side, src: o.src, why: o.why, kg, x, y, z, t: G.time }; G.villageHit?.(x, z, 6 * Math.cbrt(kg), o.side); const r = Math.cbrt(kg), gy = height(x, z), floor = floorAt(x, z, y + .3); fx.explode(x, y, z, kg); G.noise?.(x, z, 200 + r * 160, 1 - (o.side ?? 0), null); G.stat?.('boom', { x, y, z, kg, side: o.side });
  if (!o.nocrater && y - gy < r * .8 && floor < gy + .12 && kg > .4) crater(x, z, r * .95, r * (o.delay ? .75 : .42));
  const roof = rayPieces(x, y + .1, z, 0, 1, 0, 6, q => q.def.thin), amp = roof ? 1.7 : 1, maze = roof && G.flood_ ? G.flood_(x, floor, z, Math.min(18, 5 + r * 4)) : null;   // pressure reflects inside a room
  const hits = []; near(x, z, r * 5 + 1, p => { if (!p.gone) hits.push(p); });
  for (const p of hits) {
    const [lx, lz] = local(p, x, z), ly = y - p.y, s = p.def.size, ex = Math.max(0, Math.abs(lx) - s[0] / 2), ez = Math.max(0, Math.abs(lz) - s[2] / 2), ey = Math.max(0, -ly, ly - s[1]), d = Math.max(.35, hyp(ex, ey, ez)); if (d > r * 5) continue;
    if (p.def.mine) { if (d < r * 2.2) G.later(rnd(.05, .4), () => p.gone || G.boom(p.x, p.y + .1, p.z, p.def.mine.he, { side: p.side })), G.later(.45, () => remove1(p)); continue; }
    let P = pressure(kg, d) * amp; if (p.def.thin) P *= .3; if (d > 2) { const L = hyp(p.x - x, p.y + s[1] / 2 - y, p.z - z), h = rayPieces(x, y, z, (p.x - x) / L, (p.y + s[1] / 2 - y) / L, (p.z - z) / L, L, q => q === p || q.def.thin); if (h && h.t < L - p.rad * .8) P *= .3; }
    const th = Math.max(.08, Math.min(s[0], s[1], s[2])) * (p.def.solid ? Math.max(.25, p.def.solid * 1.6) : 1); damage(p, P * r / 2.2 / (MAT[p.mat].str * th) * .85, 'blast');   // impulse grows with charge size
  }
  for (const u of [...G.units]) {
    if (u.dead || u.ug) continue; const D = hyp(u.x - x, u.y - y, u.z - z), R = 22 * r; if (D > R + 12) continue; if (u.side !== o.side || D < 20) G.suppress(u, clamp(.75 * (1 - D / (R + 6))) + (D < R * .3 ? .3 : 0));
    if (u.members) for (const m of u.members) {
      if (m.st === 2) continue; const d = Math.max(.4, hyp(m.x - x, m.y + .8 - y, m.z - z)); if (d > 16 * r) continue; const low = m.st || (m.ps ?? (u.supp > .55 || u.prone ? 2 : 0)) === 2, open = clear(x, y + .35, z, m.x, m.y + (low ? .35 : 1.1), m.z, u.piece); let P = pressure(kg, d) * amp * (o.thermo ? 2.2 : 1); if (maze && Math.abs(m.y - floor) < 2.6) { const w = maze.at(m.x, m.z); P = w === null ? (open ? P : P * .1) : Math.max(open ? P : 0, pressure(kg, Math.max(.5, w * .85)) * amp * (o.thermo ? 2.2 : 1)); } else if (!open) P *= o.thermo ? .55 : .1;
      const f = open ? Math.min(.92, .5 * (6.5 * r / d) ** 2) * (low ? .3 : 1) * (kg < .5 ? .5 : 1) : 0; if (P > 380 || Math.random() < f || P > 140 && Math.random() < .5) G.hitUnit(u, { m, w: { dmg: P > 380 ? 6 : 1.2, name: 'blast' }, dmg: P > 380 ? 6 : 1.2, pen: 99, side: o.side, src: o.src });
    } else { const d = Math.max(.5, D - (u.t.dim ? u.t.dim[2] / 2 : 0)); if (d < 9 * r) { const pen = 62 * r / d; if (u.kind === 'air' ? Math.random() < 5 * r / d / (u.t.hp || 1) : true) G.hitUnit(u, { w: { dmg: 4, name: 'blast', blast: 1 }, dmg: 4, pen: Math.min(pen, 70 * r), face: 'side', cos: 1, side: o.side, src: o.src }); } }
  }
  if (o.thermo || kg > 20) for (let i = 0; i < 3; i++) { const a = rnd(6.28), d = rnd(1, r * 2); if (treesNear(x + Math.cos(a) * d, z + Math.sin(a) * d)) addFire(x + Math.cos(a) * d, z + Math.sin(a) * d); }
}
let remove1 = () => { }; export const setRemove = f => { remove1 = f; };
G.boom = boom;
export function updateProjs(dt) { for (let i = projs.length - 1; i >= 0; i--) { const p = projs[i]; step(p, dt); if (p.gone || Math.abs(p.x) > H2 + 700 || Math.abs(p.z) > H2 + 700) { const e = projs.pop(); if (e !== p) projs[projs.indexOf(p)] = e; } } }
export { clear as losClear, WPN, PIECE, depthAt };
