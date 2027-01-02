// Battery, heat and picture-size rules. No page code here, so every rule can be tested on its own.
import { G, clamp } from './util.js';

// Name, frames a second, rules ticks a second, shadow refresh (every n frames), effects share, autosave seconds, sounds at once.
export const MODES = {
  saver: ['Battery Saver', 30, 30, 4, .45, 300, 10, '30 frames a second. Every shape and all the shading, finest up close'],
  balanced: ['Balanced', 60, 60, 2, .8, 150, 20, '60 frames a second. Full detail from further away'],
  pro: ['ProMotion', 120, 60, 2, .9, 150, 26, 'Up to 120 where the screen allows it. Adds rough, chipped surfaces'],
  ultra: ['Plugged-In Ultra', 120, 60, 1, 1, 120, 32, 'Up to 120, everything on, sharper shadows, detail furthest out. Best while charging'],
};
export const HEAT = ['Nominal', 'Fair', 'Serious', 'Critical'];
// What each class of device starts with. Units is the most that can be called in before Stress Test is needed.
export const TIERS = [
  { n: 'Older phone', units: 90, size: 1920, shadow: 512, mode: 'saver', fx: .5 },
  { n: 'Phone or standard iPad', units: 170, size: 3840, shadow: 1024, mode: 'balanced', fx: .8 },
  { n: 'iPad Pro or Air with an M chip', units: 320, size: 7680, shadow: 1536, mode: 'balanced', fx: 1 },
  { n: 'Desktop or laptop', units: 700, size: 15360, shadow: 2048, mode: 'ultra', fx: 1 },
];
export const P = G.power = { mode: 'balanced', tier: 3, hand: false, heat: 0, plug: null, level: null, stress: false, low: false, scale: 1, calm: false, lite: false, hud: false, saveData: false, simple: false, idle: false, ease: 0, ms: 0, ft: 16 };
// Speed is how long a fixed sum takes, in milliseconds: small is quick.
export function classify({ phone, pad, touch, cores = 4, mem = 0, speed = 20 }) {
  if (phone) return cores < 6 && speed > 14 || speed > 30 || mem && mem < 4 ? 0 : 1; if (pad) return cores >= 8 && speed < 16 ? 2 : speed > 34 ? 0 : 1; if (touch) return speed > 34 || mem && mem < 4 ? 0 : 1; return mem && mem < 4 || speed > 60 ? 1 : 3;
}
// The fixed sum. It is cut into slices so nobody sees a stutter.
export function slice(n = 9000) { let a = 1.1; for (let i = 0; i < n; i++) a = Math.sqrt(a * a + i % 7) - .5; return a; }
// A browser is not told how hot the device is. When a chip slows itself down the same sum takes longer, so that is what is measured.
export const heatOf = (now, best) => { const r = now / Math.max(.01, best); return r > 1.9 ? 3 : r > 1.5 ? 2 : r > 1.22 ? 1 : 0; };
export const mode = () => MODES[P.mode] || MODES.balanced;
export const fps = () => P.idle ? 12 : P.heat > 2 ? 30 : P.heat > 1 ? Math.min(60, mode()[1]) : mode()[1];
// How much is drawn, 0 to 3. It climbs with the frame rate that was picked, stops at what the device can carry, and steps down when it is
// hot or cannot keep up. Step 0 already has every shape and all the shading; the steps above it add reach, surface relief and sharper shadows.
export const STEPS = ['Good', 'High', 'Very high', 'Everything'];
export const detail = () => clamp(Math.min({ saver: 0, balanced: 1, pro: 2, ultra: 3 }[P.mode] ?? 1, [1, 2, 3, 3][P.tier]) - (P.heat > 1 ? 2 : P.heat) - (P.ease || 0), 0, 3);
export const hertz = () => P.heat > 1 || P.mode === 'saver' ? 30 : mode()[2];
export const onBattery = () => P.plug === false || P.plug === null && P.hand;
export const saveEvery = () => mode()[5] * (onBattery() ? 1.3 : 1);
export const voices = () => P.low || P.heat > 2 ? 8 : P.heat > 1 ? 12 : mode()[6];
export const effects = () => (P.lite ? .35 : 1) * mode()[4] * TIERS[P.tier].fx * [1, .85, .55, .3][P.heat] * (P.low ? .6 : 1);
export const shadowSize = () => Math.max(512, P.mode === 'ultra' && detail() > 2 ? TIERS[P.tier].shadow * 1.5 : TIERS[P.tier].shadow >> (P.heat > 1 || P.mode === 'saver' ? 1 : 0));
// On a handheld in Day Mode the sun stands still, so its shadows need drawing far less often.
export const shadowEvery = () => Math.min(12, mode()[3] * (P.heat > 1 ? 3 : P.heat ? 2 : 1) * (P.hand && G.day?.on && !G.day.dusk ? 2 : 1));
export const unitCap = () => Math.round(TIERS[P.tier].units * (P.stress && P.heat < 2 && P.plug !== false ? 2.5 : 1) * [1, 1, .8, .6][P.heat]);
// Picture scale: falls while frames are late or a barrage is landing, climbs back when there is room. Text and maps are drawn apart and stay sharp.
export function govern(s, { ft, want, load = 0, dt }) {
  const floor = P.heat > 2 ? .55 : .65, top = P.heat > 1 ? .8 : 1, late = ft > want * 1.3, push = load > .6 && ft > want * 1.08;
  s.t = (s.t || 0) + dt; if (s.t < (late ? .7 : 2.5)) return clamp(s.scale, floor, top); s.t = 0;
  // If a lower picture size did not help, something else is the limit, such as a 30-frame cap. Put it back and wait.
  if (s.probe) { const was = s.probe; s.probe = 0; if (ft > was * .94) { s.stuck = 20; s.scale = Math.min(top, s.scale + .1); return s.scale; } }
  s.stuck = Math.max(0, (s.stuck || 0) - 1); if ((late || push) && !s.stuck && s.scale > floor) { s.probe = ft; s.scale = Math.max(floor, s.scale - (late && ft > want * 1.8 ? .15 : .08)); } else if (ft < want * 1.06 && s.scale < top && !push) s.scale = Math.min(top, s.scale + .05); return s.scale = clamp(s.scale, floor, top);
}
// How heavy a fortress is to run: pieces plus units, which cost about twelve times as much.
export const CLASS = [['Phone-Safe', 1900], ['iPad Pro Only', 6500], ['Desktop-Class', Infinity]];
export const weight = (n, u = 0) => n + u * 12; export const rating = (n, u = 0) => CLASS.findIndex(c => weight(n, u) <= c[1]);
export const tooHeavy = (n, u = 0) => rating(n, u) > [0, 0, 1, 2][P.tier];
// Rough watts, from how busy the chip is, how many pixels are drawn and how often.
export const watts = () => { const base = [1.1, 1.3, 2.6, 7][P.tier], top = [3.6, 4.6, 9, 38][P.tier]; return base + (top - base) * clamp(P.ms / (1000 / Math.max(1, fps()))) * .55 + (top - base) * .45 * P.scale ** 2 * clamp(fps() / 60, .15, 1.3); };
// Too many units for this device.
G.unitCap = unitCap; G.allow = (type, n = 1) => { if (!G.units || G.title) return true; const live = G.units.reduce((a, u) => a + (!u.dead && u.kind !== 'emp' ? 1 : 0), 0); if (live + n <= unitCap()) return true; G.toast?.(`${live} units is this device's limit. ${P.stress ? 'Wait for it to cool or remove some' : 'Plug in and turn on Stress Test under Menu, Performance'}`); return false; };
// Units nobody is looking at think a little less often when power is short.
G.thinkK = u => (P.mode === 'saver' || P.heat > 1) && u.out_ && !u.tgt && u.order?.k === 'hold' ? .5 : 1;
