// Plays "Hold the ford" with a sensible defense bought from the real budget. Prints the outcome.
import { G } from '../js/util.js';
G.lite = 1; G.camera = { position: { x: 0, y: 50, z: 200 }, fov: 50 };
const w = await import('../js/world.js'); w.L.scene = new (await import('../vendor/three.module.min.js')).Scene();
const g = await import('../js/game.js'), b = await import('../js/build.js'), u = await import('../js/units.js'), d = await import('../js/data.js');
g.start('hold', process.env.WHO ? { persona: process.env.WHO } : {}); const put = (t, x, z, r = 0) => { const c = d.PIECE[t].cost; if (!g.afford(c)) return 0; const p = b.place({ t, x, z: 135 + z, r, side: 0, built: .02 }); if (p) g.pay(c); return p; };
if (process.argv[2] !== 'idle') { for (const [t, x, z] of [['eAtgm', -9, -19], ['eAtgm', 9, -19], ['eHmg', -20, -20], ['eHmg', 20, -20], ['eMortar', 0, 18], ['aid', -16, 4], ['eAc', 5, -15], ['gen', -16, 14], ['mast', 14, -4], ['eHmg', 0, -30]]) put(t, x, z); for (let i = -6; i <= 6; i++) { put('wire', i * 5, -44); if (Math.abs(i) > 1) put('bags', i * 3.4, -25); } for (let i = -3; i <= 3; i++) if (i) put('wallT', i * 5, -28); for (let i = -4; i <= 4; i++) { put('teeth', i * 6, -52); } }
let T = 0; while (!G.over && T < 900) { g.tick(1 / 20); T += 1 / 20; if (process.argv[2] !== 'idle' && T % 30 < .05 && g.stock().req > 15) g.buyUnit(T % 60 < 30 ? 'atgm' : 'rifle', w.BASE[0].x + (T % 7) * 5 - 15, 122); }
console.log(process.argv[2] || 'defended', G.over ? (G.over.win ? 'WIN' : 'LOSS') : 'timeout', 't', T.toFixed(0), 'wave', g.dir.n, 'kills', g.aar.n.kills, g.cmd[1].persona);
