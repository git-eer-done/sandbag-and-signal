// How surfaces look: grime, rain streaks and chipped edges on everything built, and broken-up ground. All of it happens in the one pass that
// draws the scene anyway, from one small noise picture, so it adds no draw calls and no extra textures per building.
import * as T from '../vendor/three.module.min.js';
import { G, fbm } from './util.js';

// n: noise, g: the ground map (dark contact and worn dirt), gw: where that map lies, s: wetness, strength, wind time, sway
export const U = { lkN: { value: null }, lkG: { value: null }, lkW: { value: new T.Vector4(0, 0, 1, 0) }, lkS: { value: new T.Vector4(0, 1, 0, 1) }, lkD: { value: new T.Color(.16, .11, .065) } };
const tile = (i, j, n, f, s, o) => { const u = i / n, v = j / n, q = (a, b) => fbm(a * f, b * f, s, o); return (q(u, v) * (1 - u) + q(u - 1, v) * u) * (1 - v) + (q(u, v - 1) * (1 - u) + q(u - 1, v - 1) * u) * v; };
export function initLooks() {
  const n = 256, d = new Uint8Array(n * n * 4), ch = [[5, 21, 4], [13, 22, 3], [52, 23, 2], [110, 24, 1]];
  for (let c = 0; c < 4; c++) { const a = new Float32Array(n * n); let lo = 9, hi = -9; for (let j = 0, k = 0; j < n; j++) for (let i = 0; i < n; i++, k++) { const v = a[k] = tile(i, j, n, ...ch[c]); if (v < lo) lo = v; if (v > hi) hi = v; } for (let k = 0; k < n * n; k++) d[k * 4 + c] = (a[k] - lo) / (hi - lo) * 255; }
  const t = new T.DataTexture(d, n, n, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; U.lkN.value = t;
}
// Matte surfaces get their gloss from this instead of the full metal-and-gloss sum: nearly nothing when dry, a sheen at low angles when wet.
const SHEEN = '{ mediump float e = 1. - clamp(dot(normal, normalize(vViewPosition)), 0., 1.); outgoingLight += reflectedLight.indirectDiffuse * e * e * e * clamp(1. - lkR, 0., .7) * 1.6; }\n#include <opaque_fragment>';
// Ground down from a picture of bumps to the way the surface leans. Only from the third detail step up.
const BUMP = `vec3 lkLean(vec3 n, vec3 p, float h, float f) { vec3 a = dFdx(p), b = dFdy(p), r = cross(b, n), q = cross(n, a); float d = dot(a, r) * f; return normalize(abs(d) * n - sign(d) * (dFdx(h) * r + dFdy(h) * q)); }\n`;
const rich = n => (G.detail ?? 1) >= n, lit = new Set(), keep = (m, k) => { lit.add(m); m.customProgramCacheKey = () => k() + (rich(2) ? '+' : ''); return m; };
const lean = (s, k) => rich(2) ? s.replace('void main() {', BUMP + 'float lkH_ = 0.;\nvoid main() {').replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n{ mediump float f = smoothstep(95., 25., length(vViewPosition)); if (f > .01) normal = lkLean(normal, -vViewPosition, lkH_ * f * ${k}, faceDirection); }`) : s;
// The detail step changed: everything drawn with these looks is built again.
export const relook = () => { for (const m of lit) m.needsUpdate = true; };
const share = s => { Object.assign(s.uniforms, G.bakeU, U); }, HEAD = 'uniform sampler2D lkN; uniform vec4 lkS; uniform vec3 lkD;\n';

// ---------- everything that is built ----------
// Each corner of the model carries ex: how much of an edge it is, how far below the roof it lies, and whether it is bare metal.
// box: the picture is laid on in meters, in the direction the wall runs, so neighbors line up and nothing stretches.
export function wear(m, k) {
  const box = ['concrete', 'brick', 'steel', 'composite', 'earth'].includes(k), rough = { concrete: .9, steel: .5, composite: .58, brick: .95 }[k] ?? .97, metal = k === 'steel';
  m.onBeforeCompile = s => {
    share(s); s.vertexShader = 'attribute vec3 ex; varying vec3 vEx, vBx, vLn; varying float vLy;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
vEx = ex; vLn = normal; vLy = position.y;
#ifdef USE_INSTANCING
vBx = transformed + instanceMatrix[3].xyz * mat3(instanceMatrix);
#else
vBx = transformed + modelMatrix[3].xyz * mat3(modelMatrix);
#endif`);
    s.fragmentShader = 'varying vec3 vEx, vBx, vLn; varying float vLy; float lkR = 0.;\n' + HEAD + s.fragmentShader.replace('#include <map_fragment>', `
vec3 lkA = abs(vLn); highp vec2 lkQ = lkA.y > .6 ? vBx.xz : lkA.x > lkA.z + .05 ? vBx.zy : vBx.xy; mediump float lkV = 1. - lkA.y;
${box ? `mediump vec4 lkT = texture2D(map, lkQ * ${k === 'concrete' ? '.31' : '.5'});` : 'mediump vec4 lkT = texture2D(map, vMapUv);'}
lkT.rgb = mix(lkT.rgb, vec3(.78), step(.5, vEx.z)); diffuseColor *= lkT;`).replace('#include <color_fragment>', `#include <color_fragment>
{ mediump vec4 n = texture2D(lkN, lkQ * .083); mediump float st = texture2D(lkN, vec2(lkQ.x * .31, lkQ.y * .013 + .5)).g, a = lkS.y, bare = step(.5, vEx.z);
  diffuseColor.rgb *= 1. + a * (n.r - .5) * ${k === 'concrete' ? '.42' : '.3'};
  mediump float low = smoothstep(1.7, .1, vLy + (n.g - .5) * 1.5) * lkV, run = smoothstep(.5, .78, st) * smoothstep(3.6, .1, vEx.y) * lkV;
  diffuseColor.rgb = mix(diffuseColor.rgb, lkD * (.45 + n.b * .5), a * low * .78); diffuseColor.rgb *= 1. - a * run * ${metal ? '.34' : '.42'};
  ${metal ? 'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.19, .075, .03), a * .55 * smoothstep(.6, .82, n.g * .6 + st * .25 + n.b * .2));' : ''}
  diffuseColor.rgb *= 1. - a * .3 * lkA.y * smoothstep(.5, .75, n.g);
  mediump float chip = vEx.x * smoothstep(.42, .66, n.b * .55 + n.g * .45); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.3 + .03, a * chip);
  diffuseColor.rgb *= 1. - lkS.x * .22 * (1. - bare);
  ${rich(2) ? 'lkH_ = n.b * .6 + lkT.g * .9 + n.g * .5;' : ''} lkR = mix(${rough.toFixed(2)}, .46, bare) + (n.b - .5) * .22 + low * .15 - lkS.x * (.22 + .3 * lkA.y); }`).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(lkR, .16, 1.);'); if (!m.isMeshStandardMaterial) s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', SHEEN); s.fragmentShader = lean(s.fragmentShader, '.022');
  };
  return keep(m, () => 'wear' + k);
}

// ---------- the ground ----------
export function terrain(m, extra) {
  m.onBeforeCompile = s => {
    share(s); s.uniforms.lkG = U.lkG; s.uniforms.lkW = U.lkW; s.vertexShader = 'varying vec3 vWp, vWn;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvWp = position; vWn = normal;');
    s.fragmentShader = 'varying vec3 vWp, vWn; uniform sampler2D lkG; uniform vec4 lkW; float lkR = 0.;\n' + HEAD + s.fragmentShader.replace('#include <map_fragment>', `
float lkF = length(vWp - cameraPosition); mediump vec4 lkM = texture2D(lkN, vWp.xz * .0113), lkH = texture2D(lkN, vWp.xz * .073 + .31);
mediump vec3 lkT = texture2D(map, vMapUv).rgb;
 lkT = mix(lkT, vec3(.33), smoothstep(130., 480., lkF)); diffuseColor.rgb *= lkT;`).replace('#include <color_fragment>', `#include <color_fragment>
{ mediump float a = lkS.y; vec3 c = diffuseColor.rgb; mediump float green = smoothstep(.02, .3, (c.g - c.r) / (c.g + .002)), slope = 1. - vWn.y, nearby = smoothstep(120., 25., lkF);
  mediump vec4 fine = texture2D(lkN, vWp.xz * .41);
  c *= 1. + a * ((lkM.r - .5) * .42 + (lkH.g - .5) * (.16 + .18 * green)); c *= .9 + fine.b * .2;
  c = mix(c, c * vec3(1.42, 1.1, .66), a * green * smoothstep(.5, .74, lkM.g * .65 + lkH.r * .35) * .8);
  c = mix(c, c * vec3(.68, .86, .6), a * green * smoothstep(.52, .3, lkM.g * .6 + lkH.g * .4) * .7);
  mediump float soil = a * green * smoothstep(.69, .8, lkH.g * .55 + lkM.b * .2 + lkH.r * .3); vec3 dirt = lkD * (.95 + fine.r * .7);
  mediump float rock = a * smoothstep(.07, .2, slope + (lkH.g - .5) * .06); 
  if (rock > .01) { mediump float strata = textureLod(lkN, vec2((vWp.x + vWp.z) * .03, vWp.y * .19), clamp(lkF * .012, 0., 4.)).g;  c *= mix(1., .62 + strata * .8, rock); }
  mediump vec2 g = vec2(0.); { vec2 q = (vWp.xz - lkW.xy) * lkW.z; if (lkW.w > .5 && min(min(q.x, q.y), min(1. - q.x, 1. - q.y)) > .002) g = texture2D(lkG, q).rg; }
  mediump float worn = a * smoothstep(.36, .62, g.g + (lkH.g - .5) * .55 + (fine.g - .5) * .25);
  c = mix(c, dirt, max(soil * .42, worn * .85));
  mediump float bare = max(max(worn, soil), 1. - green); c += bare * nearby * a * (smoothstep(.72, .82, fine.b) * .11 - smoothstep(.32, .2, fine.b) * .035) * (c + .05) * 3.;
  c *= (1. - g.r * .95) * (1. - lkS.x * (.1 + .28 * bare)); diffuseColor.rgb = c; lkR = .97 - lkS.x * (.2 + .42 * bare) - bare * .05; ${rich(2) ? 'lkL = .55 * (vec2(fine.b * .5 + fine.g * 1.4) - vec2(dot(texture2D(lkN, (vWp.xz + vec2(.03, 0.)) * .41).bg, vec2(.5, 1.4)), dot(texture2D(lkN, (vWp.xz + vec2(0., .03)) * .41).bg, vec2(.5, 1.4)))) * smoothstep(80., 15., lkF) * (.7 + bare);' : ''} }`).replace('#include <opaque_fragment>', SHEEN); if (rich(2)) s.fragmentShader = s.fragmentShader.replace('void main() {', 'vec2 lkL = vec2(0.);\nvoid main() {').replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(normal + (viewMatrix * vec4(lkL.x, 0., lkL.y, 0.)).xyz * 1.5);');
    extra?.(s);
  };
  return keep(m, () => 'ground' + (extra ? 2 : 1));
}

// ---------- leaves ----------
// Flat cards cut out by their picture. They sway in the wind, and are lit as one round crown instead of as separate sheets.
export function leaves(m) {
  m.onBeforeCompile = s => {
    share(s); s.vertexShader = 'uniform vec4 lkS; varying float vTy;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
vTy = position.y;
#ifdef USE_INSTANCING
{ float h = max(0., position.y - 1.2), f = instanceMatrix[3].x * .13 + instanceMatrix[3].z * .17; transformed.x += sin(lkS.z * 1.3 + f) * h * .016 * lkS.w; transformed.z += sin(lkS.z * 1.7 + f * 1.7 + position.x * 1.5) * h * .012 * lkS.w; }
#endif`);
    s.fragmentShader = 'varying float vTy;\n' + HEAD + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
{ vec3 fn = normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition))); if (vMapUv.y > .5) diffuseColor.a *= smoothstep(.08, .3, abs(dot(fn, normalize(vViewPosition)))); // a card seen from its edge fades out
  vec2 d = fwidth(vMapUv) * 128.; diffuseColor.a *= 1. + clamp(log2(max(d.x, d.y) + .001), 0., 4.) * .3; }`).replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n#ifdef DOUBLE_SIDED\nnormal = normalize(vNormal);\n#endif');
  };
  m.customProgramCacheKey = () => 'leaves'; return m;
}

// ---------- people and vehicles ----------
// A thin light edge keeps a squad readable against grass and rubble.
const edge = k => `{ mediump float e = 1. - clamp(dot(normal, normalize(vViewPosition)), 0., 1.); outgoingLight += (reflectedLight.indirectDiffuse + .01) * e * e * e * lkS.y * ${(k * 4).toFixed(2)} * (.35 + .65 * clamp(normal.y * .5 + .5, 0., 1.)); }\n#include <opaque_fragment>`;
export function rim(m, k = .3) {
  m.onBeforeCompile = s => { share(s); s.fragmentShader = HEAD + s.fragmentShader.replace('#include <opaque_fragment>', edge(k)); };
  m.customProgramCacheKey = () => 'rim' + k; return m;
}
const SIDES = 'vec3 lkA = abs(vLn); vec2 lkQ = lkA.y > .62 ? vLp.xz : lkA.x > lkA.z ? vLp.zy : vLp.xy;';
// Legs that walk, and legs that push a crawling soldier forward (ex.y of 2). ex.y is +1 on the left leg and -1 on the right, gait is how far along its swing each soldier is, from -1 to 1.
const STRIDE = `#include <begin_vertex>
if (abs(ex.y) > 1.5) { float a = max(0., gait * sign(ex.y)), t = clamp((transformed.z - .1) / .42, 0., 1.); transformed.x += sign(ex.y) * .17 * t * a; transformed.z -= .24 * t * a; } else if (ex.y != 0. && gait != 0.) { float a = gait * ex.y, h = a * .62, k = -(max(0., -a) * .75 + .12 * abs(a)); vec2 r = transformed.yz - vec2(.84, 0.); if (r.x < -.4) { r.x += .4; r = vec2(r.x * cos(k) - r.y * sin(k), r.x * sin(k) + r.y * cos(k)); r.x -= .4; } transformed.yz = vec2(r.x * cos(h) - r.y * sin(h), r.x * sin(h) + r.y * cos(h)) + vec2(.84, 0.); }`;
export const stride = m => { m.onBeforeCompile = s => { s.vertexShader = 'attribute vec3 ex; attribute float gait;\n' + s.vertexShader.replace('#include <begin_vertex>', STRIDE); }; m.customProgramCacheKey = () => 'walk'; return m; };
// Soldiers. ex.x: 0 plain, 1 printed cloth, 2 glass or metal.
export function cloth(m) {
  m.onBeforeCompile = s => {
    share(s); s.vertexShader = 'attribute vec3 ex; attribute float gait; varying vec3 vEx, vLp, vLn;\n' + s.vertexShader.replace('#include <begin_vertex>', STRIDE + '\nvEx = ex; vLp = position; vLn = normal;');
    s.fragmentShader = 'varying vec3 vEx, vLp, vLn;\n' + HEAD + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
{ ${SIDES} mediump vec4 n = texture2D(lkN, lkQ * .8 + .13), f = texture2D(lkN, lkQ * vec2(1.9, .9)); mediump float c = step(.5, vEx.x) * step(vEx.x, 1.5); vec3 b = diffuseColor.rgb;
  b = mix(b, b * vec3(.5, .52, .45), c * smoothstep(.54, .6, n.r)); b = mix(b, b * vec3(1.55, 1.38, 1.2), c * smoothstep(.58, .63, n.g)); b = mix(b, b * .42, c * smoothstep(.66, .7, n.b * .6 + n.r * .4));
  b *= 1. + (f.g - .5) * .42 * step(vEx.x, 1.5); b = mix(b, lkD * .8, smoothstep(.5, .02, vLp.y + (f.g - .5) * .3) * .62 * step(vEx.x, 1.5)); b *= .74 + .26 * smoothstep(.1, 1.25, vLp.y); diffuseColor.rgb = b; ${rich(2) ? 'lkH_ = f.g * 1.2 + n.b * .25;' : ''} }`).replace('#include <opaque_fragment>', `outgoingLight += reflectedLight.indirectDiffuse * step(1.5, vEx.x) * pow(1. - clamp(dot(normal, normalize(vViewPosition)), 0., 1.), 2.) * 3.;\n` + edge(.5)); s.fragmentShader = lean(s.fragmentShader, '.016');
  };
  return keep(m, () => 'cloth');
}
// Vehicles. ex.x: 0 painted (ex.y = 1 above the mud line), 1 track (ex.y counts links), 2 wheel turning about the height and depth in ex.y and ex.z,
// 3 glass, 4 bare metal and rubber, 5 clean paint, 6 a leg stepping about a hip at ex.y, ex.z, 7 a propeller about the point ex.y, ex.z. odo is how far this one has driven.
export function paint(m, odo = { value: 0 }) {
  m.odo = odo; m.onBeforeCompile = s => {
    share(s); s.uniforms.odo = odo; const roll = v => `if (ex.x > 1.5 && ex.x < 2.5) { float a = odo / max(.2, ex.y), c = cos(a), q = sin(a); ${v} }`;
    s.vertexShader = 'attribute vec3 ex; uniform float odo; uniform vec4 lkS; varying vec3 vEx, vLp, vLn;\n' + s.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n' + roll('objectNormal.yz = vec2(objectNormal.y * c + objectNormal.z * q, objectNormal.z * c - objectNormal.y * q);')).replace('#include <begin_vertex>', '#include <begin_vertex>\nvEx = ex; vLp = position; vLn = normal;\n' + roll('vec2 r = transformed.yz - ex.yz; transformed.yz = vec2(r.x * c + r.y * q, r.y * c - r.x * q) + ex.yz;') + 'if (ex.x > 6.5) { float a = lkS.z * 41., c = cos(a), q = sin(a); vec2 r = transformed.xz - ex.yz; transformed.xz = vec2(r.x * c - r.y * q, r.x * q + r.y * c) + ex.yz; } else if (ex.x > 5.5) { float a = sin(odo * 3.2 / max(.3, ex.y) + (position.x * ex.z > 0. ? 0. : 3.14159)) * .36, c = cos(a), q = sin(a); vec2 r = transformed.yz - ex.yz; transformed.yz = vec2(r.x * c + r.y * q, r.y * c - r.x * q) + ex.yz; }');
    s.fragmentShader = 'uniform float odo; varying vec3 vEx, vLp, vLn; float lkR = .8;\n' + HEAD + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
{ ${SIDES} mediump vec4 n = texture2D(lkN, lkQ * .075 + .21), f = texture2D(lkN, lkQ * .42); mediump float k = floor(vEx.x + .5), pt = k < .5 ? 1. : 0., any = k < .5 || k > 4.5 ? 1. : 0.; vec3 c = diffuseColor.rgb;
  c = mix(c, c * vec3(.5, .55, .5), pt * smoothstep(.535, .56, n.r * .8 + f.r * .2)); c = mix(c, c * vec3(1.5, 1.22, .92), pt * smoothstep(.56, .585, n.g * .8 + f.g * .2)); c *= 1. + any * (f.g - .5) * .26;
  mediump float cu = length(fwidth(vLn)) / max(length(fwidth(vLp)), 1e-4), near1 = smoothstep(70., 25., length(vViewPosition)), wear = smoothstep(8., 20., cu) * near1 * (any + .5 * step(3.5, k));
  c = mix(c, c * 1.45 + .035, wear * smoothstep(.3, .62, f.b * .5 + f.g * .5) * .8);
  mediump float st = texture2D(lkN, vec2(lkQ.x * .6, lkQ.y * .03)).g * (1. - lkA.y); c *= 1. - any * smoothstep(.55, .8, st) * .28;
  if (k == 1.) { mediump float u = fract(vEx.y - odo / .17), g = smoothstep(.0, .1, u) * smoothstep(1., .86, u), pad = smoothstep(.25, .32, u) * smoothstep(.78, .71, u); c = mix(c * .35, mix(c * 1.25, c * .8, pad), g); c = mix(c, lkD * .9, smoothstep(.35, .7, f.g) * .34); lkR = .7; }
  mediump float mud = (k == 0. || k > 3.5 ? (1. - step(.5, vEx.y)) * (k == 4. ? .8 : 1.) : k == 2. ? .8 : 0.) * smoothstep(1.35, .25, vLp.y + (n.g - .5) * .9 + (f.g - .5) * .5); c = mix(c, lkD * (.8 + f.b * .5), mud * .68); c = mix(c, lkD * 1.5, any * (k == 5. ? .12 : 1.) * smoothstep(.6, 1., vLn.y) * smoothstep(.45, .75, n.b * .4 + f.g * .6) * .22);
  lkR = k == 3. ? .12 : k == 4. ? .55 : .8 - wear * .25 + mud * .15; lkR -= lkS.x * .3 * (1. - step(2.5, k) * step(k, 3.5)); ${rich(2) ? 'lkH_ = k == 3. ? 0. : f.b * .5 + f.g * .8 + mud * 1.5;' : ''} diffuseColor.rgb = c; }`).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(lkR, .08, 1.);').replace('#include <opaque_fragment>', edge(.25)); s.fragmentShader = lean(s.fragmentShader, '.006');
  };
  return keep(m, () => 'paint');
}
export const unkeep = m => { lit.delete(m); m.dispose(); };
