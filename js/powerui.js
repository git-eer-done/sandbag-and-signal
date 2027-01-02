// The Performance and battery screen, the live readout, recovery points, and what the game does when it is paused or in the background.
import { G, clamp } from './util.js';
import { relook } from './looks.js';
import { detail, STEPS, P, MODES, HEAT, TIERS, classify, slice, heatOf, fps, voices, effects, shadowSize, unitCap, watts, rating, CLASS, tooHeavy, saveEvery, onBattery } from './power.js';
import { DO, btn, chk, sel, sheet, esc, mem, toast, autosave, keepPoint, latest, title, refresh } from './ui.js';
import { ios, iphone, touch, cam, film } from './control.js';
import { saves, delSave } from './saves.js';
import { Sound } from './fx.js';
import { L, groundBytes } from './world.js';
import { bake } from './bake.js';
import { pieces, quadCount, pieceBytes, B } from './build.js';
import { units } from './units.js';

const $ = i => document.getElementById(i), ipad = ios && !iphone, KEEP = ['mode', 'plug', 'stress', 'calm', 'lite', 'hud', 'saveData', 'simple'], noMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const keep = () => mem.set('power', Object.fromEntries(KEEP.map(k => [k, P[k]])));
// ---------- what kind of device is this? ----------
{ let best = 1e9; for (let i = 0; i < 3; i++) { const t = performance.now(); slice(300000); best = Math.min(best, performance.now() - t); } P.hand = ios || touch; P.tier = classify({ phone: iphone, pad: ipad, touch, cores: navigator.hardwareConcurrency || 4, mem: navigator.deviceMemory || 0, speed: best }); const s = mem.get('power'); P.mode = TIERS[P.tier].mode; P.calm = noMotion; if (s) for (const k of KEEP) if (s[k] !== undefined) P[k] = s[k]; if (!MODES[P.mode]) P.mode = 'balanced'; }
export function apply() {
  const d = detail(); if (d !== G.detail) { const a = G.detail ?? 1; G.detail = d; if (a > 1 !== d > 1) relook(); }
  G.fxK = effects(); G.calm = P.calm; G.simple = P.simple; G.voiceCap = voices(); G.buzzGap = P.low || P.heat > 1 || P.mode === 'saver' ? 260 : 40; G.tvEvery = P.heat > 1 || P.mode === 'saver' ? 5 : P.tier < 2 ? 3 : 2; document.body.classList.toggle('calm', P.calm);
  const n = shadowSize(), s = L.sun?.shadow; if (s && s.mapSize.x !== n) { s.mapSize.set(n, n); s.map?.dispose(); s.map = null; }
}
// Browsers that say so are asked about the charger. Safari does not, so there is a switch.
navigator.getBattery?.().then(b => { const f = () => { P.plug = b.charging; P.level = b.level; P.auto = 1; apply(); }; b.addEventListener('chargingchange', f); b.addEventListener('levelchange', f); f(); }).catch(() => { });
// The iPhone and iPad app passes on the device's own readings.
G.onNative = s => { P.told = Math.max(0, Math.min(3, s.heat | 0)); P.real = 1; if (s.known) { P.plug = !!s.plug; P.level = s.level >= 0 ? s.level : null; P.auto = 1; } P.low = !!s.low; if (P.told !== P.heat) warm(P.told); apply(); }; if (G.native?.state) setTimeout(() => G.onNative(G.native.state), 0);
try { if (!G.native && 'PressureObserver' in window) new PressureObserver(l => { const k = HEAT.findIndex(h => h.toLowerCase() === l.at(-1).state); if (k >= 0) P.told = k; }).observe('cpu', { sampleInterval: 4000 })?.catch?.(() => { }); } catch { }

// ---------- every frame ----------
let poke = 0, lastF = 0, run = 0, sum = 0, n = 0, best = 0, rest = 8, cold = 0, hT = 0, slept = false, lowT = 0, tipped = 0, lag = 0;
for (const k of ['pointerdown', 'pointermove', 'wheel', 'keydown', 'touchstart']) addEventListener(k, () => { poke = performance.now(); if (P.idle) { P.idle = false; lastF = 0; } if (slept) { slept = false; Sound.sleep(0); } }, { passive: true, capture: true });
// Is it time to draw? Paused with nobody touching anything, a few frames a second are enough.
export function due(now) {
  const still = G.speed === 0 || G.over && !$('sheet').hidden; P.idle = still && !G.title && !G.replay && !G.orbit && !(film.t >= 0) && !G.possess && Math.abs(cam.spin) + Math.abs(cam.tip) < .01 && now - poke > 1500; if (P.idle && !slept && now - poke > 6000) { slept = true; Sound.sleep(1); } if (!still && slept) { slept = false; Sound.sleep(0); }
  const f = G.title && P.hand ? Math.min(30, fps()) : fps(), gap = 1000 / f; if (f >= 120) { lastF = now; return true; } if (now - lastF < gap - 3) return false; lastF = now - lastF > gap * 2 ? now : now - (now - lastF) % gap; return true;
}
export function beat(ms, rdt, ft) {
  P.ms += (ms - P.ms) * .06;
  // Every 20 seconds the fixed sum is run in small slices over a second or two. Only on handhelds.
  if (P.hand && !P.idle && (rest -= rdt) < 0) { const t = performance.now(); slice(); sum += performance.now() - t; if (++n >= 90) { const v = sum / n; n = sum = 0; rest = 20; if (v > .005) { best = best ? Math.min(best, v) : v; cold++; const h = cold > 2 ? heatOf(v, best) : 0; P.was = P.was === undefined ? h : P.was; const two = Math.min(h, P.was); P.was = h; if (two !== P.heat && P.told === undefined) warm(two); } } }
  if (P.told !== undefined && P.told !== P.heat) warm(P.told);
  // iPhone and iPad halve the frame rate in Low Power Mode, which is how it can be noticed.
  if (!P.real && P.hand && fps() >= 60 && !P.idle && ft > 31 && ft < 36 && ms < 14) { if ((lowT += rdt) > 9 && !P.low) { P.low = true; apply(); } } else if (!P.real && ft < 24) { lowT = 0; if (P.low) { P.low = false; apply(); } }
  // The picture has been as small as it may get for a while and frames are still late: draw less detail instead, until another mode is picked.
  if (!P.idle && !G.title && P.scale < .67 && ft > 1000 / Math.min(60, fps()) * 1.3 && detail() > 0) { if ((lag += rdt) > 8) { lag = 0; P.ease++; apply(); } } else lag = Math.max(0, lag - rdt * 2);
  if ((hT -= rdt) < 0) { hT = .5; hud(); tick(); }
}
function warm(h) { const up = h > P.heat; P.heat = h; apply(); if (up && h > 1 && !G.title) { G.helperSay?.(h > 2 ? 'This device is very warm. I have cut shadows, effects and frame rate until it cools.' : 'This device is warming up, so I am easing off shadows and effects.', 'heat'); } }

// ---------- live readout ----------
function hud() {
  let e = $('perf'); if (!P.hud || G.title) { if (e) e.hidden = true; return; } if (!e) { e = document.createElement('div'); e.id = 'perf'; e.className = 'hud'; document.body.append(e); } e.hidden = false; const i = G.R?.info, [q, h] = quadCount(), live = units.reduce((a, u) => a + (u.dead ? 0 : 1), 0), W = watts();
  e.innerHTML = `<b>${P.idle ? 'Resting' : Math.round(1000 / P.ft) + ' fps'}</b><span>${P.ms.toFixed(1)} ms work</span><span>Heat: ${HEAT[P.heat].toLowerCase()}${P.told === undefined ? ', estimated' : ''}</span><span>Picture ${Math.round(P.scale * 100)}%</span><span>${live} units, ${pieces.size} pieces</span><span>${i ? `${i.render.calls} draws, ${(i.render.triangles / 1e6).toFixed(2)}M triangles` : ''}</span><span>${q - h} of ${q} areas drawn</span><span>About ${W.toFixed(1)} W</span>`;
}

// ---------- recovery points and reminders ----------
let lastSnap = 0, began = Date.now(), eyes = 0; const live = () => !G.title && G.mode && !G.net?.guest && !G.rehearsal && !G.over && !G.viewOnly && !G.trying;
export const shots = () => saves().filter(s => String(s.id).startsWith('snap')).sort((a, b) => b.at - a.at);
function tick() {
  const now = Date.now(); if (!live()) { lastSnap = now; if (G.title) began = now; return; }
  if (!G.iron && now - lastSnap > (onBattery() ? 7 : 4) * 60000) { lastSnap = now; try { keepPoint().catch(() => { }); } catch { } }
  if (!(now % 10000 > 600)) mem.set('live', { at: now });
  if (mem.get('remind') === false) return; const mins = (now - began) / 60000; if (G.speed && mins > 50 * (eyes + 1)) { eyes++; G.helperSay?.(`You have been at it for ${Math.round(mins)} minutes. Look at something far away for twenty seconds. The war will wait.`, 'eyes'); }
  if (P.hand && P.heat > 1 && !tipped && P.plug !== true) { tipped = 1; setTimeout(() => G.helperSay?.('Warm and on battery: Battery Saver in the Menu will make this session last much longer.', 'heat'), 40000); } if (P.level !== null && P.level < .15 && P.plug === false && tipped < 2) { tipped = 2; autosave(); G.helperSay?.('Battery is under 15%. I have saved the game. This would be a good moment to plug in.', 'heat'); }
}
export const closed = () => mem.set('live', null); addEventListener('pagehide', closed); document.addEventListener('visibilitychange', () => { if (document.hidden) closed(); });
const crashed = mem.get('live');
G.crashNote = () => { const s = [latest(), shots()[0]].filter(Boolean).sort((a, b) => b.at - a.at)[0]; if (!crashed || Date.now() - crashed.at > 6 * 36e5 || !s || G.crashSeen) return ''; return `<div class="offer"><p>The game closed without warning last time. The last save is from ${Math.max(1, Math.round((Date.now() - s.at) / 60000))} minutes ago.</p><div class="row">${btn('restore', s.id, 'Bring it back', 'class="go"')}${btn('norestore', '', 'No, thanks')}</div></div>`; };

// ---------- the screen ----------
const MEMB = [90, 180, 420, 1600], held = () => { const g = groundBytes() + pieceBytes() + 34e6, s = shadowSize() ** 2 * 4; return (g + s) / 1e6; };
const opt = (k, t, note) => `${chk(k, t, P[k], 'pw')}${note ? `<p class="note">${note}</p>` : ''}`;
const html = () => `<div class="items one">${Object.entries(MODES).map(([k, m]) => `<button data-a="pmode2" data-v="${k}" class="${P.mode === k ? 'on' : ''}">${m[0]}${TIERS[P.tier].mode === k ? ', suggested for this device' : ''}<small>${m[7]}</small></button>`).join('')}</div>
<h3>Right now</h3><table><tr><th>Device class</th><td>${TIERS[P.tier].n}</td></tr><tr><th>Heat</th><td>${HEAT[P.heat]}${P.real ? ', read from the device' : P.told === undefined ? '. Estimated from how far the chip has slowed itself; browsers do not share the real reading' : ''}</td></tr><tr><th>Picture size</th><td>${Math.round(P.scale * 100)}%. Text and maps stay sharp</td></tr><tr><th>Graphics detail</th><td>${STEPS[detail()]}${P.ease ? '. Lowered because frames were late' : ''}</td></tr><tr><th>Units you can call in</th><td>${unitCap()}</td></tr><tr><th>Game memory</th><td>About ${Math.round(held())} of ${MEMB[P.tier]} MB planned for this device. The ground that is drawn, trees and forts follow the camera</td></tr><tr><th>Shade</th><td>${bake.on ? `Worked out ahead in ${Math.round(bake.ms)} ms by the ${bake.by}` : 'Live, every few frames'}</td></tr><tr><th>Automatic save</th><td>Every ${Math.round(saveEvery() / 60 * 10) / 10} min</td></tr>${P.low ? '<tr><th>Low Power Mode</th><td>Seems to be on, so sounds, vibration and effects are reduced</td></tr>' : ''}</table>
<h3>Power</h3>${P.auto ? `<p class="note">${P.plug ? 'Charging' : 'On battery'}${P.level !== null ? `, ${Math.round(P.level * 100)}%` : ''}.</p>` : chk('plug', 'This device is plugged in', P.plug === true, 'pw')}${opt('stress', 'Stress Test: allow many more units', `Works while plugged in and cool. Raises the limit to ${Math.round(TIERS[P.tier].units * 2.5)}.`)}${opt('saveData', 'Data saver: play from the stored copy', 'The whole game is about 3 MB. Languages and ready-made maps are under Downloads. With this on it is never downloaded again until you press the button below.')}${P.saveData ? `<div class="row">${btn('getnew', '', 'Check for a new version now')}</div>` : ''}
<h3>Lighter work</h3>${opt('simple', 'Simple collapse: walls break in chunks', 'Skips load and bending sums. Blueprints stay the same.')}${sel('bakew', 'Shade worked out ahead in Day Mode', [['auto', 'When it saves power'], ['on', 'Always'], ['off', 'Never']], bake.want === null ? 'auto' : bake.want ? 'on' : 'off')}${opt('lite', 'Fewer effects: thinner smoke, less debris')}${opt('calm', 'Less motion: no screen shake, softer flashes')}${opt('hud', 'Show live performance figures')}${chk('remind', 'Remind me to rest my eyes and watch the battery', mem.get('remind') !== false, 'pw')}<div class="row">${btn('pwdef', '', 'Back to the suggested settings')}</div>`;
const again = () => { const b = $('sheet').querySelector('.b'), y = b?.scrollTop || 0; sheet('Performance and battery', html()); $('sheet').querySelector('.b').scrollTop = y; };
const tellSW = m => navigator.serviceWorker?.controller?.postMessage(m);
Object.assign(DO, {
  perf: () => sheet('Performance and battery', html()), pmode2: v => { P.mode = v; P.ease = 0; keep(); apply(); again(); toast(`${MODES[v][0]}: ${MODES[v][7]}`); }, pwdef: () => { Object.assign(P, { ease: 0, mode: TIERS[P.tier].mode, stress: false, calm: noMotion, lite: false, hud: false, simple: false }); keep(); apply(); again(); },
  pw: (k, e) => { if (k === 'remind') { mem.set('remind', e.checked); return; } P[k] = e.checked; if (k === 'plug') P.plug = e.checked; if (k === 'simple') B.dirty = true; if (k === 'saveData') tellSW({ hold: e.checked }); keep(); apply(); again(); },
  getnew: () => { if (!navigator.onLine) return toast('You are offline. Try again with a connection'); tellSW({ fresh: 1 }); toast('Fetching. Reopen the game in a minute to use it'); },
  restore: v => { G.crashSeen = 1; DO.saveload(v); }, norestore: () => { G.crashSeen = 1; title(); },
});
// A plain word about size before something heavy is opened.
export const badge = (n, u) => { const r = rating(n, u); return `<i class="cls c${r}">${CLASS[r][0]}</i>`; }; G.sizeBadge = badge;
G.heavyOk = (n, u, go) => { if (!tooHeavy(n, u)) return go(); G.heavyGo = go; sheet('This is a big one', `<p>${badge(n, u)} It has <b>${n.toLocaleString('en-US')} pieces</b>${u ? ` and <b>${u} units</b>` : ''}. This device is rated as: ${TIERS[P.tier].n.toLowerCase()}. It may run slowly, get warm or be closed by the system.</p><p class="note">Simple collapse and Battery Saver will be turned on if you open it. You can change that afterwards.</p><div class="row">${btn('heavygo', '', 'Open it anyway', 'class="go"')}${btn('unsheet', '', 'Not now')}</div>`); };
DO.heavygo = () => { P.simple = true; P.mode = 'saver'; keep(); apply(); sheet(); G.heavyGo?.(); };
const m0 = G.more; G.more = k => (m0?.(k) || '') + (k === 'menu' ? `<h3>Performance</h3><div class="row">${btn('perf', '', `${MODES[P.mode][0]}${P.heat ? ', ' + HEAT[P.heat].toLowerCase() + ' heat' : ''}`, 'class="go"')}</div>` : '');
setTimeout(apply, 0); void [esc, clamp, refresh, delSave];

{ const b = mem.get('bake'); bake.want = b === 'on' ? true : b === 'off' ? false : null; document.addEventListener('change', e => { if (e.target.id !== 'bakew') return; const v = e.target.value; mem.set('bake', v); bake.want = v === 'on' ? true : v === 'off' ? false : null; }); }
