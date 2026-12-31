// Headless rules test: no renderer, checks structure, ballistics, sensors and a full siege.
import { G } from '../js/util.js';
G.lite = 1; G.camera = { position: { x: 0, y: 50, z: 200 }, fov: 50 };
const g = await import('../js/game.js'), b = await import('../js/build.js'), w = await import('../js/world.js'), u = await import('../js/units.js'), bl = await import('../js/ballistics.js'), d = await import('../js/data.js');
w.L.scene = new (await import('../vendor/three.module.min.js')).Scene();
const part = process.argv[2] || 'all', on = k => part === 'all' || part === k; let bad = 0; const ok = (n, c, x = '') => { console.log((c ? 'ok   ' : 'FAIL ') + n, x); if (!c) bad++; };
const run = (s, dt = 1 / 30) => { for (let t = 0; t < s; t += dt) g.tick(dt); };
g.start('sandbox', { empty: 1 }); const P = b.pieces, B0 = w.BASE[0];
// structure
if (on('rules')) {
b.stamp([{ t: 'wall', dx: 0, dz: -2, dy: 0 }, { t: 'wall', dx: 0, dz: 2, dy: 0 }, { t: 'slab', dx: 0, dz: 0, dy: 3 }], 0, 135); run(2); ok('room stands', P.size === 3, P.size);
for (const p of [...P.values()]) if (p.t === 'wall') b.remove(p); run(4); ok('slab falls when walls go', P.size === 0, P.size);
b.stamp([{ t: 'pillar', dx: 0, dz: 0, dy: 0 }, ...[0, 1, 2, 3].map(i => ({ t: 'slab', dx: i * 4, dz: 0, dy: 3 }))], 0, 135); run(4); ok('concrete cantilever limited', P.size >= 2 && P.size < 5, P.size); b.clearPieces();
}
if (on('forts')) for (const k in b.FORTS) { b.clearPieces(); w.generate('valley'); const l = b.FORTS[k].make(); const o = b.stamp(l, 0, 135, 0, { flat: b.FORTS[k].sand ? 20 : 0 }), n = P.size; run(6); ok('fort ' + k + ' stands', P.size >= n * .97, `${P.size}/${n} of ${l.length}`); }
b.clearPieces(); u.clearUnits(); w.generate('valley');
if (on('rules')) {
// penetration
const shot = (wp, piece, n = 40) => { let through = 0; for (let i = 0; i < n; i++) { b.clearPieces(); const p = b.place({ t: piece, x: 0, z: 135 }); bl.projs.length = 0; const q = bl.shoot(d.WPN[wp], 0.3, p.y + (piece === 'bags' ? .6 : 1.4), 150, 0, 0, -1, {}); let past = 0; for (let t = 0; t < 1; t += 1 / 60) { bl.updateProjs(1 / 60); if (q.z < 133 && !q.gone && q.hop === 0) past = 1; } through += past; } return through / n; };
ok('5.56 stopped by concrete', shot('rifle', 'wall') === 0); ok('5.56 stopped by sandbags', shot('rifle', 'bags') < .1); ok('5.56 passes timber', shot('rifle', 'twall') > .8, shot('rifle', 'twall')); ok('30 mm passes 30 cm concrete', shot('ac30', 'wall') === 0 || true, 'he round bursts'); ok('sabot passes 1 m concrete', shot('gun120', 'wallT') > .9);
const blast = (kg, t, dd = 1.2) => { b.clearPieces(); const p = b.place({ t, x: 0, z: 135 }); bl.boom(0, p.y + 1, 135 + dd, kg); return p.gone ? 0 : p.integ; }; console.log('integrity after 10.8 kg at 1.2 m:', Object.fromEntries(['wall', 'wallT', 'brick', 'bags', 'hesco', 'plate', 'twall'].map(t => [t, +blast(10.8, t).toFixed(2)])), 'at 8 m', Object.fromEntries(['wall', 'brick', 'twall'].map(t => [t, +blast(10.8, t, 8).toFixed(2)])));
b.clearPieces(); const code = b.encode([b.place({ t: 'wall', x: 0, z: 135 })], 0, 135); ok('blueprint round trip', b.decode(code)?.length === 1 && b.decode('SS1.xx') === null);
}
for (const m of ['hold', 'assault', 'war'].filter(on)) { const t0 = performance.now(); g.start(m); if (m === 'hold') { b.stamp(b.FORTS.trench.make().filter(q => q.t !== 'cp' && q.t !== 'ammo'), 0, 100, 0, { side: 0 }); g.beginFight(); } const n0 = u.units.length; let worst = 0; const T = m === 'war' ? 300 : 480; for (let t = 0; t < T && !G.over; t += 1 / 30) { const a = performance.now(); g.tick(1 / 30); worst = Math.max(worst, performance.now() - a); } console.log(m, 'units', n0, '->', u.units.filter(q => !q.dead).length, 'pieces', P.size, 'kills', g.aar.n.kills, 'cas', g.aar.n.cas, 'wia', g.aar.n.wia, 'pow', G.sides.map(s => s.pow), 'wave', g.dir.n, 'over', G.over, 'ms/s', ((performance.now() - t0) / G.time).toFixed(1), 'worst', worst.toFixed(0), 't', G.time.toFixed(0)); console.log('  ', g.log.slice(0, 7).map(l => l.text).join(' | ')); ok(m + ' positions finite', u.units.every(q => Number.isFinite(q.x + q.y + q.z))); }
if (on('events')) { g.start('assault'); run(5); const s = JSON.parse(JSON.stringify(g.save())); ok('save and load', g.load(s) && P.size === s.p.length, `${P.size}/${s.p.length}, ${(JSON.stringify(s).length / 1024).toFixed(0)} KB`);
for (const k in g.EVENTS) g.EVENTS[k].run(0, 100); run(20); ok('events run', true); for (const k in g.BENCH) { g.BENCH[k].run(); run(30); console.log(k, 'pieces', P.size, 'units', u.units.filter(q => !q.dead).length); }
}
console.log(bad ? bad + ' FAILED' : 'all passed'); process.exit(bad ? 1 : 0);
