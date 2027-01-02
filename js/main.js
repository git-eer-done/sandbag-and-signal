// Start-up, the frame loop and the night-vision and thermal picture.
import './native.js';
import * as T from '../vendor/three.module.min.js';
import { G, clamp, lerp } from './util.js';
import { initWorld, updateWorld, L, W, height, H2, K } from './world.js';
import { initTextures, MATS } from './models.js';
import { initLooks } from './looks.js';
import { initFx, updateFx, Sound } from './fx.js';
import { initUnits, drawUnits } from './units.js';
import { tick } from './game.js';
import { drawBeams } from './systems.js';
import { drawScene } from './scene.js';
import './comfort.js';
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
import './bake.js';
import './ground.js';
import './sentry.js';
import './sentryui.js';
import './elite.js';
import './backup.js';
import './backupui.js';
import './research.js';
import './researchui.js';
import './advisor.js';
import './upkeep.js';
import './upkeepui.js';
import './contest.js';
import './learn.js';
import './share.js';
import './shareui.js';
import './contestui.js';
import './recap.js';
import './storeui.js';
import './mine.js';
import './clip.js';
import './director.js';
import { drawDefense } from './defense.js';
import { drawUnder } from './under.js';
import { drawHud } from './hud.js';
import { P as Pw, govern, fps as capFps, hertz, shadowEvery, MODES } from './power.js';
import { beat, due } from './powerui.js';
import { hideBehindHills, letGo } from './build.js';
import { rayTerrain } from './world.js';
import { initControl, updateControl, ios, iphone, touch, cam } from './control.js';
import { initUI, updateUI, title, enter, toast, mem, autosave, snapshot } from './ui.js';

let cutOn = false; const level = new T.Plane(new T.Vector3(0, -1, 0), 0);
G.frame = 0; const cv = document.getElementById('view'), fail = m => { document.getElementById('load').textContent = m; };
const gov = { scale: 1 }, fr = new T.Frustum(), fm = new T.Matrix4(), ball = new T.Sphere(); let owed = 0, sh = 0; let R, scene, camera, rt, quad, qcam, qscene, plane, last = 0, acc = 0, ft = 16, dyn = 1;
G.quality = mem.get('q') ?? (ios || touch ? 1 : 2); G.lite = touch || G.quality === 0; G.audio = null;
G.wake = () => { try { Sound.start(); } catch { } };

function size() { const w = innerWidth, h = innerHeight, cap = [1, 1.5, 2][G.quality]; G.viewH = h * Math.min(devicePixelRatio, cap) * dyn; R.setPixelRatio(Math.min(devicePixelRatio, cap) * dyn); R.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); const d = R.getDrawingBufferSize(new T.Vector2()); rt.setSize(d.x, d.y); }
G.setQuality = q => { G.quality = q; dyn = gov.scale = 1; R.shadowMap.enabled = true; L.sun.castShadow = q > 0; size(); };

// A still picture looking straight down, for before-and-after photographs.
let pr = null, pc = null; G.photo = (x, z, r = 34, n = 256, tilt = 0) => {
  if (pr?.width !== n) { pr?.dispose(); pr = new T.WebGLRenderTarget(n, n); } pc ||= new T.PerspectiveCamera(30, 1, 1, 2000); const y = height(clamp(x, -(H2 - 2), H2 - 2), clamp(z, -(H2 - 2), H2 - 2)); const D = r / Math.tan(Math.PI / 12); pc.position.set(x + Math.sin(.5) * Math.sin(tilt) * D, y + Math.cos(tilt) * D, z + Math.cos(.5) * Math.sin(tilt) * D + .1); tilt ? pc.up.set(0, 1, 0) : pc.up.set(0, 0, -1); pc.lookAt(x, y, z); R.setRenderTarget(pr); R.render(scene, pc); const b = new Uint8Array(n * n * 4); R.readRenderTargetPixels(pr, 0, 0, n, n, b); R.setRenderTarget(null);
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
    gl_FragColor=vec4(pow(max(c,0.),vec3(.4545)),1.);}` })); quad.frustumCulled = false; qscene.add(quad); G.R = R;
  plane = new T.Plane(new T.Vector3(0, 0, -1), 0); initLooks(); initTextures(); mk('tex'); initWorld(scene); mk('world'); initFx(scene); initUnits(scene); mk('units'); initControl(camera, cv); initUI(); G.setQuality(G.quality); addEventListener('resize', size); addEventListener('orientationchange', () => setTimeout(size, 250));
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); toast('Graphics were reset by the device. Reload to continue'); }); document.addEventListener('visibilitychange', () => { if (document.hidden) { autosave(1); Sound.sleep(1); } else { last = 0; Sound.sleep(0); } });
  title(); mk('title'); const hot = window.claude?.hot; if (hot?.snapshot) { hot.snapshot(() => G.title ? {} : { save: snapshot() }); hot.ready?.(d => { if (d?.save) enter(null, { load: d.save }); }); }
  if ('serviceWorker' in navigator && !window.claude && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => { }); requestAnimationFrame(frame);
}
function frame(now) {
  requestAnimationFrame(frame); if (document.hidden || !due(now)) return; const rdt = Math.min(.1, last ? (now - last) / 1000 : .016); last = now; ft = lerp(ft, rdt * 1000, .05); G.fps = 1000 / ft;
  // Drop resolution, not detail, if the device cannot keep up.
  if (!Pw.idle) { const load = Math.min(1, G.projs.length / 60 + W.smoke.length / 40 + G.units.length / 500), v = govern(gov, { ft, want: 1000 / Math.min(capFps(), 60), load, dt: rdt }); if (Math.abs(v - dyn) > .02) { dyn = v; size(); } } Pw.scale = dyn; Pw.ft = ft;
  const t0 = performance.now(); step(rdt); beat(performance.now() - t0, rdt, ft);
}
// Off screen, or far away behind a hill. Close units always count as seen so their shadows stay.
G.offView = u => { if (u.dead || G.possess === u) return false; const c = camera.position; if (fr.planes.length && !fr.intersectsSphere(ball.set(V3.set(u.x, u.y + 2, u.z), u.t.dim ? 14 : 11))) return true; if (u.kind === 'air' || u.ug) return false; const d = Math.hypot(c.x - u.x, c.z - u.z); if (d < 170) return false; if (!(u.ocT > G.frame)) { u.ocT = G.frame + 30 + u.id % 20; u.oc = hidden(c.x, c.y, c.z, u.x, u.y + 4, u.z); } return !!u.oc; };
const V3 = new T.Vector3(), hidden = (a, b, c, x, y, z) => { const dx = x - a, dy = y - b, dz = z - c, l = Math.hypot(dx, dy, dz); return l > 30 && rayTerrain(a, b, c, dx / l, dy / l, dz / l, l - 8) < Infinity; };
export function step(rdt) {
  const sp = G.speed, sheet = !document.getElementById('sheet').hidden && !G.title, sdt = sheet ? 0 : rdt * sp; // The rules run on their own clock. When the screen is faster than that clock, or power is short, most frames only move the camera.
  const hz = hertz(), own = Pw.ft < 900 / hz; let left = sdt, n = 0; if (own) { owed = Math.min(owed + sdt, .5); left = 0; for (const s = Math.max(1, sp) / hz; owed >= s - 1e-6 && n++ < 16;) { owed -= s; let r = s; while (r > 1e-5) { const d = Math.min(r, 1 / 30); tick(d); r -= d; } } } while (left > 1e-5 && n++ < 16) { const d = Math.min(left, 1 / 30); tick(d); left -= d; } G.dayF ??= 1; acc += rdt;
  updateControl(sdt, rdt); updateWorld(sdt, rdt, camera); G.booting = 0; G.frame = (G.frame || 0) + 1; camera.updateMatrixWorld(); fr.setFromProjectionMatrix(fm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); if (!(G.frame % 15)) hideBehindHills(camera.position, hidden); if (Pw.hand && !(G.frame % 240)) letGo(); drawUnits(sdt); drawBeams(); drawDefense(); drawUnder(); drawScene(sdt, rdt); G.perFrame?.(sdt, rdt); for (const f of G.frames) f(sdt, rdt); R.toneMappingExposure = G.day?.glare ? 1.02 : 1.28; updateFx(sdt, rdt); updateUI(rdt); if (G.possess) drawHud(rdt); if (G.audio) Sound.update();
  const v = G.opts.vision; if (v === 'thermal') { L.sun.intensity = 0; L.hemi.intensity = .85; L.hemi.color.setRGB(1, 1, 1); L.hemi.groundColor.setRGB(.5, .5, .5); } else if (v === 'nvg') { L.hemi.intensity += 2; L.sun.intensity *= 2.2; }
  if (G.slice !== null && G.slice !== undefined) { plane.constant = G.slice; R.clippingPlanes = [plane]; } else if (R.clippingPlanes.length) R.clippingPlanes = []; const two = R.clippingPlanes.length || cutOn ? T.DoubleSide : T.FrontSide; if (MATS.concrete.side !== two) for (const k in MATS) if (!['fabric', 'mesh', 'camo'].includes(k)) { MATS[k].side = two; MATS[k].needsUpdate = true; }
  const cut = G.floorCut != null && !G.possess && !G.title; level.constant = G.floorCut ?? 0; if (cut !== cutOn) { cutOn = cut; R.localClippingEnabled = cut; for (const m of [...Object.values(MATS), ...(G.figMats || [])]) { m.clippingPlanes = cut ? [level] : null; m.userData.side ??= m.side; m.side = cut ? T.DoubleSide : m.userData.side; m.needsUpdate = true; } }
  R.shadowMap.needsUpdate = ++sh % shadowEvery() === 0 || G.frame < 4;
  if (v === 'day') { R.setRenderTarget(null); R.render(scene, camera); } else { const u = quad.material.uniforms; u.m.value = v === 'nvg' ? 1 : 2; u.s.value = acc % 7; u.px.value.set(rt.width, rt.height); R.setRenderTarget(rt); R.render(scene, camera); R.setRenderTarget(null); const c = R.clippingPlanes; R.clippingPlanes = []; R.render(qscene, qcam); R.clippingPlanes = c; } G.tvDraw?.(R, scene, rdt);
}
void MODES; window.SS = { G, step, cam, get info() { return R.info.render; } };
boot();
