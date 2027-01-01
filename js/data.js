// All tunable game data. Lengths are meters, masses kilograms, penetration millimeters of steel (RHA).

// dens kg/m3 · rha mm of steel per meter of material · str kPa of blast resisted per meter · crush kPa bearing
// span: how far (m) it can cantilever or bridge sideways before it falls · rico: ricochet tendency · spall: spall made
export const MAT = {
  concrete: { name: 'Concrete', dens: 2400, rha: 130, str: 15000, crush: 25000, span: 5, rico: .35, spall: 1, tint: 0xb9b5aa, cost: 'concrete' },
  brick:    { name: 'Brick', dens: 1900, rha: 80, str: 6000, crush: 9000, span: 2.2, rico: .2, spall: .7, tint: 0xa8614a, cost: 'concrete' },
  steel:    { name: 'Steel', dens: 7850, rha: 1000, str: 130000, crush: 160000, span: 13, rico: .8, spall: .8, tint: 0x7d8488, cost: 'steel' },
  composite:{ name: 'Composite armor', dens: 4500, rha: 1500, str: 190000, crush: 150000, span: 13, rico: .7, spall: .15, tint: 0x5d6660, cost: 'steel' },
  timber:   { name: 'Timber', dens: 600, rha: 22, str: 2600, crush: 4500, span: 4.6, rico: .03, spall: .3, tint: 0x8c6a45, cost: 'timber', burns: 1 },
  sandbag:  { name: 'Sandbags', dens: 1600, rha: 38, str: 8500, crush: 600, span: 1.2, rico: .02, spall: 0, tint: 0xb79f73, cost: 'earth' },
  earth:    { name: 'Earth fill', dens: 1700, rha: 32, str: 8000, crush: 700, span: 1.2, rico: .04, spall: 0, tint: 0x9a8560, cost: 'earth' },
  mesh:     { name: 'Wire and mesh', dens: 300, rha: 3, str: 900, crush: 2500, span: 9, rico: 0, spall: 0, tint: 0x8d9288, cost: 'steel' },
  fabric:   { name: 'Fabric', dens: 60, rha: 1, str: 500, crush: 400, span: 9, rico: 0, spall: 0, tint: 0x6d7350, cost: 'timber', burns: 1 },
};

// Weapons. v m/s · pen mm RHA · he kg TNT · rof rounds/s · spread mrad · k drag
export const WPN = {
  rifle:   { name: '5.56 rifle', ammo: 'a556', v: 900, pen: 7, rof: 1.6, spread: 3.2, range: 260, k: .0009, supp: .035, dmg: 1, snd: 'rifle' },
  marksman:{ name: '7.62 marksman rifle', ammo: 'a762', v: 850, pen: 12, rof: .45, spread: .7, range: 480, k: .0006, supp: .09, dmg: 1.3, snd: 'rifle' },
  mg:      { name: '7.62 machine gun', ammo: 'a762', v: 840, pen: 11, rof: 8, spread: 4.5, range: 360, k: .0007, supp: .06, dmg: 1.1, snd: 'mg', heat: .012 },
  hmg:     { name: '12.7 heavy machine gun', ammo: 'a127', v: 890, pen: 25, rof: 7, spread: 3.5, range: 460, k: .0004, supp: .1, dmg: 2, snd: 'hmg', heat: .014, aa: 1 },
  ac30:    { name: '30 mm autocannon', ammo: 'a30', v: 1050, pen: 95, he: .05, rof: 4, spread: 1.8, range: 480, k: .0003, supp: .16, dmg: 4, snd: 'cannon', heat: .02, aa: 1 },
  gun120:  { name: '120 mm APFSDS', ammo: 'a120', v: 1650, pen: 640, rof: .16, spread: .6, range: 480, k: .00006, supp: .5, dmg: 9, snd: 'tank' },
  he120:   { name: '120 mm high explosive', ammo: 'a120', v: 900, pen: 90, he: 3.2, rof: .16, spread: .9, range: 480, k: .0002, supp: .5, dmg: 9, snd: 'tank' },
  rpg:     { name: 'RPG', ammo: 'rpg', v: 190, pen: 480, he: .8, heat_: 1, rof: .12, spread: 9, range: 190, k: .0004, supp: .4, dmg: 9, snd: 'rocket', trail: 1 },
  atgm:    { name: 'Anti-tank missile', ammo: 'atgm', v: 210, pen: 900, he: 2.2, heat_: 1, tandem: 1, rof: .07, spread: 1, range: 480, k: 0, supp: .4, dmg: 9, snd: 'rocket', guided: 1, trail: 1, minR: 30 },
  mortar:  { name: '120 mm mortar', ammo: 'm120', indirect: 1, he: 3, pen: 25, rof: .2, spread: 7, range: 900, supp: .5, dmg: 9, snd: 'mortar', g: 4.5 },
  how155:  { name: '155 mm howitzer', ammo: 'h155', indirect: 1, he: 10.8, pen: 60, rof: .1, spread: 8, range: 5000, supp: .7, dmg: 9, snd: 'howitzer', g: 9 },
  sam:     { name: 'Short-range air defense missile', ammo: 'sam', v: 420, pen: 30, he: 1.5, rof: .16, spread: 1, range: 480, k: 0, aaOnly: 1, aa: 1, guided: 1, dmg: 9, snd: 'rocket', trail: 1, supp: .1 },
  nav76: { name: '76 mm naval gun', v: 900, k: .00018, pen: 90, dmg: 9, he: 1.4, rof: .8, range: 330, spread: 3, ammo: 'h155', snd: 'cannon', supp: .3 },
  gun75: { name: '75 mm gun, 1944', v: 620, k: .0002, pen: 95, dmg: 9, he: .7, rof: .25, range: 220, spread: 1.6, ammo: 'a120', snd: 'tank', supp: .3 },
  gun88: { name: '88 mm gun, 1944', v: 800, k: .0002, pen: 160, dmg: 9.5, he: .9, rof: .16, range: 300, spread: 1.1, ammo: 'a120', snd: 'tank', supp: .35 },
  garand: { name: 'Semi-automatic rifle, 1944', v: 850, k: .0011, pen: 9, dmg: 1.1, rof: 3, range: 240, spread: 2.4, ammo: 'a762', snd: 'rifle', supp: .05 },
  how800:  { name: '800 mm gun', ammo: 'h155', indirect: 1, he: 700, pen: 900, rof: .03, spread: 12, range: 5000, supp: 1, dmg: 40, snd: 'howitzer', g: 11, delay: 0 },
  rail:    { name: 'Railgun', ammo: 'batt', v: 3000, pen: 3200, rof: .25, spread: .15, range: 700, k: 0, supp: .8, dmg: 20, snd: 'rail', trail: 1 },
  bomb:    { name: '500 lb bomb', v: 220, pen: 180, he: 90, spread: 3, dmg: 20, supp: 1, snd: 'none', k: 0 },
  buster:  { name: 'Bunker buster', v: 340, pen: 330, he: 240, spread: 1, dmg: 20, supp: 1, snd: 'none', k: 0, delay: 1 },
  thermo:  { name: 'Thermobaric rocket', ammo: 'rpg', v: 190, pen: 60, he: 3.4, thermo: 1, rof: .1, spread: 8, range: 190, k: .0004, supp: .8, dmg: 9, snd: 'rocket', trail: 1 },
  m82:     { name: '.50 sniper rifle', ammo: 'a127', v: 860, pen: 30, rof: .4, spread: .3, range: 620, k: .0003, supp: .2, dmg: 4, snd: 'hmg' },
  ciws:    { name: '20 mm close-in gun', ammo: 'a20', v: 1050, pen: 22, rof: 14, spread: 5, range: 330, k: .0005, supp: .12, dmg: 2, snd: 'hmg', heat: .006, aa: 1 },
  gun20:   { name: '20 mm rotary cannon', ammo: 'a20', v: 1030, pen: 40, rof: 16, spread: 4, range: 420, k: .0004, supp: .2, dmg: 3, snd: 'cannon', heat: .02, aa: 1 },
  hellfire:{ name: 'Hellfire missile', ammo: 'hell', v: 300, pen: 1000, he: 8, heat_: 1, tandem: 1, rof: .22, spread: .5, range: 440, k: 0, supp: .5, dmg: 12, snd: 'rocket', guided: 1, trail: 1, minR: 30 },
  manpad:  { name: 'Shoulder-fired air defense missile', ammo: 'sam', v: 380, pen: 20, he: 1.1, rof: .1, spread: 1, range: 300, k: 0, aaOnly: 1, aa: 1, guided: 1, dmg: 8, snd: 'rocket', trail: 1, supp: .1 },
  aam:     { name: 'Air-to-air missile', ammo: 'aam', v: 560, pen: 60, he: 6, rof: .3, spread: .5, range: 700, k: 0, aaOnly: 1, aa: 1, guided: 1, dmg: 14, snd: 'rocket', trail: 1, supp: .1 },
  jdam:    { name: 'Guided bomb, 1,000 lb', ammo: 'jdam', v: 170, pen: 260, he: 120, spread: 0, rof: .5, range: 300, dmg: 20, supp: 1, snd: 'none', k: 0, guided: 1, bomb: 1 },
  gbu27:   { name: 'Penetrator bomb, 2,000 lb', ammo: 'gbu27', v: 230, pen: 420, he: 240, spread: 0, rof: .4, range: 320, dmg: 20, supp: 1, snd: 'none', k: 0, guided: 1, bomb: 1, delay: 1 },
  mk82:    { name: 'Stick of 500 lb bombs', ammo: 'mk82', v: 170, pen: 180, he: 85, spread: 4, rof: 9, range: 300, dmg: 20, supp: 1, snd: 'none', k: 0, guided: 1, bomb: 1, stick: 12 },
  coast130:{ name: '130 mm coastal gun', ammo: 'h155', v: 880, pen: 260, he: 7, rof: .14, spread: .8, range: 600, k: .0001, supp: .6, dmg: 12, snd: 'howitzer' },
  am20:    { name: '20 mm anti-materiel rifle', ammo: 'a20', v: 820, pen: 48, rof: .28, spread: .35, range: 640, k: .0003, supp: .3, dmg: 5, snd: 'hmg', am: 1, tip: ['sensors, generators and light vehicles from far away', 'tanks, or crowds of infantry'] },
  agl40:   { name: '40 mm grenade launcher', ammo: 'g40', v: 240, pen: 50, he: .32, rof: 3.2, spread: 9, range: 340, k: .0003, supp: .25, dmg: 4, snd: 'cannon', burst: 1, tip: ['infantry behind walls and berms, because its grenades burst overhead', 'tanks and bunkers'] },
  rcl84:   { name: '84 mm recoilless rifle', ammo: 'atgm', v: 290, pen: 520, he: 1.3, heat_: 1, rof: .14, spread: 2.2, range: 330, k: .0003, supp: .4, dmg: 9, snd: 'tank', trail: 1, tip: ['light and medium vehicles and firing slits', 'the front of a modern tank'] },
  javelin: { name: 'Top-attack missile', ammo: 'atgm', v: 170, pen: 780, he: 2, heat_: 1, tandem: 1, top: 1, guided: 1, rof: .05, spread: .5, range: 520, k: 0, supp: .4, dmg: 11, snd: 'rocket', trail: 1, minR: 50, tip: ['tanks, because it dives onto the thin roof', 'infantry, or anything under a solid roof'] },
  mlrs:    { name: '227 mm rocket pod', ammo: 'rkt', indirect: 1, he: 7, pen: 40, rof: 1.6, spread: 20, range: 12000, supp: .8, dmg: 9, snd: 'rocket', g: 7, trail: 1, tip: ['wide areas: troops, guns and supply dumps', 'a single small target, or anything near your own troops'] },
  ab35:    { name: '35 mm airburst cannon', ammo: 'a30', v: 1050, pen: 70, he: .22, rof: 5, spread: 2.2, range: 460, k: .0003, supp: .3, dmg: 4, snd: 'cannon', heat: .016, aa: 1, burst: 1, tip: ['drones and infantry behind cover', 'heavy armor'] },
  aa35:    { name: 'Twin 35 mm radar gun', ammo: 'a30', v: 1175, pen: 60, he: .3, rof: 11, spread: 2.6, range: 560, k: .0003, supp: .3, dmg: 4, snd: 'cannon', heat: .008, aa: 1, burst: 1, tip: ['drones, helicopters and low aircraft', 'tanks. Its radar also gives it away'] },
  rail2:   { name: 'Electromagnetic railgun', ammo: 'batt', v: 2600, pen: 2400, rof: .12, spread: .2, range: 900, k: 0, supp: .8, dmg: 18, snd: 'rail', trail: 1, aa: 1, tip: ['tanks, ships and bunkers in a straight line', 'scattered infantry. It is useless without power'] },
  flame:   { name: 'Flamethrower', ammo: 'flm', v: 36, pen: 2, he: .12, rof: 6, spread: 40, range: 46, k: .004, supp: .5, dmg: 2, snd: 'none', fire: 1, tip: ['trenches, bunkers and timber at close range', 'anything beyond 45 m'] },
  mini:    { name: '7.62 mm rotary minigun', ammo: 'a762', v: 850, pen: 11, rof: 26, spread: 7, range: 380, k: .0007, supp: .07, dmg: 1.1, snd: 'mg', heat: .005, aa: 1, tip: ['massed infantry and drones', 'armor, or long fights without resupply'] },
  shot:    { name: '12-gauge shotgun', ammo: 'a12', v: 400, pen: 3, rof: 1.5, pel: 8, spread: 30, range: 48, k: .004, supp: .08, dmg: .9, snd: 'rifle', aa: 1, shot: 1, tip: ['rooms, trenches and close drones', 'anything beyond 50 m'] },
  how203:  { name: '203 mm siege howitzer', ammo: 'h155', indirect: 1, he: 42, pen: 260, rof: .035, spread: 7, range: 9000, supp: 1, dmg: 14, snd: 'howitzer', g: 11, delay: 1, tip: ['concrete and deep bunkers', 'moving targets, or close fighting'] },
  foam:    { name: 'Foam launcher', ammo: 'foam', v: 44, pen: 1, he: .001, rof: .5, spread: 9, range: 62, k: 0, supp: .2, dmg: .1, snd: 'none', foam: 1, tip: ['freezing a vehicle in place or sealing a door', 'infantry in the open'] },
  barrel:  { name: 'Barrel bomb', ammo: 'barrel', indirect: 1, he: 26, pen: 20, rof: .07, spread: 11, range: 230, supp: .9, dmg: 9, snd: 'none', g: 5, fire: 1, tip: ['clusters of troops, wire and timber close by', 'concrete, or anything you need to hit exactly'] },
  torp:    { name: 'Heavy torpedo', ammo: 'torp', v: 24, pen: 400, he: 95, rof: .05, spread: 1, range: 700, k: 0, supp: .8, dmg: 30, snd: 'none', guided: 1, torp: 1, sea: 1, tip: ['boats and ships in deep water', 'anything on land'] },
  crkt:    { name: '122 mm coastal rockets', ammo: 'rkt', v: 420, pen: 70, he: 4.5, rof: 1.2, spread: 8, range: 620, k: .0001, supp: .6, dmg: 9, snd: 'rocket', trail: 1, tip: ['landing craft and troops on a beach', 'bunkers'] },
  efp:     { name: 'Explosively formed slug', pen: 190, dmg: 11, v: 2000, k: 0, supp: .4 },
  aradHit: { name: 'Anti-radar drone', pen: 260, he: 9, heat_: 1, dmg: 12, supp: .6, k: 0 },
  fpvHit:  { name: 'FPV strike drone', pen: 420, he: 1.1, heat_: 1, dmg: 9, supp: .5, k: 0 },
};

export const AMMO = {
  a556: '5.56 mm', a762: '7.62 mm', a127: '12.7 mm', a30: '30 mm', a120: '120 mm tank', rpg: 'RPG', atgm: 'Anti-tank missiles',
  a20: '20 mm', hell: 'Hellfire missiles', aam: 'Air-to-air missiles', jdam: 'Guided bombs', gbu27: 'Penetrator bombs', mk82: '500 lb bombs',
  g40: '40 mm grenades', rkt: 'Artillery rockets', flm: 'Flame fuel', a12: 'Shotgun shells', foam: 'Foam canisters', barrel: 'Barrel bombs', torp: 'Torpedoes',
  m120: '120 mm mortar', h155: '155 mm shells', sam: 'Air defense missiles', batt: 'Drone batteries',
};

// Pieces. part = [x, yBottom, z, w, h, d, tint?] relative to base center.
const box = (w, h, d) => [[0, 0, 0, w, h, d]];
const legs = (w, h, t = .18) => [[-w / 2 + t, 0, -w / 2 + t, t, h, t], [w / 2 - t, 0, -w / 2 + t, t, h, t], [-w / 2 + t, 0, w / 2 - t, t, h, t], [w / 2 - t, 0, w / 2 - t, t, h, t]];
const D = 0x3a3f3a, C_ = 0x9a9a90, OL = 0x5c6247, DK = 0x24282a, RD = 0xb5432c, GL = 0x6c8b94, YL = 0xc9a43b;

// Hollow tower with a fighting deck. w: width, k: deck height, o.open: standing on legs
const twr = (w, k, o = {}) => { const t = o.t || .4, h = w / 2, c = o.c, q = h - t / 2, pr = 1.05, out = o.open ? [...legs(w, k, .28).map(p => [p[0], -1, p[2], p[3], k + 1, p[5]]), [0, k * .45, -q, w, .14, .12], [0, k * .45, q, w, .14, .12], [-q, k * .45, 0, .12, .14, w], [q, k * .45, 0, .12, .14, w]] : [[0, -1.4, -q, w, k + 1.4, t, c], [0, -1.4, q, w, k + 1.4, t, c], [-q, -1.4, 0, t, k + 1.4, w - 2 * t, c], [q, -1.4, 0, t, k + 1.4, w - 2 * t, c], [0, .05, h + .02, 1.1, 2.1, .06, D]];
  out.push([0, k - .3, 0, w + .3, .3, w + .3, c], [0, k, -h, w + .3, pr, .28, c], [0, k, h, w + .3, pr, .28, c], [-h, k, 0, .28, pr, w, c], [h, k, 0, .28, pr, w, c]); if (o.roof !== 0) { for (const a of [-1, 1]) for (const b of [-1, 1]) out.push([a * h, k + pr, b * h, .2, 1.35, .2, D]); out.push([0, k + 2.4, 0, w + .9, .2, w + .9, D]); } return [...out, ...(o.add || [])]; };
const TOP = 2.6, tw = (w, k, d) => ({ cat: 'Towers', size: [w, k + TOP, w], deck: k, tower: 1, look: 'plain', ...d });
// Long wall with a fighting walkway: l length, k walkway height, d depth. Foundations go 1.5 m into the ground.
const rampart = (l, k, d) => [[0, -1.5, 0, l, k + 1.5, d], [0, k, -d / 2 + .2, l, .55, .4], ...Array.from({ length: Math.round(l / 2) }, (_, i) => [-l / 2 + 1 + i * 2, k + .55, -d / 2 + .2, 1.25, .6, .4])];
const W_ = 0xe6e2d4;
// Hollow building you can enter through the +z door, with firing slits and a fighting roof.
const hut = (w, d, h, o = {}) => {
  const t = o.t || .45, c = o.c, F = o.fl || 1, fh = h / F, out = [], X = w / 2 - t / 2, Z = d / 2 - t / 2, n = l => Math.max(2, Math.round(l / 2.4));
  for (let f = 0; f < F; f++) { const y = f * fh, lo = f ? 1.15 : 2.35, y0 = f ? y : -1.2, up = y + 1.6, uh = fh - 1.6;
    for (const s of [-1, 1]) { out.push([s * X, y0, 0, t, lo, d - 2 * t, c], [s * X, up, 0, t, uh, d - 2 * t, c]); const k = n(d); for (let i = 0; i <= k; i++) out.push([s * X, y + 1.15, (i / k - .5) * (d - 2 * t - .8), t, .45, .8, c]); }
    out.push([0, y0, -Z, w, lo, t, c], [0, up, -Z, w, uh, t, c]); const k = n(w); for (let i = 0; i <= k; i++) { const x = (i / k - .5) * (w - .9); out.push([x, y + 1.15, -Z, .9, .45, t, c]); if (f || Math.abs(x) > 1.4) out.push([x, y + 1.15, Z, .9, .45, t, c]); }
    if (f) out.push([0, y0, Z, w, lo, t, c], [0, up, Z, w, uh, t, c], [0, y - .25, 0, w - 2 * t, .25, d - 2 * t, c]); else { const q = (w - 1.7) / 2; for (const s of [-1, 1]) out.push([s * (.85 + q / 2), y0, Z, q, lo, t, c], [s * (.85 + q / 2), up, Z, q, uh, t, c]); out.push([0, 2.2, Z, 1.7, fh - 2.2, t, c]); } }
  out.push([0, h - .35, 0, w + .3, .4, d + .3, o.r || c]); if (o.flat !== 1) out.push([0, h, -d / 2, w + .3, 1, .3, c], [0, h, d / 2, w + .3, 1, .3, c], [-w / 2, h, 0, .3, 1, d, c], [w / 2, h, 0, .3, 1, d, c]); return [...out, ...(o.add || [])];
};
const bd = (w, d, h, o) => ({ cat: 'Buildings', size: [w, h + 1, d], deck: h + .05, tower: 1, bldg: 1, look: 'plain', solid: .3, ...o });

export const PIECE = {
  // Ready-made wall sections
  ws12:     { cat: 'Walls', name: 'Fortress wall, 12 m', mat: 'concrete', size: [12, 4.6, 1.9], parts: rampart(12, 3.5, 1.9), deck: 3.5, posts: 8, wall: 1, tip: 'Walkway and battlements; post troops on top' },
  ws24:     { cat: 'Walls', name: 'Fortress wall, 24 m', mat: 'concrete', size: [24, 4.6, 1.9], parts: rampart(24, 3.5, 1.9), deck: 3.5, posts: 16, wall: 1, tip: 'Twice the length in one piece' },
  wsSlit:   { cat: 'Walls', name: 'Firing-slit wall, 12 m', mat: 'concrete', size: [12, 3.6, 1], parts: [[0, -1.5, 0, 12, 2.6, 1], [0, 1.55, 0, 12, 2.05, 1], ...Array.from({ length: 6 }, (_, i) => [-5.6 + i * 2.24, 1.1, 0, .9, .45, 1])], wall: 1, tip: 'Five slits to shoot through under cover' },
  wsRamp:   { cat: 'Walls', name: 'Great rampart, 16 m', mat: 'earth', size: [16, 6.2, 4.4], parts: rampart(16, 5, 4.4), deck: 5, posts: 14, wall: 1, look: 'plain', tip: 'Earth-filled, 4.4 m thick, stops tank rounds' },
  wsHesco:  { cat: 'Walls', name: 'Hesco wall, 12 m', mat: 'earth', size: [12.6, 2.74, 1.5], look: 'hesco', parts: [[0, 0, 0, 12.6, 2.74, 1.5]], wall: 1, tip: 'Three tall units in one' },
  wsT:      { cat: 'Walls', name: 'T-wall barrier, 12 m', mat: 'concrete', size: [12, 3.7, 1.2], parts: Array.from({ length: 8 }, (_, i) => [-5.25 + i * 1.5, 0, 0, 1.46, 3.7, .36]).concat([[0, -.3, 0, 12, .7, 1.2]]), wall: 1, tip: 'Eight blast panels' },
  wsLog:    { cat: 'Walls', name: 'Timber palisade, 12 m', mat: 'timber', size: [12, 3.6, .4], parts: Array.from({ length: 24 }, (_, i) => [-5.75 + i * .5, -1, 0, .47, 4.2 + (i % 3) * .18, .4]), wall: 1, tip: 'Cheap and fast; burns' },
  wsBrick:  { cat: 'Walls', name: 'Brick compound wall, 12 m', mat: 'brick', size: [12, 3, .5], parts: [[0, -1.2, 0, 12, 4.05, .35], [0, 2.85, 0, 12, .15, .5], ...[-5.8, -1.95, 1.95, 5.8].map(x => [x, -1.2, 0, .4, 4.05, .5])], wall: 1 },
  wsStair:  { cat: 'Walls', name: 'Stairs to a walkway', mat: 'concrete', size: [2, 3.5, 5], parts: Array.from({ length: 10 }, (_, i) => [0, -.5, 2.25 - i * .5, 2, .5 + (i + 1) * .35, .5]), climb: 1 },
  gateH:    { cat: 'Walls', name: 'Gatehouse, 14 m', mat: 'concrete', size: [14, 7.6, 4.4], parts: [[-5, -1.4, 0, 4, 7.4, 4.4], [5, -1.4, 0, 4, 7.4, 4.4], [0, 4.6, 0, 6, 1.4, 4.4], [0, 0, 0, 6, 4.6, .3, 0x6a5b3a], [0, 6, -2.05, 14, 1.05, .3], [0, 6, 2.05, 14, 1.05, .3], [-6.85, 6, 0, .3, 1.05, 4.4], [6.85, 6, 0, .3, 1.05, 4.4]], role: 'gate', wide: 3, deck: 6, posts: 10, tower: 1, power: 4, req: 8, tip: 'Gate between two towers; post troops on top' },

  // Fortified buildings: placed like towers, with a manned roof
  bBarr:    bd(14, 7, 3.4, { name: 'Fortified barracks', mat: 'concrete', parts: hut(14, 7, 3.4), role: 'rest', beds: 40, posts: 14, power: 3, req: 10, tip: 'Rests 40 troops; 14 can fight from the roof' }),
  bHouse:   bd(9, 7, 6.2, { name: 'Housing block, 2 floors', mat: 'brick', parts: hut(9, 7, 6.2, { fl: 2, t: .35 }), role: 'rest', beds: 30, posts: 10, power: 3, req: 7, tip: 'Homes for troops or refugees, slits on both floors' }),
  bTower3:  bd(12, 9, 9.6, { name: 'Garrison block, 3 floors', mat: 'concrete', parts: hut(12, 9, 9.6, { fl: 3, t: .5 }), role: 'rest', beds: 80, posts: 16, power: 6, req: 18, tip: 'A whole company under one roof' }),
  bBunk:    bd(10, 6, 2.8, { name: 'Earth-covered bunkhouse', mat: 'earth', parts: [...hut(10, 6, 2.8, { t: 1, flat: 1 }), [0, 2.85, 0, 9, .7, 5, 0x5f6a3c], [-5.6, -.6, 0, 1.4, 2.4, 6], [5.6, -.6, 0, 1.4, 2.4, 6]], deck: 3.55, role: 'rest', beds: 20, camo: 3, posts: 6, req: 6, tip: 'Hard to spot and shrugs off shells' }),
  bCp:      bd(11, 9, 4, { name: 'Command bunker', mat: 'concrete', parts: hut(11, 9, 4, { t: 1.2, add: [[3, 4, -2, .1, 5, .1, D], [-3, 4, -2, .1, 4, .1, D]] }), role: 'cp', posts: 12, power: 6, req: 30, sensor: { t: 'eo', r: 150, h: 5 }, tip: '1.2 m walls around your command post' }),
  bHosp:    bd(12, 8, 3.6, { name: 'Fortified hospital', mat: 'concrete', parts: hut(12, 8, 3.6, { add: [[0, 2.3, 4.02, 1.4, .4, .04, 0xc23a2c], [0, 1.8, 4.02, .4, 1.4, .04, 0xc23a2c]] }), role: 'aid', posts: 10, power: 6, req: 16, tip: 'An aid station behind concrete' }),
  bArm:     bd(9, 7, 3.4, { name: 'Armory', mat: 'concrete', parts: hut(9, 7, 3.4, { t: .8 }), role: 'ammo', posts: 8, req: 12, boom: 30, tip: 'Protected magazine: rearms troops within 70 m' }),
  bMess:    bd(12, 7, 3.2, { name: 'Fortified mess hall', mat: 'brick', parts: hut(12, 7, 3.2, { t: .35 }), role: 'food', posts: 10, power: 3, heat: .4, req: 7, tip: 'Feeds the garrison and saves rations' }),
  bPill:    bd(5, 5, 2.5, { name: 'Pillbox', mat: 'concrete', deck: 0, parts: hut(5, 5, 2.5, { t: .9, flat: 1 }), role: 'gun', wpn: ['hmg'], crew: 3, muz: 1.4, barrel: 2.9, head: .5, req: 13, tip: 'Heavy machine gun behind 90 cm of concrete' }),
  bBlock:   bd(8, 8, 6.4, { name: 'Blockhouse', mat: 'concrete', parts: hut(8, 8, 6.4, { fl: 2, t: .7, add: [[0, 6.4, 0, 1.6, .9, 1.6, OL]] }), role: 'gun', wpn: ['hmg'], crew: 3, muz: 7.8, barrel: 1.7, posts: 12, req: 22, tip: 'Two floors of slits and a roof gun' }),
  bCase:    bd(8, 8, 3.6, { name: 'Anti-tank casemate', mat: 'concrete', parts: hut(8, 8, 3.6, { t: 1.2, add: [[0, 3.6, 0, 2, .8, 2, OL]] }), role: 'gun', wpn: ['ac30', 'atgm'], crew: 4, muz: 5, barrel: 2.6, head: 1, posts: 8, power: 3, req: 32, tip: 'Cannon and missiles on a hardened base' }),
  bSafe:    bd(8, 5, 2.4, { name: 'Bomb shelter', mat: 'concrete', parts: hut(8, 5, 2.4, { t: 1, flat: 1, add: [[0, 2.4, 0, 9, 1, 6, 0x5f6a3c]] }), deck: 3.4, role: 'rest', beds: 24, posts: 6, camo: 2, req: 8, tip: 'Troops inside survive near misses' }),
  bGuard:   bd(4.5, 4.5, 3, { name: 'Guardhouse', mat: 'brick', parts: hut(4.5, 4.5, 3, { t: .35 }), role: 'rest', beds: 6, posts: 6, req: 3, sensor: { t: 'eo', r: 160, h: 4 }, tip: 'Watch post for a gate or road' }),
  bLab:     bd(11, 8, 3.8, { name: 'Fortified workshop', mat: 'steel', parts: hut(11, 8, 3.8, { t: .35 }), solid: .05, role: 'shop', posts: 10, power: 6, req: 18, tip: 'Repairs vehicles parked within 14 m' }),

  // Traps
  trFlare:  { cat: 'Traps', name: 'Trip-wire flare', mat: 'steel', size: [8, .5, .3], parts: [[-3.9, -.2, 0, .06, .65, .06, DK], [3.9, -.2, 0, .06, .65, .06, DK], [0, .28, 0, 7.8, .012, .012, 0x6d6f66]], thin: 1, trap: 'flare', left: 1, req: 1, tip: 'Lights up and marks whoever crosses' },
  trNade:   { cat: 'Traps', name: 'Trip-wire grenade', mat: 'steel', size: [8, .5, .3], parts: [[-3.9, -.2, 0, .06, .65, .06, DK], [3.9, -.2, 0, .06, .65, .06, DK], [3.9, .2, 0, .14, .22, .14, OL], [0, .22, 0, 7.8, .012, .012, 0x6d6f66]], thin: 1, trap: 'nade', he: .35, left: 1, req: 2, tip: 'Bursts at the feet of whoever crosses' },
  trBell:   { cat: 'Traps', name: 'Trip-wire alarm', mat: 'steel', size: [12, .6, .3], parts: [[-5.9, -.2, 0, .06, .75, .06, DK], [5.9, -.2, 0, .06, .75, .06, DK], [5.9, .4, 0, .2, .2, .2, 0xc9a33a], [0, .28, 0, 11.8, .012, .012, 0x6d6f66]], thin: 1, trap: 'bell', left: 99, req: 1, tip: 'Reusable. Reports every crossing' },
  trClay:   { cat: 'Traps', name: 'Claymore, trip-wired', mat: 'steel', size: [4, .5, .5], parts: [[0, .1, 0, .34, .22, .06, OL], [-.1, 0, 0, .02, .12, .02, DK], [.1, 0, 0, .02, .12, .02, DK], [0, .14, -.6, 4, .01, .01, 0x6d6f66]], thin: 1, trap: 'clay', cone: 28, left: 1, req: 3, tip: 'Fires a 60 degree fan of steel balls to 28 m' },
  minesBO:  { cat: 'Traps', name: 'Bounding mines', mat: 'steel', size: [5, .12, 5], look: 'mines', parts: [], role: 'mine', mine: { he: .6, veh: 0, n: 4, hop: 1 }, req: 4, tip: 'Jump to waist height, 9 m reach' },
  minesEM:  { cat: 'Traps', name: 'EMP mine', mat: 'steel', size: [1.6, .3, 1.6], parts: [[0, 0, 0, 1, .22, 1, 0x3f7fb0]], thin: 1, trap: 'emp', veh: 1, left: 1, req: 8, tip: 'Stops engines and electronics for 30 seconds' },
  minesSea: { cat: 'Traps', name: 'River mine', mat: 'steel', size: [1.6, 1.6, 1.6], look: 'ball', parts: [[0, 0, 0, 1.2, 1.2, 1.2, DK]], thin: 1, trap: 'sea', he: 40, left: 1, req: 5, tip: 'Floats in deep water and sinks boats and divers' },
  trCharge: { cat: 'Traps', name: 'Remote charge', mat: 'steel', size: [1, .5, .7], parts: [[0, 0, 0, .8, .35, .5, OL], [.2, .35, 0, .02, .4, .02, DK]], thin: 1, trap: 'remote', he: 18, left: 1, req: 4, tip: 'Select it and press Set off' },
  trPit:    { cat: 'Traps', name: 'Covered pit', mat: 'timber', size: [4, .12, 4], parts: [[0, 0, 0, 4, .08, 4, 0x6a6138]], thin: 1, trap: 'pit', left: 1, req: 1, tip: 'Hidden pit that stops a vehicle or drops a squad' },

  // Lasers
  lzTrip:   { cat: 'Lasers', name: 'Laser trip beam', mat: 'steel', size: [16, 1.1, .3], parts: [[-7.9, -.2, 0, .16, 1.2, .16, OL], [7.9, -.2, 0, .16, 1.2, .16, OL]], thin: 1, trap: 'beam', beam: 1, power: 1, left: 99, req: 3, tip: 'Unseen 16 m alarm beam; also starts your trip rules' },
  lzMine:   { cat: 'Lasers', name: 'Laser-triggered charge', mat: 'steel', size: [12, 1.1, .4], parts: [[-5.9, -.2, 0, .16, 1.1, .16, OL], [5.9, -.2, 0, .16, 1.1, .16, OL], [0, 0, .5, .5, .3, .2, OL]], thin: 1, trap: 'clay', beam: 1, cone: 32, left: 3, power: 1, req: 6, tip: 'Three claymores behind one invisible beam' },
  lzFence:  { cat: 'Lasers', name: 'Laser fence', mat: 'steel', size: [10, 2.6, .4], parts: [[-4.85, -.4, 0, .3, 3, .3, DK], [4.85, -.4, 0, .3, 3, .3, DK]], thin: 1, trap: 'fence', beam: 6, power: 14, left: 9999, req: 14, tip: 'Burns whatever crosses while powered' },
  lzCuas:   { cat: 'Lasers', name: 'Anti-drone laser', mat: 'steel', size: [2.4, 3.2, 2.4], parts: [[0, 0, 0, 2.2, 1.2, 2.2, OL], [0, 1.2, 0, .8, .5, .8, DK], [0, 1.7, 0, 1.1, 1.1, 1, 0xd8d6c8], [0, 2, -.52, .5, .5, .06, GL]], solid: .2, role: 'laser', sensor: { t: 'thermal', r: 210, h: 3 }, laser: { r: 170, kw: 1, drone: 1, shell: 1 }, power: 24, heat: .4, req: 26, tip: '50 kW. Burns down drones and shells within 170 m. Fog and smoke weaken it' },
  lzHeavy:  { cat: 'Lasers', name: 'Heavy laser cannon', mat: 'steel', size: [4, 4.4, 4], parts: [[0, 0, 0, 3.8, 1.6, 3.8, OL], [0, 1.6, 0, 1.4, .6, 1.4, DK], [0, 2.2, 0, 1.9, 1.9, 2, 0xd8d6c8], [0, 2.7, -1.03, .9, .9, .08, GL]], solid: .25, role: 'laser', sensor: { t: 'thermal', r: 300, h: 3 }, laser: { r: 260, kw: 3.2, drone: 1, shell: 1, air: 1, veh: 1 }, power: 60, heat: .8, req: 60, tip: '300 kW. Also burns aircraft, trucks and armor' },
  lzDes:    { cat: 'Lasers', name: 'Laser designator post', mat: 'steel', size: [1.4, 2, 1.4], parts: [[0, 0, 0, .1, 1.3, .1, DK], [-.3, 0, .3, .08, 1.2, .08, DK], [.3, 0, .3, .08, 1.2, .08, DK], [0, 1.25, 0, .5, .35, .7, OL], [0, 1.32, -.36, .2, .2, .04, 0xc23a2c]], solid: .2, role: 'desig', desig: 300, power: 2, req: 9, sensor: { t: 'eo', r: 220, h: 1.7 }, tip: 'Marks vehicles and guns so your shells land closer' },
  lzRange:  { cat: 'Lasers', name: 'Laser rangefinder', mat: 'steel', size: [1.2, 1.9, 1.2], parts: [[0, 0, 0, .1, 1.3, .1, DK], [-.3, 0, .3, .08, 1.2, .08, DK], [.3, 0, .3, .08, 1.2, .08, DK], [0, 1.3, 0, .8, .22, .3, OL]], solid: .2, role: 'range', power: 1, req: 6, tip: 'Guns within 40 m shoot a third tighter' },
  lzScan:   { cat: 'Lasers', name: 'LiDAR scanner mast', mat: 'steel', size: [1.4, 7, 1.4], parts: [[0, 0, 0, 1.2, .5, 1.2, OL], [0, .5, 0, .16, 5.6, .16, DK], [0, 6.1, 0, .6, .7, .6, 0xd8d6c8]], solid: .15, role: 'lidar', scan: 95, power: 6, req: 12, tip: 'Finds traps, camouflage and hidden pieces within 95 m' },
  lzLight:  { cat: 'Lasers', name: 'Infrared illuminator', mat: 'steel', size: [1.2, 3, 1.2], parts: [[0, 0, 0, .8, .4, .8, OL], [0, .4, 0, .12, 2, .12, DK], [0, 2.3, 0, .5, .5, .5, DK]], solid: .15, role: 'irl', power: 3, req: 4, tip: 'Lights the night within 60 m for your side only' },

  // Lines you join end to end
  track:    { cat: 'Utilities', name: 'Railway track', mat: 'steel', size: [2.6, .3, 12], parts: [[-.72, .15, 0, .1, .16, 12, DK], [.72, .15, 0, .1, .16, 12, DK], ...[-5, -3, -1, 1, 3, 5].map(z => [0, 0, z, 2.4, .15, .4, 0x5a4a38])], solid: .2, pass: 1, role: 'track', tip: 'Join sections end to end. From the map edge to your base it brings supply trains' },
  pipe:     { cat: 'Utilities', name: 'Fuel and water pipe', mat: 'steel', size: [9, .4, .5], parts: [[0, .12, 0, 9, .2, .2, 0x7d8478], [-3, 0, 0, .15, .15, .5, DK], [3, 0, 0, .15, .15, .5, DK]], solid: .1, pass: 1, role: 'pipe', tip: 'Needed only when the pipe rule is on in the Lab' },
  drain:    { cat: 'Utilities', name: 'Drain channel', mat: 'concrete', size: [6, .2, 1], parts: [[0, 0, -.42, 6, .2, .16], [0, 0, .42, 6, .2, .16], [0, 0, 0, 6, .05, .7, 0x3f4d4a]], pass: 1, role: 'drain', tip: 'Run it downhill or into water to keep nearby trenches dry' },
  conv:     { cat: 'Utilities', name: 'Ammunition conveyor', mat: 'steel', size: [8, 1.1, 1], parts: [[0, .7, 0, 8, .16, .9, DK], [-3.6, 0, 0, .14, .7, .8, OL], [3.6, 0, 0, .14, .7, .8, OL]], solid: .15, power: 2, role: 'conv', tip: 'Start it at an ammunition store: guns within 10 m of the line stay supplied' },
  vent:     { cat: 'Utilities', name: 'Exhaust vent and muffler', mat: 'steel', size: [1, 5, 1], parts: [[0, 0, 0, .8, .8, .8, OL], [0, .8, 0, .3, 3.8, .3, 0x8b907c], [0, 4.6, 0, .6, .2, .6, DK]], solid: .15, role: 'vent', tip: 'Clears generator fumes within 9 m and hides their heat' },
  hoist:    { cat: 'Access', name: 'Personnel hoist', mat: 'steel', size: [2, 9, 2], parts: [...legs(1.9, 8.6, .14), [0, 8.5, 0, 2, .2, 2, DK], [0, .1, 0, 1.6, .15, 1.6, YL], [0, 1.2, -.75, 1.6, .06, .06, YL]], solid: .15, power: 3, role: 'hoist', tip: 'Troops within 8 m go up walls and towers in a second' },
  mast:     { cat: 'Sensors', name: 'Radio relay mast', mat: 'steel', size: [3, 16, 3], parts: [[0, 0, 0, 2.4, .4, 2.4, DK], [0, .4, 0, .3, 14, .3, 0xb5432c], [0, 5, 0, .32, 2, .32, W_], [0, 10, 0, .32, 2, .32, W_], [0, 13, .5, 1.6, 1.6, .2, W_]], solid: .15, power: 2, role: 'relay', tip: 'Speeds up orders to units far from the command post and widens passive radar' },
  target:   { cat: 'Support', name: 'Pop-up target', mat: 'timber', size: [.9, 1.9, .2], parts: [[0, 0, 0, .1, .8, .1, 0x5a4a38], [0, .7, 0, .7, 1.1, .06, 0xc2a35a]], thin: 1, pass: 1, role: 'target', tip: 'Take control of a unit and shoot it. Hits are counted' },

  vHouse:   { cat: 'None', name: 'Village house', mat: 'brick', size: [8, 5.4, 6.5], parts: [[0, 0, -3.1, 8, 3, .3], [0, 0, 3.1, 8, 3, .3], [-3.85, 0, 0, .3, 3, 6], [3.85, 0, 0, .3, 3, 6], [0, 3, 0, 8.6, .3, 7.1, 0x7a3f2c], [0, 3.3, 0, 8.4, .7, 4.8, 0x7a3f2c], [0, 4, 0, 8.2, .7, 2.6, 0x7a3f2c], [2, 3.4, 1, .6, 1.9, .6, 0x6a4a3c], [-1, 0, 3.28, 1, 2.1, .05, 0x4a3524], [2, 1, 3.28, 1.2, 1.1, .05, 0x6c8b94]] },
  vShop:    { cat: 'None', name: 'Village market', mat: 'timber', size: [8, 3.6, 6], parts: [...legs(6, 2.8, .2), [0, 2.8, 0, 8, .2, 6, 0xb5432c], [0, 0, -1.5, 5, .9, .8, 0x7a5a38], [0, .9, -1.5, 4.6, .25, .6, 0xc9a43b]] },

  // Countermeasures against an attack
  cmFlare:  { cat: 'Countermeasures', name: 'Flare and chaff launcher', mat: 'steel', size: [1.8, 1.3, 1.4], parts: [[0, 0, 0, 1.6, .5, 1.2, OL], ...[-.5, 0, .5].map(x => [x, .5, 0, .35, .7, .8, DK])], solid: .2, role: 'cm', cmf: 90, shots: 12, req: 9, tip: 'Lures guided missiles and bombs away within 90 m' },
  cmSmoke:  { cat: 'Countermeasures', name: 'Laser-warning smoke launcher', mat: 'steel', size: [1.6, 1.2, 1.2], parts: [[0, 0, 0, 1.4, .5, 1, OL], ...[-.45, -.15, .15, .45].map(x => [x, .5, 0, .2, .6, .3, DK])], solid: .2, role: 'cm', cms: 60, shots: 6, req: 6, tip: 'Puts up blocking smoke when a guided missile comes in' },
  cmSweep:  { cat: 'Countermeasures', name: 'Mine-detection radar', mat: 'steel', size: [2, 2.2, 1.6], parts: [[0, 0, 0, 1.8, .8, 1.4, OL], [0, .8, 0, .12, 1, .12, DK], [0, 1.6, -.2, 1.6, .5, .12, 0x8b907c]], solid: .2, role: 'sweep', sweep: 80, power: 4, req: 8, tip: 'Shows enemy mines, wires and beams within 80 m' },
  cmCage:   { cat: 'Countermeasures', name: 'EMP shield mast', mat: 'steel', size: [2, 8, 2], parts: [[0, 0, 0, 1.6, .4, 1.6, DK], [0, .4, 0, .2, 7, .2, 0xb08a4a], [0, 7.3, 0, 1.8, .1, 1.8, 0xb08a4a]], solid: .15, role: 'faraday', faraday: 45, req: 10, tip: 'Protects electronics within 45 m from EMP and cyber attack' },
  cmFire:   { cat: 'Countermeasures', name: 'Fire suppression tank', mat: 'steel', size: [2, 2.4, 2], parts: [[0, 0, 0, 1.6, 2, 1.6, 0xb03a2a], [0, 2, 0, .3, .35, .3, DK]], solid: .15, role: 'spray', spray: 28, req: 5, tip: 'Puts out fires within 28 m' },
  cmGas:    { cat: 'Countermeasures', name: 'Decontamination airlock', mat: 'steel', size: [4, 2.8, 5], parts: [[-1.85, 0, 0, .25, 2.5, 5, 0xc9c9bd], [1.85, 0, 0, .25, 2.5, 5, 0xc9c9bd], [0, 2.5, 0, 4, .2, 5, 0xc9c9bd]], solid: .3, role: 'decon', decon: 30, power: 4, pass: 1, req: 7, tip: 'Clears riot gas and treats troops within 30 m' },
  cmAlarm:  { cat: 'Countermeasures', name: 'Attack alarm siren', mat: 'steel', size: [1.4, 6, 1.4], parts: [[0, 0, 0, .16, 5, .16, DK], [-.4, 5, 0, .7, .5, .5, 0xc9a33a], [.4, 5, 0, .7, .5, .5, 0xc9a33a]], solid: .15, role: 'siren', power: 2, req: 4, tip: 'Troops take cover seconds before shells land' },
  cmDozer:  { cat: 'Countermeasures', name: 'Counter-tunnel charge', mat: 'steel', size: [1.4, .4, 1.4], parts: [[0, 0, 0, 1.2, .3, 1.2, DK]], solid: .4, role: 'ctun', ctun: 60, req: 6, tip: 'Collapses enemy tunnel mines within 60 m' },

  // Towers: drop one on a wall and the wall closes up around it
  twGuard:  tw(3.4, 5, { name: 'Guard tower', mat: 'timber', parts: twr(3.4, 5, { open: 1 }), posts: 4, pass: 1, req: 3, sensor: { t: 'eo', r: 230, h: 6.5 }, tip: 'Room for 4 of your troops' }),
  twSniper: tw(3.8, 12, { name: 'Sniper tower', mat: 'concrete', parts: twr(3.8, 12), role: 'gun', wpn: ['m82'], crew: 2, muz: 13.35, barrel: 1.3, fat: .05, posts: 4, req: 18, sensor: { t: 'eo', r: 340, h: 13.6 }, tip: 'Two snipers with a 620 m rifle, plus room for 4' }),
  twMg:     tw(4.2, 7, { name: 'Machine-gun tower', mat: 'concrete', parts: twr(4.2, 7), role: 'gun', wpn: ['hmg'], crew: 2, muz: 8.35, barrel: 1.6, posts: 4, req: 14 }),
  twAt:     tw(4.2, 7, { name: 'Anti-tank missile tower', mat: 'concrete', parts: twr(4.2, 7), role: 'gun', wpn: ['atgm'], crew: 2, muz: 8.4, barrel: 1.3, fat: .24, posts: 4, req: 20 }),
  twAc:     tw(6.4, 8, { name: 'Cannon bastion', mat: 'concrete', parts: twr(6.4, 8, { t: .8, roof: 0, add: [[0, 8, 0, 2.6, .9, 2.6, OL]] }), role: 'gun', wpn: ['ac30'], crew: 2, muz: 9.6, barrel: 2.6, head: 1, thermal: 1, posts: 6, power: 4, req: 28 }),
  twSam:    tw(5.2, 9, { name: 'Air-defense tower', mat: 'concrete', parts: twr(5.2, 9, { roof: 0, add: [[0, 9, 0, 2, 1, 2, OL]] }), role: 'gun', wpn: ['sam'], crew: 2, muz: 11, barrel: 1.9, fat: .6, tilt: .35, head: 1, sam: 1, thermal: 1, posts: 4, power: 6, req: 32 }),
  twCiws:   tw(4.6, 8, { name: 'Close-in gun tower', mat: 'concrete', parts: twr(4.6, 8, { roof: 0, add: [[0, 8, 0, 1.8, 1, 1.8, OL]] }), role: 'gun', wpn: ['ciws'], crew: 0, muz: 9.8, barrel: 1.7, fat: .22, head: .9, thermal: 1, posts: 4, power: 7, req: 30, tip: 'Automatic; shreds drones' }),
  twRadar:  tw(4.6, 14, { name: 'Radar tower', mat: 'concrete', parts: twr(4.6, 14, { roof: 0, add: [[0, 14, 0, .6, 1.6, .6, D]] }), spin: [[0, 15.6, 0, 4, 1.9, .25, 0x8b907c], [0, 15.9, .3, .4, .4, .5, DK]], sensor: { t: 'radar', r: 560, h: 16 }, posts: 4, power: 18, emit: 1, req: 30, tip: 'Search radar above the trees. It can be tracked' }),
  twJam:    tw(4.2, 9, { name: 'Drone-defense tower', mat: 'concrete', parts: twr(4.2, 9, { roof: 0, add: [[0, 9, 0, .3, 2, .3, D], [-.5, 10.4, 0, .18, 1.4, .18, DK], [0, 10.6, 0, .18, 1.4, .18, DK], [.5, 10.4, 0, .18, 1.4, .18, DK]] }), role: 'jam', jam: 150, posts: 4, power: 16, emit: 1, req: 22, tip: 'Jams radio drones within 150 m' }),
  twLight:  tw(3.4, 8, { name: 'Searchlight tower', mat: 'timber', parts: twr(3.4, 8, { open: 1, roof: 0, add: [[0, 8, -.6, 1, 1, .8, DK], [0, 8.15, -1.02, .8, .7, .05, 0xfff2c8]] }), role: 'light', beam: 9, posts: 4, pass: 1, power: 5, req: 5 }),
  twCorner: tw(7, 3.6, { name: 'Corner bastion', mat: 'earth', parts: [[0, -1, 0, 7, 4.6, 7], [0, 3.6, -3.25, 7, 1.05, .5], [0, 3.6, 3.25, 7, 1.05, .5], [-3.25, 3.6, 0, .5, 1.05, 6], [3.25, 3.6, 0, .5, 1.05, 6]], posts: 12, req: 2, tip: 'Solid earth core; room for 12 troops' }),
  twKeep:   tw(9, 15, { name: 'Keep', mat: 'concrete', parts: twr(9, 15, { t: 1.2, add: [[0, 5, 0, 7, .4, 7], [0, 10, 0, 7, .4, 7], [0, 0, 0, 1, 14.8, 1]] }), posts: 16, req: 12, sensor: { t: 'eo', r: 300, h: 17 }, tip: '1.2 m walls, three floors, room for 16' }),

  // Airfield
  rw:       { cat: 'Airfield', name: 'Runway section, 24 m', mat: 'concrete', size: [24, .2, 16], parts: [[0, -.9, 0, 24, 1.1, 16, 0x8d8f8a], [0, .2, 0, 9, .015, .5, W_], [0, .2, -7.4, 24, .015, .3, W_], [0, .2, 7.4, 24, .015, .3, W_]], role: 'runway', level: 1, flat: 1, solid: .12, req: 2, tip: 'Drag to lay a whole strip. It levels the ground itself' },
  rwEnd:    { cat: 'Airfield', name: 'Runway threshold', mat: 'concrete', size: [24, .2, 16], parts: [[0, -.9, 0, 24, 1.1, 16, 0x8d8f8a], ...Array.from({ length: 8 }, (_, i) => [-7, .2, -6.3 + i * 1.8, 7, .015, .9, W_]), [6, .2, 0, 9, .015, .5, W_], [0, .2, -7.4, 24, .015, .3, W_], [0, .2, 7.4, 24, .015, .3, W_]], role: 'runway', level: 1, flat: 1, solid: .12, req: 2, tip: 'Striped end piece' },
  taxi:     { cat: 'Airfield', name: 'Taxiway and apron', mat: 'concrete', size: [16, .2, 16], parts: [[0, -.9, 0, 16, 1.1, 16, 0x9a9b94], [0, .2, 0, 16, .015, .25, YL]], role: 'apron', level: 1, flat: 1, solid: .12, req: 1 },
  helipad:  { cat: 'Airfield', name: 'Helipad', mat: 'concrete', size: [16, .2, 16], parts: [[0, -.9, 0, 16, 1.1, 16, 0x8d8f8a], [-2.2, .2, 0, .8, .015, 6, W_], [2.2, .2, 0, .8, .015, 6, W_], [0, .2, 0, 4, .015, .8, W_], [0, .2, -7.4, 15, .015, .4, YL], [0, .2, 7.4, 15, .015, .4, YL], [-7.4, .2, 0, .4, .015, 15, YL], [7.4, .2, 0, .4, .015, 15, YL]], role: 'farp', level: 1, flat: 1, solid: .12, req: 4, tip: 'Rearms Apaches and Chinooks' },
  hangar:   { cat: 'Airfield', name: 'Aircraft hangar', mat: 'steel', size: [20, 9, 18], look: 'hangar', parts: [[-9.7, -.5, 0, .5, 6, 18], [9.7, -.5, 0, .5, 6, 18], [0, 5.5, 0, 19, .4, 18], [0, 0, 8.8, 19, 5.5, .3]], solid: .12, role: 'hangar', pass: 1, power: 6, req: 16, tip: 'Aircraft turn around twice as fast' },
  atc:      { cat: 'Airfield', name: 'Control tower', mat: 'concrete', size: [6, 18.5, 6], parts: [[0, -1, 0, 3.6, 14, 3.6], [0, 13, 0, 6, .5, 6], [0, 13.5, 0, 5.2, .8, 5.2], [0, 14.3, 0, 5, 1.8, 5, GL], [0, 16.1, 0, 6, .4, 6, D], [1.5, 16.5, 1.5, .1, 2, .1, DK]], deck: 13.5, role: 'atc', sensor: { t: 'eo', r: 320, h: 15.5 }, power: 8, req: 14, tip: 'Faster take-offs and a wide view' },

  // Structure
  slab:     { cat: 'Structure', name: 'Floor slab', mat: 'concrete', size: [4, .3, 4], parts: box(4, .3, 4), tip: '4 × 4 m, 30 cm thick' },
  slabT:    { cat: 'Structure', name: 'Burster slab', mat: 'concrete', size: [4, 1, 4], parts: box(4, 1, 4), tip: '1 m of concrete overhead cover' },
  wall:     { cat: 'Structure', name: 'Concrete wall', mat: 'concrete', size: [4, 3, .3], parts: box(4, 3, .3), tip: 'Stops rifle fire' },
  wallT:    { cat: 'Structure', name: 'Reinforced wall', mat: 'concrete', size: [4, 3, 1], parts: box(4, 3, 1), tip: '1 m thick, resists cannon fire' },
  emb:      { cat: 'Structure', name: 'Embrasure wall', mat: 'concrete', size: [4, 3, 1], parts: [[0, 0, 0, 4, 1.1, 1], [0, 1.6, 0, 4, 1.4, 1], [-1.4, 1.1, 0, 1.2, .5, 1], [1.4, 1.1, 0, 1.2, .5, 1]], tip: 'Firing slit 1.6 m wide' },
  door:     { cat: 'Structure', name: 'Doorway wall', mat: 'concrete', size: [4, 3, .3], parts: [[-1.35, 0, 0, 1.3, 3, .3], [1.35, 0, 0, 1.3, 3, .3], [0, 2.3, 0, 1.4, .7, .3]], pass: 1 },
  baffle:   { cat: 'Structure', name: 'Blast baffle', mat: 'concrete', size: [4, 3, 4], parts: [[-1.75, 0, 0, .5, 3, 4], [1.75, 0, 0, .5, 3, 4], [-.6, 0, .9, 1.8, 3, .4], [.6, 0, -.9, 1.8, 3, .4], [0, 2.7, 0, 3, .3, 4]], tip: 'Z-shaped entry that bleeds off blast', pass: 1 },
  brick:    { cat: 'Structure', name: 'Brick wall', mat: 'brick', size: [4, 3, .25], parts: box(4, 3, .25) },
  pillar:   { cat: 'Structure', name: 'Concrete pillar', mat: 'concrete', size: [.6, 3, .6], parts: box(.6, 3, .6) },
  column:   { cat: 'Structure', name: 'Steel column', mat: 'steel', size: [.3, 3, .3], parts: [[0, 0, -.13, .3, 3, .04], [0, 0, .13, .3, 3, .04], [0, 0, 0, .04, 3, .22]], solid: .2 },
  beam:     { cat: 'Structure', name: 'H-beam 8 m', mat: 'steel', size: [8, .4, .3], parts: [[0, 0, 0, 8, .05, .3], [0, .35, 0, 8, .05, .3], [0, .05, 0, 8, .3, .05]], tip: 'Bridges 8 m between supports' },
  plate:    { cat: 'Structure', name: 'Armor plate', mat: 'steel', size: [4, 3, .1], parts: box(4, 3, .1) },
  compo:    { cat: 'Structure', name: 'Composite panel', mat: 'composite', size: [4, 3, .3], parts: box(4, 3, .3) },
  twall:    { cat: 'Structure', name: 'Timber wall', mat: 'timber', size: [4, 3, .2], parts: box(4, 3, .2) },
  logs:     { cat: 'Structure', name: 'Log overhead cover', mat: 'timber', size: [4, .5, 4], parts: Array.from({ length: 8 }, (_, i) => [0, 0, -1.75 + i * .5, 4, .5, .47]) },
  catwalk:  { cat: 'Structure', name: 'Steel catwalk', mat: 'steel', size: [4, .1, 2], parts: [[0, 0, 0, 4, .1, 2]], solid: .35 },
  ramp:     { cat: 'Structure', name: 'Stairs', mat: 'concrete', size: [2, 3, 4], parts: Array.from({ length: 8 }, (_, i) => [0, 0, 1.75 - i * .5, 2, (i + 1) * .375, .5]), climb: 1 },

  // Earthworks
  bags:     { cat: 'Earthworks', name: 'Sandbag revetment', mat: 'sandbag', size: [2.4, 1.1, .7], look: 'bags', parts: box(2.4, 1.1, .7), tip: '1.1 m firing height' },
  bagsH:    { cat: 'Earthworks', name: 'Sandbag firing port', mat: 'sandbag', size: [2.4, 2, .9], look: 'bags', parts: [[0, 0, 0, 2.4, 1.1, .9], [-.85, 1.1, 0, .7, .45, .9], [.85, 1.1, 0, .7, .45, .9], [0, 1.55, 0, 2.4, .45, .9]] },
  hesco:    { cat: 'Earthworks', name: 'Hesco barrier', mat: 'earth', size: [4.2, 1.37, 1.06], look: 'hesco', parts: box(4.2, 1.37, 1.06), tip: 'Four-cell unit, 1.37 m high' },
  hescoT:   { cat: 'Earthworks', name: 'Hesco, tall', mat: 'earth', size: [4.2, 2.74, 1.5], look: 'hesco', parts: box(4.2, 2.74, 1.5) },
  gabion:   { cat: 'Earthworks', name: 'Gabion basket', mat: 'earth', size: [2, 1, 1], look: 'gabion', parts: box(2, 1, 1) },
  crib:     { cat: 'Earthworks', name: 'Log crib', mat: 'timber', size: [4, 1.4, 1.2], parts: [[0, 0, -.5, 4, .35, .3], [0, .35, -.5, 4, .35, .3], [0, .7, -.5, 4, .35, .3], [0, 1.05, -.5, 4, .35, .3], [0, 0, .5, 4, .35, .3], [0, .35, .5, 4, .35, .3], [0, .7, .5, 4, .35, .3], [0, 1.05, .5, 4, .35, .3], [0, 0, 0, 3.8, 1.2, .7, 0x6f5f46]], at: 1 },
  bunker:   { cat: 'Earthworks', name: 'Buried bunker', mat: 'concrete', size: [6, 2.9, 6], bury: 2.6, parts: [[-2.75, 0, 0, .5, 2.4, 6], [2.75, 0, 0, .5, 2.4, 6], [0, 0, -2.75, 5, 2.4, .5], [-1.7, 0, 2.75, 1.6, 2.4, .5], [1.7, 0, 2.75, 1.6, 2.4, .5], [0, 2.4, 0, 6, .5, 6]], tip: 'Sunk 2.6 m below grade', shelter: 8 },

  // Obstacles
  wire:     { cat: 'Obstacles', name: 'Concertina wire', mat: 'mesh', size: [5, .95, .95], look: 'wire', parts: [[0, 0, 0, 5, .9, .7]], thin: 1, slow: 1 },
  fence:    { cat: 'Obstacles', name: 'Chain-link fence', mat: 'mesh', size: [4, 2.4, .08], look: 'fence', parts: [[0, 0, 0, 4, 2.4, .06]], thin: 1, cage: 1 },
  teeth:    { cat: 'Obstacles', name: "Dragon's teeth", mat: 'concrete', size: [4, 1.1, 2.4], look: 'teeth', parts: [[-1.4, 0, -.6, .9, 1, .9], [0, 0, .6, .9, 1, .9], [1.4, 0, -.6, .9, 1, .9]], at: 1 },
  hedge:    { cat: 'Obstacles', name: 'Czech hedgehog', mat: 'steel', size: [1.5, 1.3, 1.5], look: 'hedge', parts: [[0, 0, 0, 1, 1.1, 1]], solid: .08, at: 1, thin: 1 },
  jersey:   { cat: 'Obstacles', name: 'Jersey barrier', mat: 'concrete', size: [3.8, .82, .6], parts: [[0, 0, 0, 3.8, .3, .6], [0, .3, 0, 3.8, .52, .28]], at: 1 },
  minesAT:  { cat: 'Traps', name: 'Anti-tank mines', mat: 'steel', size: [4, .12, 4], look: 'mines', parts: [], role: 'mine', mine: { he: 9, veh: 1, n: 4 }, req: 2 },
  minesTR:  { cat: 'Traps', name: 'Tilt-rod mines', mat: 'steel', size: [4, .8, 4], look: 'mines', parts: [], role: 'mine', mine: { he: 14, veh: 1, n: 4, rod: 1 }, req: 3, tip: 'Go off under the belly, where armor is thin' },
  minesSM:  { cat: 'Traps', name: 'Smart mine', mat: 'steel', size: [1.4, .7, 1.4], parts: [[0, 0, 0, .8, .35, .8, OL], [0, .35, 0, .3, .25, .3, DK]], solid: .2, role: 'smart', smart: 16, thin: 1, req: 7, tip: 'Listens for vehicles and fires at the roof within 16 m' },
  minesAP:  { cat: 'Traps', name: 'Anti-personnel mines', mat: 'steel', size: [4, .1, 4], look: 'mines', parts: [], role: 'mine', mine: { he: .25, veh: 0, n: 6 }, req: 2 },
  cage:     { cat: 'Obstacles', name: 'Slat screen', mat: 'mesh', size: [4, 3, .15], look: 'slat', parts: [[0, 0, 0, 4, 3, .1]], thin: 1, cage: 1, tip: 'Sets off RPGs and missiles early' },
  net:      { cat: 'Obstacles', name: 'Drone-cage roof', mat: 'mesh', size: [6, 3, 6], look: 'net', parts: [[0, 2.85, 0, 6, .08, 6], ...legs(6, 2.85, .1)], thin: 1, cage: 1, tip: 'Stops FPV drones before they reach the pit', pass: 1 },

  // Access
  gate:     { cat: 'Access', name: 'Blast gate', mat: 'steel', size: [6, 4, .5], parts: [[-2.7, 0, 0, .6, 4, .5], [2.7, 0, 0, .6, 4, .5], [0, 3.5, 0, 4.8, .5, .5], [0, 0, 0, 4.8, 3.5, .18, 0x6a5b3a]], role: 'gate', power: 3, tip: 'Opens for your own side' },
  shack:    { cat: 'Access', name: 'Guard shack', mat: 'timber', size: [2, 2.5, 2], parts: [[0, 0, -.92, 2, 1.1, .15], [-.92, 0, 0, .15, 1.1, 2], [.92, 0, 0, .15, 1.1, 2], ...legs(2, 2.3, .14), [0, 2.3, 0, 2.3, .18, 2.3, D]], pass: 1 },
  deck:     { cat: 'Access', name: 'Bridge deck', mat: 'steel', size: [4, .4, 8], parts: [[0, 0, 0, 4, .3, 8], [-1.9, .3, 0, .15, .1, 8, YL], [1.9, .3, 0, .15, .1, 8, YL]], role: 'bridge', solid: .3, tip: 'Floats on water; vehicles can cross' },
  pad:      { cat: 'Access', name: 'Pierced-steel pad', mat: 'steel', size: [8, .12, 8], parts: [[0, 0, 0, 8, .1, 8], [0, .1, 0, 5, .02, .5, 0xd8d6c8], [-2.2, .1, 0, .5, .02, 4, 0xd8d6c8], [2.2, .1, 0, .5, .02, 4, 0xd8d6c8]], role: 'farp', solid: .1, flat: 1, tip: 'Rearms helicopters' },

  draw:     { cat: 'Access', name: 'Drawbridge', mat: 'timber', size: [5, .4, 9], parts: [[0, 0, 0, 5, .35, 9], [-2.4, .35, 0, .12, .1, 9, D], [2.4, .35, 0, .12, .1, 9, D]], role: 'bridge', lifts: 1, solid: .5, req: 4, tip: 'Spans a ditch. Select it to raise or lower' },
  tunnel:   { cat: 'Access', name: 'Tunnel entrance', mat: 'concrete', size: [3.4, 2.6, 5], bury: 0, parts: [[-1.5, 0, 0, .4, 2.2, 5], [1.5, 0, 0, .4, 2.2, 5], [0, 2.2, 0, 3.4, .4, 5], [0, 0, -2.3, 2.6, 2.2, .4], [0, .02, -1.6, 2.4, .04, 1.4, DK]], role: 'tunnel', shelter: 4, req: 8, tip: 'Build two or more: infantry can move between them underground' },
  // Utilities
  gen:      { cat: 'Utilities', name: 'Diesel generator', mat: 'steel', size: [2.4, 1.6, 1.2], parts: [[0, .2, 0, 2.4, 1.3, 1.2, OL], [0, 0, 0, 2.2, .2, 1, DK], [.8, 1.5, 0, .15, .5, .15, DK], [-.6, .6, .61, .8, .5, .02, DK]], solid: .15, role: 'gen', gen: 60, heat: .9, req: 6, noise: 1 },
  fuel:     { cat: 'Utilities', name: 'Fuel bladder', mat: 'fabric', size: [4, 1, 3], look: 'bladder', parts: [[0, 0, 0, 4, .9, 3]], role: 'fuel', fuel: 1500, boom: 14, req: 4 },
  water:    { cat: 'Utilities', name: 'Water tank', mat: 'steel', size: [2.2, 2.4, 2.2], look: 'tank', parts: [[0, 0, 0, 2.2, 2.4, 2.2]], solid: .1, role: 'water', req: 3, tip: 'Rested, watered troops tire more slowly' },
  tent:     { cat: 'Buildings', name: 'Troop tent', mat: 'fabric', size: [5, 2.6, 4], parts: [[0, 0, 0, 5, 1.5, 4, 0x77754f], [0, 1.5, 0, 5, .6, 2.6, 0x77754f], [0, 2.1, 0, 5, .5, 1.1, 0x77754f]], solid: .06, role: 'rest', req: 1, tip: 'Quick shelter. Stops rain, not bullets' },
  comm:     { cat: 'Utilities', name: 'Radio mast', mat: 'steel', size: [1.6, 13, 1.6], parts: [[0, 0, 0, 1.4, 1.1, 1.4, OL], [0, 1.1, 0, .22, 11.4, .22, 0x9a3a2e], [0, 9.6, 0, 1.2, .9, .5, 0xd8d6c8], [0, 7.4, .3, .9, .7, .3, 0xd8d6c8]], solid: .3, role: 'comm', power: 2, req: 8, tip: 'Links bases. Without it an enemy base fights alone' },
  cable:    { cat: 'Utilities', name: 'Power pole', mat: 'timber', size: [1.6, 6, .3], parts: [[0, -.8, 0, .24, 6.8, .24], [0, 5.3, 0, 1.6, .14, .14]], solid: .8, role: 'pole', tip: 'With the cable rule on, power only reaches 30 m from a pole or generator' },
  refinery: { cat: 'Utilities', name: 'Fuel refinery', mat: 'steel', size: [5, 6, 4], parts: [[0, 0, 0, 5, .3, 4, 0x9c988c], [-1.5, .3, 0, 1.6, 5.4, 1.6, 0x8a9688], [.6, .3, -1, 1, 3.4, 1, 0x8a9688], [1.8, .3, .8, 1.2, 2.2, 1.2, 0x7f8a7c], [0, 2.4, 0, 3.4, .15, .15, DK]], solid: .12, role: 'refine', power: 10, boom: 20, heat: .8, req: 14, tip: 'Makes 4 L of fuel a second' },
  latrine:  { cat: 'Utilities', name: 'Latrine block', mat: 'timber', size: [3, 2.4, 1.6], parts: [[0, 0, .7, 3, 2.2, .12], [-1.45, 0, 0, .12, 2.2, 1.5], [1.45, 0, 0, .12, 2.2, 1.5], [0, 0, 0, .1, 2.2, 1.4], [0, 2.2, 0, 3.2, .12, 1.8, D]], role: 'san', req: 1, tip: 'Without one, a big garrison gets sick and tires' },
  light:    { cat: 'Utilities', name: 'Searchlight', mat: 'steel', size: [.9, 4.4, .9], parts: [[0, 0, 0, .7, .3, .7, DK], [0, .3, 0, .14, 3.4, .14], [0, 3.6, 0, .9, .7, .6, DK], [0, 3.7, -.31, .7, .5, .04, 0xfff2c8]], solid: .1, role: 'light', power: 5, req: 2 },

  // Support
  cp:       { cat: 'Support', name: 'Command post', mat: 'concrete', size: [7, 3.4, 6], parts: [[0, 0, -2.75, 7, 2.6, .5], [-3.25, 0, 0, .5, 2.6, 6], [3.25, 0, 0, .5, 2.6, 6], [-2.1, 0, 2.75, 2.3, 2.6, .5], [2.1, 0, 2.75, 2.3, 2.6, .5], [0, 2.6, 0, 7.4, .8, 6.4], [2.4, 3.4, -1.8, .08, 4, .08, DK], [-2.4, 3.4, -1.8, .08, 3, .08, DK], [0, 0, -.4, 2.4, .9, 1.2, 0x4d4a3c]], role: 'cp', power: 10, req: 25, shelter: 6, sensor: { t: 'eo', r: 120, h: 4 }, tip: 'Lose it and your map picture degrades' },
  ammo:     { cat: 'Support', name: 'Ammunition magazine', mat: 'concrete', size: [5, 2.8, 5], bury: 1.4, parts: [[0, 0, -2.3, 5, 2.3, .4], [-2.3, 0, 0, .4, 2.3, 5], [2.3, 0, 0, .4, 2.3, 5], [0, 2.3, 0, 5, .5, 5], [-1, 0, -1, 1.6, 1, 1.4, OL], [1, 0, -1, 1.4, .7, 1.4, OL]], role: 'ammo', boom: 60, req: 10, tip: 'Rearms troops within 70 m; explodes if breached' },
  aid:      { cat: 'Support', name: 'Aid station', mat: 'fabric', size: [6, 2.8, 5], look: 'tent', parts: [[0, 0, 0, 6, 2, 5, 0x7b7f62]], role: 'aid', power: 4, req: 8, pass: 0, cross: 1 },
  barracks: { cat: 'Support', name: 'Sleeping quarters', mat: 'timber', size: [8, 3, 5], parts: [[0, 0, -2.4, 8, 2.4, .2], [-3.9, 0, 0, .2, 2.4, 5], [3.9, 0, 0, .2, 2.4, 5], [-2.4, 0, 2.4, 3.2, 2.4, .2], [2.4, 0, 2.4, 3.2, 2.4, .2], [0, 2.4, 0, 8.4, .2, 5.4, D]], role: 'rest', power: 3, req: 6 },
  kitchen:  { cat: 'Support', name: 'Field kitchen', mat: 'steel', size: [3, 2.6, 2], parts: [[0, 0, 0, 3, 1.1, 1.4, 0x9a9c94], ...legs(2, 2.3, .1), [0, 2.3, 0, 3.2, .1, 2.2, OL], [.9, 1.1, 0, .2, 1.4, .2, DK]], solid: .06, role: 'food', heat: .5, req: 4 },
  shop:     { cat: 'Support', name: 'Vehicle workshop', mat: 'steel', size: [8, 5, 8], parts: [...legs(8, 4.6, .3), [0, 4.6, 0, 8.4, .2, 8.4, D], [0, 4, 0, 8, .3, .3, YL], [-3, 0, -3, 1.6, 1, 1, RD]], solid: .12, role: 'shop', power: 12, req: 14, pass: 1, tip: 'Repairs vehicles within 14 m' },
  range:    { cat: 'Support', name: 'Training yard', mat: 'timber', size: [6, 2, 6], parts: [[-2.5, 0, 0, .15, 2, 6], [2.5, 0, 0, .15, 2, 6], [0, 0, -2, 3, 1.7, .12, 0xc9bb98], [0, 0, 1, 2, 1.2, .12]], role: 'train', req: 5, pass: 1 },
  yard:     { cat: 'Support', name: 'Prefab yard', mat: 'steel', size: [8, 4, 6], parts: [[0, 0, 0, 8, .2, 6, 0x9c988c], ...legs(6, 3.6, .25), [0, 3.6, 0, 6, .3, .4, YL], [2, .2, 0, 2.2, 1, 1.6, 0xb9b5aa], [-2, .2, 1, 2, .7, 1, D]], solid: .1, role: 'yard', power: 14, req: 12, pass: 1, tip: 'Turns funds into concrete and steel over time' },

  cache:    { cat: 'Support', name: 'Buried cache', mat: 'timber', size: [2, .5, 1.4], parts: [[0, -.5, 0, 2, .75, 1.4]], role: 'ammo', cacheOnly: 1, camo: 2, req: 4, tip: 'Small hidden ammunition point you can place anywhere' },
  printer:  { cat: 'Support', name: 'Drone workshop', mat: 'steel', size: [5, 3, 3], parts: [[0, 0, 0, 5, 2.6, 3, OL], [0, 2.6, 0, 5.2, .2, 3.2, D], [-1, .4, -1.52, 1.4, 1.4, .05, GL]], solid: .1, role: 'print', power: 10, req: 16, tip: 'Prints a strike drone every 45 seconds' },
  speaker:  { cat: 'Support', name: 'Loudspeaker post', mat: 'steel', size: [1.4, 4.4, 1.4], parts: [[0, 0, 0, .9, .6, .9, OL], [0, .6, 0, .16, 3, .16], [-.4, 3.4, -.3, .6, .6, .7, DK], [.4, 3.4, -.3, .6, .6, .7, DK]], solid: .12, role: 'psy', power: 3, req: 6, tip: 'Wears down enemy morale within 120 m' },
  crane:    { cat: 'Support', name: 'Tower crane', mat: 'steel', size: [3, 16, 3], parts: [[0, -.5, 0, 3, 1, 3, 0x8d8f8a], ...[-.5, .5].flatMap(x => [-.5, .5].map(z => [x, .5, z, .14, 14, .14, YL])), [0, 14.5, -5, 1, 1, 14, YL], [0, 14.5, 4, 1, 1, 5, YL], [0, 13.6, 5.6, 1.6, 1.8, 1.6, 0x8d8f8a], [0, 5, -10, .05, 9.5, .05, DK]], solid: .06, role: 'crane', power: 8, req: 10, tip: 'Building goes twice as fast within 45 m' },
  mask:     { cat: 'Deception', name: 'Noise generator', mat: 'steel', size: [1.6, 1.6, 1.6], parts: [[0, 0, 0, 1.4, 1, 1.4, OL], [0, 1, 0, .9, .6, .9, DK]], solid: .15, role: 'mask', power: 4, req: 6, tip: 'Covers the sound of guns and engines within 60 m' },
  pump:     { cat: 'Utilities', name: 'Sump pump', mat: 'steel', size: [1.2, 1.1, 1], parts: [[0, 0, 0, 1, .8, .8, 0x3f6f8a], [.4, .8, 0, .2, .3, .2, DK]], solid: .15, role: 'pump', power: 2, req: 2, tip: 'Keeps trenches dry within 35 m in heavy rain' },
  hatch:    { cat: 'Access', name: 'Escape hatch', mat: 'steel', size: [1.3, .35, 1.3], parts: [[0, 0, 0, 1.3, .2, 1.3, DK], [0, .2, 0, .9, .12, .9, OL]], solid: .4, role: 'hatch', req: 2, tip: 'Crews within 9 m get out alive when their position collapses' },
  flag:     { cat: 'Support', name: 'Flagpole', mat: 'steel', size: [2, 9, .3], parts: [[-.9, -.5, 0, .1, 9.4, .1, 0xb8bbb4], [.05, 7.2, 0, 1.8, 1.2, .04, 0x2f5f8f], [.05, 7.6, .001, 1.8, .4, .05, 0xf0ead8]], solid: .3, thin: 1, role: 'flag', tip: 'Steadies nearby troops' },
  sign:     { cat: 'Support', name: 'Warning sign', mat: 'timber', size: [1.6, 2, .15], parts: [[-.6, -.4, 0, .1, 2.2, .1], [.6, -.4, 0, .1, 2.2, .1], [0, 1, 0, 1.6, .9, .06, YL], [0, 1.35, -.035, 1.1, .16, .02, DK]], thin: 1, role: 'sign' },

  // Sensors
  tower:    { cat: 'Sensors', name: 'Observation tower', mat: 'timber', size: [3, 8.4, 3], parts: [...legs(3, 6, .24), [0, 3, 0, 2.7, .12, .12], [0, 3, 1.3, 2.7, .12, .12], [0, 6, 0, 3, .2, 3], [0, 6.2, -1.42, 3, 1, .14], [0, 6.2, 1.42, 3, 1, .14], [-1.42, 6.2, 0, .14, 1, 3], [1.42, 6.2, 0, .14, 1, 3], [-1.3, 7.2, -1.3, .12, 1, .12], [1.3, 7.2, 1.3, .12, 1, .12], [-1.3, 7.2, 1.3, .12, 1, .12], [1.3, 7.2, -1.3, .12, 1, .12], [0, 8.2, 0, 3.4, .15, 3.4, D]], sensor: { t: 'eo', r: 240, h: 7.4 }, req: 4, pass: 1 },
  mast:     { cat: 'Sensors', name: 'Thermal mast', mat: 'steel', size: [1.4, 12, 1.4], parts: [[0, 0, 0, 1.4, .5, 1.4, DK], [0, .5, 0, .25, 5, .25], [0, 5.5, 0, .16, 5.5, .16], [0, 11, 0, .6, .7, .6, DK], [0, 11.2, -.31, .35, .35, .05, GL]], solid: .15, sensor: { t: 'thermal', r: 300, h: 11.4 }, power: 6, req: 12, tip: 'Sees heat through darkness' },
  aero:     { cat: 'Sensors', name: 'Tethered aerostat', mat: 'fabric', size: [3, 46, 3], look: 'aerostat', parts: [[0, 0, 0, 2.4, 1, 2.4, OL]], sensor: { t: 'thermal', r: 420, h: 44 }, power: 8, req: 22, tip: 'Eyes at 45 m. Visible to everyone' },
  radar:    { cat: 'Sensors', name: 'Search radar', mat: 'steel', size: [3, 5.4, 3], parts: [[0, 0, 0, 2.8, 1.3, 2.8, OL], [0, 1.3, 0, .5, 1.6, .5, DK]], spin: [[0, 2.9, 0, 3.4, 1.9, .25, 0x8b907c], [0, 3.1, .3, .4, .4, .5, DK]], solid: .12, sensor: { t: 'radar', r: 520, h: 4 }, power: 18, req: 24, emit: 1, tip: 'Finds aircraft, shells and moving vehicles. It can be tracked' },
  passive:  { cat: 'Sensors', name: 'Passive radar', mat: 'steel', size: [2, 5, 2], parts: [[0, 0, 0, 1.2, .8, 1.2, OL], [0, .8, 0, .16, 4, .16], [0, 4.2, 0, 2, .08, .08, DK], [0, 3.6, 0, 1.6, .08, .08, DK], [0, 3, 0, 1.2, .08, .08, DK]], solid: .1, sensor: { t: 'passive', r: 380, h: 4.5 }, power: 5, req: 20, tip: 'Finds aircraft without transmitting' },
  acou:     { cat: 'Sensors', name: 'Acoustic array', mat: 'steel', size: [1.6, 1.8, 1.6], parts: [[0, 0, 0, .1, 1.7, .1], [0, 1.2, 0, 1.6, .06, .06, DK], [0, 1.2, 0, .06, .06, 1.6, DK], [.8, 1.1, 0, .22, .22, .22, DK], [-.8, 1.1, 0, .22, .22, .22, DK], [0, 1.1, .8, .22, .22, .22, DK], [0, 1.1, -.8, .22, .22, .22, DK]], solid: .1, sensor: { t: 'acoustic', r: 480, h: 1.5 }, power: 1, req: 6, tip: 'Locates gunfire and mortars by sound' },
  seis:     { cat: 'Sensors', name: 'Buried seismic sensor', mat: 'steel', size: [.5, .1, .5], parts: [[0, 0, 0, .4, .08, .4, 0x55503f]], sensor: { t: 'seismic', r: 45, h: .3 }, req: 2 },
  sigint:   { cat: 'Sensors', name: 'Signals intercept mast', mat: 'steel', size: [2, 9, 2], parts: [[0, 0, 0, 1.8, 1.2, 1.8, OL], [0, 1.2, 0, .2, 7.6, .2], [0, 7, 0, 1.8, .07, .07, DK], [0, 7.8, 0, .07, .07, 1.8, DK], [0, 6, 0, .07, .07, 1.4, DK]], solid: .12, sensor: { t: 'sigint', r: 600, h: 8.5 }, power: 6, req: 16, tip: 'Locates radars, radios and command posts' },
  jam:      { cat: 'Sensors', name: 'Drone jammer', mat: 'steel', size: [1.4, 3.6, 1.4], parts: [[0, 0, 0, 1.4, 1, 1.4, OL], [0, 1, 0, .2, 1.6, .2], [-.35, 2.4, 0, .18, 1.1, .18, DK], [0, 2.4, 0, .18, 1.1, .18, DK], [.35, 2.4, 0, .18, 1.1, .18, DK]], solid: .15, role: 'jam', jam: 110, power: 14, emit: 1, req: 14, tip: 'Cuts radio drones within 110 m. Fiber drones ignore it' },

  spoof:    { cat: 'Sensors', name: 'GPS spoofer', mat: 'steel', size: [1.4, 3.4, 1.4], parts: [[0, 0, 0, 1.4, 1, 1.4, OL], [0, 1, 0, .14, 1.6, .14], [0, 2.6, 0, .9, .5, .9, 0xd8d6c8]], solid: .15, role: 'spoof', spoof: 170, power: 10, emit: 1, req: 14, tip: 'Pulls enemy drones and bombs off course within 170 m' },
  dazz:     { cat: 'Lasers', name: 'Laser dazzler', mat: 'steel', size: [1.3, 2.2, 1.3], parts: [[0, 0, 0, 1.3, .9, 1.3, OL], [0, .9, 0, .7, .7, .9, DK], [0, 1.1, -.46, .35, .35, .05, 0x9fe08a]], solid: .2, role: 'dazz', dazz: 130, power: 9, req: 16, tip: 'Blinds missile seekers and optics within 130 m' },
  // Deception
  camo:     { cat: 'Deception', name: 'Camouflage net', mat: 'fabric', size: [8, 3.6, 8], look: 'camo', parts: [...legs(8, 3.2, .08)], role: 'camo', camo: 8, pass: 1, thin: 1, req: 1 },
  tcamo:    { cat: 'Deception', name: 'Thermal blanket net', mat: 'fabric', size: [8, 3.6, 8], look: 'camo', parts: [...legs(8, 3.2, .08)], role: 'camo', camo: 8, thermal: 1, pass: 1, thin: 1, req: 4 },
  acamo:    { cat: 'Deception', name: 'Adaptive camouflage panels', mat: 'fabric', size: [10, 3.8, 10], look: 'camo', parts: [...legs(10, 3.4, .1)], role: 'camo', camo: 10, thermal: 1, adapt: 1, pass: 1, thin: 1, power: 4, req: 12, tip: 'Hides sight and heat while powered' },
  dTrench:  { cat: 'Deception', name: 'False trench', mat: 'fabric', size: [10, .1, 1.8], parts: [[0, 0, 0, 10, .05, 1.8, 0x2e2a20], [0, 0, -1, 10, .16, .3, 0x7a6442], [0, 0, 1, 10, .16, .3, 0x7a6442]], role: 'decoy', thin: 1, flat: 1, req: 1, tip: 'Painted cloth that draws enemy shells' },
  dTank:    { cat: 'Deception', name: 'Inflatable tank', mat: 'fabric', size: [3.6, 2.4, 7], look: 'decoy', parts: [[0, 0, 0, 3.5, 1.3, 6.6]], role: 'decoy', decoy: 'mbt', heat: .6, req: 2 },
  dEmit:    { cat: 'Deception', name: 'Decoy emitter', mat: 'steel', size: [1.2, 3, 1.2], parts: [[0, 0, 0, 1.2, .8, 1.2, OL], [0, .8, 0, .1, 2, .1], [0, 2.4, 0, 1, .5, .1, DK]], solid: .1, role: 'decoy', emit: 1, power: 2, req: 3 },
  smokeG:   { cat: 'Deception', name: 'Smoke generator', mat: 'steel', size: [1.2, 1, .8], parts: [[0, 0, 0, 1.2, .8, .8, OL], [.4, .8, 0, .2, .3, .2, DK]], solid: .15, role: 'smoke', req: 3, tip: 'Select it to switch smoke on or off' },

  // Weapons
  eHmg:     { cat: 'Weapons', name: 'Heavy machine gun nest', mat: 'sandbag', size: [3, 1.5, 3], look: 'bags', parts: [[0, 0, -1.2, 3, 1, .6], [-1.2, 0, 0, .6, 1, 1.8], [1.2, 0, 0, .6, 1, 1.8]], role: 'gun', wpn: ['hmg'], crew: 2, muz: 1.45, req: 8, barrel: 1.6 },
  eAtgm:    { cat: 'Weapons', name: 'Anti-tank missile post', mat: 'sandbag', size: [3, 1.5, 3], look: 'bags', parts: [[0, 0, -1.2, 3, .9, .6], [-1.2, 0, 0, .6, .9, 1.8], [1.2, 0, 0, .6, .9, 1.8]], role: 'gun', wpn: ['atgm'], crew: 2, muz: 1.4, req: 14, barrel: 1.3, fat: .24 },
  eAc:      { cat: 'Weapons', name: '30 mm cupola', mat: 'steel', size: [2.6, 2, 2.6], parts: [[0, 0, 0, 2.6, .9, 2.6, OL]], solid: .3, role: 'gun', wpn: ['ac30'], crew: 2, muz: 1.5, req: 18, barrel: 2.6, head: 1, power: 4 },
  eMortar:  { cat: 'Weapons', name: '120 mm mortar pit', mat: 'sandbag', size: [4, 1.2, 4], look: 'bags', bury: .5, parts: [[0, 0, -1.7, 4, 1, .6], [0, 0, 1.7, 1.6, 1, .6], [-1.7, 0, 0, .6, 1, 2.8], [1.7, 0, 0, .6, 1, 2.8]], role: 'gun', wpn: ['mortar'], crew: 3, muz: 1.4, req: 14, barrel: 1.7, tilt: 1.05 },
  eHow:     { cat: 'Weapons', name: '155 mm howitzer', mat: 'steel', size: [3, 2.2, 6], parts: [[-.95, 0, 0, .35, 1.1, 1.1, DK], [.95, 0, 0, .35, 1.1, 1.1, DK], [0, .5, 0, 1.6, .5, 1.4, OL], [-.6, .1, 2, .25, .25, 3.4, OL], [.6, .1, 2, .25, .25, 3.4, OL]], solid: .3, role: 'gun', wpn: ['how155'], crew: 5, muz: 1.5, req: 28, barrel: 5, tilt: .7, fat: .2 },
  eAgl:     { cat: 'Weapons', name: '40 mm grenade launcher nest', mat: 'sandbag', size: [3, 1.5, 3], look: 'bags', parts: [[0, 0, -1.2, 3, 1, .6], [-1.2, 0, 0, .6, 1, 1.8], [1.2, 0, 0, .6, 1, 1.8]], role: 'gun', wpn: ['agl40'], rounds: 240, crew: 2, muz: 1.45, req: 12, barrel: .9, fat: .2, tip: 'Grenades burst over people hiding behind cover' },
  eAb35:    { cat: 'Weapons', name: '35 mm airburst cannon', mat: 'steel', size: [2.8, 2, 2.8], parts: [[0, 0, 0, 2.8, .9, 2.8, OL]], solid: .3, role: 'gun', wpn: ['ab35'], rounds: 420, crew: 2, muz: 1.6, req: 26, barrel: 3, head: 1.05, fat: .13, power: 5, tip: 'Shells burst beside drones and above trenches' },
  eTwin:    { cat: 'Weapons', name: 'Twin 35 mm radar anti-air gun', mat: 'steel', size: [3.6, 2.6, 3.6], parts: [[0, 0, 0, 3.6, .8, 3.6, OL], [0, .8, 1.2, 1.2, 1.5, .8, DK], [0, 2.1, 1.2, 1.7, .5, .2, 0xbfc4bd]], solid: .25, role: 'gun', wpn: ['aa35'], rounds: 900, crew: 2, muz: 1.9, req: 34, barrel: 3.4, head: 1.2, fat: .14, twin: 1, power: 9, emit: 1, sensor: { t: 'radar', r: 320, h: 3 }, tip: 'Own radar, 560 m reach' },
  eRws:     { cat: 'Weapons', name: 'Remote weapon station', mat: 'steel', size: [1.4, 1.5, 1.4], parts: [[0, 0, 0, 1.2, .5, 1.2, DK], [0, .5, 0, .5, .5, .5, OL]], solid: .3, role: 'gun', wpn: ['hmg'], rounds: 900, crew: 0, rws: 60, muz: 1.35, req: 13, barrel: 1.4, head: .62, power: 2, thermal: 1, tip: 'Nobody at the gun. Runs from a command post or a bunker within 60 m' },
  eMini:    { cat: 'Weapons', name: 'Rotary minigun pod', mat: 'steel', size: [1.8, 1.6, 1.8], parts: [[0, 0, 0, 1.8, .7, 1.8, OL]], solid: .3, role: 'gun', wpn: ['mini'], rounds: 5000, crew: 1, muz: 1.3, req: 15, barrel: 1.3, fat: .26, head: .7, power: 2, tip: '1,500 rounds a minute, and hungry for ammunition' },
  eRailB:   { cat: 'Weapons', name: 'Railgun battery', mat: 'steel', size: [5, 3, 6], parts: [[0, 0, 0, 5, 1, 6, OL], [-1.9, 1, 1.9, .9, 1.4, 1.6, 0x3f7fb0], [1.9, 1, 1.9, .9, 1.4, 1.6, 0x3f7fb0]], solid: .3, role: 'gun', wpn: ['rail2'], rounds: 120, crew: 0, muz: 2.5, req: 90, barrel: 7, fat: .42, head: 1.5, power: 70, needs: 1, thermal: 1, tip: 'One shot every 8 s. Dead without its 70 kW' },
  eSiege:   { cat: 'Weapons', name: '203 mm siege howitzer', mat: 'steel', size: [4.4, 2.8, 8], parts: [[-1.4, 0, 0, .6, 1.5, 3, DK], [1.4, 0, 0, .6, 1.5, 3, DK], [0, .6, .3, 2.4, .7, 2.4, OL], [0, .1, 3, 1.4, .4, 3, OL]], solid: .35, role: 'gun', wpn: ['how203'], rounds: 14, crew: 8, muz: 2, req: 65, barrel: 7, tilt: .75, fat: .36, tip: 'Breaks concrete. Slow, loud and easy to locate' },
  eCat:     { cat: 'Weapons', name: 'Barrel-bomb catapult', mat: 'timber', size: [3.4, 2.6, 5], parts: [[-1.4, 0, 0, .3, .5, 5], [1.4, 0, 0, .3, .5, 5], [-1.4, .5, -.6, .25, 1.9, .25], [1.4, .5, -.6, .25, 1.9, .25], [0, 2.1, -.6, 2.8, .25, .25], [0, .5, 1.5, 1, .9, 1, 0x6e4a2c]], role: 'gun', wpn: ['barrel'], rounds: 12, crew: 3, muz: 2.4, req: 9, barrel: 3.4, tilt: .9, fat: .24, tip: 'Throws fire barrels 230 m. Crude and cheap' },
  eTorp:    { cat: 'Weapons', name: 'Coastal torpedo tubes', mat: 'steel', size: [3.4, 2, 7], parts: [[0, 0, .6, 3.2, .6, 5, OL], [-.8, .6, 0, 1, 1, 6.6, DK], [.8, .6, 0, 1, 1, 6.6, DK]], solid: .25, role: 'gun', wpn: ['torp'], rounds: 6, crew: 3, muz: 1.3, req: 32, barrel: 1, fat: .5, tip: 'Place at the water. Hunts ships in deep water' },
  eCrkt:    { cat: 'Weapons', name: 'Coastal rocket battery', mat: 'steel', size: [3, 2.4, 4], parts: [[0, 0, 0, 3, .9, 4, OL]], solid: .25, role: 'gun', wpn: ['crkt'], rounds: 40, crew: 3, muz: 1.9, req: 26, barrel: 2.2, fat: .9, tilt: .1, head: 1, tip: 'Fires straight at landing craft and beaches' },
  eNet:     { cat: 'Countermeasures', name: 'Anti-drone net launcher', mat: 'steel', size: [1.6, 2, 1.6], parts: [[0, 0, 0, 1.6, .6, 1.6, OL], [0, .6, 0, .9, 1, .9, DK], [0, 1.1, -.5, .7, .5, .4, 0xc7c2ae]], solid: .2, role: 'net', net: { r: 62, n: 8 }, power: 2, req: 14, tip: 'Catches drones whole. Captured drones lead to their pilots' },
  eHpm:     { cat: 'Countermeasures', name: 'Microwave drone defense', mat: 'steel', size: [3.4, 4, 3], parts: [[0, 0, 0, 3.4, 1, 3, OL], [0, 1, 0, .8, .8, .8, DK], [0, 1.8, -.3, 3, 2.1, .4, 0xd8d6c8]], solid: .2, role: 'hpm', hpm: { r: 170, a: 1.05 }, power: 45, req: 48, tip: 'One pulse drops every drone in front of it. Needs 5 s to recharge' },
  eSonic:   { cat: 'Countermeasures', name: 'Sound denial array', mat: 'steel', size: [2, 2.6, 1.2], parts: [[0, 0, 0, 1.2, .8, 1.2, DK], [0, .8, 0, .3, .5, .3, DK], [0, 1.2, -.2, 1.9, 1.4, .3, 0x2b2d28]], solid: .2, role: 'lrad', lrad: { r: 95, a: .6 }, power: 6, req: 12, tip: 'Painful sound pins and breaks infantry in front of it. Ear-safe for your side' },
  lzCiws:   { cat: 'Lasers', name: 'Close-in laser', mat: 'steel', size: [2.6, 3.4, 2.6], parts: [[0, 0, 0, 2.6, 1.2, 2.6, OL], [0, 1.2, 0, 1, .5, 1, DK], [0, 1.7, 0, 1.4, 1.5, 1.5, 0xd8d6c8], [0, 2.1, -.78, .7, .7, .08, GL]], solid: .25, role: 'laser', laser: { r: 210, kw: 4.2, drone: 1, shell: 1, air: 1, cool: 1 }, power: 42, heat: .8, req: 46, tip: 'Burns drones, mortar bombs and missiles fast, then has to cool' },
  minesEFP: { cat: 'Traps', name: 'Acoustic smart mine', mat: 'steel', size: [1.2, .8, 1.2], parts: [[0, 0, 0, .7, .15, .7, OL], [0, .15, 0, .45, .4, .45, DK], [.2, .5, .1, .04, .3, .04, DK]], solid: .2, role: 'efp', efp: 46, thin: 1, req: 9, tip: 'Sleeps until it hears an engine, then fires a slug at the vehicle from up to 46 m' },
  foamB:    { cat: 'Obstacles', name: 'Foam barrier', mat: 'fabric', size: [4, 1.7, 2.2], parts: [[0, 0, 0, 4, 1.1, 2.2, 0xe6dcae], [0, 1.1, 0, 3, .6, 1.5, 0xf0e8c2]], foamy: 300, req: 2, tip: 'Hardens at once and crumbles after five minutes' },
  eSam:     { cat: 'Weapons', name: 'Short-range air defense', mat: 'steel', size: [2.4, 2.6, 2.4], parts: [[0, 0, 0, 2.4, 1, 2.4, OL]], solid: .2, role: 'gun', wpn: ['sam'], crew: 2, muz: 1.8, req: 22, barrel: 1.9, fat: .6, tilt: .35, head: 1, power: 6 },
  eAps:     { cat: 'Weapons', name: 'Active protection post', mat: 'steel', size: [1.6, 2, 1.6], parts: [[0, 0, 0, 1.6, .9, 1.6, OL], [0, .9, 0, .9, .8, .9, DK], [0, 1.2, -.46, .5, .3, .06, GL]], solid: .2, role: 'aps', aps: { r: 28, n: 8 }, power: 6, req: 20, tip: 'Intercepts missiles and drones within 28 m; 8 shots' },
  eRobot:   { cat: 'Weapons', name: 'Robotic sentry gun', mat: 'steel', size: [1.4, 1.7, 1.4], parts: [[0, 0, 0, 1.2, .3, 1.2, DK], [0, .3, 0, .3, .7, .3]], solid: .3, role: 'gun', wpn: ['mg'], crew: 0, muz: 1.3, power: 3, req: 12, barrel: 1, head: .6 },

  eCoast:   { cat: 'Weapons', name: '130 mm coastal gun', mat: 'concrete', size: [6, 3.4, 6], parts: [[0, -.6, 0, 6, 1.6, 6], [0, 1, 0, 3, .4, 3, D]], role: 'gun', wpn: ['coast130'], crew: 5, muz: 2.5, req: 34, barrel: 6.5, fat: .3, head: 1.6, look: 'plain', thermal: 1, tip: 'Flat-shooting heavy gun for boats and armor' },
  eLrad:    { cat: 'Weapons', name: 'Long-range air defense', mat: 'steel', size: [3.4, 3.4, 8], parts: [[0, .5, 0, 2.8, .5, 8, OL], [0, 1, -2.8, 2.6, 1.6, 1.8, OL], ...[-3, -1, 1, 3].flatMap(z => [[-1.3, 0, z, .4, 1, 1, DK], [1.3, 0, z, .4, 1, 1, DK]])], solid: .15, role: 'gun', wpn: ['aam'], crew: 3, muz: 2.9, barrel: 4, fat: .7, tilt: .8, head: .9, sam: 1, power: 8, req: 40, tip: 'Reaches 700 m. Shares targets with every radar' },
  // Sandbox only
  eSuper:   { cat: 'Megastructure', name: '800 mm rail gun, "Big Dora"', mat: 'steel', size: [8, 7, 26], parts: [[-2.4, 0, 0, 1.2, 1.4, 26, DK], [2.4, 0, 0, 1.2, 1.4, 26, DK], [0, 1.4, 0, 6.6, 2.2, 22, OL], [0, 3.6, 4, 5, 1.6, 8, OL]], solid: .3, role: 'gun', wpn: ['how800'], crew: 0, muz: 6.2, barrel: 24, tilt: .55, fat: 1.4, head: 2.6, look: 'plain', sand: 1, tip: 'Five-ton shells on rails' },
  tower20:  { cat: 'Megastructure', name: 'Titan wall block', mat: 'concrete', size: [12, 24, 6], parts: box(12, 24, 6), sand: 1, far: 1 },
  float:    { cat: 'Megastructure', name: 'Sky-fort platform', mat: 'steel', size: [16, 2, 16], parts: [[0, .8, 0, 16, 1.2, 16], [0, 0, 0, 10, .8, 10, D], [-6, 0, -6, 2, .8, 2, 0x5fc4d6], [6, 0, -6, 2, .8, 2, 0x5fc4d6], [-6, 0, 6, 2, .8, 2, 0x5fc4d6], [6, 0, 6, 2, .8, 2, 0x5fc4d6]], sand: 1, floats: 1, lift: 30, tip: 'Hangs 30 m up, or stacks on another piece' },
  hulk:     { cat: 'Scenery', name: 'Gutted aircraft', mat: 'steel', size: [20, 5, 20], parts: [[0, 1, 0, 2.6, 2.6, 18, 0x9aa09a], [0, 1.6, -9.6, 1.6, 1.6, 1.6, 0x7c827c], [-6, 1.6, 1, 9.5, .3, 3.4, 0x8d938d], [5, 1.3, 1.4, 7, .3, 3.2, 0x8d938d], [0, 3.5, 8, .25, 3, 2.6, 0x8d938d], [0, 0, -5, .4, 1, .4, DK], [-2.4, 0, 2, .4, 1.3, .4, DK], [2.4, 0, 2, .4, 1.3, .4, DK]], solid: .08, tip: 'Cover from view, little else' },
  cont:     { cat: 'Scenery', name: 'Shipping container', mat: 'steel', size: [2.5, 2.6, 6.1], parts: [[0, 0, 0, 2.44, 2.6, 6.1, 0x8a4a34]], solid: .1, tip: 'Stack them for a quick wall' },
  contS:    { cat: 'Scenery', name: 'Container stack', mat: 'steel', size: [5.2, 7.8, 12.4], parts: [[-1.3, 0, 0, 2.44, 2.55, 12.2, 0x8a4a34], [1.3, 0, 0, 2.44, 2.55, 12.2, 0x3f5f78], [-1.3, 2.6, 0, 2.44, 2.55, 12.2, 0x4f6a48], [1.3, 2.6, 0, 2.44, 2.55, 12.2, 0x9a8a4a], [1.3, 5.2, 0, 2.44, 2.55, 12.2, 0x8a4a34]], solid: .1 },
  gantry:   { cat: 'Scenery', name: 'Gantry crane', mat: 'steel', size: [26, 24, 10], parts: [[-12, 0, -4, 1, 20, 1, 0xc2772e], [-12, 0, 4, 1, 20, 1, 0xc2772e], [12, 0, -4, 1, 20, 1, 0xc2772e], [12, 0, 4, 1, 20, 1, 0xc2772e], [0, 20, -2, 26, 1.6, 1.2, 0xc2772e], [0, 20, 2, 26, 1.6, 1.2, 0xc2772e], [3, 21.6, 0, 4, 2.2, 4, 0x6a6f70], [3, 12, 0, .15, 8, .15, DK]], solid: .12, pass: 1, tip: 'You can walk and drive under it' },
  otank:    { cat: 'Scenery', name: 'Oil storage tank', mat: 'steel', size: [10, 8, 10], parts: [[0, 0, 0, 7.4, 7.6, 9.8, 0xb9b7a8], [0, 0, 0, 9.8, 7.6, 7.4, 0xb9b7a8], [0, 7.6, 0, 7, .3, 7, 0x8f8d80], [4.9, 0, 0, .6, 7.8, .6, DK]], solid: .06, role: 'fuel', fuel: 4000, boom: 34, heat: .3, req: 10, tip: 'Holds 4,000 L and burns fiercely' },
  derrick:  { cat: 'Scenery', name: 'Oil pump', mat: 'steel', size: [3, 7, 9], parts: [[0, 0, 0, 2.4, .5, 8, 0x5b5f58], [-.7, .5, 0, .3, 5, .5, 0xb5432c], [.7, .5, 0, .3, 5, .5, 0xb5432c], [0, 5.5, -.6, .6, .7, 8, 0xb5432c], [0, 4.2, -4.3, .8, 2, .8, DK], [0, .5, 2.6, 1.6, 2, 1.6, DK]], solid: .15 },
  bigpipe:  { cat: 'Scenery', name: 'Pipeline section', mat: 'steel', size: [12, 1.9, 1.2], parts: [[0, .8, 0, 12, 1, 1, 0xa4a595], [-4, 0, 0, .5, .9, 1.2, C_], [4, 0, 0, .5, .9, 1.2, C_]], solid: .1, role: 'fuel', fuel: 200, boom: 5 },
  block:    { cat: 'Scenery', name: 'Ruined apartment block', mat: 'concrete', size: [14, 13, 11], deck: 9.95, posts: 14, tower: 1, parts: [...[0, 3.3, 6.6].flatMap(y => [[-5.2, y, -5.2, 2.6, 3, .4], [0, y, -5.2, 3, 3, .4], [5.2, y, -5.2, 2.6, 3, .4], [-5.2, y, 5.2, 2.6, 3, .4], [1, y, 5.2, 3, 3, .4], [5.8, y, 5.2, 1.6, 3, .4], [-6.8, y, 0, .4, 3, 10.4], [6.8, y, -2.4, .4, 3, 5.6], [0, y + 3, 0, 14, .3, 11]]), [-4.5, 9.9, -3, 5, 2.4, .4], [-6.8, 9.9, 0, .4, 1.7, 6]], look: 'plain', solid: .4, tip: 'Post troops on the roof' },
  ruin:     { cat: 'Scenery', name: 'Collapsed house', mat: 'brick', size: [9, 4, 8], parts: [[-4.2, 0, 0, .4, 3.4, 8], [0, 0, -3.8, 8, 2, .4], [3, 0, 3.8, 2.6, 2.8, .4], [1, 0, .5, 4, .9, 4, 0x77695c], [4.2, 0, -2, .4, 1.3, 3]], solid: .5 },
  flyover:  { cat: 'Scenery', name: 'Highway overpass, 24 m', mat: 'concrete', size: [24, 8, 11], parts: [[-8, 0, 0, 1.6, 6.2, 7], [8, 0, 0, 1.6, 6.2, 7], [0, 6.2, 0, 24, 1, 11], [0, 7.2, -5.2, 24, .8, .3], [0, 7.2, 5.2, 24, .8, .3]], solid: .5, deck: 7.25, posts: 16, tower: 1 },
  flyFall:  { cat: 'Scenery', name: 'Fallen overpass', mat: 'concrete', size: [22, 6, 11], parts: [[-8, 0, 0, 1.6, 5.6, 7], ...Array.from({ length: 9 }, (_, i) => [-9 + i * 2.3, 5 - i * .6, 0, 2.5, .9, 10.6 - (i % 3)])], solid: .45 },
  stilt:    { cat: 'Scenery', name: 'Stilt house', mat: 'timber', size: [6.4, 7.5, 6], parts: [...legs(5.6, 3, .24), [0, 3, 0, 6.4, .25, 6], [0, 3.2, -2.3, 5, 2.4, .2], [0, 3.2, 2.3, 5, 2.4, .2], [-2.4, 3.2, 0, .2, 2.4, 4.6], [0, 5.6, 0, 6.4, .3, 6, 0x8a7a4a], [0, 5.9, 0, 4, .7, 4, 0x8a7a4a]], solid: .25, deck: 3.3, posts: 4, tower: 1 },
  walkw:    { cat: 'Scenery', name: 'Timber walkway, 12 m', mat: 'timber', size: [3, .4, 12], parts: [[0, 0, 0, 2.8, .2, 12], [-1.4, .2, 0, .1, .7, 12, 0x6d5738], ...[-5, 0, 5].map(z => [1.2, -2.5, z, .25, 2.6, .25])], role: 'bridge', solid: .5, req: 1, tip: 'Carries troops over mud and water' },
  susp:     { cat: 'Scenery', name: 'Suspension bridge, 56 m', mat: 'steel', size: [6, 1, 56], parts: [[0, 0, 0, 5.6, .5, 56, 0x6a5b45], ...[-22, 22].flatMap(z => [[-2.9, 0, z, .6, 9, .6, C_], [2.9, 0, z, .6, 9, .6, C_], [0, 8.4, z, 6, .6, .6, C_]]), ...[-2.9, 2.9].flatMap(x => Array.from({ length: 11 }, (_, i) => { const u = (i - 5) / 5; return [x, 1.2 + u * u * 7, u * 20, .12, .12, 4.3, DK]; })), [-2.8, .5, 0, .1, .9, 56, DK], [2.8, .5, 0, .1, .9, 56, DK]], role: 'bridge', solid: .12, floats: 1, req: 12, tip: 'Can be shot down' },
  tmat:     { cat: 'Scenery', name: 'Timber mat road, 12 m', mat: 'timber', size: [5, .2, 12], parts: Array.from({ length: 12 }, (_, i) => [0, 0, -5.5 + i, 5, .2, .85]), role: 'mat', pass: 1, flat: 1, solid: .6, tip: 'Keeps vehicles from sinking in soft ground' },
  logpile:  { cat: 'Scenery', name: 'Log stack', mat: 'timber', size: [7, 2.4, 3], parts: [[0, 0, 0, 7, .8, 3], [0, .8, 0, 7, .8, 2.1], [0, 1.6, 0, 7, .7, 1.2]] },
  toll:     { cat: 'Scenery', name: 'Toll plaza gate', mat: 'steel', size: [15, 6, 4], parts: [[-7, 0, 0, .5, 5, .5], [0, 0, 0, .5, 5, .5], [7, 0, 0, .5, 5, .5], [0, 5, 0, 15, .6, 4, 0xb9b7a8], [-3.5, 0, 0, 1.3, 2.4, 2.2, 0x5f7a86], [3.5, 0, 0, 1.3, 2.4, 2.2, 0x5f7a86]], solid: .2 },
  oldwall:  { cat: 'Scenery', name: 'Old bastion wall, 12 m', mat: 'brick', size: [12, 5, 2.6], parts: [[0, -2, 0, 12, 5.6, 2.6, 0x8f7a62], [-3.6, 3.6, -1, 3.6, 1.3, .6, 0x8f7a62], [3.4, 3.6, -1, 2.6, .8, .6, 0x8f7a62]], deck: 3.6, posts: 6, tower: 1, solid: .9 },
  spoil:    { cat: 'Scenery', name: 'Stone crusher', mat: 'steel', size: [6, 9, 12], parts: [...legs(5, 6, .5), [0, 6, 0, 5, 3, 5, 0xa08a3a], [0, 2.6, -5, 1.4, .3, 9, DK], [0, 0, 4.6, 3, 2, 2.4, DK]], solid: .15 },
  stBay:    { cat: 'Structure', hall: 1, name: 'Station floor, 14 m bay', mat: 'concrete', size: [14, 4.4, 13], parts: [[-6.5, -1.8, -6, .9, 5.6, .9], [6.5, -1.8, -6, .9, 5.6, .9], [-6.5, -1.8, 6, .9, 5.6, .9], [6.5, -1.8, 6, .9, 5.6, .9], [0, 3.8, 0, 14, .6, 13], [-3.4, 3.68, 0, .3, .12, 9, 0xfff0c0], [3.4, 3.68, 0, .3, .12, 9, 0xfff0c0]], req: 10, tip: 'Stack bays for more floors. Squads walk on every level' },
  stStair:  { cat: 'Structure', hall: 1, name: 'Station stairs', mat: 'concrete', size: [3.2, 4.4, 7.8], parts: Array.from({ length: 12 }, (_, i) => [0, -.5, 3.575 - i * .65, 3.2, .5 + (i + 1) * 4.4 / 12, .65, i % 2 ? 0x8d8a7e : 0x7f7c71]), climb: 1, req: 4, tip: 'Reaches one station floor. Squads find it by themselves' },
  stRail:   { cat: 'Structure', name: 'Station railing', mat: 'steel', size: [3.5, 1.1, .12], parts: [[0, 1, 0, 3.5, .08, .1, 0xb8b6a8], [0, .5, 0, 3.5, .05, .05], [-1.7, 0, 0, .07, 1, .07], [0, 0, 0, .07, 1, .07], [1.7, 0, 0, .07, 1, .07]], solid: .2, pass: 1, thin: 1 },
  stBooth:  { cat: 'Scenery', name: 'Ticket booth', mat: 'concrete', size: [4.4, 2.9, 3.4], parts: [[0, 0, -1.55, 4.4, 1.1, .3], [0, 2.1, -1.55, 4.4, .6, .3], [-2.05, 0, 0, .3, 1.1, 2.8], [2.05, 0, 0, .3, 1.1, 2.8], [-2.05, 1.1, 1.3, .3, 1.6, .5], [2.05, 1.1, 1.3, .3, 1.6, .5], [-2.05, 1.1, -1.4, .3, 1, .5], [2.05, 1.1, -1.4, .3, 1, .5], [0, 2.7, 0, 4.4, .2, 3.4, 0x8a4a34], [0, 2.2, -1.72, 2.6, .4, .04, 0xfff0c0]], solid: .5, deck: .05, posts: 4, tower: 1, tip: 'Four soldiers can fire from inside' },
  stGate:   { cat: 'Scenery', name: 'Ticket gates', mat: 'steel', size: [6, 1.1, 1.6], parts: [-2.7, -.9, .9, 2.7].map(x => [x, 0, 0, .36, 1.1, 1.6, 0x5f7a86]), solid: .3, tip: 'Waist-high cover with lanes between' },
  stBench:  { cat: 'Scenery', name: 'Platform bench', mat: 'concrete', size: [3, .9, .9], parts: [[0, 0, 0, 2.8, .45, .7], [0, .45, .3, 2.8, .45, .12, 0x7a5530]], tip: 'Low cover' },
  pier:     { cat: 'Scenery', name: 'Station pillar and lamp', mat: 'concrete', size: [2.4, 14, 2.4], parts: [[0, 0, 0, 1.5, 12, 1.5], [0, 12, 0, 2.4, 2, 2.4], [0, 4.4, -.85, .9, .2, .2, 0xfff0c0], [0, 4.4, .85, .9, .2, .2, 0xfff0c0]], tip: 'Holds up the roof' },
  railcar:  { cat: 'Scenery', name: 'Railcar', mat: 'steel', size: [3, 3.8, 16], parts: [[0, .9, 0, 2.9, 2.7, 15.6, 0x54707c], [0, 0, -5, 2.2, .9, 2.6, DK], [0, 0, 5, 2.2, .9, 2.6, DK], [0, 2.1, 0, 2.96, .8, 13, 0x9fb6bd]], solid: .1, deck: 3.65, posts: 6, tower: 1 },
  damw:     { cat: 'Scenery', name: 'Dam section, 16 m', mat: 'concrete', size: [16, 21, 9], parts: [[0, -2, 0, 16, 14, 9], [0, 12, -.8, 16, 6, 6], [0, 18, -1.5, 16, 1.6, 4.4], [0, 19.6, -3.5, 16, 1.1, .4]], deck: 19.65, posts: 12, tower: 1, solid: 1, role: 'dam' },
  rigT:     { cat: 'Scenery', name: 'Drilling derrick', mat: 'steel', size: [8, 30, 8], parts: [...legs(8, 12, .5), ...legs(5, 12, .4).map(p => [p[0], 12, p[2], p[3], 12, p[5], p[6]]), [0, 12, 0, 6, .4, 6], [0, 24, 0, 3.4, .5, 3.4], [0, 24.5, 0, 1, 5, 1, 0xb5432c]], solid: .1 },
  viaD:     { cat: 'Megastructure', name: 'Viaduct span, 24 m', mat: 'concrete', size: [24, 62, 12], parts: [[0, 0, 0, 4, 58, 7], [0, 58, 0, 8, 2, 11], [0, 60, 0, 24, 1.2, 12], [0, 61.2, -5.8, 24, .8, .4], [0, 61.2, 5.8, 24, .8, .4]], sand: 1, far: 1, floats: 1, via: 1, tip: 'Made for the one-kilometer viaducts' },
  viaJ:     { cat: 'Megastructure', name: 'Viaduct junction, 24 m', mat: 'concrete', size: [24, 62, 12], parts: [[0, 0, 0, 4, 58, 7], [0, 58, 0, 8, 2, 11], [0, 60, 0, 24, 1.2, 12]], sand: 1, far: 1, floats: 1, via: 1, tip: 'A span with open sides, for ramps' },
  viaR:     { cat: 'Megastructure', name: 'Viaduct ramp, 24 m', mat: 'concrete', size: [24, 62, 10], parts: [...Array.from({ length: 12 }, (_, i) => [-11 + i * 2, 57, 0, 2, 4.2 - (i + 1) * .27, 10]), [0, 0, 0, 4, 57, 6]], sand: 1, far: 1, floats: 1, via: 1, tip: 'Drops 3 m over 24 m' },
  eRail:    { cat: 'Megastructure', name: 'Railgun bastion', mat: 'composite', size: [8, 4, 8], parts: [[0, 0, 0, 8, 2.4, 8], [0, 2.4, 0, 5, .8, 5, D]], role: 'gun', wpn: ['rail'], crew: 0, muz: 4.2, barrel: 9, fat: .5, head: 2.4, sand: 1 },
};
export const CATS = ['Walls', 'Towers', 'Buildings', 'Traps', 'Lasers', 'Countermeasures', 'Structure', 'Earthworks', 'Obstacles', 'Access', 'Utilities', 'Support', 'Airfield', 'Sensors', 'Deception', 'Weapons', 'Scenery', 'Megastructure'];

// Working out derived values once.
PIECE.fdoor = { ...PIECE.gate, name: 'Fire door', mat: 'steel', fire: 1, tip: 'Stays shut while anything burns nearby' };
function derive(id, d) {
  d.id = id;
  if (d.trap) d.pass = 1;
  if (d.wall && d.mat === 'concrete' || d.tower && d.mat === 'concrete') d.solid ??= .6;
  let vol = 0; for (const p of d.parts) vol += p[3] * p[4] * p[5];
  d.vol = vol * (d.solid || (d.thin ? .1 : 1));
  d.mass = Math.max(40, d.vol * MAT[d.mat].dens);
  const t = d.mass / 1000, c = MAT[d.mat].cost;
  d.cost = { concrete: c === 'concrete' ? t : 0, steel: c === 'steel' ? t : c === 'concrete' ? t * .03 : 0, timber: c === 'timber' ? t : 0, req: d.req || 0 };
  d.hours = Math.max(1, Math.min(60, t * (c === 'earth' ? .8 : 1.4) + (d.req || 0)));
}
for (const [id, d] of Object.entries(PIECE)) derive(id, d);
// Pieces cut to length are named "wall~2.6"; walls with a firing slit cut in them "wall@0.5,1.2". Made on demand.
export function defOf(t) {
  if (typeof t !== 'string' || t.length > 40) return null; if (Object.hasOwn(PIECE, t)) return PIECE[t]; let d = null, m = /^([\w]+)~(\d+(?:\.\d+)?)$/.exec(t);
  if (m && Object.hasOwn(PIECE, m[1]) && +m[2] >= .3 && +m[2] <= 40) { const b = PIECE[m[1]], L = +m[2], k = L / b.size[0]; d = { ...b, base: m[1], size: [L, b.size[1], b.size[2]], parts: b.parts.map(p => [p[0] * k, p[1], p[2], p[3] * k, ...p.slice(4)]), posts: b.posts ? Math.max(1, Math.round(b.posts * k)) : 0 }; }
  m = /^([\w~.]+)@(-?\d+(?:\.\d+)?),(\d+(?:\.\d+)?)$/.exec(t); const b = m && defOf(m[1]);
  if (b && b.parts.length === 1) { const [w, h, z] = b.size, x = +m[2], y = +m[3], sw = .6, sh = .22; if (Math.abs(x) + sw < w / 2 && y - sh > .2 && y + sh < h - .1) { const l = w / 2 + x - sw, r = w / 2 - x - sw; d = { ...b, base: b.base || m[1], look: 'plain', parts: [[0, 0, 0, w, y - sh, z], [0, y + sh, 0, w, h - y - sh, z], [-w / 2 + l / 2, y - sh, 0, l, sh * 2, z], [w / 2 - r / 2, y - sh, 0, r, sh * 2, z]] }; } }
  if (!d) return null; derive(t, d); Object.defineProperty(PIECE, t, { value: d, enumerable: false }); return d;
}

// Units. armor = [front, side, rear, top] mm.
export const UNIT = {
  rifle:  { name: 'Rifle squad', short: 'Rifle', cat: 'Infantry', kind: 'inf', n: 8, wpn: ['rifle', 'rpg'], speed: 2.6, req: 10, ammo: { a556: 1600, rpg: 4 }, sight: 190 },
  mg:     { name: 'Machine-gun team', short: 'MG', cat: 'Infantry', kind: 'inf', n: 3, wpn: ['mg'], speed: 2.2, req: 9, ammo: { a762: 1200 }, sight: 200 },
  atgm:   { name: 'Anti-tank team', short: 'AT', cat: 'Infantry', kind: 'inf', n: 3, wpn: ['atgm', 'rifle'], speed: 2, req: 14, ammo: { atgm: 5, a556: 300 }, sight: 240 },
  jav:    { name: 'Top-attack missile team', short: 'Top AT', cat: 'Infantry', kind: 'inf', n: 3, wpn: ['javelin', 'rifle'], fig: 'atgm', gl: 'at', speed: 2.1, req: 18, ammo: { atgm: 4, a556: 300 }, sight: 260, info: 'Missiles climb, then dive on the roof' },
  rcl:    { name: 'Recoilless rifle team', short: 'Recoilless', cat: 'Infantry', kind: 'inf', n: 3, wpn: ['rcl84', 'rifle'], fig: 'rpg', gl: 'at', speed: 2.3, req: 10, ammo: { atgm: 8, a556: 300 }, sight: 200, info: 'Cheap punch against light armor' },
  amr:    { name: 'Anti-materiel rifle team', short: 'Heavy rifle', cat: 'Infantry', kind: 'inf', n: 2, wpn: ['am20', 'rifle'], fig: 'scout', gl: 'recon', speed: 2, req: 14, ammo: { a20: 60, a556: 200 }, sight: 340, stealth: .45, info: 'Breaks sensors, generators and trucks from 640 m' },
  flame:  { name: 'Flame assault team', short: 'Flame', cat: 'Infantry', kind: 'inf', n: 4, wpn: ['flame', 'thermo', 'rifle'], fig: 'rpg', speed: 2.3, req: 13, ammo: { flm: 160, rpg: 4, a556: 400 }, sight: 130, info: 'Flamethrower and thermobaric rockets' },
  breach: { name: 'Breaching team', short: 'Breach', cat: 'Infantry', kind: 'inf', n: 5, wpn: ['shot', 'rifle'], fig: 'rifle1', gl: 'eng', speed: 2.7, req: 12, ammo: { a12: 160, a556: 500 }, sight: 140, breach: 1, info: 'Shotguns for rooms, doors and close drones' },
  foamt:  { name: 'Foam launcher team', short: 'Foam', cat: 'Infantry', kind: 'inf', n: 3, wpn: ['foam', 'rifle'], fig: 'engWeld', gl: 'eng', speed: 2.4, req: 10, ammo: { foam: 14, a556: 300 }, sight: 130, info: 'Jams tracks, seals doors and firing slits' },
  manpad: { name: 'Air-defense team', short: 'AA', cat: 'Infantry', kind: 'inf', n: 3, wpn: ['manpad', 'rifle'], speed: 2.3, req: 13, ammo: { sam: 4, a556: 300 }, sight: 300, info: 'Shoulder-fired missiles' },
  dteam:  { name: 'Drone pilots', short: 'Pilots', cat: 'Infantry', kind: 'inf', n: 3, wpn: ['rifle'], speed: 2.5, req: 11, ammo: { a556: 360 }, sight: 150, pilots: 1, info: 'Launch scout, strike and sniper drones' },
  eng:    { name: 'Combat engineers', short: 'Eng', cat: 'Infantry', kind: 'inf', n: 6, wpn: ['rifle', 'thermo'], speed: 2.5, req: 11, ammo: { a556: 700, rpg: 2 }, sight: 150, build: 3, breach: 1 },
  medic:  { name: 'Medic team', short: 'Med', cat: 'Infantry', kind: 'inf', n: 3, wpn: ['rifle'], speed: 2.8, req: 6, ammo: { a556: 240 }, sight: 130, medic: 1 },
  scout:  { name: 'Sniper and scout team', short: 'Scout', cat: 'Infantry', kind: 'inf', n: 2, wpn: ['marksman'], speed: 2.4, req: 10, ammo: { a762: 90 }, sight: 340, stealth: .35, laser: 1 },
  k9:     { name: 'Dog patrol', short: 'K9', cat: 'Infantry', kind: 'inf', n: 2, wpn: ['rifle'], speed: 2.9, req: 5, ammo: { a556: 240 }, sight: 120, k9: 1 },
  mbt:    { name: 'Main battle tank', short: 'Tank', cat: 'Vehicles', kind: 'veh', wpn: ['gun120', 'he120', 'mg'], speed: 11, req: 45, ammo: { a120: 38, a762: 3000 }, sight: 280, arm: [720, 190, 60, 45], dim: [3.6, 2.4, 7.6], crew: 4, era: 10, aps: 3, mass: 62, burn: .5, heat: .9, track: 1 },
  ifv:    { name: 'Infantry fighting vehicle', short: 'IFV', cat: 'Vehicles', kind: 'veh', wpn: ['ac30', 'atgm'], speed: 13, req: 30, ammo: { a30: 420, atgm: 4 }, sight: 260, arm: [120, 45, 30, 20], dim: [3.3, 2.7, 6.6], crew: 3, mass: 32, burn: .35, heat: .8, track: 1 },
  tech:   { name: 'Gun truck', short: 'Truck', cat: 'Vehicles', kind: 'veh', wpn: ['hmg'], speed: 17, req: 9, ammo: { a127: 700 }, sight: 200, arm: [8, 5, 4, 2], dim: [2.2, 2, 5.2], crew: 3, mass: 4, burn: .15, heat: .6 },
  supply: { name: 'Supply truck', short: 'Supply', cat: 'Vehicles', kind: 'veh', wpn: [], speed: 13, req: 6, ammo: {}, sight: 90, arm: [6, 4, 4, 2], dim: [2.5, 3, 7.5], crew: 2, mass: 12, burn: .2, heat: .6, supply: 1 },
  dozer:  { name: 'Armored bulldozer', short: 'Dozer', cat: 'Vehicles', kind: 'veh', wpn: [], speed: 6, req: 20, ammo: {}, sight: 100, arm: [90, 60, 40, 25], dim: [3.8, 3.2, 7], crew: 2, mass: 55, burn: .4, heat: .8, track: 1, build: 4, mineclear: 1 },
  amb:    { name: 'Armored ambulance', short: 'Amb', cat: 'Vehicles', kind: 'veh', wpn: [], speed: 14, req: 12, ammo: {}, sight: 90, arm: [30, 25, 20, 12], dim: [2.6, 2.6, 6], crew: 2, mass: 14, burn: .25, heat: .7, medic: 1 },
  ugv:    { name: 'Armed ground robot', short: 'UGV', cat: 'Drones', kind: 'veh', wpn: ['mg'], speed: 6, req: 9, ammo: { a762: 500 }, sight: 170, arm: [10, 8, 8, 5], dim: [1.3, 1.1, 1.9], crew: 0, mass: 1, burn: 0, heat: .25, track: 1, robot: 1, stealth: .5 },
  mlrs:   { name: 'Rocket artillery launcher', short: 'Rockets', cat: 'Vehicles', kind: 'veh', wpn: ['mlrs'], speed: 12, req: 48, ammo: { rkt: 24 }, sight: 120, arm: [20, 15, 12, 8], dim: [2.9, 3.2, 7.4], crew: 3, mass: 25, burn: .5, heat: .8, info: 'Ripples 12 rockets over a wide area' },
  lbird:  { name: 'Light attack helicopter', short: 'Little Bird', cat: 'Aircraft', kind: 'air', pilot: 1, wpn: ['mini'], speed: 36, alt: 26, req: 30, ammo: { a762: 4000 }, info: 'Two minigun pods', sight: 260, hp: 3, batt: 900, thermal: 1, heat: .8, dim: [2, 3, 8], flares: 2 },
  sdrone: { name: 'Sniper drone', short: 'Sniper drone', cat: 'Drones', kind: 'air', wpn: ['marksman'], speed: 15, alt: 48, req: 13, ammo: { a762: 24 }, sight: 300, hp: 1, batt: 420, drone: 1, thermal: 1, heat: .1, stealth: .16, info: 'Steadied rifle, hard to hear or see' },
  arad:   { name: 'Anti-radar loitering drone', short: 'Radar hunter', cat: 'Drones', kind: 'air', wpn: [], speed: 26, alt: 60, req: 16, ammo: {}, sight: 90, hp: 1, batt: 480, drone: 1, strike: 1, fiber: 1, arad: 220, hit: 'aradHit', heat: .1, stealth: .3, info: 'Circles until a radar switches on, then dives on it' },
  quad:   { name: 'Recon quadcopter', short: 'Recon', cat: 'Drones', kind: 'air', wpn: [], speed: 16, alt: 42, req: 5, ammo: {}, sight: 230, hp: 1, batt: 420, drone: 1, thermal: 1, heat: .1, stealth: .25 },
  fpv:    { name: 'FPV strike drone', short: 'FPV', cat: 'Drones', kind: 'air', wpn: [], speed: 30, alt: 18, req: 3, ammo: {}, sight: 120, hp: 1, batt: 240, drone: 1, strike: 1, heat: .1, stealth: .3 },
  fiber:  { name: 'Fiber-optic strike drone', short: 'Fiber', cat: 'Drones', kind: 'air', wpn: [], speed: 22, alt: 16, req: 6, ammo: {}, sight: 120, hp: 1, batt: 240, drone: 1, strike: 1, fiber: 1, heat: .1, stealth: .3 },
  empd:   { name: 'EMP drone', short: 'EMP', cat: 'Drones', kind: 'air', wpn: [], speed: 24, alt: 22, req: 14, ammo: {}, sight: 120, hp: 1, batt: 300, drone: 1, strike: 1, emp: 55, fiber: 1, heat: .1, stealth: .35, info: 'Kills power, vehicles and drones within 55 m' },
  lidar:  { name: 'LiDAR mapping drone', short: 'LiDAR', cat: 'Drones', kind: 'air', wpn: [], speed: 14, alt: 34, req: 9, ammo: {}, sight: 90, hp: 1, batt: 420, drone: 1, lidar: 70, heat: .1, stealth: .3, info: 'Maps structures through camouflage' },
  relay:  { name: 'Signal relay drone', short: 'Relay', cat: 'Drones', kind: 'air', wpn: [], speed: 14, alt: 60, req: 6, ammo: {}, sight: 90, hp: 1, batt: 600, drone: 1, relay: 90, fiber: 1, heat: .1, stealth: .3, info: 'Shields drones within 90 m from jamming' },
  dog:    { name: 'Robot dog', short: 'Dog bot', cat: 'Drones', kind: 'veh', wpn: ['rifle'], speed: 5, req: 7, ammo: { a556: 300 }, sight: 150, arm: [6, 5, 5, 4], dim: [.6, .9, 1.1], crew: 0, mass: .1, burn: 0, heat: .2, track: 1, robot: 1, stealth: .4, info: 'Scouts and patrols; finds mines', k9: 1 },
  mule:   { name: 'Supply robot', short: 'Mule', cat: 'Drones', kind: 'veh', wpn: [], speed: 5, req: 6, ammo: {}, sight: 60, arm: [6, 5, 5, 4], dim: [1.4, 1.1, 2.4], crew: 0, mass: 1, burn: 0, heat: .2, track: 1, robot: 1, stealth: .5, supply: 1, mule: 1, info: 'Follows the squad that needs ammunition most' },
  reaper: { name: 'MQ-9 Reaper', short: 'Reaper', cat: 'Aircraft', kind: 'air', fixed: 1, wpn: ['hellfire'], speed: 46, alt: 90, req: 45, ammo: { hell: 6 }, sight: 380, hp: 3, batt: 9999, thermal: 1, heat: .35, dim: [20, 2, 11], stealth: .6, rcs: .6, turn: .6, info: 'Circles for hours, six Hellfires' },
  f22:    { name: 'F-22 Raptor', short: 'F-22', cat: 'Aircraft', kind: 'air', fixed: 1, pilot: 1, wpn: ['gun20', 'aam', 'jdam'], speed: 98, alt: 125, req: 110, ammo: { a20: 480, aam: 8, jdam: 2 }, sight: 460, hp: 7, batt: 9999, thermal: 1, heat: 1, dim: [13.6, 3, 19], stealth: .3, rcs: .08, turn: .75, flares: 5, info: 'Air superiority, 8 missiles and 2 bombs' },
  f35:    { name: 'F-35 Lightning II', short: 'F-35', cat: 'Aircraft', kind: 'air', fixed: 1, pilot: 1, wpn: ['gun20', 'jdam', 'aam'], speed: 88, alt: 110, req: 95, ammo: { a20: 180, jdam: 4, aam: 4 }, sight: 460, hp: 7, batt: 9999, thermal: 1, heat: 1, dim: [10.7, 3, 15.7], stealth: .3, rcs: .1, turn: .7, flares: 5, info: 'Strike fighter, 4 guided bombs' },
  f117:   { name: 'F-117 Nighthawk', short: 'F-117', cat: 'Aircraft', kind: 'air', fixed: 1, pilot: 1, wpn: ['gbu27'], speed: 78, alt: 115, req: 100, ammo: { gbu27: 2 }, sight: 200, hp: 6, batt: 9999, heat: .4, dim: [13.2, 3, 20], stealth: .12, rcs: .03, turn: .5, info: 'Two bunker-piercing bombs, nearly unseen' },
  b2:     { name: 'B-2 Spirit stealth bomber', short: 'B-2', cat: 'Aircraft', kind: 'air', fixed: 1, pilot: 1, wpn: ['mk82'], speed: 72, alt: 150, req: 190, ammo: { mk82: 48 }, sight: 200, hp: 14, batt: 9999, heat: .4, dim: [52, 4, 21], stealth: .15, rcs: .03, turn: .38, info: 'Carpets a line with 12 bombs a pass' },
  chinook:{ name: 'CH-47 Chinook', short: 'Chinook', cat: 'Aircraft', kind: 'air', pilot: 1, wpn: [], speed: 32, alt: 34, req: 40, ammo: {}, sight: 200, hp: 10, batt: 1500, thermal: 1, heat: 1, dim: [4, 5, 16], flares: 4, lift: 33, info: 'Lifts 33 troops or a light vehicle' },
  mcp:    { name: 'Mobile command post', short: 'Cmd', cat: 'Vehicles', kind: 'veh', wpn: ['mg'], speed: 12, req: 30, ammo: { a762: 1200 }, sight: 180, arm: [40, 30, 20, 15], dim: [2.8, 3, 6.4], crew: 4, mass: 18, burn: .3, heat: .8, cp: 1, info: 'Keeps orders flowing if the command post falls' },
  officer: { name: 'Command team', short: 'Lead', cat: 'Infantry', kind: 'inf', n: 3, wpn: ['rifle'], speed: 2.6, req: 9, ammo: { a556: 500 }, sight: 210, leads: 35, info: 'Steadies everyone within 35 m' },
  dtank:  { name: 'Moving decoy tank', short: 'Decoy', cat: 'Vehicles', hull: 'mbt', kind: 'veh', wpn: [], speed: 6, req: 5, ammo: {}, sight: 60, arm: [4, 4, 4, 2], dim: [3.6, 2.4, 7.6], crew: 1, mass: 3, burn: .3, heat: .9, track: 1, info: 'Looks, sounds and heats up like a real one' },
  railg:  { name: 'Railway gun, 800 mm', short: 'Rail gun', cat: 'Vehicles', hull: 'mbt', big: 3, kind: 'veh', wpn: ['how800'], speed: 4, req: 90, ammo: { h155: 14 }, sight: 120, arm: [60, 40, 40, 20], dim: [8, 7, 20], crew: 8, mass: 900, burn: .3, heat: .9, rail: 1, info: 'Drives only on laid track' },
  train:  { name: 'Supply train', short: 'Train', cat: 'None', hull: 'supply', big: 1.7, kind: 'veh', wpn: [], speed: 14, req: 20, ammo: {}, sight: 90, arm: [20, 14, 14, 8], dim: [4, 5, 13], crew: 3, mass: 80, burn: .2, heat: .7, rail: 1, supply: 1 },
  lcraft: { name: 'Landing craft', short: 'Lander', cat: 'Vehicles', hull: 'boat', big: 1.8, kind: 'veh', wpn: ['mg'], speed: 8, req: 18, ammo: { a762: 1500 }, sight: 200, arm: [14, 10, 10, 4], dim: [5.4, 4, 16], crew: 4, mass: 60, burn: .3, heat: .6, boat: 1, lift: 34, info: 'Carries 34 troops and a light vehicle by water' },
  corv:   { name: 'Corvette', short: 'Ship', cat: 'Vehicles', hull: 'boat', big: 3.6, kind: 'veh', wpn: ['nav76', 'hmg'], speed: 7, req: 80, ammo: { h155: 60, a127: 2000 }, sight: 320, arm: [40, 30, 30, 20], dim: [11, 8, 32], crew: 24, mass: 900, burn: .3, heat: .8, boat: 1, aps: 6, info: '76 mm naval gun. Deep water only' },
  gi44:   { name: 'Rifle squad, 1944', short: 'Rifle', cat: 'World War II', kind: 'inf', n: 10, wpn: ['garand'], speed: 2.7, req: 6, ammo: { a762: 1000 }, sight: 170 },
  mg44:   { name: 'Machine-gun team, 1944', short: 'MG', cat: 'World War II', kind: 'inf', n: 3, wpn: ['mg'], speed: 2.1, req: 7, ammo: { a762: 1400 }, sight: 180 },
  med44:  { name: 'Medium tank, 1944', short: 'Tank', cat: 'World War II', hull: 'mbt', big: .82, kind: 'veh', wpn: ['gun75', 'mg'], speed: 10, req: 16, ammo: { a120: 70, a762: 4000 }, sight: 200, arm: [88, 40, 38, 19], dim: [2.7, 2.6, 6], crew: 5, mass: 31, burn: .7, heat: .8, track: 1, info: '75 mm gun, thin sides' },
  hvy44:  { name: 'Heavy tank, 1944', short: 'Heavy', cat: 'World War II', hull: 'mbt', kind: 'veh', wpn: ['gun88', 'mg'], speed: 8, req: 26, ammo: { a120: 60, a762: 4000 }, sight: 220, arm: [150, 82, 80, 25], dim: [3.6, 2.6, 7.4], crew: 5, mass: 56, burn: .6, heat: .9, track: 1, info: '88 mm gun, slow' },
  ht44:   { name: 'Half-track, 1944', short: 'Half-track', cat: 'World War II', hull: 'supply', kind: 'veh', wpn: ['hmg'], speed: 12, req: 8, ammo: { a127: 1500 }, sight: 190, arm: [13, 7, 7, 0], dim: [2.3, 2.4, 6.2], crew: 3, mass: 9, burn: .5, heat: .7, track: 1, info: '12.7 mm gun' },
  boat:   { name: 'Patrol boat', short: 'Boat', cat: 'Vehicles', kind: 'veh', wpn: ['hmg'], speed: 12, req: 14, ammo: { a127: 900 }, sight: 220, arm: [10, 8, 8, 4], dim: [3, 2.4, 9], crew: 4, mass: 9, burn: .3, heat: .6, boat: 1, info: 'Rivers and coast only' },
  diver:  { name: 'Combat divers', short: 'Divers', cat: 'Infantry', kind: 'inf', n: 4, wpn: ['rifle'], speed: 2.2, req: 14, ammo: { a556: 600 }, sight: 150, stealth: .45, dive: 1, info: 'Swim unseen, then plant charges' },
  pilot:  { name: 'Downed pilot', short: 'Pilot', cat: 'None', kind: 'inf', n: 1, wpn: ['rifle'], speed: 2.4, req: 0, ammo: { a556: 40 }, sight: 90, stealth: .4 },
  helo:   { name: 'AH-64 Apache', short: 'Apache', cat: 'Aircraft', kind: 'air', pilot: 1, wpn: ['ac30', 'hellfire'], speed: 34, alt: 38, req: 55, ammo: { a30: 600, hell: 8 }, info: '30 mm cannon and 8 Hellfires', sight: 320, hp: 6, batt: 900, thermal: 1, heat: 1, dim: [3, 4, 13], flares: 3 },
};

export const FIRES = {
  he:    { name: 'High explosive', n: 4 },
  tot:   { name: 'Time on target', n: 8 },
  smoke: { name: 'Smoke screen', n: 4 },
  illum: { name: 'Illumination', n: 1 },
  cluster: { name: 'Cluster shells', n: 2 },
  prec:  { name: 'Precision round', n: 1 },
  lgm:   { name: 'Laser-guided mortar', n: 2, tip: 'Needs a scout, drone or laser on the target', exp: 'Best against a single vehicle or gun that a scout can see and mark. Avoid it with no one watching, because the bomb has nothing to follow.' },
  wp:    { name: 'White phosphorus', n: 3, tip: 'Thick smoke, and it starts fires', exp: 'Best for blinding a position and burning timber, fuel and brush. Avoid it upwind of your own troops, because the fire spreads.' },
  mines: { name: 'Scatterable mines', n: 3, tip: 'Mines a road from far away for 4 minutes', exp: 'Best for closing a road or ford behind or in front of armor. Avoid it where your own units must pass in the next four minutes.' },
  emp:   { name: 'EMP shell', n: 1, tip: 'Stops electronics within 24 m', exp: 'Best against radars, lasers, drones and vehicles in one spot. Avoid wasting it on shielded sites.' },
};
export const STRIKES = {
  tanker: { name: 'Aerial tanker, 4 min', req: 14, delay: 10 },
  cas:    { name: 'Air strike, 500 lb', req: 25, delay: 9 },
  buster: { name: 'Bunker buster', req: 45, delay: 11 },
  naval:  { name: 'Naval gunfire, 6 rounds', req: 35, delay: 12 },
  sat:    { name: 'Satellite pass', req: 15, delay: 4 },
  drop:   { name: 'Supply airdrop', req: 12, delay: 8 },
  harm:   { name: 'Anti-radar missile', req: 22, delay: 7 },
  cruise: { name: 'Cruise missile', req: 40, delay: 14 },
  cbu:    { name: 'Flechette and bomblet strike', req: 30, delay: 9 },
  para:   { name: 'Paratroop drop, 2 squads', req: 28, delay: 10 },
  cyber:  { name: 'Cyber attack on enemy power', req: 20, delay: 12 },
  leaf:   { name: 'Leaflet drop', req: 8, delay: 8 },
  sap:    { name: 'Tunnel mine under a point', req: 18, delay: 45 },
  glide:  { name: 'Bunker-piercing glide bombs', req: 42, delay: 10, exp: 'Best against the thickest roof near the target, and it is released from beyond most air defenses. Avoid wasting it on open ground.' },
  mlrs:   { name: 'Rocket ripple, 18 rockets', req: 36, delay: 9, exp: 'Best against a whole camp or a column at once. Avoid it within 60 m of your own troops.' },
  barrel: { name: 'Barrel bombs from a helicopter', req: 14, delay: 11, exp: 'Best against wire, timber and troops in the open. Avoid it while the enemy has working air defenses.' },
  empw:   { name: 'EMP warhead', req: 34, delay: 8, exp: 'Best for switching off a whole base for 45 seconds just before an assault. Avoid it against shielded sites.' },
  rods:   { name: 'Orbital rods', req: 0, delay: 12, free: 1, exp: 'Best against anything buried, in the Creative sandbox only. Avoid calling it within 80 m of your own base.' },
};

export const BIOME = {
  valley: { name: 'River valley', low: 0x5d6b38, high: 0x6f7443, rock: 0x7d7768, dirt: 0x7a6442, trees: 1500, tree: 0x3d5a2c, water: 1, amp: 15, snow: 0, seed: 11 },
  arid:   { name: 'Arid basin', low: 0xb7925c, high: 0xc4a06b, rock: 0x9c6f48, dirt: 0xa98254, trees: 160, tree: 0x77794a, water: 0, amp: 19, snow: 0, seed: 27 },
  alpine: { name: 'Alpine ridge', low: 0x6c7560, high: 0xe4e9ee, rock: 0x767a80, dirt: 0x6d6352, trees: 1300, tree: 0x2f4a38, water: 1, amp: 34, snow: 1, seed: 42 },
  autumn: { name: 'Valley in autumn', low: 0x776a38, high: 0x857443, rock: 0x7d7768, dirt: 0x6f5636, trees: 1500, tree: 0xa8682a, water: 1, amp: 15, snow: 0, seed: 11 },
  winter: { name: 'Valley in winter', low: 0x6f7058, high: 0x7d7c68, rock: 0x85837c, dirt: 0x6d6252, trees: 1100, tree: 0x4a5a48, water: 1, amp: 15, snow: 0, cover: .8, seed: 11 },
  marsh:  { name: 'Wetland', low: 0x5a6a3e, high: 0x68764a, rock: 0x6f6c5c, dirt: 0x5b4e36, trees: 900, tree: 0x4d6338, water: 1, amp: 5, snow: 0, seed: 88 },
  coast:  { name: 'Coastal cliffs', low: 0x74803f, high: 0x86874f, rock: 0x9a8f7b, dirt: 0xc2ad7c, trees: 500, tree: 0x4c6330, water: 2, amp: 18, snow: 0, seed: 63 },
};
export const WEATHER = {
  clear:  { name: 'Clear', cloud: .15, fog: .0009, rain: 0, wind: 2 },
  cloudy: { name: 'Overcast', cloud: .85, fog: .0018, rain: 0, wind: 5 },
  rain:   { name: 'Rain', cloud: .95, fog: .0036, rain: .7, wind: 7 },
  storm:  { name: 'Thunderstorm', cloud: 1, fog: .0045, rain: 1, wind: 15, bolt: 1 },
  fog:    { name: 'Dense fog', cloud: .7, fog: .014, rain: 0, wind: 1 },
  snow:   { name: 'Snow', cloud: .9, fog: .0055, snow: 1, rain: 0, wind: 5 },
  dust:   { name: 'Dust storm', cloud: .6, fog: .012, dust: 1, rain: 0, wind: 18 },
};
export const NAMES = 'Abara Achterberg Aldana Anand Barros Bekele Brandt Calder Castellan Cho Conti Dahl Dembele Dorsey Eaves Ekholm Farrow Fuentes Garner Haddad Halloran Ibarra Ivers Jansen Kaya Keane Kowal Lam Lindqvist Mabry Marchetti Mensah Novak Oduya Okafor Pell Petrov Quill Ransome Reyes Sato Schaefer Sorensen Tamm Tran Ueda Vance Varga Whitlock Yates Zeller'.split(' ');
export const TRAITS = ['Steady', 'Sharp-eyed', 'Quick loader', 'Night-blind', 'Claustrophobic', 'Tireless', 'Light sleeper', 'Cautious', 'Bold', 'Field medic'];
export const PERSON = {
  attrition: { name: 'The Gunner', line: 'favors artillery attrition', arty: 1.25, armor: .8, inf: .8, drone: 1 },
  armor:    { name: 'The Hammer', line: 'favors massed armor', arty: .8, armor: 2.2, inf: .8, drone: .7 },
  infil:     { name: 'The Ghost', line: 'favors night infiltration', arty: .6, armor: .4, inf: 1.8, drone: 1.3 },
  feint:     { name: 'The Fox', line: 'favors feints and false retreats', arty: 1, armor: 1, inf: 1.2, drone: 1.6 },
};
