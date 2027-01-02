// Your own layouts and vehicles: rename, place, or delete them one at a time.
import { G } from './util.js';
import { UNIT } from './data.js';
import { DO, btn, sheet, esc, mem, toast, refresh } from './ui.js';
import { renamePrint, MOST } from './sessions.js';
let sure = ''; const $ = i => document.getElementById(i), prints = () => mem.get('prints') || [], designs = () => mem.get('designs') || [];
const lays = () => { const l = prints(); sheet('My layouts', `${l.length ? l.map((p, i) => `<div class="save"><div><input type="text" id="ly${i}" maxlength="40" value="${esc(p.n)}" aria-label="Name of this layout"><small>${p.c} pieces${p.at > 1 ? `, ${new Date(p.at).toLocaleDateString([], { month: 'short', day: 'numeric' })}` : ''}</small></div><div class="row">${btn('print', i, 'Place', 'class="go"')}${btn('layname', i, 'Rename')}${btn('laydel', i, sure === 'l' + p.n ? 'Tap again to delete' : 'Delete')}</div></div>`).join('') : '<p class="note">No layouts yet. Build something, then press Save my base.</p>'}<p class="note">Room for ${MOST} layouts. Deleting one does not touch what you have built.</p>`); };
const cars = () => { const l = designs(); sheet('My vehicles', `${l.length ? l.map(d => `<div class="save"><div><b>${esc(d.name)}</b><small>${esc(UNIT[d.hull]?.name || '')}</small></div><div class="row">${btn('cardel', d.id, sure === 'd' + d.id ? 'Tap again to delete' : 'Delete')}</div></div>`).join('') : '<p class="note">No vehicles yet.</p>'}<p class="note">Vehicles already on the field stay.</p>`); };
Object.assign(DO, {
  mylay: () => { sure = ''; lays(); }, layname: v => { const was = prints()[+v]?.n, l = renamePrint(prints(), +v, $('ly' + v).value); mem.set('prints', l); if (G.printName === was) G.printName = l[+v].n; sure = ''; lays(); toast(`Named "${l[+v].n}"`); refresh(); },
  laydel: v => { const l = prints(), p = l[+v]; if (!p) return; if (sure !== 'l' + p.n) { sure = 'l' + p.n; return lays(); } l.splice(+v, 1); mem.set('prints', l); if (G.printName === p.n) G.printName = null; sure = ''; lays(); toast(`"${p.n}" deleted`); refresh(); },
  mycars: () => { sure = ''; cars(); }, cardel: v => { if (sure !== 'd' + v) { sure = 'd' + v; return cars(); } mem.set('designs', designs().filter(d => d.id !== v)); if (UNIT[v]) UNIT[v].cat = 'None'; sure = ''; cars(); refresh(); },
});
