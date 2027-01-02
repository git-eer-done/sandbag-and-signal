// The button on a squad's card, and the list of what it may ask for.
import { G, hyp } from './util.js';
import { units } from './units.js';
import { CALLS, LEVEL, MAX, level, why, call, caller, pool, threat, slow } from './backup.js';
import { DO, btn, sheet, toast, card, chk } from './ui.js';

const of = v => units.find(u => u.id === +v && !u.dead), mine = u => caller(u) && !u.side;
G.unitNote = u => mine(u) ? `<span>${LEVEL[level(u)]}</span>. ` : '';
const more0 = G.unitMore; G.unitMore = u => (mine(u) ? btn('bkup', u.id, 'Call for backup') : '') + (more0?.(u) || '');
function list(u) {
  const t = threat(u), guest = !!G.netCmd && !!G.net?.guest, lv = level(u), n = pool(0).n;
  return `<p><b>${LEVEL[lv]}</b>. ${guest ? '' : G.opts.free ? '<span>Support is unlimited in the sandbox</span>. ' : `<span>Support ready</span>: <b>${n}</b> / ${MAX}. `}${t ? `<span>Enemy</span>: <b>${Math.round(hyp(t.x - u.x, t.z - u.z))} m</b>.` : '<span>No enemy in sight</span>.'}</p>${!guest && slow(0) > 1 ? '<p class="note">The radio is jammed or the command post is down, so help takes longer.</p>' : ''}<div class="items one">${Object.entries(CALLS).map(([k, c]) => { const w = guest ? lv < c.lvl ? 'Needs ' + LEVEL[c.lvl].toLowerCase() : '' : why(u, k, t); return `<button data-a="bkgo" data-v="${u.id},${k}" ${w ? 'disabled' : ''}>${c.n}<small>${w || c.t}</small></button>`; }).join('')}</div><p class="note">Squads gain experience by fighting and surviving. Better squads may ask for more, and get it sooner. Help that is already on the map costs nothing.</p>${guest ? '' : chk('backup', 'Squads in trouble call by themselves', G.sop.backup, 'sop')}`;
}
Object.assign(DO, {
  bkup: v => { const u = of(v); if (u) sheet('Call for backup', list(u)); },
  bkgo: v => { const [id, k] = v.split(','), u = of(id); sheet(); if (!u) return toast('That squad is gone'); if (G.netCmd?.('a', 'bk_' + k, u.id)) return; const w = why(u, k); if (w) toast(w); else if (call(u, k)) { toast('Call sent'); card(); } },
});
