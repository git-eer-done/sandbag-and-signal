// Soldiers you can tell apart at a glance: each role has its own weapon, load, outline and working pose.
import * as T from '../vendor/three.module.min.js';
import { bx, cyl, tint, uvless } from './models.js';
import { merge } from './world.js';
import { noise } from './util.js';

const C = 0x6a6d4c, V = 0x4b4f38, SK = 0xa88462, BK = 0x1f211e, PK = 0x5c5a3e, TAN = 0x8b7a50, WH = 0xe9e5d8, RD = 0xc23a2c, STEEL = 0x8b8f8a, WOOD = 0x7a5530, H = Math.PI / 2;
const ball = (x, y, z, r, c, sx = 1, sy = 1, sz = 1) => tint(new T.SphereGeometry(r, 8, 6).scale(sx, sy, sz).translate(x, y, z), c);
const bar = (x, y, z, r, l, c, ax = H, az = 0) => cyl(x, y, z, r, r, l, c, 6, ax, az);

// Weapons in the hands, muzzle toward -z. Heavy ones sit on the ground when the soldier kneels.
const ARMS = {
  rifle: () => [bx(.06, 1.1, -.36, .05, .1, .5, BK), bx(.06, 1.09, -.03, .045, .13, .2, BK), bar(.06, 1.17, -.78, .014, .36, BK), bx(.06, 1.2, -.36, .05, .07, .15, 0x0f100e), bx(.06, .93, -.34, .04, .19, .07, BK)],
  long: () => [bx(.06, 1.1, -.42, .05, .1, .75, WOOD), bar(.06, 1.17, -.92, .013, .36, BK), bx(.06, 1.0, -.3, .045, .1, .1, BK)],
  mg: () => [bx(.06, 1.06, -.38, .09, .15, .62, BK), bx(.06, 1.05, .02, .07, .17, .22, BK), bar(.06, 1.14, -.98, .024, .66, BK), bx(-.06, .86, -.36, .17, .2, .2, 0x55603c), bx(-.01, 1.05, -.34, .1, .035, .07, 0xc9a43b), bx(.06, 1.22, -.3, .04, .06, .22, BK), bx(.0, .78, -1.12, .02, .38, .02, BK, 0, 0, .22), bx(.13, .78, -1.12, .02, .38, .02, BK, 0, 0, -.22)],
  sniper: () => [bx(.06, 1.09, -.42, .06, .12, .8, 0x4c5136), bx(.06, 1.06, .03, .06, .17, .24, 0x4c5136), bar(.06, 1.17, -1.15, .015, .75, BK), bar(.06, 1.17, -1.62, .034, .34, 0x2b2d28), bar(.06, 1.29, -.4, .035, .38, 0x0f100e), bar(.06, 1.29, -.61, .05, .08, 0x0f100e), bx(.0, .84, -.95, .018, .32, .018, BK, 0, 0, .25), bx(.12, .84, -.95, .018, .32, .018, BK, 0, 0, -.25)],
  rpg: () => [cyl(.22, 1.5, -.1, .05, .05, 1.15, 0x4f5a3a, 8, H), cyl(.22, 1.5, -.78, .1, .03, .34, 0x5d6b3d, 8, -H), cyl(.22, 1.5, .5, .1, .05, .16, BK, 8, H), bx(.22, 1.32, -.18, .04, .16, .05, WOOD)],
  tube: () => [cyl(.24, 1.52, -.05, .085, .085, 1.35, 0x56603e, 9, H), cyl(.24, 1.52, .66, .12, .1, .12, BK, 9, H), cyl(.24, 1.52, -.74, .115, .115, .1, BK, 9, H), bx(.08, 1.42, -.2, .14, .22, .26, 0x2b2f2b)],
  manpad: () => [cyl(.2, 1.56, -.1, .05, .05, 1.6, 0x66704a, 8, H), cyl(.2, 1.56, -.92, .065, .065, .1, BK, 8, H), bx(.2, 1.36, -.42, .07, .2, .16, BK), bx(.2, 1.62, -.2, .03, .1, .2, BK), cyl(.2, 1.42, -.55, .035, .035, .16, 0x3b3f2c, 6, H)],
  pistol: () => [bx(.06, 1.18, -.5, .035, .06, .18, BK), bx(.06, 1.1, -.43, .03, .12, .04, BK)],
  tablet: () => [bx(0, 1.06, -.38, .36, .03, .25, BK, .5), bx(0, 1.09, -.365, .3, .012, .2, 0x8fd0e6, .5)],
  binos: () => [cyl(-.045, 1.47, -.26, .035, .03, .17, BK, 7, H), cyl(.045, 1.47, -.26, .035, .03, .17, BK, 7, H)],
  aid: () => [bx(.1, .78, -.36, .34, .22, .2, 0x6b2f27), bx(.1, .84, -.468, .05, .12, .01, WH), bx(.1, .875, -.468, .12, .05, .01, WH)],
  shell: () => [cyl(0, 1.1, -.36, .075, .075, .46, 0x8a7a3a, 8, 0, H), cyl(-.3, 1.1, -.36, .0, .075, .16, 0x4b4c36, 8, 0, H)],
  reload: () => [bx(.1, 1.16, -.34, .05, .1, .5, BK, .55), bar(.1, 1.5, -.66, .014, .36, BK, H * .65), bx(.1, .98, -.04, .045, .13, .2, BK, .55), bx(-.14, .92, -.3, .04, .19, .07, BK, .3)],
  rpgLoad: () => [cyl(.16, 1.12, -.28, .05, .05, 1.15, 0x4f5a3a, 8, H * .55), bx(.16, 1.0, -.2, .04, .16, .05, WOOD), cyl(-.14, 1.3, -.5, .1, .03, .34, 0x5d6b3d, 8, -H * .5)],
  missing: () => [],
  toss: () => [bx(.27, 1.3, .02, .11, .46, .12, C, 0, 0, -.12), bx(.3, 1.74, .02, .1, .1, .1, SK), ball(.3, 1.88, .02, .05, 0x2d3426), bx(-.05, .95, -.3, .05, .1, .5, BK, .9)],
  hammer: () => [bar(.2, 1.02, -.42, .016, .46, WOOD, H * .7), bx(.2, .87, -.66, .06, .07, .18, STEEL)],
  shovel: () => [bar(.12, .86, -.46, .016, 1.05, WOOD, H * .55), bx(.12, .42, -.85, .2, .03, .26, STEEL, -.5)],
  torch: () => [bar(.12, 1.0, -.48, .02, .44, STEEL, H * .75), bx(.12, .9, -.68, .05, .05, .08, 0xffd27a)],
  lead: () => [bar(.2, .95, -.5, .01, .7, TAN, H * .8)],
  none: () => [],
};
// What they carry on their backs and heads.
const LOAD = {
  pack: () => [bx(0, .9, .2, .32, .4, .16, PK)], ruck: () => [bx(0, .84, .24, .38, .58, .24, PK), cyl(0, 1.48, .24, .08, .08, .42, 0x6a6244, 7, 0, H)], light: () => [bx(0, 1.0, .17, .24, .24, .08, V)],
  medic: () => [bx(0, .84, .25, .4, .56, .24, 0x7b3a30), bx(0, .92, .375, .24, .3, .012, WH), bx(0, .96, .385, .07, .22, .012, RD), bx(0, 1.035, .385, .2, .07, .012, RD), bx(.325, 1.08, -.05, .02, .13, .14, WH), bx(.337, 1.12, -.05, .01, .05, .12, RD)],
  radio: () => [bx(0, .86, .23, .34, .46, .2, 0x49523a), bar(.13, 2.0, .26, .009, 1.5, BK, 0), bx(-.13, 1.34, .2, .05, .18, .06, BK), bx(-.08, 1.32, .33, .1, .06, .01, 0xc9a43b)],
  missile: () => [cyl(-.1, 1.16, .26, .085, .085, 1.2, 0x56603e, 8), cyl(.12, 1.16, .26, .085, .085, 1.2, 0x56603e, 8), cyl(-.1, 1.78, .26, .1, .1, .07, BK, 8), cyl(.12, 1.78, .26, .1, .1, .07, BK, 8)],
  belts: () => [bx(0, .9, .2, .32, .36, .16, PK), bx(.3, .55, -.02, .12, .22, .26, 0x55603c), bx(-.3, .55, -.02, .12, .22, .26, 0x55603c), bx(0, 1.05, -.16, .4, .06, .04, 0xc9a43b, 0, 0, .6)],
  tools: () => [bx(0, .88, .22, .34, .42, .18, 0x6e5a35), bar(.2, 1.14, .32, .016, .95, WOOD, 0, .15), bx(.27, 1.66, .32, .18, .22, .03, STEEL, 0, 0, .15), cyl(-.12, .84, .34, .15, .15, .07, 0x4b4c36, 10, H), cyl(-.12, .84, .41, .15, .15, .06, 0x4b4c36, 10, H)],
  mortar: () => [cyl(.08, 1.2, .26, .075, .075, 1.35, 0x3b3f36, 9, 0, .25), cyl(-.06, .85, .24, .24, .24, .05, 0x3b3f36, 10, H)],
  ghillie: () => { const o = []; for (let i = 0; i < 44; i++) { const a = i * 2.4, y = .25 + (i % 11) * .145, r = y > 1.4 ? .17 : .24; o.push(bx(Math.cos(a) * r, y, Math.sin(a) * r + .02, .05 + noise(i, 1, 1) * .07, .2, .03, [0x59642f, 0x7c7440, 0x43502a, 0x8a7c4c][i % 4], (noise(i, 3, 1) - .5) * .8, a, (noise(i, 2, 2) - .5))); } return o; },
  tank: () => [cyl(-.08, 1.1, .2, .08, .08, .55, 0xc9a43b, 9), cyl(.1, 1.1, .2, .08, .08, .55, 0xc9a43b, 9)], case: () => [bx(.3, .62, .04, .09, .28, .3, 0x6e5a35), bar(-.17, 1.75, .14, .008, .9, BK, 0)], drone: () => [bx(0, .86, .24, .44, .46, .2, 0x2f3430), bx(0, 1.36, .24, .5, .035, .05, 0x9a9d98, 0, .7), bx(0, 1.36, .24, .5, .035, .05, 0x9a9d98, 0, -.7), bar(.2, 1.7, .28, .008, .8, BK, 0)], none: () => [],
};
// role: [weapon, load, headgear, clothing color, vest color]
const R = {
  rifle: ['rifle', 'pack', 'helmet'], rifle1: ['rifle', 'light', 'goggles', 0x71704c], rifle2: ['rifle', 'ruck', 'cover', 0x626647], rpg: ['rpg', 'pack', 'helmet'], mg: ['mg', 'belts', 'helmet'], mgB: ['rifle', 'belts', 'cover'], atgm: ['tube', 'light', 'helmet'], atgmB: ['rifle', 'missile', 'helmet'], eng: ['rifle', 'tools', 'hard', 0x7a6f48, 0x6e5a35], engHammer: ['hammer', 'tools', 'hard', 0x7a6f48, 0x6e5a35], engDig: ['shovel', 'light', 'hard', 0x7a6f48, 0x6e5a35], engWeld: ['torch', 'tools', 'mask', 0x7a6f48, 0x6e5a35],
  medic: ['aid', 'medic', 'medic'], scout: ['sniper', 'ghillie', 'hood', 0x59642f, 0x59642f], spotter: ['binos', 'ghillie', 'hood', 0x59642f, 0x59642f], officer: ['rifle', 'case', 'cap'], radio: ['rifle', 'radio', 'helmet'], k9: ['lead', 'light', 'cap'], crew: ['shell', 'light', 'tanker'], mortar: ['shell', 'mortar', 'helmet'], diver: ['rifle', 'tank', 'hood', 0x22282b, 0x1b2022], drone: ['tablet', 'drone', 'visor'], aa: ['manpad', 'pack', 'helmet'], pilot: ['pistol', 'light', 'pilot', 0x77805c], civ: ['none', 'none', 'hair', 0x6a6f7a, 0x8a5a45], gi: ['long', 'pack', 'helmet', 0x7a7450, 0x6b6742], spent: ['pistol', 'light', 'helmet'],
};
export const ROLES = Object.keys(R), ROLE_ARM = Object.fromEntries(Object.entries(R).map(([k, v]) => [k, v[0]]));
// The pose each weapon takes while it is being loaded, and the roles whose vest shows what is left.
export const SWAP = { rifle: 'reload', long: 'reload', rpg: 'rpgLoad', tube: 'missing' }, KIT = new Set(['rifle', 'rifle1', 'rifle2', 'rpg', 'mgB', 'atgmB', 'eng', 'radio', 'gi', 'spent', 'officer', 'medic']);
export function kitGeo(n, g, r, kneel) {
  const o = []; for (let i = 0; i < 4; i++) { const x = (i - 1.5) * .1; o.push(i < n ? bx(x, .93, -.18, .082, .19, .11, 0x9a8a5c) : bx(x, 1.04, -.145, .082, .07, .035, 0x6e6444)); if (i < n) o.push(bx(x, 1.11, -.18, .05, .05, .06, BK), bx(x, 1.05, -.238, .05, .03, .01, 0x5c5236)); }
  for (let i = 0; i < g; i++) o.push(ball(i ? .17 : -.17, 1.24, -.16, .05, 0x2f3a22), bx(i ? .17 : -.17, 1.27, -.16, .02, .05, .03, STEEL)); for (let i = 0; i < r; i++) { const x = (i - 1) * .11; o.push(cyl(x, 1.25, .34, .03, .03, .6, 0x5d6b3d, 7), cyl(x, 1.62, .34, .02, .055, .24, 0x5d6b3d, 7)); }
  if (kneel) for (const q of o) q.translate(0, -.42, 0); return merge(o.map(uvless));
}
const HEAD = {
  helmet: v => [ball(0, 1.59, .01, .17, v, 1, .85, 1.12)], goggles: v => [ball(0, 1.59, .01, .17, v, 1, .85, 1.12), bx(0, 1.58, -.18, .22, .07, .05, 0x22262a)], cover: v => [ball(0, 1.59, .01, .185, 0x6f6c49, 1, .84, 1.1), bx(.17, 1.52, 0, .05, .13, .12, BK), bx(0, 1.68, -.14, .06, .08, .07, BK)], hard: () => [ball(0, 1.59, .01, .175, 0xc9a43b, 1, .85, 1.1), cyl(0, 1.58, -.02, .22, .22, .02, 0xc9a43b, 12)], medic: v => [ball(0, 1.59, .01, .17, v, 1, .85, 1.12), bx(0, 1.6, -.19, .1, .1, .02, WH), bx(0, 1.63, -.2, .08, .03, .02, RD), bx(0, 1.605, -.2, .03, .08, .02, RD)],
  hood: v => [ball(0, 1.56, .02, .2, v, 1, 1, 1.05)], cap: () => [cyl(0, 1.66, .01, .15, .15, .1, 0x565a3a, 10), bx(0, 1.62, -.19, .2, .02, .13, 0x3c402a)], tanker: () => [ball(0, 1.57, .01, .165, 0x2b2d28, 1, .95, 1.05), bx(0, 1.57, 0, .38, .1, .08, 0x1a1c18)], mask: () => [ball(0, 1.59, .01, .17, 0xc9a43b, 1, .85, 1.1), bx(0, 1.38, -.15, .22, .27, .05, 0x15171a), bx(0, 1.5, -.18, .15, .06, .02, 0x3a6b3f)], visor: v => [ball(0, 1.59, .01, .165, v, 1, .85, 1.1), bx(0, 1.44, -.16, .24, .13, .12, 0x15171a), bx(0, 1.48, -.225, .16, .04, .01, 0x8fd0e6)], pilot: () => [ball(0, 1.57, 0, .185, 0xd8d8d0, 1, 1, 1.1), bx(0, 1.5, -.16, .2, .1, .07, 0x2a3540)], hair: () => [ball(0, 1.56, .03, .13, 0x3a2b20, 1, .9, 1.1)],
};
export function soldierGeo(role = 'rifle', kneel = false) {
  const sw = role.at(-1), kind = '~^'.includes(sw) ? role.slice(0, -1) : role, def = R[kind] || R.rifle, arm = sw === '~' ? SWAP[def[0]] || def[0] : sw === '^' ? 'toss' : def[0]; role = kind; const [, load, head, c = C, v = V] = def, lo = [], up = [], drop = [], k = kneel ? .42 : 0, big = kneel && ['tube', 'mg', 'missing'].includes(arm), bare = role === 'rifle1' ? SK : c;
  if (kneel) lo.push(bx(-.1, 0, -.3, .14, .44, .16, c), bx(-.1, .36, -.14, .15, .16, .42, c), bx(-.1, 0, -.36, .15, .1, .29, 0x3a3226), bx(.1, .02, .22, .14, .14, .46, c), bx(.1, .05, .02, .15, .44, .17, c), bx(.1, .02, .46, .15, .22, .1, 0x3a3226));
  else lo.push(bx(-.1, 0, 0, .15, .82, .18, c), bx(.1, 0, 0, .15, .82, .18, c), bx(-.1, 0, -.05, .15, .1, .29, 0x3a3226), bx(.1, 0, -.05, .15, .1, .29, 0x3a3226), bx(-.1, .36, -.1, .13, .12, .04, 0x33362a), bx(.1, .36, -.1, .13, .12, .04, 0x33362a));
  up.push(bx(0, .8, 0, .4, .56, .26, v), bx(0, .78, 0, .42, .07, .28, 0x33362a)); if (role !== 'civ' && !KIT.has(role)) for (const x of [-.13, 0, .13]) up.push(bx(x, .95, -.17, .1, .16, .08, 0x5c5a3e));
  const high = ['rpg', 'tube', 'manpad', 'binos'].includes(arm) && !big; up.push(bx(.25, 0, 0, .11, .42, .12, c, high ? 2 : .9).translate(-.02, high ? 1.24 : 1.02, -.08), bx(-.25, 0, 0, .11, .42, .12, c, high ? 1.8 : 1.1).translate(.05, high ? 1.2 : 1.02, -.14), bx(.2, 1.06, high ? -.3 : -.32, .1, .1, .12, SK), bx(-.16, 1.06, -.4, .1, .1, .12, SK)); if (arm === 'toss') { up.splice(-2, 1); up.splice(-3, 1); } if (bare === SK && arm !== 'toss') up.push(bx(.25, 0, 0, .115, .24, .125, SK, .9).translate(-.06, 1.0, -.2));
  up.push(bx(0, 1.38, 0, .16, .2, .19, SK), ...HEAD[head](v), ...LOAD[load]());
  if (big && arm !== 'mg') { // a launcher on its tripod, empty while the next missile is fetched
    if (arm === 'tube') drop.push(cyl(.1, .88, -.62, .09, .09, 1.35, 0x56603e, 10, H), cyl(.1, .88, -1.3, .12, .12, .1, BK, 10, H), cyl(.1, .88, .08, .13, .1, .12, BK, 10, H)); drop.push(bx(-.06, .74, -.5, .16, .26, .3, 0x2b2f2b), cyl(.1, .6, -.6, .05, .07, .4, BK, 8)); for (const a of [0, 2.1, 4.2]) drop.push(bx(0, 0, 0, .05, .82, .05, BK, .75, 0, 0).rotateY(a).translate(.1 + Math.sin(a) * -.55 * 0, .0, -.6));
  } else if (big) drop.push(...ARMS.mg().map(g => g.translate(0, -.42, -.1)), bx(-.14, .1, -.42, .22, .22, .24, 0x55603c));
  else up.push(...ARMS[arm]());
  for (const g of up) g.translate(0, -k, 0); return merge([...lo, ...up, ...drop].map(uvless));
}
export function dogGeo() { const c = 0x6b4f33, d = 0x2b211a, o = [bx(0, .36, 0, .2, .24, .68, c), bx(0, .44, -.42, .15, .24, .22, c, .5), bx(0, .6, -.52, .15, .15, .2, d), bx(0, .58, -.67, .08, .08, .16, d), bx(-.05, .74, -.47, .04, .1, .04, d), bx(.05, .74, -.47, .04, .1, .04, d), bx(0, .48, .42, .05, .05, .3, d, -.6), bx(0, .42, -.02, .22, .18, .34, 0x4b4f38)]; for (const x of [-.07, .07]) for (const z of [-.25, .26]) o.push(bx(x, 0, z, .06, .38, .08, d)); return merge(o.map(uvless)); }
// The same outline pushed outward along its normals: a bright edge for hard-to-see conditions.
export function outlineGeo(g, k = .045) { const o = g.clone(), p = o.attributes.position, c = new Float32Array(p.count * 3), a = new T.Vector3(); g.computeBoundingBox(); g.boundingBox.getCenter(a); for (let i = 0; i < p.count; i++) { const x = p.getX(i) - a.x * 0, y = p.getY(i), z = p.getZ(i), l = Math.hypot(x, 0, z) || 1; p.setXYZ(i, x + x / l * k, y + (y > a.y ? k : -k * .3), z + z / l * k); } c.fill(1); o.setAttribute('color', new T.BufferAttribute(c, 3)); return o; }

// Which figure a soldier is drawn as. The first fit member of a team crews its main weapon.
const SPENT = (u, a) => !(u.ammo?.[a] > 0);
export function roleOf(u, m, i, first) {
  const t = u.type; if (u.t.fig) return first ? SPENT(u, u.w[0]?.d.ammo) ? 'rifle1' : u.t.fig : i === 1 && u.t.fig === 'atgm' && u.ammo.atgm > 1 ? 'atgmB' : i % 2 ? 'rifle2' : 'rifle'; if (u.kind === 'emp') return u.w?.[0]?.k === 'mortar' ? 'mortar' : 'crew'; if (u.t.civ) return 'civ'; if (u.t.k9 && u.members) return i === 1 ? 'dog' : 'k9'; if (t === 'pilot') return 'pilot'; if (t === 'diver') return 'diver'; if (t === 'medic') return 'medic'; if (t === 'dteam') return i === 2 ? 'rifle' : 'drone';
  if (t === 'mg' || t === 'mg44') return first ? SPENT(u, 'a762') ? 'spent' : 'mg' : 'mgB'; if (t === 'atgm') return first ? SPENT(u, 'atgm') ? 'rifle1' : 'atgm' : u.ammo.atgm > i - 1 ? 'atgmB' : 'rifle'; if (t === 'manpad') return first ? SPENT(u, 'sam') ? 'rifle1' : 'aa' : u.ammo.sam > 1 ? 'aa' : 'rifle';
  if (t === 'scout') return first ? SPENT(u, 'a762') ? 'spent' : 'scout' : 'spotter'; if (t === 'officer') return i === 1 ? 'radio' : i ? 'rifle1' : 'officer'; if (t === 'eng') { if (!u.job) return 'eng'; return ['engHammer', 'engDig', 'engWeld'][(i + (u.job.mat === 'steel' ? 2 : 0)) % 3]; } if (t === 'gi44') return 'gi';
  if (SPENT(u, 'a556') && u.t.ammo?.a556) return 'spent'; if (i === 1 && u.ammo.rpg > 0) return 'rpg'; if (i === 3 && u.members.length > 5) return 'radio'; return ['rifle', 'rifle1', 'rifle2'][i % 3];
}
