// Start-up, the frame loop and the night-vision and thermal picture.
import * as T from '../vendor/three.module.min.js';
import { G, clamp, lerp } from './util.js';
import { initWorld, updateWorld, L, W, height, H2, K } from './world.js';
import { initTextures, MATS } from './models.js';
import { initFx, updateFx, Sound } from './fx.js';
import { initUnits, drawUnits } from './units.js';
import { tick } from './game.js';
import { drawBeams } from './systems.js';
import { drawScene } from './scene.js';
import './extras.js';
import './library.js';
import './net.js';
import './time.js';
import './mapset.js';
import './tags.js';
import './clarity.js';
import './mapui.js';
import './arsenal.js';
import './arsenalui.js';
import './theater.js';
import './theaterui.js';
import './levels.js';
import './gear.js';
import './levelsui.js';
import './marks.js';
import './marksui.js';
import './advisor.js';
import { drawDefense } from './defense.js';
import { drawUnder } from './under.js';
import { drawHud } from './hud.js';
import { initControl, updateControl, ios, iphone, touch, cam } from './control.js';
import { initUI, updateUI, title, enter, toast, mem, autosave, snapshot } from './ui.js';

let cutOn = false; const level = new T.Plane(new T.Vector3(0, -1, 0), 0);
const cv = document.getElementById('view'), fail = m => { document.getElementById('load').textContent = m; };
let probe = 0, stuck = 0; let R, scene, camera, rt, quad, qcam, qscene, plane, last = 0, acc = 0, ft = 16, tuned = 0, dyn = 1, odd = false;
G.quality = mem.get('q') ?? (ios || touch ? 1 : 2); G.lite = touch || G.quality === 0; G.audio = null;
G.wake = () => { try { Sound.start(); } catch { } };

function size() { const w = innerWidth, h = innerHeight, cap = [1, 1.5, 2][G.quality]; G.viewH = h * Math.min(devicePixelRatio, cap) * dyn; R.setPixelRatio(Math.min(devicePixelRatio, cap) * dyn); R.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); const d = R.getDrawingBufferSize(new T.Vector2()); rt.setSize(d.x, d.y); }
G.setQuality = q => { G.quality = q; dyn = 1; R.shadowMap.enabled = true; L.sun.castShadow = q > 0; size(); };

// A still picture looking straight down, for before-and-after photographs.
let pr = null, pc = null; G.photo = (x, z, r = 34) => {
  const n = 256; pr ||= new T.WebGLRenderTarget(n, n); pc ||= new T.PerspectiveCamera(30, 1, 1, 2000); const y = height(clamp(x, -(H2 - 2), H2 - 2), clamp(z, -(H2 - 2), H2 - 2)); pc.position.set(x, y + r / Math.tan(Math.PI / 12), z + .1); pc.up.set(0, 0, -1); pc.lookAt(x, y, z); R.setRenderTarget(pr); R.render(scene, pc); const b = new Uint8Array(n * n * 4); R.readRenderTargetPixels(pr, 0, 0, n, n, b); R.setRenderTarget(null);
  const c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), im = g.createImageData(n, n); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = ((n - 1 - j) * n + i) * 4, k = (j * n + i) * 4; for (let q = 0; q < 3; q++) im.data[k + q] = 255 * Math.min(1, b[a + q] / 255 * 1.25) ** .4545; im.data[k + 3] = 255; } g.putImageData(im, 0, 0); return c.toDataURL('image/jpeg', .8);
};
function boot() {
  const t0 = performance.now(), T_ = G.bootMs = {}, mk = k => { T_[k] = Math.round(performance.now() - t0); };
  try { R = new T.WebGLRenderer({ canvas: cv, antialias: !iphone, powerPreference: 'high-performance' }); } catch { return fail('This browser cannot show 3D graphics. Try a current version of Safari, Chrome or Edge.'); }
  R.shadowMap.enabled = true; R.shadowMap.autoUpdate = false; R.shadowMap.type = T.PCFSoftShadowMap; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.28; scene = G.scene = new T.Scene(); camera = G.camera = new T.PerspectiveCamera(48, 1, .12, 3200); camera.position.set(0, 40, 200); G.resized = () => { camera.far = Math.max(3200, K * 2100); };
  rt = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: iphone ? 0 : 2 }); qcam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); qscene = new T.Scene(); quad = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ depthTest: false, uniforms: { t: { value: rt.texture }, m: { value: 0 }, s: { value: 0 }, px: { value: new T.Vector2() } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `varying vec2 u;uniform sampler2D t;uniform float m,s;uniform vec2 px;
    float h(vec2 p){return fract(sin(dot(p+s,vec2(12.9898,78.233)))*43758.5453);}
    void main(){vec3 c=texture2D(t,u).rgb;float l=dot(c,vec3(.3,.59,.11));vec2 q=u-.5;float n=h(floor(u*px/2.));
    if(m<1.5){vec3 b=vec3(0.);for(int i=0;i<8;i++){float a=float(i)*.785;b+=max(texture2D(t,u+vec2(cos(a),sin(a))*7./px).rgb-.9,0.);}l=1.-exp(-l*2.6);l+=dot(b,vec3(.05));l+=(n-.5)*.13;c=vec3(.16,1.,.3)*l*(1.-dot(q,q)*1.5);}
    else{l=1.-exp(-l*1.5);l=pow(l,.9)+(n-.5)*.035;c=vec3(l)*(1.-dot(q,q)*.6);}
    gl_FragColor=vec4(pow(max(c,0.),vec3(.4545)),1.);}` })); quad.frustumCulled = false; qscene.add(quad);
  plane = new T.Plane(new T.Vector3(0, 0, -1), 0); initTextures(); mk('tex'); initWorld(scene); mk('world'); initFx(scene); initUnits(scene); mk('units'); initControl(camera, cv); initUI(); G.setQuality(G.quality); addEventListener('resize', size); addEventListener('orientationchange', () => setTimeout(size, 250));
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); toast('Graphics were reset by the device. Reload to continue'); }); document.addEventListener('visibilitychange', () => { if (document.hidden) { autosave(); } else last = 0; });
  title(); mk('title'); const hot = window.claude?.hot; if (hot?.snapshot) { hot.snapshot(() => G.title ? {} : { save: snapshot() }); hot.ready?.(d => { if (d?.save) enter(null, { load: d.save }); }); }
  if ('serviceWorker' in navigator && !window.claude && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => { }); requestAnimationFrame(frame);
}
function frame(now) {
  requestAnimationFrame(frame); if (document.hidden) return; const rdt = Math.min(.1, last ? (now - last) / 1000 : .016); last = now; ft = lerp(ft, rdt * 1000, .05); G.fps = 1000 / ft;
  // Drop resolution, not detail, if the device cannot keep up. If that does not help (a 30 fps cap, for example), put it back.
  if ((tuned += rdt) > 3) { tuned = 0; if (probe && ft > probe * .93) { dyn = Math.min(1, dyn + .15); stuck = 30; probe = 0; size(); } else if (probe && !(probe = 0)) ; else if (ft > 30 && dyn > .55 && (stuck -= 3) <= 0) { probe = ft; dyn = Math.max(.55, dyn - .15); size(); } else if (ft < 17.5 && dyn < 1) { dyn = Math.min(1, dyn + .08); size(); } }
  step(rdt);
}
export function step(rdt) {
  const sp = G.speed, sheet = !document.getElementById('sheet').hidden && !G.title, sdt = sheet ? 0 : rdt * sp; let left = sdt, n = 0; while (left > 1e-5 && n++ < 16) { const d = Math.min(left, 1 / 30); tick(d); left -= d; } G.dayF ??= 1; acc += rdt;
  updateControl(sdt, rdt); updateWorld(sdt, rdt, camera); G.booting = 0; drawUnits(sdt); drawBeams(); drawDefense(); drawUnder(); drawScene(sdt, rdt); G.perFrame?.(sdt, rdt); for (const f of G.frames) f(sdt, rdt); R.toneMappingExposure = G.day?.glare ? 1.02 : 1.28; updateFx(sdt, rdt); updateUI(rdt); if (G.possess) drawHud(rdt); if (G.audio) Sound.update();
  const v = G.opts.vision; if (v === 'thermal') { L.sun.intensity = 0; L.hemi.intensity = .85; L.hemi.color.setRGB(1, 1, 1); L.hemi.groundColor.setRGB(.5, .5, .5); } else if (v === 'nvg') { L.hemi.intensity += 2; L.sun.intensity *= 2.2; }
  if (G.slice !== null && G.slice !== undefined) { plane.constant = G.slice; R.clippingPlanes = [plane]; } else if (R.clippingPlanes.length) R.clippingPlanes = []; const two = R.clippingPlanes.length || cutOn ? T.DoubleSide : T.FrontSide; if (MATS.concrete.side !== two) for (const k in MATS) if (!['fabric', 'mesh', 'camo'].includes(k)) { MATS[k].side = two; MATS[k].needsUpdate = true; }
  const cut = G.floorCut != null && !G.possess && !G.title; level.constant = G.floorCut ?? 0; if (cut !== cutOn) { cutOn = cut; R.localClippingEnabled = cut; for (const m of [...Object.values(MATS), ...(G.figMats || [])]) { m.clippingPlanes = cut ? [level] : null; m.userData.side ??= m.side; m.side = cut ? T.DoubleSide : m.userData.side; m.needsUpdate = true; } }
  R.shadowMap.needsUpdate = (odd = !odd) || !!G.possess;
  if (v === 'day') { R.setRenderTarget(null); R.render(scene, camera); } else { const u = quad.material.uniforms; u.m.value = v === 'nvg' ? 1 : 2; u.s.value = acc % 7; u.px.value.set(rt.width, rt.height); R.setRenderTarget(rt); R.render(scene, camera); R.setRenderTarget(null); const c = R.clippingPlanes; R.clippingPlanes = []; R.render(qscene, qcam); R.clippingPlanes = c; } G.tvDraw?.(R, scene, rdt);
}
window.SS = { G, step, cam, get info() { return R.info.render; } };
boot();
