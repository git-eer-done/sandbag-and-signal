// The card of a selected sentry: how far it fires, which way it watches, and how full its battery is.
import { G } from './util.js';
import { pieces } from './build.js';
import { DIST, WAY, setSentry } from './sentry.js';
import { DO, btn, card, toast } from './ui.js';

const own = p => p.def.sentry && (p.side === 0 || G.opts.free);
const more0 = G.pieceMore; G.pieceMore = p => (own(p) && p.built >= 1 ? (p.def.wpn && p.unit ? btn('sgd', p.id, 'Opens fire: ' + DIST[p.gd || 0][1]) : '') + btn('sga', p.id, 'Watches: ' + WAY[p.ga || 0][0]) : '') + (more0?.(p) || '');
G.pieceNote = p => p.def.sentry && p.built >= 1 ? `<span>${p.mend ? 'Refitting the gun' : p.broke ? 'Gun knocked out. Engineers nearby can mend it' : p.on === false ? 'Switched off' : p.unit?.tgt && !p.unit.doze ? 'Tracking a target' : p.wake || p.eye ? 'Awake' : 'Dozing'}</span>. <span>Battery</span> <b>${Math.round((p.bat ?? 1) * 100)}%</b>. ` : '';
const turn = k => v => { const p = pieces.get(+v); if (!p) return; if (p.hid && G.netCmd?.('c', p.hid, k)) void 0; setSentry(p, k); toast(k === 'gd' ? 'Opens fire at ' + DIST[p.gd][1] : 'Watches ' + WAY[p.ga][0]); card(); };
Object.assign(DO, { sgd: turn('gd'), sga: turn('ga') });
