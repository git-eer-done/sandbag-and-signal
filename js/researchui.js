// The Lab panel: what the laboratory is working on, what it has found out so far, and what is ready to use.
import { G } from './util.js';
import { PIECE, UNIT, STRIKES } from './data.js';
import { pieces } from './build.js';
import { stock } from './game.js';
import { PROJECTS, FIELDS, STEPS, L, begin, stop, finish, part_, stepOf, left, rate } from './research.js';
import { DO, PANELS, GROUP, btn, toast, refresh, show, sheet, esc } from './ui.js';

GROUP.lab = 'rnd'; const DEF = { unit: UNIT, piece: PIECE, strike: STRIKES }, VERB = { unit: 'Call one in', piece: 'Place one', strike: 'Aim it' };
const time = s => s >= 60 ? `${Math.floor(s / 60)} min ${s % 60} s` : `${s} s`, bar = id => `<div class="bar"><i style="width:${Math.round(part_(id) * 100)}%"></i></div>`;
const state = id => L.done[id] ? 'Ready' : L.on === id ? L.n ? STEPS[stepOf(id)] : 'Waiting for power' : L.wait.includes(id) ? 'Next in line' : L.got[id] > .1 ? 'Paused' : G.opts.free ? 'Not started' : `${PROJECTS[id].req} requisition`;
// Each step's finding stays hidden until the laboratory gets there.
const notes = id => STEPS.map((t, i) => { const on = L.done[id] || (L.on === id || L.got[id] > .1) && i <= stepOf(id), busy = on && !L.done[id] && i === stepOf(id); return `<div class="officer"><b>${t}</b><span>${on ? PROJECTS[id].s[i] : 'Not reached yet'}</span>${busy ? '<small> <span>In progress</span></small>' : ''}</div>`; }).join('');
const acts = id => { const p = PROJECTS[id], k = p.give[0]; return L.done[id] ? k === 'up' ? '<p class="note">In use by all your forces.</p>' : btn(k, p.give[1], VERB[k], 'class="go"') : L.on === id || L.wait.includes(id) ? btn('rstop', id, 'Pause') + (G.opts.free ? btn('rend', id, 'Finish now', 'class="go"') : '') : btn('rgo', id, L.on ? 'Put it next in line' : 'Start this project', 'class="go"'); };
const now = () => {
  if (G.net) return '<p class="note">The laboratory rests while you play together.</p>'; const all = [...pieces.values()].filter(p => p.def.role === 'rnd' && p.side === 0), up = all.filter(p => p.built >= 1);
  if (!all.length) return `<p>Build a research laboratory and it will develop new machines, weapons and equipment. Whatever it finishes can be used at once.</p><div class="row">${btn('piece', 'rdLab', 'Place a laboratory', 'class="go"')}</div>`;
  if (!up.length) return '<p class="note">The laboratory is still being built.</p>'; const head = !L.n ? '<p class="note">The laboratory has no power. Add a generator or repair it.</p>' : `<p class="note"><span>Laboratories at work</span>: <b>${L.n}</b>. <span>${L.n < 3 ? 'Another one speeds the work up.' : 'This is as fast as it gets.'}</span></p>`, id = L.on;
  return head + (id ? `<h3>${PROJECTS[id].n}</h3>${bar(id)}<p><b>${STEPS[stepOf(id)]}</b>: <span>${PROJECTS[id].s[stepOf(id)]}</span></p><p class="note"><span>Time left</span>: ${rate() ? time(left(id)) : '–'}</p><div class="row">${acts(id)}${btn('rdo', id, 'Lab notes')}</div>` : Object.keys(L.done).length === Object.keys(PROJECTS).length ? '<p>Every project is finished.</p>' : '<p>No project is running. Choose one below.</p>');
};
PANELS.rnd = ['Lab', () => `${now()}${FIELDS.map((f, i) => `<h3>${f}</h3><div class="items">${Object.values(PROJECTS).filter(p => p.f === i).map(p => `<button data-a="rdo" data-v="${p.id}" class="${L.on === p.id ? 'on' : ''} ${!L.done[p.id] && !L.on && !G.opts.free && !L.got[p.id] && stock().req < p.req ? 'poor' : ''}">${p.n}<small>${state(p.id)}</small></button>`).join('')}</div>`).join('')}`];
const tabs = G.tabs; G.tabs = k => k === 'rnd' || k === 'lab' ? G.opts.free ? `<div class="row grow tabs">${btn('go', 'rnd', 'Research', k === 'rnd' ? 'class="on"' : '')}${btn('go', 'lab', 'World rules', k === 'lab' ? 'class="on"' : '')}</div>` : '' : tabs?.(k) || '';
const redo = id => { refresh(); if (id && document.getElementById('rdnote')) notesOf(id); };
function notesOf(id) { const p = PROJECTS[id]; if (!p) return; sheet(esc(p.n), `<div id="rdnote" data-v="${id}"><p>${p.e}</p>${bar(id)}<p class="note"><span>${state(id)}</span>${L.done[id] ? '' : `. <span>Time needed</span>: ${time(left(id))}`}</p>${notes(id)}<h3>Based on real research</h3><p>${p.b}</p><div class="row">${acts(id)}${btn('panel', 'rnd', 'Open the Lab')}</div></div>`); }
Object.assign(DO, { rdo: notesOf, rgo: v => { if (begin(v) && L.on !== v) toast('Put in line behind the running project'); redo(v); }, rstop: v => { stop(v); redo(v); }, rend: v => { if (!G.opts.free) return; finish(v); redo(v); } });
// Something not developed yet opens its project instead, and choosing a finished one closes the notes.
for (const k in DEF) { const was = DO[k]; DO[k] = v => { const d = DEF[k][v]; if (G.locked(d)) return notesOf(d.lab); if (document.getElementById('rdnote')) sheet(); was(v); }; }
{ const was = DO.panel; DO.panel = v => { if (document.getElementById('rdnote')) { sheet(); if (v === 'rnd' && PANELS.rnd && document.getElementById('panelT')?.textContent === 'Lab' && !document.getElementById('panel').hidden) return refresh(); } was(v); }; }
const more0 = G.pieceMore; G.pieceMore = p => (p.def.role === 'rnd' && p.side === 0 && p.built >= 1 ? btn('panel', 'rnd', 'Open the Lab', 'class="go"') : '') + (more0?.(p) || '');
const note0 = G.pieceNote; G.pieceNote = p => p.def.role === 'rnd' && p.side === 0 && p.built >= 1 ? L.on ? `<span>Working on</span> <b>${PROJECTS[L.on].n}</b>, ${Math.round(part_(L.on) * 100)}%. ` : '<span>No project is running</span>. ' : note0?.(p) || '';
G.researched = p => { toast(`Research finished: ${p.n}`); refresh(); };
let t = 0; G.frames.push((sdt, rdt) => { if ((t += rdt) < 1) return; t = 0; if (!sdt || !L.on) return; if (!document.getElementById('panel').hidden && document.getElementById('panelB').querySelector('[data-a="rdo"]')) refresh(); const n = document.getElementById('rdnote'); if (n && L.on === n.dataset.v) notesOf(n.dataset.v); }); void show;
