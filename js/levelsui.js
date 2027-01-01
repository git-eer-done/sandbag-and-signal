// The floor switch in the Views and Scout panels.
import { G } from './util.js';
import { DO, btn, refresh } from './ui.js';
import { FLOORS, showFloor } from './levels.js';

const names = n => n === 2 ? ['Tracks and platforms', 'Mezzanine', 'Ticket hall'] : ['Ground', ...Array.from({ length: n }, (_, i) => `Floor ${i + 1}`)];
const more0 = G.more; G.more = k => {
  let h = ''; if (k === 'intel' || k === 'views') { const l = FLOORS(); if (l.length) { const on = G.floorAt_ ?? l.length; h = `<h3>Station floors</h3><div class="row grow">${names(l.length).map((n, i) => btn('floor', i, n, i === on ? 'class="on"' : '')).join('')}</div><p class="note">Hides the floors above the one you pick. Order a squad to any floor and it takes the stairs.</p>`; } }
  return h + (more0?.(k) || '');
};
DO.floor = v => { showFloor(+v); refresh(); };
