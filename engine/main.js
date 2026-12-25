import * as THREE from './lib/three.module.js';
import * as T from './toon.js';
import * as P from './paint.js';
import { makeDecor } from './decor.js';
import { buildSets, setX, SET_LIGHT, PRESET } from './sets.js';
import { SHOTS, TOTAL, shotAt, camAt, dofAt, LIGHTS, lightFor, actorsAt, worldAt, fxAt } from './story.js';
import * as STORY from './story.js';
import { setBody } from './toon.js';
setBody(STORY.BODY);
import { applyStyle } from './style.js';

const W = +(new URLSearchParams(location.search).get('w') || 1080), H = Math.round(W * 16 / 18) * 2, RS = W / 1080; // ?w=540 = โหมดเร็ว
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NoToneMapping;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, W / H, 0.08, 1500);
const rx = (a) => a * Math.PI / 180;

// ---------- materials ----------
const grad = (() => { const d = new Uint8Array([90, 90, 90, 255, 255, 255, 255, 255]); const t = new THREE.DataTexture(d, 2, 1); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
const toon = (opts) => new THREE.MeshToonMaterial({ gradientMap: grad, ...opts });
const texM = (c, rx_ = 1, ry_ = 1, color = '#ffffff') => toon({ map: P.tex(c, rx_, ry_), color });
const M = {
  plank: texM(P.planks(1), 1, 6), beam: texM(P.beam(2), 1, 2), beamDark: texM(P.beam(3, [28, 36, 30]), 1, 2),
  rot: texM(P.rotten(4), 1, 1), rotB: texM(P.rotten(14), 1, 1),
  stone: texM(P.stone(4), 1, 1), stoneMoss: texM(P.mossy(P.stone(4), 5, 1.2), 1, 1),
  grass: texM(P.grass(6), 40, 40), dirt: texM(P.dirt(7), 6, 30), plaster: texM(P.plaster(8), 1, 1), plaster2: texM(P.plaster(18, 28), 1, 1),
  roof: texM(P.roof(9), 2, 2), marble: texM(P.marble(10), 1, 1), marbleTop: toon({ color: '#ece2cf' }),
  trunk: toon({ color: '#6a4a32' }), cypress: toon({ color: '#3f6b36' }), pine: toon({ color: '#5c8a3c' }), bush: toon({ color: '#6c9a42' }),
  hill: toon({ color: '#7aa64c' }), hillFar: toon({ color: '#86ad60' }), mount: toon({ color: '#8fa7b8' }), snow: toon({ color: '#f4f6fa' }),
  iron: toon({ color: '#5c5a57' }), bronze: toon({ color: '#b08a4a' }), wood: toon({ color: '#7a5434' }), door: toon({ color: '#5a3a24' }),
  window: toon({ color: '#2b2430' }), red: toon({ color: '#b8282b' }),
};
const _bn = new THREE.MeshToonMaterial({ gradientMap: grad, map: P.tex(P.banner()), alphaTest: 0.5, side: THREE.DoubleSide });

// ---------- ink / normal-depth contract ----------
const NOINK = 'noink'; // userData flag: never outlined (cards, fx, water handled specially)
const ndMat = new THREE.ShaderMaterial({
  vertexShader: `varying vec3 vN; varying float vD; void main(){ vN = normalize(normalMatrix*normal); vec4 mv = modelViewMatrix*vec4(position,1.); vD = -mv.z; gl_Position = projectionMatrix*mv; }`,
  fragmentShader: `varying vec3 vN; varying float vD; void main(){ vec3 n = normalize(vN); if(!gl_FrontFacing) n = -n; gl_FragColor = vec4(n*.5+.5, vD); }`,
  side: THREE.DoubleSide,
});
const cardNd = (map) => new THREE.ShaderMaterial({
  uniforms: { map: { value: map } },
  vertexShader: `varying vec2 vUv; varying float vD; void main(){ vUv=uv; vec4 mv = modelViewMatrix*vec4(position,1.); vD=-mv.z; gl_Position=projectionMatrix*mv; }`,
  fragmentShader: `uniform sampler2D map; varying vec2 vUv; varying float vD; void main(){ if(texture2D(map,vUv).a<.5) discard; gl_FragColor=vec4(0.,0.,0.,vD); }`,
  side: THREE.DoubleSide,
});
const waterNd = new THREE.ShaderMaterial({
  vertexShader: `varying float vD; void main(){ vec4 mv = modelViewMatrix*vec4(position,1.); vD=-mv.z; gl_Position=projectionMatrix*mv; }`,
  fragmentShader: `varying float vD; void main(){ gl_FragColor=vec4(.5,1.,.5,vD); }`,
});

// ---------- helpers ----------
const add = (geo, mat, x = 0, y = 0, z = 0, parent = scene, opts = {}) => {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = opts.cast ?? true; m.receiveShadow = true; parent.add(m); return m;
};
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const uvScale = (geo, su, sv) => { const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv); return geo; };
/** box with world-scaled UVs per face (texel density 1 tile per `t` metres) */
const tbox = (w, h, d, t = 2) => {
  const g = box(w, h, d), uv = g.attributes.uv;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * dims[f][0] / t, uv.getY(i) * dims[f][1] / t); }
  return g;
};

// ---------- sky ----------
const skyU = { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3() }, sunCol: { value: new THREE.Color() }, sunSize: { value: 0 } };
const sky = new THREE.Mesh(new THREE.SphereGeometry(1200, 32, 16), new THREE.ShaderMaterial({
  uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false,
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `uniform vec3 top, hor, sunDir, sunCol; uniform float sunSize; varying vec3 vP;
    void main(){ float h = clamp(vP.y,0.,1.); vec3 c = mix(hor, top, pow(h, .55)); if(vP.y<0.) c = hor;
      float s = dot(normalize(vP), normalize(sunDir)); c += sunCol * (smoothstep(1.-sunSize, 1.-sunSize*.6, s) + .35*pow(max(s,0.), 24.)*step(.001,sunSize));
      gl_FragColor = vec4(c,1.); }`,
}));
sky.userData.sky = true; scene.add(sky);

// ---------- lights ----------
const hemi = new THREE.HemisphereLight('#ffffff', '#ffffff', 1); scene.add(hemi);
const sun = new THREE.DirectionalLight('#ffffff', 2); sun.castShadow = true;
sun.shadow.mapSize.set(RS < 0.8 ? 1024 : 2048, RS < 0.8 ? 1024 : 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; sun.shadow.radius = 2;
scene.add(sun); scene.add(sun.target);
scene.fog = new THREE.Fog('#ffffff', 40, 600);

// ---------- world (หมู่บ้านไทยริมแม่น้ำ) ----------
const DECK = 6, WELL = [-34, 0];
const world = new THREE.Group(); scene.add(world);
const waterU = { t: { value: 0 }, deep: { value: new THREE.Color('#2f6f8f') }, shal: { value: new THREE.Color('#5fa8bf') }, glint: { value: new THREE.Color('#e9f6ff') } };
const waterMat = new THREE.ShaderMaterial({
  uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), ...waterU }, fog: true,
  vertexShader: `#include <fog_pars_vertex>
    varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; vec4 mvPosition = viewMatrix*w; gl_Position = projectionMatrix*mvPosition;
    #include <fog_vertex>
    }`,
  fragmentShader: `#include <fog_pars_fragment>
    uniform float t; uniform vec3 deep, shal, glint; varying vec3 vW;
    float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
    float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
    void main(){ vec2 p = vW.xz*vec2(.35,.3) + vec2(t*.3, -t*.25);
      float n = noise(p) * .6 + noise(p*2.3 + 7.) * .4;
      vec3 c = mix(deep, shal, .25 + .6*n);
      float streak = smoothstep(.72, .78, noise(vW.xz*vec2(.7,.35) + vec2(t*.5, -t*.6)));
      c = mix(c, glint, streak*.75);
      gl_FragColor = vec4(c,1.);
      #include <fog_fragment>
    }`,
});
const water = new THREE.Mesh(new THREE.PlaneGeometry(60, 2300), waterMat); water.rotation.x = -Math.PI / 2; water.userData.nd = waterNd; scene.add(water);
const flood = new THREE.Mesh(new THREE.PlaneGeometry(1, 400), waterMat); flood.rotation.x = -Math.PI / 2; flood.userData.nd = waterNd; flood.visible = false; scene.add(flood);
const foamM = new THREE.MeshBasicMaterial({ color: '#b9d3ea' }), foamM2 = new THREE.MeshBasicMaterial({ color: '#e6f2fb' }), waveM = new THREE.MeshBasicMaterial({ color: '#3a6a8c' });
const wave = new THREE.Group(); scene.add(wave); wave.visible = false;
{ const r = P.rng(5); const body = add(new THREE.CylinderGeometry(1.5, 1.5, 130, 14), waveM, 0.4, -0.35, 0, wave, { cast: false }); body.rotation.x = Math.PI / 2;
  body.userData.nd = waterNd; for (let i = 0; i < 520; i++) { const s = 0.14 + r() * 0.3, k = r(); const m = add(new THREE.SphereGeometry(s, 14, 10), i % 3 ? foamM2 : foamM, -1.15 + k * 1.1, 0.35 + k * 0.75 + r() * 0.2, -26 + i * 0.1, wave, { cast: false }); m.userData.nd = waterNd; m.userData.p = r() * 6.28; m.userData.y0 = m.position.y; } }
const bankGeo = (s) => { const shape = new THREE.Shape(); shape.moveTo(14.5 * s, -1.2); shape.lineTo(18.5 * s, DECK - 0.02); shape.lineTo(1150 * s, DECK - 0.02); shape.lineTo(1150 * s, -1.2);
  const g = new THREE.ExtrudeGeometry(shape, { depth: 2300, bevelEnabled: false }); g.translate(0, 0, -1150); return g; };
const bankMat = M.grass.clone(); bankMat.map = M.grass.map.clone(); bankMat.map.repeat.set(0.25, 0.25); bankMat.map.needsUpdate = true;
for (const s of [-1, 1]) add(bankGeo(s), [M.dirt, bankMat], 0, 0, 0, world, { cast: false });
// ลานดินรอบบ่อ + ทางเดิน
const disc = (r, mat, x, y, z, sx = 1, sz = 1, par = world) => { const m = add(new THREE.CircleGeometry(r, 40), mat, x, y, z, par, { cast: false }); m.rotation.x = -Math.PI / 2; m.scale.set(sx, sz, 1); return m; };
const dirt2 = M.dirt.clone(); dirt2.map = M.dirt.map.clone(); dirt2.map.repeat.set(3, 3); dirt2.map.needsUpdate = true;
disc(6.2, dirt2, WELL[0], DECK + 0.005, WELL[1], 1.15, 0.95); 
{ const road = add(new THREE.PlaneGeometry(60, 3.2), dirt2, -60, DECK + 0.002, -2.5, world, { cast: false }); road.rotation.x = -Math.PI / 2; }
// บ่อ
const holeTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); const gr = g.createRadialGradient(256, 285, 20, 256, 256, 256); gr.addColorStop(0, '#080506'); gr.addColorStop(0.62, '#140d0b'); gr.addColorStop(0.8, '#3a2618'); gr.addColorStop(1, '#6b4a2e'); g.fillStyle = gr; g.fillRect(0, 0, 512, 512); g.strokeStyle = 'rgba(20,10,6,.6)'; g.lineWidth = 5; for (const r of [228, 206, 186]) { g.beginPath(); g.ellipse(256, 262, r, r * 0.97, 0, 0, 7); g.stroke(); } return c; })();
const well = new THREE.Group(); well.position.set(WELL[0], DECK, WELL[1]); world.add(well);
disc(1.35, new THREE.MeshBasicMaterial({ map: P.tex(holeTex) }), 0, 0.05, 0, 1, 1, well);
const mudM = toon({ color: '#8a6238' }), mudD = toon({ color: '#6d4a2a' });
{ const ring = add(new THREE.TorusGeometry(1.55, 0.3, 10, 40), mudM, 0, 0.08, 0, well); ring.rotation.x = Math.PI / 2; ring.scale.z = 0.75;
  const r = P.rng(8); for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283 + r() * 0.2, s = 0.13 + r() * 0.16; const m = add(new THREE.SphereGeometry(s, 8, 6), i % 2 ? mudD : mudM, Math.cos(a) * (1.6 + r() * 0.35), 0.16, Math.sin(a) * (1.6 + r() * 0.35), well); m.scale.y = 0.7; } }
// โครงไม้กว้านถัง (อยู่ด้านหลังบ่อ)
for (const s of [-1, 1]) add(new THREE.CylinderGeometry(0.08, 0.1, 2.9, 8), M.wood, s * 1.5, 1.4, -1.5, well);
add(new THREE.CylinderGeometry(0.07, 0.07, 3.5, 8), M.wood, 0, 2.75, -1.5, well).rotation.z = Math.PI / 2;
add(new THREE.CylinderGeometry(0.025, 0.025, 1.1, 6), toon({ color: '#d8c08a' }), 0.5, 2.2, -1.5, well);
add(new THREE.CylinderGeometry(0.26, 0.2, 0.42, 12), M.door, 0.5, 1.5, -1.5, well);
const wellWater = new THREE.Mesh(new THREE.CircleGeometry(1.4, 40), waterMat); wellWater.rotation.x = -Math.PI / 2; wellWater.position.set(0, 0.14, 0); wellWater.userData.nd = waterNd; well.add(wellWater);
// น้ำวน
const swirlTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d'); g.translate(512, 512);
  const gr = g.createRadialGradient(0, 0, 30, 0, 0, 512); gr.addColorStop(0, '#05080f'); gr.addColorStop(0.16, '#0d2436'); gr.addColorStop(0.5, '#2c6c8c'); gr.addColorStop(0.92, '#4f93ad'); gr.addColorStop(1, 'rgba(79,147,173,0)'); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 512, 0, 7); g.fill();
  for (let k = 0; k < 7; k++) { g.strokeStyle = k % 2 ? '#eaf7ff' : '#9fd0e2'; g.lineCap = 'round'; for (let i = 0; i < 70; i++) { const t0 = i / 70, t1 = (i + 1.1) / 70; const p = (t) => { const r = 80 + 390 * t, a = k * 0.8976 + t * 4.6; return [Math.cos(a) * r, Math.sin(a) * r]; }; g.lineWidth = (k % 2 ? 20 : 34) * Math.sin(Math.PI * Math.min(1, t0 * 1.05)) + 2; g.beginPath(); g.moveTo(...p(t0)); g.lineTo(...p(t1)); g.stroke(); } }
  return c; })();
const swirl = new THREE.Mesh(new THREE.CircleGeometry(1, 64), new THREE.MeshBasicMaterial({ map: P.tex(swirlTex), transparent: true, fog: true })); swirl.rotation.x = -Math.PI / 2; swirl.userData.ndSkip = true; swirl.renderOrder = 1; swirl.visible = false; scene.add(swirl);
// กองดินที่โตขึ้นทุกปี
const piles = [[3.6, -1.8, 1], [-3.9, -2.2, 1.2], [5.2, -4.4, 1.5], [-5.6, -5.2, 1.7]].map(([x, z, s]) => { const g = new THREE.Group(); g.position.set(WELL[0] + x, DECK, WELL[1] + z); world.add(g); const c = add(new THREE.ConeGeometry(1.3 * s, 1.5 * s, 14, 3), mudM, 0, 0.7 * s, 0, g); const r = P.rng(x * 10 + 99); for (let i = 0; i < 9; i++) { const a = r() * 6.28; add(new THREE.SphereGeometry(0.14 + r() * 0.16, 7, 6), mudD, Math.cos(a) * 1.15 * s, 0.1, Math.sin(a) * 1.15 * s, g); } return g; });
// เรือนไทยใต้ถุนสูง
const wallW = texM(P.planks(21), 1, 1, '#fff0dc'), wallW2 = texM(P.planks(22), 1, 1, '#ecd3b4'), gableM = toon({ color: '#c9a06a' });
const house = (x, z, w, d, rot, mat, hi = 1.9) => {
  const g = new THREE.Group(); g.position.set(x, DECK, z); g.rotation.y = rot; world.add(g);
  for (const sx of [-1, 0, 1]) for (const sz of [-1, 1]) add(new THREE.CylinderGeometry(0.13, 0.15, hi, 8), M.trunk, sx * w * 0.42, hi / 2, sz * d * 0.4, g);
  add(tbox(w + 0.5, 0.2, d + 1.4, 1.5), M.beam, 0, hi, 0.45, g);
  add(tbox(w, 2.1, d, 1.8), mat, 0, hi + 1.15, 0, g);
  const s = new THREE.Shape(); s.moveTo(-w / 2 - 0.7, 0); s.lineTo(w / 2 + 0.7, 0); s.quadraticCurveTo(w * 0.16, 0.9, 0, 3.2); s.quadraticCurveTo(-w * 0.16, 0.9, -w / 2 - 0.7, 0);
  const rf = add(new THREE.ExtrudeGeometry(s, { depth: d + 1.1, bevelEnabled: false, curveSegments: 8 }), [gableM, M.roof2], 0, hi + 2.15, -d / 2 - 0.55, g); g.userData.roofY = hi + 2.15;
  for (const k of [-1, 1]) { const f = add(new THREE.ConeGeometry(0.1, 0.9, 6), gableM, 0, hi + 5.6, k * (d / 2 + 0.5), g, { cast: false }); f.rotation.x = k * 0.35; }
  add(box(0.85, 1.6, 0.1), M.door, 0, hi + 0.9, d / 2 + 0.03, g, { cast: false });
  for (const k of [-1, 1]) add(box(0.6, 0.7, 0.1), M.window, k * w * 0.32, hi + 1.35, d / 2 + 0.03, g, { cast: false });
  for (const k of [-0.4, 0.4]) { const l = add(tbox(0.1, hi * 1.25, 0.12, 1), M.wood, k, hi / 2, d / 2 + 1.55, g); l.rotation.x = -0.45; }
  for (let i = 0; i < 5; i++) add(box(0.8, 0.07, 0.14), M.wood, 0, 0.25 + i * hi / 5.2, d / 2 + 1.95 - i * 0.19, g);
  return g; };
M.roof2 = M.roof.clone(); M.roof2.map = M.roof.map.clone(); M.roof2.map.repeat.set(0.5, 0.5); M.roof2.map.needsUpdate = true;
house(-41.5, -13, 5, 4.4, 0.25, wallW); house(-28, -14.5, 5.4, 4.6, -0.2, wallW2); house(-35, -24, 5, 4.2, 0, wallW); house(-50, -22, 5.2, 4.4, 0.5, wallW2); house(-22.5, -27, 4.6, 4, -0.4, wallW);
house(-56, -6, 5, 4.4, 1.2, wallW); house(-62, -18, 5, 4.4, 0.8, wallW2); house(-58, 16, 5, 4.4, 2.0, wallW); house(-46, 26, 5, 4.4, 2.8, wallW2); house(-30, 30, 5, 4.4, 3.2, wallW); house(-72, 6, 5.4, 4.6, 1.5, wallW2);
const ROOFH = house(-34, -9.2, 6.4, 4.6, 0, wallW, 1.9);
// ต้นมะพร้าว
const frondM = toon({ color: '#4f8a3a', side: THREE.DoubleSide }), coco = toon({ color: '#7a5a34' });
const frondGeo = (() => { const s = new THREE.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(1.3, 0.55, 3.1, 0); s.quadraticCurveTo(1.3, -0.55, 0, 0); const g = new THREE.ShapeGeometry(s, 10); g.rotateX(-Math.PI / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, 0.35 * x - 0.22 * x * x - Math.abs(z) * 0.5); } g.computeVertexNormals(); return g; })();
const palms = [];
const palm = (x, z, h) => { const g = new THREE.Group(); g.position.set(x, DECK, z); world.add(g); const r = P.rng(Math.abs(x * 31 + z * 7) | 0), lean = (r() - 0.5) * 1.8; let px = 0; const N_ = 6;
  for (let i = 0; i < N_; i++) { const nx = lean * ((i + 1) / N_) ** 2, seg = add(new THREE.CylinderGeometry(0.17 - i * 0.012, 0.2 - i * 0.012, h / N_ + 0.08, 8), M.trunk, (px + nx) / 2, h * (i + 0.5) / N_, 0, g); seg.rotation.z = -Math.atan2(nx - px, h / N_); px = nx; }
  const top = new THREE.Group(); top.position.set(px, h, 0); g.add(top); for (let i = 0; i < 9; i++) { const f = add(frondGeo, frondM, 0, 0, 0, top); f.rotation.y = i / 9 * 6.283 + r(); f.scale.setScalar(0.85 + r() * 0.4); }
  for (let i = 0; i < 4; i++) add(new THREE.SphereGeometry(0.2, 8, 8), coco, Math.cos(i * 1.6) * 0.28, -0.22, Math.sin(i * 1.6) * 0.28, top); palms.push(top); return g; };
[[-38.8, -6.2, 6.5], [-27.2, -8.5, 7.4], [-45, -9, 7], [-24, -12, 6], [-47, -17, 8], [-31.5, -19, 8.5], [-54, -13, 7], [-20.5, -20, 7], [-41, -30, 9], [-52, 10, 7], [-61, -2, 8], [-44, 18, 7], [-24, 22, 7.5], [-36, 24, 8], [-66, 12, 7], [-21, 8, 6.5], [-21.5, -4, 6]].forEach((a) => palm(...a));
// ต้นไม้ใหญ่ พุ่มไม้ กองฟาง
const rt = P.rng(44); const leafM = [toon({ color: '#5c8a3c' }), toon({ color: '#6c9a42' }), toon({ color: '#4c7a38' })];
const tree = (x, z, h) => { const g = new THREE.Group(); g.position.set(x, DECK, z); world.add(g); add(new THREE.CylinderGeometry(0.25, 0.38, h, 7), M.trunk, 0, h / 2, 0, g); for (let i = 0; i < 5; i++) { const a = i * 1.26; const c = add(new THREE.SphereGeometry(1.5 + rt() * 0.8, 12, 10), leafM[i % 3], Math.cos(a) * 1.3, h + rt() * 1.2, Math.sin(a) * 1.3, g); c.scale.y = 0.8; } };
for (let i = 0; i < 46; i++) { const a = rt() * 6.283, d = 34 + rt() * 70, x = -38 + Math.cos(a) * d, z = Math.sin(a) * d; if (x > -20) continue; tree(x, z, 3 + rt() * 3); }
for (let i = 0; i < 40; i++) tree(22 + rt() * 60, (rt() - 0.5) * 160, 3 + rt() * 3);
for (let i = 0; i < 30; i++) { const a = rt() * 6.283, d = 9 + rt() * 22; const x = WELL[0] + Math.cos(a) * d, z = Math.sin(a) * d - 3; if (x > -19.5 || (z > 2 && Math.abs(x - WELL[0]) < 8)) continue; add(new THREE.SphereGeometry(0.5 + rt() * 0.6, 10, 8), M.bush, x, DECK + 0.2, z, world).scale.y = 0.7; }
for (const [x, z, s] of [[-44.5, -4.5, 1], [-25, -3.2, 0.9]]) { const c = add(new THREE.SphereGeometry(1.5 * s, 16, 12), toon({ color: '#d9b04a' }), x, DECK + 1.1 * s, z, world); c.scale.y = 1.15; add(new THREE.CylinderGeometry(0.06, 0.06, 1.2, 6), M.wood, x, DECK + 3 * s, z, world); }
// เจดีย์ทองบนเนินไกล
const gold = toon({ color: '#e8b63a' }), goldD = toon({ color: '#c48e22' }), white = toon({ color: '#f3ead8' });
{ const hill = add(new THREE.SphereGeometry(34, 32, 16), M.hill, -62, -8, -92, world, { cast: false }); hill.scale.set(1.2, 0.8, 1); const g = new THREE.Group(); g.position.set(-62, 18.5, -92); g.scale.setScalar(1.35); world.add(g);
  add(tbox(12, 1.6, 12, 2), white, 0, 0.8, 0, g); [[4.6, 5, 1.2, 2.2], [3.9, 4.4, 1, 3.3], [3.2, 3.8, 0.9, 4.25]].forEach(([a, b, h, y], i) => add(new THREE.CylinderGeometry(a, b, h, 28), i % 2 ? goldD : gold, 0, y, 0, g));
  const pts = [[3.1, 0], [2.9, 1.2], [2.3, 2.6], [1.3, 3.6], [0.9, 4]].map(([x, y]) => new THREE.Vector2(x, y)); add(new THREE.LatheGeometry(pts, 28), gold, 0, 4.7, 0, g); add(tbox(1.6, 0.7, 1.6, 1), goldD, 0, 9, 0, g); add(new THREE.ConeGeometry(0.75, 6, 16), gold, 0, 12.2, 0, g); }
for (let i = 0; i < 18; i++) { const a = rt() * Math.PI * 2, d = 170 + rt() * 160; const h = add(new THREE.SphereGeometry(40 + rt() * 40, 20, 10), i % 2 ? M.hill : M.hillFar, Math.cos(a) * d - 30, -12, Math.sin(a) * d, world, { cast: false }); h.scale.y = 0.5 + rt() * 0.3; }
for (let i = 0; i < 12; i++) { const a = rt() * 6.283, d = 520 + rt() * 180, hh = 100 + rt() * 90; add(new THREE.ConeGeometry(120 + rt() * 70, hh, 8), M.mount, Math.cos(a) * d, hh / 2 - 5, Math.sin(a) * d, world, { cast: false }); }
// ปลาที่ค้างบนดินหลังน้ำหาย วาดเป็นการ์ดใน story.js
// ---------- ภาพตัดดิน: บ่อลึก ----------
const CUT = { x: -400, top: 0, bot: -36 }; const cut = new THREE.Group(); cut.position.set(CUT.x, 0, 0); scene.add(cut);
const strata = (seed, flip) => { const c = document.createElement('canvas'); c.width = 1024; c.height = 2048; const g = c.getContext('2d'), r = P.rng(seed); const L = [['#7b5230', 0], ['#94663b', 0.08], ['#b5824d', 0.2], ['#a0683f', 0.34], ['#7d5a45', 0.48], ['#8c7460', 0.6], ['#6a5750', 0.74], ['#534544', 0.88]];
  L.forEach(([col, y0], i) => { g.fillStyle = col; g.beginPath(); const y = y0 * 2048; g.moveTo(0, y); for (let x = 0; x <= 1024; x += 64) g.lineTo(x, y + (i ? Math.sin(x * 0.012 + i * 2) * 18 : 0)); g.lineTo(1024, 2048); g.lineTo(0, 2048); g.fill(); if (i) { g.strokeStyle = 'rgba(30,16,10,.55)'; g.lineWidth = 6; g.beginPath(); for (let x = 0; x <= 1024; x += 32) g.lineTo(x, y + Math.sin(x * 0.012 + i * 2) * 18); g.stroke(); } });
  for (let i = 0; i < 190; i++) { const x = r() * 1024, y = 120 + r() * 1920, s = 8 + r() * 26; g.fillStyle = `rgba(${r() < 0.5 ? '60,40,28' : '214,190,158'},.55)`; g.beginPath(); g.ellipse(x, y, s, s * 0.7, r() * 3, 0, 7); g.fill(); g.strokeStyle = 'rgba(30,16,10,.5)'; g.lineWidth = 3; g.stroke(); }
  g.lineCap = 'round'; g.strokeStyle = '#f2e6cc'; g.fillStyle = '#f2e6cc';
  if (flip) { // ซากไดโนเสาร์
    g.save(); g.translate(345, 1010); g.scale(1.1, 1.1); g.lineWidth = 16; g.beginPath(); g.moveTo(-250, 60); g.quadraticCurveTo(-60, -70, 110, -20); g.quadraticCurveTo(180, 0, 210, -70); g.stroke(); g.lineWidth = 9; for (let i = 0; i < 8; i++) { const x = -110 + i * 26; g.beginPath(); g.moveTo(x, -22 - i * 1.5); g.quadraticCurveTo(x - 14, 40, x + 8, 78 - Math.abs(i - 4) * 8); g.stroke(); } g.lineWidth = 13; for (const x of [-90, 90]) { g.beginPath(); g.moveTo(x, 10); g.lineTo(x - 18, 90); g.lineTo(x + 12, 150); g.lineTo(x + 44, 152); g.stroke(); } g.beginPath(); g.ellipse(236, -92, 62, 36, 0.2, 0, 7); g.fill(); g.fillStyle = '#4a342a'; g.beginPath(); g.arc(244, -102, 11, 0, 7); g.fill(); g.strokeStyle = '#4a342a'; g.lineWidth = 5; g.beginPath(); g.moveTo(226, -72); g.lineTo(292, -70); g.stroke(); g.restore();
  } else { // โอ่งโบราณ + กระดูก
    g.save(); g.translate(770, 690); g.fillStyle = '#b5532e'; g.strokeStyle = '#2b1710'; g.lineWidth = 10; g.beginPath(); g.ellipse(0, 0, 80, 92, 0.3, 0, 7); g.fill(); g.stroke(); g.beginPath(); g.ellipse(28, -88, 44, 16, 0.3, 0, 7); g.fillStyle = '#7d3419'; g.fill(); g.stroke(); g.beginPath(); g.moveTo(-70, -10); g.quadraticCurveTo(0, 24, 76, 24); g.stroke(); g.restore();
    g.lineWidth = 18; g.strokeStyle = '#f2e6cc'; g.beginPath(); g.moveTo(650, 1330); g.lineTo(790, 1390); g.stroke(); g.fillStyle = '#f2e6cc'; for (const [x, y] of [[646, 1318], [638, 1340], [798, 1380], [794, 1404]]) { g.beginPath(); g.arc(x, y, 17, 0, 7); g.fill(); } }
  return c; };
const soil = (seed, flip) => { const t = P.tex(strata(seed, flip)); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return toon({ map: t }); };
const DEPTH = CUT.top - CUT.bot;
for (const s of [-1, 1]) { const g = new THREE.BoxGeometry(20, DEPTH + 8, 5); add(g, soil(s + 5, s > 0), s * 11.35, (CUT.top + CUT.bot - 8) / 2, -2.5, cut, { cast: false }); add(tbox(20.2, 0.7, 5.2, 3), bankMat, s * 11.35, CUT.top + 0.3, -2.5, cut, { cast: false }); }
add(new THREE.PlaneGeometry(2.9, DEPTH + 8), toon({ color: '#4b3325' }), 0, (CUT.top + CUT.bot - 8) / 2, -3.2, cut, { cast: false });
add(new THREE.BoxGeometry(2.9, 8, 5), toon({ color: '#5c4034' }), 0, CUT.bot - 4, -2.5, cut, { cast: false });
add(new THREE.PlaneGeometry(160, 60), M.grass, 0, CUT.top + 0.05, -32, cut, { cast: false }).rotation.x = -Math.PI / 2;
for (let y = CUT.bot + 0.4; y < CUT.top + 1; y += 0.55) add(box(0.62, 0.07, 0.09), M.wood, -0.92, y, -2.2, cut, { cast: false }); for (const k of [-0.31, 0.31]) add(box(0.08, DEPTH + 1, 0.1), M.wood, -0.92 + k, (CUT.top + CUT.bot) / 2 + 0.5, -2.25, cut, { cast: false });
{ const h = house(0, 0, 5, 4.4, 0.35, wallW); world.remove(h); h.position.set(7.2, CUT.top + 0.6, -4); cut.add(h); const p = palm(-6.6, 0, 6.5); world.remove(p); p.position.set(-6.6, CUT.top + 0.6, -3.6); cut.add(p); const p2 = palm(13, 1, 7.5); world.remove(p2); p2.position.set(12.6, CUT.top + 0.6, -6); cut.add(p2); }
// ฝน
const rainN = 900, rain = new THREE.InstancedMesh(new THREE.BoxGeometry(0.014, 0.75, 0.014), new THREE.MeshBasicMaterial({ color: '#cfe2ff', transparent: true, opacity: 0.6, fog: false, depthWrite: false }), rainN);
rain.userData.ndSkip = true; rain.frustumCulled = false; rain.castShadow = false; rain.visible = false; rain.renderOrder = 6; scene.add(rain);
const rainP = (() => { const r = P.rng(71); return Array.from({ length: rainN }, () => [r(), r(), r(), 0.8 + r() * 0.5]); })(); const rainM = new THREE.Matrix4(), rainQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, 0.14)), rainS = new THREE.Vector3(1, 1, 1), rainV = new THREE.Vector3();
// clouds: painted billboards far away (no fog, no ink)
const clouds = [];
{ const r = P.rng(90);
  for (let i = 0; i < 14; i++) {
    const c = document.createElement('canvas'); c.width = 600; c.height = 400; const pen = new T.Pen(c.getContext('2d')); pen.ol = 0;
    pen.g.translate(300, 200); pen.g.scale(1.4, 1.2); pen.g.translate(-300, -200); T.fxCloud(pen, i + 1);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.667), new THREE.MeshBasicMaterial({ map: P.tex(c), transparent: true, fog: false, depthWrite: false }));
    const a = r() * Math.PI * 2, d = 650 + r() * 250; m.position.set(Math.cos(a) * d, 120 + r() * 160, Math.sin(a) * d); m.scale.setScalar(160 + r() * 140);
    m.userData.ndSkip = true; m.renderOrder = -1; scene.add(m); clouds.push(m);
  } }

// ---------- umbrellas ----------
const umbCols = ['#d8493f','#e8b23a','#3f8a6a','#34568c','#c9577c','#e08a3a','#8a3f86'].map((c) => toon({ color: c, side: THREE.DoubleSide }));
const umbGeo = new THREE.ConeGeometry(0.62, 0.34, 10, 1, true), tipGeo = new THREE.SphereGeometry(0.05, 6, 5), poleGeo = new THREE.CylinderGeometry(0.022, 0.022, 1, 5);
const umb = (i, x, y, z, h, par) => { const g = new THREE.Group(); g.position.set(x, y, z); par.add(g); add(poleGeo, M.wood, 0, h / 2, 0, g).scale.y = h; add(umbGeo, umbCols[i % 7], 0, h, 0, g); add(tipGeo, M.wood, 0, h + 0.19, 0, g); return g; };
const yard = []; { const r = P.rng(123); let i = 0;
  for (let row = 0; row < 7; row++) for (let k = 0; k < 13; k++) yard.push(umb(i++, -40.2 + k * 1.04 + (row % 2) * 0.5 + r() * 0.2, DECK, -5.6 + row * 0.88 + r() * 0.2, 0.75 + r() * 0.3 + (6 - row) * 0.11, world));
  for (let k = 0; k < 14; k++) yard.push(umb(i++, -37 + (k % 7), DECK + 5.2 - (k > 6 ? 0.7 : 0), -7.4 + (k > 6 ? 0.9 : 0), 0.7, world));
  for (let a = yard.length - 1; a > 0; a--) { const b = (r() * (a + 1)) | 0; [yard[a], yard[b]] = [yard[b], yard[a]]; } }
const held = Array.from({ length: 10 }, (_, i) => umb(i, 0, 0, 0, 1.5, scene));
const sets = buildSets({ THREE, add, box, toon, scene, P, seed: STORY.SEED });
const yardDecor = new THREE.Group(); yardDecor.position.set(WELL[0], DECK, WELL[1]); world.add(yardDecor);
const yardAnim = makeDecor({ THREE, toon, P, add }).village(yardDecor);
// ---------- cards ----------
const CW = 1200, CH = 2000, CM = 2.25; // canvas px, card height in metres (design 600x1000 -> 2.25 m)
const cardGeo = new THREE.PlaneGeometry(CM * 0.6, CM); cardGeo.translate(0, CM / 2 - CM * 0.025, 0);
const blobTex = P.tex(P.radial('20,14,30', 0.6));
class Card {
  constructor(scale = 1) {
    [this.c, this.g] = (() => { const c = document.createElement('canvas'); c.width = CW; c.height = CH; return [c, c.getContext('2d')]; })();
    this.t = new THREE.CanvasTexture(this.c); this.t.colorSpace = THREE.SRGBColorSpace; this.t.anisotropy = 4;
    this.mat = new THREE.MeshBasicMaterial({ map: this.t, transparent: true, alphaTest: 0.35, side: THREE.DoubleSide, fog: true }); // 0.35 กันขอบใสซ้อนเป็นเส้น
    this.mesh = new THREE.Mesh(cardGeo, this.mat); this.mesh.userData.nd = cardNd(this.t); this.mesh.castShadow = true;
    this.mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: this.t, alphaTest: 0.5 });
    this.blob = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, fog: true }));
    this.blob.rotation.x = -Math.PI / 2; this.blob.userData.ndSkip = true; this.blob.renderOrder = 1;
    scene.add(this.mesh); scene.add(this.blob); this.key = ''; this.mesh.visible = this.blob.visible = false;
  }
  draw(key, fn) {
    if (key === this.key) return; this.key = key;
    const g = this.g; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, CW, CH); g.setTransform(CW / 600, 0, 0, CH / 1000, 0, 0);
    const p = new T.Pen(g); fn(p); applyStyle(this.c, g, STORY.STYLE); this.t.needsUpdate = true;
  }
}
const cards = []; const getCard = (i) => cards[i] || (cards[i] = new Card());

// ---------- render targets & post ----------
const rtColor = new THREE.WebGLRenderTarget(W, H, { samples: RS < 0.8 ? 2 : 4, type: THREE.HalfFloatType });
const rtNd = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
const rtInk = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType });
const fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), fsGeo = new THREE.PlaneGeometry(2, 2);
const fs = (mat) => { const s = new THREE.Scene(); s.add(new THREE.Mesh(fsGeo, mat)); return s; };
const inkU = { col: { value: rtColor.texture }, nd: { value: rtNd.texture }, res: { value: new THREE.Vector2(W, H) }, px: { value: 1.6 }, fogCol: { value: new THREE.Color() },
  sat: { value: 1.08 }, lift: { value: new THREE.Color(0, 0, 0) }, gain: { value: new THREE.Color(1, 1, 1) }, vig: { value: 0.22 }, flash: { value: 0 } };
const inkScene = fs(new THREE.ShaderMaterial({ uniforms: inkU, vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`,
  fragmentShader: `uniform sampler2D col, nd; uniform vec2 res; uniform float px, sat, vig, flash; uniform vec3 fogCol, lift, gain; varying vec2 vUv;
  float edgeAt(vec2 uv, float r){
    vec4 c = texture2D(nd, uv); if (dot(c.rgb,c.rgb) < .01) return 0.; float d = c.a; vec3 n = c.rgb*2.-1.;
    float e = 0.; float rr = r * clamp(7./d, .62, 1.25);
    for (int i=0;i<16;i++){ float a = float(i)*.785398 + (i>7 ? .39 : 0.); float k = i>7 ? .5 : 1.;
      vec2 o = vec2(cos(a), sin(a))*rr*k/res; vec4 s = texture2D(nd, uv+o);
      float ds = s.a; bool card = dot(s.rgb,s.rgb) < .01;
      if (card && ds > 0.) continue;            // character cards: never outlined by the world ink
      if (card) ds = 1e4;                        // sky
      vec3 ns = s.rgb*2.-1.;
      e = max(e, smoothstep(.006, .02, (ds - d)/d));                           // depth jump, near side only
      if (!card && abs(ds-d)/d < .06) e = max(e, smoothstep(.88, .72, dot(n, ns)) * .9); // crease
    }
    return e * (1. - smoothstep(32., 75., d));
  }
  void main(){
    vec3 c = texture2D(col, vUv).rgb;
    float e = edgeAt(vUv, px);
    c = mix(c, vec3(.012,.01,.014), e);
    if (flash < -0.5) c = vec3(e);
    vec3 bl = vec3(0.);
    for (int i=0;i<12;i++){ float a = float(i)*.5236; float r = (i%2==0 ? 9. : 18.)*px; vec3 s = texture2D(col, vUv + vec2(cos(a),sin(a))*r/res).rgb; bl += max(s - .72, 0.); }
    c += bl/12. * .55 * (1. - e);
    c *= 1. + (fract(sin(dot(floor(vUv*res/2.), vec2(12.9898,78.233)))*43758.5453) - .5) * .045;
    float l = dot(c, vec3(.299,.587,.114)); c = mix(vec3(l), c, sat);
    c = c*gain + lift;
    vec2 q = vUv-.5; c *= 1. - vig*dot(q*vec2(1.,.75), q*vec2(1.,.75))*2.2;
    c = mix(c, vec3(1.), flash);
    gl_FragColor = vec4(c,1.); }` }));
const dofU = { src: { value: rtInk.texture }, nd: { value: rtNd.texture }, res: { value: new THREE.Vector2(W, H) }, focus: { value: 5 }, cinf: { value: 0 }, near: { value: 1 } };
const dofScene = fs(new THREE.ShaderMaterial({ uniforms: dofU, vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`,
  fragmentShader: `uniform sampler2D src, nd; uniform vec2 res; uniform float focus, cinf, near; varying vec2 vUv;
  float coc(vec2 uv){ float d = texture2D(nd, uv).a; if (d <= 0.) d = 2000.; float k = 1. - focus/d; return k > 0. ? cinf*k : min(-k*cinf*near, cinf*1.4); }
  void main(){
    float c0 = coc(vUv);
    if (cinf < .5 || c0 < .6) { gl_FragColor = linearToOutputTexel(vec4(texture2D(src, vUv).rgb, 1.)); return; }
    vec3 acc = vec3(0.); float wsum = 0.;
    for (int i=0;i<48;i++){ float fi = float(i); float r = sqrt((fi+.5)/48.); float a = fi*2.39996;
      vec2 o = vec2(cos(a), sin(a))*r*c0/res; float cs = coc(vUv+o);
      float w = smoothstep(r*c0-1.5, r*c0+.5, cs + .5);
      acc += texture2D(src, vUv+o).rgb*w; wsum += w; }
    gl_FragColor = linearToOutputTexel(vec4(acc/max(wsum,1e-3), 1.)); }` }));
// final copy with sRGB handled by the renderer output (we render to screen with linear->sRGB in the shader chunk)
dofScene.children[0].material.toneMapped = false;

// ---------- per-frame state ----------
const tmpV = new THREE.Vector3();
function applyLight(L, f) {
  hemi.color.set(L.sky); hemi.groundColor.set(L.ground); hemi.intensity = L.hemi;
  sun.color.set(L.sun); sun.intensity = L.sunI;
  scene.fog.color.set(L.fog); scene.fog.near = L.fogNear; scene.fog.far = L.fogFar;
  skyU.top.value.set(L.skyTop); skyU.hor.value.set(L.skyHor); skyU.sunCol.value.set(L.sunDisc || '#000'); skyU.sunSize.value = L.sunSize || 0;
  inkU.sat.value = L.sat; inkU.gain.value.set(L.gain || '#ffffff'); inkU.lift.value.set(L.lift || '#000000');
  waterU.deep.value.set(L.waterDeep); waterU.shal.value.set(L.waterShal); waterU.glint.value.set(L.glint);
}
function placeSun(L, focus) {
  // sun direction from azimuth/elevation in world space
  const az = rx(L.az), el = rx(L.el); tmpV.set(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az));
  skyU.sunDir.value.copy(tmpV);
  sun.position.copy(focus).addScaledVector(tmpV, 80); sun.target.position.copy(focus);
  const ext = L.shadowExt || 30, sc = sun.shadow.camera; sc.left = -ext; sc.right = ext; sc.top = ext; sc.bottom = -ext; sc.near = 1; sc.far = 200; sc.updateProjectionMatrix();
}


function worldState(S, f) {
  waterU.t.value = f / 30;
  cut.visible = !!S.cut; world.visible = !S.cut; water.visible = !S.cut;
  water.position.y = S.river ?? 2.2;
  flood.visible = wave.visible = false;
  if (S.flood) { const x1 = -14, x0 = S.flood.x ?? -190, y = DECK + S.flood.y; flood.visible = y > DECK - 0.01; flood.scale.x = x1 - x0; flood.position.set((x0 + x1) / 2, y, 0);
    if (S.flood.front) { wave.visible = true; wave.position.set(x0, y - 0.5, 0); wave.children.forEach((m, i) => { if (m.userData.p !== undefined) { m.position.y = m.userData.y0 + 0.22 * Math.sin(f * 0.5 + m.userData.p); } }); } }
  swirl.visible = !!S.swirl; if (S.swirl) { swirl.position.set(WELL[0], DECK + S.swirl.y + 0.04, WELL[1]); swirl.scale.set(S.swirl.r, S.swirl.r, 1); swirl.rotation.z = f * 0.28; }
  wellWater.visible = !!S.full; wellWater.position.y = 0.14 + 0.02 * Math.sin(f * 0.2);
  piles.forEach((p, i) => p.scale.setScalar(Math.max(0.001, Math.min(1, (S.pile ?? 1) * 2.2 - i * 0.4))));
  palms.forEach((p, i) => { const w = S.wind || 0.25; p.rotation.z = Math.sin(f * 0.11 * (1 + w) + i) * 0.05 * (1 + w * 3) + w * 0.12; p.rotation.x = Math.sin(f * 0.09 + i * 2) * 0.04 * (1 + w * 2); });
  well.visible = !S.noWell;
  yardDecor.visible = S.decor !== false && !S.umb; // ลานร่มไม่วางของซ้อน yardAnim(f, S.wind);
  { const n = Math.round((S.umb ?? 0) * yard.length); yard.forEach((u, i) => { u.visible = i < n; }); }
  held.forEach((u, i) => { const h = S.held?.[i]; u.visible = !!h; if (h) { u.position.set(h[0], h[1], h[2]); u.rotation.z = h[3] || 0; } });
  for (const [n, s] of Object.entries(sets)) { s.g.visible = S.set === n; if (s.wall) s.wall.color.set(S.wall || s.color); if (s.g.visible && s.anim) s.anim(f, S.wind); }
  if (S.set) { world.visible = water.visible = cut.visible = flood.visible = wave.visible = swirl.visible = false; held.forEach((u) => { u.visible = false; }); }
  rain.visible = !!S.rain;
  if (S.rain) { const c = camera.position; for (let i = 0; i < rainN; i++) { const [a, b, d, v] = rainP[i]; const y = ((b - f * 0.055 * v) % 1 + 1) % 1; rainV.set(c.x + (a - 0.5) * 22 - y * 2, c.y - 7 + y * 15, c.z + (d - 0.5) * 22); rainM.compose(rainV, rainQ, rainV.distanceTo(c) < 4 ? rainS.setScalar(0.0001) : rainS.setScalar(1)); rain.setMatrixAt(i, rainM); } rain.instanceMatrix.needsUpdate = true; }
}

// ตัวละครยืนทับกัน (ใกล้กันทั้ง x และ z) ให้ดันออกจากกัน ; ใส่ free: true ถ้าตั้งใจให้ชิด
function separate(list) {
  const P_ = list.filter((a) => a.blob !== false && !a.free);
  for (let k = 0; k < 4; k++) for (let i = 0; i < P_.length; i++) for (let j = i + 1; j < P_.length; j++) {
    const a = P_[i], b = P_[j], min = 0.3 * ((a.s || 1) + (b.s || 1)), dx = b.x - a.x;
    if (Math.abs(a.z - b.z) < 0.3 && Math.abs(dx) < min && Math.abs(a.y - b.y) < 1) { const push = (min - Math.abs(dx)) / 2 * (dx < 0 ? -1 : 1); a.x -= push; b.x += push; }
  }
}

function drawActors(list, cam, f) {
  cards.forEach((c) => { c.mesh.visible = c.blob.visible = false; });
  separate(list);
  list.forEach((a, i) => {
    const c = getCard(i);
    c.draw(a.key, a.draw);
    c.mesh.visible = true; c.mesh.position.set(a.x, a.y, a.z);
    const s = a.s || 1; const br = a.blob !== false && a.breathe !== false ? 0.007 * Math.sin(f * 0.14 + i * 1.9) : 0; // หายใจ
    c.mesh.scale.set(s * (a.flip ? -1 : 1) * (1 - br * 0.5), s * (1 + br), s);
    c.mesh.rotation.set(0, Math.atan2(cam.position.x - a.x, cam.position.z - a.z) + (a.yaw || 0), a.roll || 0);
    c.mat.color.set(a.tint || '#ffffff'); c.mat.opacity = a.alpha ?? 1;
    c.mesh.castShadow = a.shadow !== false;
    c.mesh.renderOrder = a.order || 2;
    if (a.blob !== false) { c.blob.visible = true; c.blob.position.set(a.x, (a.ground ?? a.y) + 0.03, a.z); c.blob.scale.set(0.95 * s, 0.6 * s, 1); }
  });
}

const swapForNd = (on) => {
  scene.traverse((o) => {
    if (!o.isMesh) return;
    if (on) {
      o.userData.mat0 = o.material;
      if (o.userData.ndSkip) { o.userData.vis0 = o.visible; o.visible = false; return; }
      if (o === sky || o.userData.sky) { o.userData.vis0 = o.visible; o.visible = false; return; }
      o.material = o.userData.nd || ndMat;
    } else {
      o.material = o.userData.mat0; if (o.userData.vis0 !== undefined) { o.visible = o.userData.vis0; delete o.userData.vis0; }
    }
  });
};

window.renderFrame = (f) => {
  const S = shotAt(f), L = lightFor(S, f), C = camAt(f);
  applyLight(L, f);
  camera.position.set(...C.pos); camera.up.set(0, 1, 0); camera.lookAt(...C.look); camera.rotateZ(rx(C.roll || 0));
  camera.fov = C.fov; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  const W_ = worldAt(f); worldState(W_, f);
  placeSun(L, new THREE.Vector3(...(C.shadowAt || C.look)));
  drawActors([...actorsAt(f, T), ...fxAt(f, T)], camera, f);
  sky.position.copy(camera.position);
  for (const c of clouds) c.quaternion.copy(camera.quaternion);
  // pass A: colour
  renderer.setRenderTarget(rtColor); renderer.setClearColor(0x000000, 1); renderer.clear(); renderer.render(scene, camera);
  // pass B: normal + depth
  const fog = scene.fog; scene.fog = null; const sm = renderer.shadowMap.enabled; renderer.shadowMap.enabled = false; renderer.shadowMap.autoUpdate = false;
  swapForNd(true); renderer.setRenderTarget(rtNd); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(scene, camera); swapForNd(false);
  scene.fog = fog; renderer.shadowMap.enabled = sm; renderer.shadowMap.autoUpdate = true;
  if (window.DEBUG_ND) { const dm = new THREE.MeshBasicMaterial({ map: rtNd.texture }); const ds = fs(dm); renderer.setRenderTarget(null); renderer.render(ds, fsCam); return true; }
  // ink + grade
  const D = dofAt(f);
  inkU.px.value = Math.max(1.25, 2.5 * RS); inkU.flash.value = window.DEBUG_E ? -1 : (C.flash || 0); inkU.vig.value = L.vig ?? 0.22;
  renderer.setRenderTarget(rtInk); renderer.render(inkScene, fsCam);
  // lens
  dofU.focus.value = D.focus; dofU.cinf.value = D.cinf * RS; dofU.near.value = D.near ?? 1;
  renderer.setRenderTarget(null); renderer.render(dofScene, fsCam);
  return true;
};
window.TOTAL = TOTAL;
window.ready = true;
