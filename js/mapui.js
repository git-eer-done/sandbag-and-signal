// Choosing where to fight, how big the map is, and the tools that only matter on big maps.
import { G, clamp, hyp } from './util.js';
import { DO, RANGE, btn, sel, rng, chk, sheet, esc, mem, toast, enter, refresh, show } from './ui.js';
import { BIOME, WEATHER } from './data.js';
import { SCEN } from './game.js';
import { W, S, K, SIZES, height } from './world.js';
import { preview, sluice, paddies, layRoad, ACTS, OUTPOST } from './mapset.js';
import { stamp, solve, B } from './build.js';
import { hooks, setTool, iphone, focusOn } from './control.js';
import { extra } from './tags.js';
import { PERSON } from './data.js';
import { avalanche } from './mapset.js';
import { EVENTS } from './game.js';

const $ = i => document.getElementById(i), P = Object.assign({ m: 'hold', b: 'valley', s: 480, w: 'clear', p: '' }, mem.get('pick') || {}); if (!BIOME[P.b]) P.b = 'valley'; if (!SCEN[P.m]) P.m = 'hold';
const keep = () => mem.set('pick', P), pics = {};
const cards = () => Object.entries(BIOME).map(([k, b]) => `<button data-a="pmap" data-v="${k}" class="${P.b === k ? 'on' : ''}"><canvas data-map="${k}"></canvas><b>${esc(b.name)}</b><small>${esc(b.info)}</small></button>`).join('');
const sizes = Object.entries(SIZES).filter(([k]) => !iphone || +k <= 3840);
Object.assign(DO, {
  maps: () => { const b = BIOME[P.b]; sheet('New battle', `<div class="row grow">${Object.entries(SCEN).map(([k, s]) => btn('pmode', k, s.name, P.m === k ? 'class="on"' : '')).join('')}</div>${sel('psize', 'Map size', sizes, P.s)}${sel('pwx', 'Weather', Object.entries(WEATHER).map(([k, w]) => [k, w.name]), P.w)}${sel('pfoe', 'Enemy commander', [['', 'Surprise me'], ...Object.entries(PERSON).map(([k, p]) => [k, p.name])], P.p)}<div class="row go1">${btn('pgo', '', `Start: ${esc(b.name)}`, 'class="go"')}</div><div class="items maps">${cards()}</div>`); paint(); },
  pmode: v => { P.m = v; keep(); again(); }, pmap: v => { P.b = v; keep(); again(); }, pgo: () => { enter(P.m, { biome: P.b, size: +P.s, weather: P.w, persona: P.p || undefined, ...(P.m === 'sandbox' ? { foe: 'camp' } : {}) }); G.travel = Math.min(6, Math.max(1, Math.round(Math.sqrt(K) * 1.5))); if (K === 1) G.travel = 1; G.say(0, `${W.b.name}: ${W.b.info}`, 'info'); },
  sluice: () => { if (!sluice()) toast('The gates are already open'); refresh(); }, paddies: () => { paddies(); refresh(); }, slide: () => { if (!G.avalancheNear(G.focus?.x || 0, G.focus?.z || 0, 90)) toast('There is no steep slope near here'); },
  road: () => { setTool({ k: 'link', name: 'Road from base' }); toast('Pick where the road should end'); }, outpost: () => { setTool({ k: 'link', name: 'Outpost with a road', post: 1 }); toast('Pick a place for the outpost'); }, zones: () => { G.tags.zones = !G.tags.zones; refresh(); },
});
const again = () => { const y = $('sheet').querySelector('.b')?.scrollTop || 0; DO.maps(); const e = $('sheet').querySelector('.b'); if (e) e.scrollTop = y; };
function paint() { const l = [...document.querySelectorAll('canvas[data-map]')]; const step = () => { const t = performance.now(); while (l.length && performance.now() - t < 9) { const c = l.shift(), id = c.dataset.map; pics[id] ||= BIOME[id].shape ? preview(id) : old(id); c.width = c.height = 64; c.getContext('2d').drawImage(pics[id], 0, 0); } if (l.length) requestAnimationFrame(step); }; step(); }
// The older valleys have no shape of their own to draw, so they get a river and a slope of color.
function old(id) { const b = BIOME[id], c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), h = v => '#' + v.toString(16).padStart(6, '0'), g = x.createLinearGradient(0, 0, 64, 64); g.addColorStop(0, h(b.high)); g.addColorStop(.5, h(b.low)); g.addColorStop(1, h(b.high)); x.fillStyle = g; x.fillRect(0, 0, 64, 64); x.strokeStyle = b.water ? '#34545c' : h(b.dirt); x.lineWidth = 5; x.beginPath(); if (b.water === 2) { x.fillStyle = '#34545c'; x.fillRect(52, 0, 12, 64); } else { x.moveTo(0, 33); x.bezierCurveTo(18, 24, 40, 44, 64, 32); } x.stroke(); x.fillStyle = h(b.tree); for (let i = 0; i < b.trees / 40; i++) x.fillRect((i * 37) % 64, (i * 23 + i * i) % 64, 1.6, 1.6); return c; }
document.addEventListener('change', e => { const t = e.target; if (t.id === 'psize') { P.s = +t.value; keep(); } if (t.id === 'pwx') { P.w = t.value; keep(); } if (t.id === 'pfoe') { P.p = t.value; keep(); } });
hooks.link = h => { const t = G.tool, b = G.base(0), rec = new Map(); if (hyp(h.x - b.x, h.z - b.z) < 30) return toast('Pick somewhere further from the base'); let add = []; if (t.post) { add = stamp(OUTPOST, h.x, h.z, 0, { side: 0, flat: 14, rec, built: G.opts.free ? 1 : .05 }); solve(); } const L = layRoad(b.x, b.z - 20, h.x, h.z + (t.post ? 12 : 0), rec); if (!L) { toast('No road can reach that place'); if (!t.post) return; } void add; B.dirty = true; setTool(null); G.say(0, `${t.post ? 'Outpost marked out' : 'Road finished'}${L ? `, ${Math.round(L / 10) * 10} m of road` : ''}`, 'good', h); };
const more0 = G.more; G.more = k => { let h = ''; if (k === 'intel' && W.b) { const a = ACTS[W.b.rule]?.(); h = `<h3>This place</h3><p class="note">${esc(W.b.info)}</p>${a ? `<div class="row">${btn(...a)}</div>` : ''}`; } if (k === 'staff') h = `<h3>Roads and outposts</h3><div class="row">${btn('road', '', 'Lay a road from base')}${btn('outpost', '', 'Outpost with a road')}</div>${rng('travel', 'Travel speed away from the enemy', G.travel, 1, 10, 1, '×')}<p class="note">Speeds up marches and convoys until an enemy is within 260 m.</p>`; if (k === 'ground') h = `<h3>Zones</h3><label class="c"><input type="checkbox" data-a="zones" ${G.tags.zones ? 'checked' : ''}>Show zoning rings around the base</label>`; return (more0?.(k) || '') + h; };
RANGE.travel = v => { G.travel = clamp(+v, 1, 10); }; G.saving.travel = { save: () => G.travel, load: v => { G.travel = clamp(+v || 1, 1, 10); } }; G.resets.push(() => { G.travel = 1; });
extra.push((x, o) => { if (!G.tags.zones || G.possess) return; const b = G.base(0); for (const [r, n, c] of [[26, 'Keep: command, power, stores', '#ffd35a'], [58, 'Living and repair', '#a9cf7c'], [92, 'Guns and towers', '#8fbbe0'], [130, 'Outer wall', '#f3ecd8'], [185, 'Wire, mines and ditches', '#f08a70']]) { o.ring(b.x, b.z, r, c, { dash: [8, 6] }); const p = o.proj(b.x, height(b.x, b.z - r) + 1, b.z - r); if (p) o.label(n, p[0], p[1] - 6, c, 13); } });
EVENTS.slide ||= { name: 'Avalanche', at: 1, run: (x, z) => avalanche(x, z) };
void [S, show, chk, focusOn];
