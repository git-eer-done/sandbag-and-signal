// Coming back to a game, naming why things were saved, profiles, the replay lens and hints.
import { G, clamp, hyp } from './util.js';
import { DO, btn, chk, sel, sheet, esc, mem, toast, refresh, title } from './ui.js';
import { units } from './units.js';
import { pieces } from './build.js';
import { PIECE } from './data.js';
import { aar, blind, dir, stock } from './game.js';
import { focusOn, cam } from './control.js';
import { falls, moments, tell, hint } from './learn.js';
import { extra } from './tags.js';
import { height, H2 } from './world.js';
import { saves } from './saves.js';
import { queue } from './upkeep.js';

const $ = i => document.getElementById(i); G.blindDir = () => blind()[0];
// ---------- where was I? ----------
export function recap() {
  const out = [], mine = [...pieces.values()].filter(p => p.side === 0), foes = [...G.sides[0].contacts.values()].filter(c => !c.u.dead && c.conf > .3), b = G.base(0), hurt = mine.filter(p => p.built >= 1 && p.integ < .7).sort((a, c) => a.integ - c.integ), dark = mine.filter(p => p.def.power && p.live === false && p.built >= 1);
  const c = foes.sort((a, d) => hyp(a.x - b.x, a.z - b.z) - hyp(d.x - b.x, d.z - b.z))[0]; if (c) out.push(['Alerts', `${foes.length} contact${foes.length > 1 ? 's' : ''}, the nearest ${Math.round(hyp(c.x - b.x, c.z - b.z) / 10) * 10} m from the command post${hurt.length ? `. ${hurt.length} damaged pieces` : ''}.`, c]); else if (hurt.length || dark.length) out.push(['Alerts', hurt.length ? `${hurt.length} pieces are damaged, the ${hurt[0].def.name.toLowerCase()} worst.` : `${dark.length} pieces have no power.`, hurt[0] || dark[0]]); else out.push(['Alerts', 'Nothing urgent. The base is whole and nobody is near.', null]);
  const un = mine.filter(p => p.built < 1); out.push(['Building', un.length ? `${un.length} unfinished piece${un.length > 1 ? 's' : ''}, starting with the ${un[0].def.name.toLowerCase()}.` : queue.length ? `${queue.length} repair jobs are waiting.` : 'Everything you started is finished.', un[0] || null]);
  const old = [...G.sides[0].contacts.values()].filter(q => !q.u.dead && q.conf <= .3)[0], bl = blind(), A = { north: [0, -1], east: [1, 0], south: [0, 1], west: [-1, 0] }; out.push(['Scouting', bl.length ? `Nobody watches the ${bl.join(' or ')}.` : old ? 'An old sighting was never confirmed.' : 'Every approach is under watch.', bl.length ? { x: b.x + A[bl[0]][0] * 80, z: b.z + A[bl[0]][1] * 80 } : old || null]); return out;
}
const show_ = (ago, note) => sheet('Where was I?', `${ago ? `<p>You were last here ${ago}.${note ? ` You saved it with the words: <b>${esc(note)}</b>` : ''}</p>` : ''}<ul class="recap">${recap().map(([n, t, p]) => `<li><b>${n}</b> ${esc(t)} ${p ? btn('goto', `${Math.round(p.x)},${Math.round(p.z)}`, 'Show me') : ''}</li>`).join('')}</ul><div class="row">${btn('unsheet', '', 'Carry on', 'class="go"')}</div>`);
{ const g0 = DO.goto; DO.goto = v => { if (!$('sheet').hidden) sheet(); g0?.(v); }; }
const enter0 = G.onEnter; G.onEnter = (mode, o) => { enter0?.(mode, o); const s = o?.load; if (!s?.at || G.rehearsal) return; const h = (Date.now() - s.at) / 36e5; if (h > 10) setTimeout(() => { G.speed = 0; show_(h > 47 ? `${Math.floor(h / 24)} days ago` : h > 23 ? 'yesterday' : `${Math.round(h)} hours ago`, s.note); }, 600); };
DO.recap = () => show_('', '');

// ---------- names that say why ----------
const sm0 = G.snapMore; G.snapMore = s => { sm0?.(s); s.note = ($('swhy')?.value || '').trim().slice(0, 60); G.saveWhy = s.note; s.prof = mem.prof; }; G.resets.push(() => { G.saveWhy = ''; G.viewN = {}; });
G.saving.viewn = { save: () => G.viewN || {}, load: o => { G.viewN = {}; for (const k in o || {}) if (/^[1-9]$/.test(k)) G.viewN[k] = String(o[k]).slice(0, 30); } };
DO.viewname = () => sheet('Name your views', `${Object.keys(G.views9 || {}).map(k => `<label class="f"><span>View ${k}</span><input type="text" id="vn${k}" maxlength="30" value="${esc(G.viewN?.[k] || '')}" placeholder="North ridge power fix" style="grid-column:1/-1"></label>`).join('') || '<p>Save a view first: Views, then an empty number.</p>'}<div class="row">${btn('vnok', '', 'Done', 'class="go"')}</div>`); DO.vnok = () => { G.viewN = {}; for (let k = 1; k < 10; k++) { const v = $('vn' + k)?.value.trim(); if (v) G.viewN[k] = v; } sheet(); refresh(); };

// ---------- profiles ----------
const P = () => mem.get('profs') || []; const profs = () => sheet('Profiles', `<p>Each profile has its own saves, campaign, layouts, rival and grades. Try something wild in one and the others stay as they were. Settings such as controls and light are shared.</p><div class="items one">${[['', 'Main'], ...P().map(n => [n.id, n.n])].map(([k, n]) => `<button data-a="profgo" data-v="${k}" class="${mem.prof === k ? 'on' : ''}">${esc(n)}<small>${saves().filter(s => (s.prof || '') === k && !/^(snap|auto)/.test(s.id)).length} saves</small></button>`).join('')}</div><div class="row" style="margin-top:10px"><input type="text" id="pfn" maxlength="24" placeholder="Balance tests" aria-label="Name of a new profile" style="flex:1 1 180px;width:auto">${btn('profnew', '', 'Add a profile')}</div><div class="row">${mem.prof ? btn('profdel', '', 'Delete this profile') : ''}</div>`);
Object.assign(DO, { profs, profgo: v => { if (v === mem.prof) return; if (!G.title) title(); mem.prof = v; mem.set('prof', v); title(); toast(`Profile: ${v ? P().find(p => p.id === v)?.n : 'Main'}`); }, profnew: () => { const n = $('pfn').value.trim(); if (!n) return toast('Give it a name first'); const l = P(); if (l.length > 7) return toast('Eight profiles is the limit'); const id = Math.random().toString(36).slice(2, 8); l.push({ id, n }); mem.set('profs', l); DO.profgo(id); }, profdel: () => { const n = P().find(p => p.id === mem.prof)?.n; G.ask('Delete this profile?', `"${n}", its campaign, layouts and grades go. Its named saves stay, under Main. This cannot be undone.`, 'delete', async () => { const id = mem.prof; for (const k of Object.keys(localStorage)) if (k.startsWith(`ss.p.${id}.`)) localStorage.removeItem(k); const { putSave, delSave, dataOf } = await import('./saves.js'); for (const s of saves().slice()) if (s.prof === id) { if (/^auto/.test(s.id)) await delSave(s.id); else { const d = await dataOf(s); d.prof = ''; await putSave(s.name, d, s.id); } } mem.set('profs', P().filter(p => p.id !== id)); mem.prof = ''; mem.set('prof', ''); title(); }); } });

// ---------- the replay lens ----------
let lens = null; const LBL = { cover: 'Missing cover', ammo: 'Wrong or missing weapon', blind: 'Blind spot', force: 'Overwhelmed' }, clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
Object.assign(DO, {
  whyfail: () => { const l = moments(); sheet('Why did that fail?', l.length ? `<p>${falls.length} pieces that mattered were lost. These are the turning points.</p>${l.map((f, i) => `<div class="offer"><p><b>${clock(f.t)}</b> ${esc(tell(f))}</p>${f.miss.map(([k, t]) => `<p><i class="cls c${k === 'force' ? 1 : 2}">${LBL[k]}</i> ${esc(t)}</p>`).join('')}<div class="row">${aar.frames.length > 2 ? btn('lens', i, 'Show me that moment', 'class="go"') : btn('goto', `${f.x},${f.z}`, 'Show the place')}</div></div>`).join('')}` : '<p>Nothing that mattered has fallen. Whatever you are doing, keep doing it.</p>'); },
  lens: v => { const f = moments()[+v]; if (!f) return; DO.replay3(); let i = aar.frames.findIndex(q => q.t >= f.t - 7); if (i < 0) i = aar.frames.length - 1; Object.assign(G.replay, { t: i, rate: 1.5, last: undefined }); G.lens = 1; lens = { f, end: Math.max(i, aar.frames.findIndex(q => q.t >= f.t)) }; focusOn(f.x, f.z, 48); cam.pitch = .55; },
});
const drawLens = (x, o) => { const f = lens.f, y = height(clamp(f.x, 1 - H2, H2 - 1), clamp(f.z, 1 - H2, H2 - 1)), p = o.proj(f.x, y + 2, f.z); o.ring(f.x, f.z, 7, '#ff5b2e', { w: 3 }); if (p) { o.label(f.n, p[0], p[1] - 26, '#fff8e6', 17); o.label(LBL[f.miss[0][0]], p[0], p[1] - 46, '#ffd35a', 14); } }; { const f = (x, o) => { if (lens && G.replay) drawLens(x, o); }; f.lens = 1; extra.push(f); }
G.frames.push(() => { if (!lens) return; if (!G.replay) { lens = null; G.lens = 0; return; } if (G.replay.play && lens.end >= 0 && G.replay.t >= lens.end) { G.replay.play = 0; const b = document.querySelector('#rbar [data-a=rplay]'); if (b) b.textContent = 'Play'; toast(lens.f.miss[0][1]); lens.end = 1e9; } });

// ---------- hints ----------
let step = 0, H = null; const hints = () => sheet('Hints', `<p>${step < 3 ? 'Each hint says a little more than the last. Stop whenever you have enough.' : 'That is all of it.'}</p>${H.steps.slice(0, step).map(([n, t]) => `<div class="offer"><p><b>${n}</b></p><p>${esc(t)}</p></div>`).join('')}<div class="row">${step < 3 ? btn('hint+', '', ['Point me in a direction', 'Tell me the principle', 'Just tell me the answer'][step], 'class="go"') : H.steps[2][2].map(t => btn(!PIECE[t] ? 'unit' : 'piece', t, 'Place one')).slice(0, 1).join('')}${btn('hintnew', '', 'Look again')}</div>`);
Object.assign(DO, { hints: () => { H = hint(); step = 0; hints(); }, 'hint+': () => { step++; hints(); }, hintnew: () => DO.hints() });
const m0 = G.more; G.more = k => { let h = m0?.(k) || ''; if (k === 'menu') h += `<h3>Coming back</h3><div class="row">${btn('recap', '', 'Where was I?')}${btn('hints', '', 'Hints')}${btn('profs', '', `Profile: ${esc(P().find(p => p.id === mem.prof)?.n || 'Main')}`)}</div>`; if (k === 'views') { if (G.views9 && Object.keys(G.views9).length) h += `<div class="row">${Object.entries(G.viewN || {}).filter(([q]) => G.views9[q]).map(([q, n]) => btn('mark', q, `${q}: ${esc(n)}`)).join('')}${btn('viewname', '', 'Name these views')}</div>`; h += `<div class="row">${btn('whyfail', '', 'Why did that fail?')}</div>`; } return h; };
(G.acts ||= []).push(['Where was I?', 'Menu', () => DO.recap()], ['Hints', 'Scout', () => DO.hints()], ['Why did that fail?', 'Views', () => DO.whyfail()], ['Profiles', 'Menu', () => DO.profs()]); void [units, dir, stock, chk, sel];
