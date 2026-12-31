// All tunable game data. Lengths are metres, masses kilograms, penetration millimetres of steel (RHA).

// dens kg/m3 · rha mm of steel per metre of material · str kPa of blast resisted per metre · crush kPa bearing
// span: how far (m) it can cantilever or bridge sideways before it falls · rico: ricochet tendency · spall: spall made
export const MAT = {
  concrete: { name: 'Concrete', dens: 2400, rha: 130, str: 15000, crush: 25000, span: 5, rico: .35, spall: 1, tint: 0xb9b5aa, cost: 'concrete' },
  brick:    { name: 'Brick', dens: 1900, rha: 80, str: 6000, crush: 9000, span: 2.2, rico: .2, spall: .7, tint: 0xa8614a, cost: 'concrete' },
  steel:    { name: 'Steel', dens: 7850, rha: 1000, str: 130000, crush: 160000, span: 13, rico: .8, spall: .8, tint: 0x7d8488, cost: 'steel' },
  composite:{ name: 'Composite armour', dens: 4500, rha: 1500, str: 190000, crush: 150000, span: 13, rico: .7, spall: .15, tint: 0x5d6660, cost: 'steel' },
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
  sam:     { name: 'Short-range air defence missile', ammo: 'sam', v: 420, pen: 30, he: 1.5, rof: .16, spread: 1, range: 480, k: 0, aaOnly: 1, aa: 1, guided: 1, dmg: 9, snd: 'rocket', trail: 1, supp: .1 },
  rail:    { name: 'Railgun', ammo: 'batt', v: 3000, pen: 3200, rof: .25, spread: .15, range: 700, k: 0, supp: .8, dmg: 20, snd: 'rail', trail: 1 },
  bomb:    { name: '500 lb bomb', v: 220, pen: 180, he: 90, spread: 3, dmg: 20, supp: 1, snd: 'none', k: 0 },
  buster:  { name: 'Bunker buster', v: 340, pen: 330, he: 240, spread: 1, dmg: 20, supp: 1, snd: 'none', k: 0, delay: 1 },
  thermo:  { name: 'Thermobaric rocket', ammo: 'rpg', v: 190, pen: 60, he: 3.4, thermo: 1, rof: .1, spread: 8, range: 190, k: .0004, supp: .8, dmg: 9, snd: 'rocket', trail: 1 },
  fpvHit:  { name: 'FPV strike drone', pen: 420, he: 1.1, heat_: 1, dmg: 9, supp: .5, k: 0 },
};

export const AMMO = {
  a556: '5.56 mm', a762: '7.62 mm', a127: '12.7 mm', a30: '30 mm', a120: '120 mm tank', rpg: 'RPG', atgm: 'Anti-tank missiles',
  m120: '120 mm mortar', h155: '155 mm shells', sam: 'Air defence missiles', batt: 'Drone batteries',
};

// Pieces. part = [x, yBottom, z, w, h, d, tint?] relative to base centre.
const box = (w, h, d) => [[0, 0, 0, w, h, d]];
const legs = (w, h, t = .18) => [[-w / 2 + t, 0, -w / 2 + t, t, h, t], [w / 2 - t, 0, -w / 2 + t, t, h, t], [-w / 2 + t, 0, w / 2 - t, t, h, t], [w / 2 - t, 0, w / 2 - t, t, h, t]];
const D = 0x3a3f3a, OL = 0x5c6247, DK = 0x24282a, RD = 0xb5432c, GL = 0x6c8b94, YL = 0xc9a43b;

export const PIECE = {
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
  plate:    { cat: 'Structure', name: 'Armour plate', mat: 'steel', size: [4, 3, .1], parts: box(4, 3, .1) },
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
  minesAT:  { cat: 'Obstacles', name: 'Anti-tank mines', mat: 'steel', size: [4, .12, 4], look: 'mines', parts: [], role: 'mine', mine: { he: 9, veh: 1, n: 4 }, req: 2 },
  minesAP:  { cat: 'Obstacles', name: 'Anti-personnel mines', mat: 'steel', size: [4, .1, 4], look: 'mines', parts: [], role: 'mine', mine: { he: .25, veh: 0, n: 6 }, req: 2 },
  cage:     { cat: 'Obstacles', name: 'Slat screen', mat: 'mesh', size: [4, 3, .15], look: 'slat', parts: [[0, 0, 0, 4, 3, .1]], thin: 1, cage: 1, tip: 'Sets off RPGs and missiles early' },
  net:      { cat: 'Obstacles', name: 'Drone-cage roof', mat: 'mesh', size: [6, 3, 6], look: 'net', parts: [[0, 2.85, 0, 6, .08, 6], ...legs(6, 2.85, .1)], thin: 1, cage: 1, tip: 'Stops FPV drones before they reach the pit', pass: 1 },

  // Access
  gate:     { cat: 'Access', name: 'Blast gate', mat: 'steel', size: [6, 4, .5], parts: [[-2.7, 0, 0, .6, 4, .5], [2.7, 0, 0, .6, 4, .5], [0, 3.5, 0, 4.8, .5, .5], [0, 0, 0, 4.8, 3.5, .18, 0x6a5b3a]], role: 'gate', power: 3, tip: 'Opens for your own side' },
  shack:    { cat: 'Access', name: 'Guard shack', mat: 'timber', size: [2, 2.5, 2], parts: [[0, 0, -.92, 2, 1.1, .15], [-.92, 0, 0, .15, 1.1, 2], [.92, 0, 0, .15, 1.1, 2], ...legs(2, 2.3, .14), [0, 2.3, 0, 2.3, .18, 2.3, D]], pass: 1 },
  deck:     { cat: 'Access', name: 'Bridge deck', mat: 'steel', size: [4, .4, 8], parts: [[0, 0, 0, 4, .3, 8], [-1.9, .3, 0, .15, .1, 8, YL], [1.9, .3, 0, .15, .1, 8, YL]], role: 'bridge', solid: .3, tip: 'Floats on water; vehicles can cross' },
  pad:      { cat: 'Access', name: 'Pierced-steel pad', mat: 'steel', size: [8, .12, 8], parts: [[0, 0, 0, 8, .1, 8], [0, .1, 0, 5, .02, .5, 0xd8d6c8], [-2.2, .1, 0, .5, .02, 4, 0xd8d6c8], [2.2, .1, 0, .5, .02, 4, 0xd8d6c8]], role: 'farp', solid: .1, flat: 1, tip: 'Rearms helicopters' },

  // Utilities
  gen:      { cat: 'Utilities', name: 'Diesel generator', mat: 'steel', size: [2.4, 1.6, 1.2], parts: [[0, .2, 0, 2.4, 1.3, 1.2, OL], [0, 0, 0, 2.2, .2, 1, DK], [.8, 1.5, 0, .15, .5, .15, DK], [-.6, .6, .61, .8, .5, .02, DK]], solid: .15, role: 'gen', gen: 60, heat: .9, req: 6, noise: 1 },
  fuel:     { cat: 'Utilities', name: 'Fuel bladder', mat: 'fabric', size: [4, 1, 3], look: 'bladder', parts: [[0, 0, 0, 4, .9, 3]], role: 'fuel', fuel: 1500, boom: 14, req: 4 },
  water:    { cat: 'Utilities', name: 'Water tank', mat: 'steel', size: [2.2, 2.4, 2.2], look: 'tank', parts: [[0, 0, 0, 2.2, 2.4, 2.2]], solid: .1, role: 'water', req: 3, tip: 'Rested, watered troops tire more slowly' },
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

  // Sensors
  tower:    { cat: 'Sensors', name: 'Observation tower', mat: 'timber', size: [3, 8.4, 3], parts: [...legs(3, 6, .24), [0, 3, 0, 2.7, .12, .12], [0, 3, 1.3, 2.7, .12, .12], [0, 6, 0, 3, .2, 3], [0, 6.2, -1.42, 3, 1, .14], [0, 6.2, 1.42, 3, 1, .14], [-1.42, 6.2, 0, .14, 1, 3], [1.42, 6.2, 0, .14, 1, 3], [-1.3, 7.2, -1.3, .12, 1, .12], [1.3, 7.2, 1.3, .12, 1, .12], [-1.3, 7.2, 1.3, .12, 1, .12], [1.3, 7.2, -1.3, .12, 1, .12], [0, 8.2, 0, 3.4, .15, 3.4, D]], sensor: { t: 'eo', r: 240, h: 7.4 }, req: 4, pass: 1 },
  mast:     { cat: 'Sensors', name: 'Thermal mast', mat: 'steel', size: [1.4, 12, 1.4], parts: [[0, 0, 0, 1.4, .5, 1.4, DK], [0, .5, 0, .25, 5, .25], [0, 5.5, 0, .16, 5.5, .16], [0, 11, 0, .6, .7, .6, DK], [0, 11.2, -.31, .35, .35, .05, GL]], solid: .15, sensor: { t: 'thermal', r: 300, h: 11.4 }, power: 6, req: 12, tip: 'Sees heat through darkness' },
  aero:     { cat: 'Sensors', name: 'Tethered aerostat', mat: 'fabric', size: [3, 46, 3], look: 'aerostat', parts: [[0, 0, 0, 2.4, 1, 2.4, OL]], sensor: { t: 'thermal', r: 420, h: 44 }, power: 8, req: 22, tip: 'Eyes at 45 m. Visible to everyone' },
  radar:    { cat: 'Sensors', name: 'Search radar', mat: 'steel', size: [3, 5.4, 3], parts: [[0, 0, 0, 2.8, 1.3, 2.8, OL], [0, 1.3, 0, .5, 1.6, .5, DK]], spin: [[0, 2.9, 0, 3.4, 1.9, .25, 0x8b907c], [0, 3.1, .3, .4, .4, .5, DK]], solid: .12, sensor: { t: 'radar', r: 520, h: 4 }, power: 18, req: 24, emit: 1, tip: 'Finds aircraft, shells and moving vehicles. It can be tracked' },
  passive:  { cat: 'Sensors', name: 'Passive radar', mat: 'steel', size: [2, 5, 2], parts: [[0, 0, 0, 1.2, .8, 1.2, OL], [0, .8, 0, .16, 4, .16], [0, 4.2, 0, 2, .08, .08, DK], [0, 3.6, 0, 1.6, .08, .08, DK], [0, 3, 0, 1.2, .08, .08, DK]], solid: .1, sensor: { t: 'passive', r: 380, h: 4.5 }, power: 5, req: 20, tip: 'Finds aircraft without transmitting' },
  acou:     { cat: 'Sensors', name: 'Acoustic array', mat: 'steel', size: [1.6, 1.8, 1.6], parts: [[0, 0, 0, .1, 1.7, .1], [0, 1.2, 0, 1.6, .06, .06, DK], [0, 1.2, 0, .06, .06, 1.6, DK], [.8, 1.1, 0, .22, .22, .22, DK], [-.8, 1.1, 0, .22, .22, .22, DK], [0, 1.1, .8, .22, .22, .22, DK], [0, 1.1, -.8, .22, .22, .22, DK]], solid: .1, sensor: { t: 'acoustic', r: 480, h: 1.5 }, power: 1, req: 6, tip: 'Locates gunfire and mortars by sound' },
  seis:     { cat: 'Sensors', name: 'Buried seismic sensor', mat: 'steel', size: [.5, .1, .5], parts: [[0, 0, 0, .4, .08, .4, 0x55503f]], sensor: { t: 'seismic', r: 45, h: .3 }, req: 2 },
  sigint:   { cat: 'Sensors', name: 'Signals intercept mast', mat: 'steel', size: [2, 9, 2], parts: [[0, 0, 0, 1.8, 1.2, 1.8, OL], [0, 1.2, 0, .2, 7.6, .2], [0, 7, 0, 1.8, .07, .07, DK], [0, 7.8, 0, .07, .07, 1.8, DK], [0, 6, 0, .07, .07, 1.4, DK]], solid: .12, sensor: { t: 'sigint', r: 600, h: 8.5 }, power: 6, req: 16, tip: 'Locates radars, radios and command posts' },
  jam:      { cat: 'Sensors', name: 'Drone jammer', mat: 'steel', size: [1.4, 3.6, 1.4], parts: [[0, 0, 0, 1.4, 1, 1.4, OL], [0, 1, 0, .2, 1.6, .2], [-.35, 2.4, 0, .18, 1.1, .18, DK], [0, 2.4, 0, .18, 1.1, .18, DK], [.35, 2.4, 0, .18, 1.1, .18, DK]], solid: .15, role: 'jam', jam: 110, power: 14, emit: 1, req: 14, tip: 'Cuts radio drones within 110 m. Fibre drones ignore it' },

  // Deception
  camo:     { cat: 'Deception', name: 'Camouflage net', mat: 'fabric', size: [8, 3.6, 8], look: 'camo', parts: [...legs(8, 3.2, .08)], role: 'camo', camo: 8, pass: 1, thin: 1, req: 1 },
  tcamo:    { cat: 'Deception', name: 'Thermal blanket net', mat: 'fabric', size: [8, 3.6, 8], look: 'camo', parts: [...legs(8, 3.2, .08)], role: 'camo', camo: 8, thermal: 1, pass: 1, thin: 1, req: 4 },
  dTank:    { cat: 'Deception', name: 'Inflatable tank', mat: 'fabric', size: [3.6, 2.4, 7], look: 'decoy', parts: [[0, 0, 0, 3.5, 1.3, 6.6]], role: 'decoy', decoy: 'mbt', heat: .6, req: 2 },
  dEmit:    { cat: 'Deception', name: 'Decoy emitter', mat: 'steel', size: [1.2, 3, 1.2], parts: [[0, 0, 0, 1.2, .8, 1.2, OL], [0, .8, 0, .1, 2, .1], [0, 2.4, 0, 1, .5, .1, DK]], solid: .1, role: 'decoy', emit: 1, power: 2, req: 3 },
  smokeG:   { cat: 'Deception', name: 'Smoke generator', mat: 'steel', size: [1.2, 1, .8], parts: [[0, 0, 0, 1.2, .8, .8, OL], [.4, .8, 0, .2, .3, .2, DK]], solid: .15, role: 'smoke', req: 3, tip: 'Select it to switch smoke on or off' },

  // Weapons
  eHmg:     { cat: 'Weapons', name: 'Heavy machine gun nest', mat: 'sandbag', size: [3, 1.5, 3], look: 'bags', parts: [[0, 0, -1.2, 3, 1, .6], [-1.2, 0, 0, .6, 1, 1.8], [1.2, 0, 0, .6, 1, 1.8]], role: 'gun', wpn: ['hmg'], crew: 2, muz: 1.45, req: 8, barrel: 1.6 },
  eAtgm:    { cat: 'Weapons', name: 'Anti-tank missile post', mat: 'sandbag', size: [3, 1.5, 3], look: 'bags', parts: [[0, 0, -1.2, 3, .9, .6], [-1.2, 0, 0, .6, .9, 1.8], [1.2, 0, 0, .6, .9, 1.8]], role: 'gun', wpn: ['atgm'], crew: 2, muz: 1.4, req: 14, barrel: 1.3, fat: .24 },
  eAc:      { cat: 'Weapons', name: '30 mm cupola', mat: 'steel', size: [2.6, 2, 2.6], parts: [[0, 0, 0, 2.6, .9, 2.6, OL]], solid: .3, role: 'gun', wpn: ['ac30'], crew: 2, muz: 1.5, req: 18, barrel: 2.6, head: 1, power: 4 },
  eMortar:  { cat: 'Weapons', name: '120 mm mortar pit', mat: 'sandbag', size: [4, 1.2, 4], look: 'bags', bury: .5, parts: [[0, 0, -1.7, 4, 1, .6], [0, 0, 1.7, 1.6, 1, .6], [-1.7, 0, 0, .6, 1, 2.8], [1.7, 0, 0, .6, 1, 2.8]], role: 'gun', wpn: ['mortar'], crew: 3, muz: 1.4, req: 14, barrel: 1.7, tilt: 1.05 },
  eHow:     { cat: 'Weapons', name: '155 mm howitzer', mat: 'steel', size: [3, 2.2, 6], parts: [[-.95, 0, 0, .35, 1.1, 1.1, DK], [.95, 0, 0, .35, 1.1, 1.1, DK], [0, .5, 0, 1.6, .5, 1.4, OL], [-.6, .1, 2, .25, .25, 3.4, OL], [.6, .1, 2, .25, .25, 3.4, OL]], solid: .3, role: 'gun', wpn: ['how155'], crew: 5, muz: 1.5, req: 28, barrel: 5, tilt: .7, fat: .2 },
  eSam:     { cat: 'Weapons', name: 'Short-range air defence', mat: 'steel', size: [2.4, 2.6, 2.4], parts: [[0, 0, 0, 2.4, 1, 2.4, OL]], solid: .2, role: 'gun', wpn: ['sam'], crew: 2, muz: 1.8, req: 22, barrel: 1.9, fat: .6, tilt: .35, head: 1, power: 6 },
  eAps:     { cat: 'Weapons', name: 'Active protection post', mat: 'steel', size: [1.6, 2, 1.6], parts: [[0, 0, 0, 1.6, .9, 1.6, OL], [0, .9, 0, .9, .8, .9, DK], [0, 1.2, -.46, .5, .3, .06, GL]], solid: .2, role: 'aps', aps: { r: 28, n: 8 }, power: 6, req: 20, tip: 'Intercepts missiles and drones within 28 m; 8 shots' },
  eRobot:   { cat: 'Weapons', name: 'Robotic sentry gun', mat: 'steel', size: [1.4, 1.7, 1.4], parts: [[0, 0, 0, 1.2, .3, 1.2, DK], [0, .3, 0, .3, .7, .3]], solid: .3, role: 'gun', wpn: ['mg'], crew: 0, muz: 1.3, power: 3, req: 12, barrel: 1, head: .6 },

  // Sandbox only
  tower20:  { cat: 'Megastructure', name: 'Titan wall block', mat: 'concrete', size: [12, 24, 6], parts: box(12, 24, 6), sand: 1 },
  float:    { cat: 'Megastructure', name: 'Sky-fort platform', mat: 'steel', size: [16, 2, 16], parts: [[0, .8, 0, 16, 1.2, 16], [0, 0, 0, 10, .8, 10, D], [-6, 0, -6, 2, .8, 2, 0x5fc4d6], [6, 0, -6, 2, .8, 2, 0x5fc4d6], [-6, 0, 6, 2, .8, 2, 0x5fc4d6], [6, 0, 6, 2, .8, 2, 0x5fc4d6]], sand: 1, floats: 1, lift: 30, tip: 'Hangs 30 m up, or stacks on another piece' },
  eRail:    { cat: 'Megastructure', name: 'Railgun bastion', mat: 'composite', size: [8, 4, 8], parts: [[0, 0, 0, 8, 2.4, 8], [0, 2.4, 0, 5, .8, 5, D]], role: 'gun', wpn: ['rail'], crew: 0, muz: 4.2, barrel: 9, fat: .5, head: 2.4, sand: 1 },
};
export const CATS = ['Structure', 'Earthworks', 'Obstacles', 'Access', 'Utilities', 'Support', 'Sensors', 'Deception', 'Weapons', 'Megastructure'];

// Working out derived values once.
for (const [id, d] of Object.entries(PIECE)) {
  d.id = id;
  let vol = 0; for (const p of d.parts) vol += p[3] * p[4] * p[5];
  d.vol = vol * (d.solid || (d.thin ? .1 : 1));
  d.mass = Math.max(40, d.vol * MAT[d.mat].dens);
  const t = d.mass / 1000, c = MAT[d.mat].cost;
  d.cost = { concrete: c === 'concrete' ? t : 0, steel: c === 'steel' ? t : c === 'concrete' ? t * .03 : 0, timber: c === 'timber' ? t : 0, req: d.req || 0 };
  d.hours = Math.max(1, Math.min(60, t * (c === 'earth' ? .8 : 1.4) + (d.req || 0)));
}

// Units. armour = [front, side, rear, top] mm.
export const UNIT = {
  rifle:  { name: 'Rifle squad', short: 'Rifle', cat: 'Infantry', kind: 'inf', n: 8, wpn: ['rifle', 'rpg'], speed: 2.6, req: 10, ammo: { a556: 1600, rpg: 4 }, sight: 190 },
  mg:     { name: 'Machine-gun team', short: 'MG', cat: 'Infantry', kind: 'inf', n: 3, wpn: ['mg'], speed: 2.2, req: 9, ammo: { a762: 1200 }, sight: 200 },
  atgm:   { name: 'Anti-tank team', short: 'AT', cat: 'Infantry', kind: 'inf', n: 3, wpn: ['atgm', 'rifle'], speed: 2, req: 14, ammo: { atgm: 5, a556: 300 }, sight: 240 },
  eng:    { name: 'Combat engineers', short: 'Eng', cat: 'Infantry', kind: 'inf', n: 6, wpn: ['rifle', 'thermo'], speed: 2.5, req: 11, ammo: { a556: 700, rpg: 2 }, sight: 150, build: 3, breach: 1 },
  medic:  { name: 'Medic team', short: 'Med', cat: 'Infantry', kind: 'inf', n: 3, wpn: ['rifle'], speed: 2.8, req: 6, ammo: { a556: 240 }, sight: 130, medic: 1 },
  scout:  { name: 'Sniper and scout team', short: 'Scout', cat: 'Infantry', kind: 'inf', n: 2, wpn: ['marksman'], speed: 2.4, req: 10, ammo: { a762: 90 }, sight: 340, stealth: .35, laser: 1 },
  k9:     { name: 'Dog patrol', short: 'K9', cat: 'Infantry', kind: 'inf', n: 2, wpn: ['rifle'], speed: 2.9, req: 5, ammo: { a556: 240 }, sight: 120, k9: 1 },
  mbt:    { name: 'Main battle tank', short: 'Tank', cat: 'Vehicles', kind: 'veh', wpn: ['gun120', 'he120', 'mg'], speed: 11, req: 45, ammo: { a120: 38, a762: 3000 }, sight: 280, arm: [720, 190, 60, 45], dim: [3.6, 2.4, 7.6], crew: 4, era: 10, aps: 3, mass: 62, burn: .5, heat: .9, track: 1 },
  ifv:    { name: 'Infantry fighting vehicle', short: 'IFV', cat: 'Vehicles', kind: 'veh', wpn: ['ac30', 'atgm'], speed: 13, req: 30, ammo: { a30: 420, atgm: 4 }, sight: 260, arm: [120, 45, 30, 20], dim: [3.3, 2.7, 6.6], crew: 3, mass: 32, burn: .35, heat: .8, track: 1 },
  tech:   { name: 'Gun truck', short: 'Truck', cat: 'Vehicles', kind: 'veh', wpn: ['hmg'], speed: 17, req: 9, ammo: { a127: 700 }, sight: 200, arm: [8, 5, 4, 2], dim: [2.2, 2, 5.2], crew: 3, mass: 4, burn: .15, heat: .6 },
  supply: { name: 'Supply truck', short: 'Supply', cat: 'Vehicles', kind: 'veh', wpn: [], speed: 13, req: 6, ammo: {}, sight: 90, arm: [6, 4, 4, 2], dim: [2.5, 3, 7.5], crew: 2, mass: 12, burn: .2, heat: .6, supply: 1 },
  dozer:  { name: 'Armoured bulldozer', short: 'Dozer', cat: 'Vehicles', kind: 'veh', wpn: [], speed: 6, req: 20, ammo: {}, sight: 100, arm: [90, 60, 40, 25], dim: [3.8, 3.2, 7], crew: 2, mass: 55, burn: .4, heat: .8, track: 1, build: 4, mineclear: 1 },
  amb:    { name: 'Armoured ambulance', short: 'Amb', cat: 'Vehicles', kind: 'veh', wpn: [], speed: 14, req: 12, ammo: {}, sight: 90, arm: [30, 25, 20, 12], dim: [2.6, 2.6, 6], crew: 2, mass: 14, burn: .25, heat: .7, medic: 1 },
  ugv:    { name: 'Armed ground robot', short: 'UGV', cat: 'Drones', kind: 'veh', wpn: ['mg'], speed: 6, req: 9, ammo: { a762: 500 }, sight: 170, arm: [10, 8, 8, 5], dim: [1.3, 1.1, 1.9], crew: 0, mass: 1, burn: 0, heat: .25, track: 1, robot: 1, stealth: .5 },
  quad:   { name: 'Recon quadcopter', short: 'Recon', cat: 'Drones', kind: 'air', wpn: [], speed: 16, alt: 42, req: 5, ammo: {}, sight: 230, hp: 1, batt: 420, drone: 1, thermal: 1, heat: .1, stealth: .25 },
  fpv:    { name: 'FPV strike drone', short: 'FPV', cat: 'Drones', kind: 'air', wpn: [], speed: 30, alt: 18, req: 3, ammo: {}, sight: 120, hp: 1, batt: 240, drone: 1, strike: 1, heat: .1, stealth: .3 },
  fibre:  { name: 'Fibre-optic strike drone', short: 'Fibre', cat: 'Drones', kind: 'air', wpn: [], speed: 22, alt: 16, req: 6, ammo: {}, sight: 120, hp: 1, batt: 240, drone: 1, strike: 1, fibre: 1, heat: .1, stealth: .3 },
  helo:   { name: 'Attack helicopter', short: 'Helo', cat: 'Aircraft', kind: 'air', wpn: ['ac30', 'atgm'], speed: 34, alt: 38, req: 55, ammo: { a30: 400, atgm: 8 }, sight: 320, hp: 6, batt: 900, thermal: 1, heat: 1, dim: [3, 4, 13], flares: 3 },
};

export const FIRES = {
  he:    { name: 'High explosive', n: 4 },
  tot:   { name: 'Time on target', n: 8 },
  smoke: { name: 'Smoke screen', n: 4 },
  illum: { name: 'Illumination', n: 1 },
  prec:  { name: 'Precision round', n: 1 },
};
export const STRIKES = {
  cas:    { name: 'Air strike, 500 lb', req: 25, delay: 9 },
  buster: { name: 'Bunker buster', req: 45, delay: 11 },
  naval:  { name: 'Naval gunfire, 6 rounds', req: 35, delay: 12 },
  sat:    { name: 'Satellite pass', req: 15, delay: 4 },
  drop:   { name: 'Supply airdrop', req: 12, delay: 8 },
};

export const BIOME = {
  valley: { name: 'River valley', low: 0x5d6b38, high: 0x6f7443, rock: 0x7d7768, dirt: 0x7a6442, trees: 1500, tree: 0x3d5a2c, water: 1, amp: 15, snow: 0, seed: 11 },
  arid:   { name: 'Arid basin', low: 0xb7925c, high: 0xc4a06b, rock: 0x9c6f48, dirt: 0xa98254, trees: 160, tree: 0x77794a, water: 0, amp: 19, snow: 0, seed: 27 },
  alpine: { name: 'Alpine ridge', low: 0x6c7560, high: 0xe4e9ee, rock: 0x767a80, dirt: 0x6d6352, trees: 1300, tree: 0x2f4a38, water: 1, amp: 34, snow: 1, seed: 42 },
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
  attrition: { name: 'The Gunner', line: 'favours artillery attrition', arty: 2.2, armour: .8, inf: .8, drone: 1 },
  armour:    { name: 'The Hammer', line: 'favours massed armour', arty: .8, armour: 2.2, inf: .8, drone: .7 },
  infil:     { name: 'The Ghost', line: 'favours night infiltration', arty: .6, armour: .4, inf: 1.8, drone: 1.3 },
  feint:     { name: 'The Fox', line: 'favours feints and false retreats', arty: 1, armour: 1, inf: 1.2, drone: 1.6 },
};
