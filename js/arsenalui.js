// Drawing a cruise missile's route, and notes on the newer weapons.
import { G, hyp } from './util.js';
import { DO, btn, toast, refresh, shrink } from './ui.js';
import { height } from './world.js';
import { hooks, setTool } from './control.js';
import { extra } from './tags.js';
import { STRIKES } from './data.js';
const tip = () => { const t = G.tool, n = t.cr.length; t.name = n ? `Route: ${n} point${n > 1 ? 's' : ''}. The last one is the target` : 'Choose the first turn, or the target'; t.more = n ? btn('crgo', '', 'Launch', 'class="go"') + btn('crback', '', 'Undo point') : ''; hooks.ui('tool'); };
DO.cruise = () => { setTool({ k: 'link', name: '', cr: [] }); tip(); shrink(); }; DO.crgo = () => { const l = G.tool?.cr; if (!l?.length) return; if (G.cruise(l)) G.did?.('strike', 'cruise'); setTool(null); refresh(); }; DO.crback = () => { if (!G.tool?.cr) return; G.tool.cr.pop(); tip(); };
const link0 = hooks.link; hooks.link = h => { const t = G.tool; if (!t.cr) return link0(h); if (t.cr.length >= 8) return toast('Eight points at most. Launch it, or undo one'); t.cr.push({ x: h.x, z: h.z }); tip(); };
const more0 = G.more; G.more = k => (more0?.(k) || '') + (k === 'fires' ? `<h3>Cruise missile</h3><div class="row">${btn('cruise', '', `Draw a route${G.opts.free ? '' : ` (${STRIKES.cruise.req} req)`}`)}</div><p class="note">It hugs the ground along your route. Keep hills between it and their air defenses.</p>` : '');
extra.push((x, o) => { const l = G.tool?.cr; if (!l?.length) return; const b = G.base(0), a = [{ x: b.x, z: b.z + 50 }, ...l]; x.save(); x.strokeStyle = '#ffd35a'; x.lineWidth = 3; x.setLineDash([10, 7]); x.beginPath(); let on = 0; for (let i = 1; i < a.length; i++) { const p = a[i - 1], q = a[i], n = Math.max(1, Math.ceil(hyp(q.x - p.x, q.z - p.z) / 14)); for (let k = i > 1 ? 1 : 0; k <= n; k++) { const X = p.x + (q.x - p.x) * k / n, Z = p.z + (q.z - p.z) * k / n, c = o.proj(X, height(X, Z) + 12, Z); if (!c) { on = 0; continue; } on ? x.lineTo(c[0], c[1]) : x.moveTo(c[0], c[1]); on = 1; } } x.stroke(); x.restore(); l.forEach((p, i) => { const c = o.proj(p.x, height(p.x, p.z) + 1, p.z); if (c) o.label(i === l.length - 1 ? 'Target' : String(i + 1), c[0], c[1], '#ffd35a', 15); }); });
