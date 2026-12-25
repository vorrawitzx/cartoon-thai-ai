// "ลุงขุดบ่อ 20 ปี" — จังหวะภาพตามเสียง zgen (Atlas) 27.01 วิ + ค้างท้าย
import { M, clamp, lerp, ramp, camFromKeys, idle, blinkAt, q } from './motion.js';
export const FPS = 30, TOTAL = 852, DECK = 6;
const WX = -34, G = DECK, CX = -400, CB = -36; // ปากบ่อ / ฉากตัดดิน
export const SHOTS = [
  { id: 'hook', a: 0, b: 80, light: 'cut' }, { id: 'dry', a: 81, b: 113, light: 'cut' },
  { id: 'laugh', a: 114, b: 199, light: 'day' }, { id: 'wife', a: 200, b: 224, light: 'day' }, { id: 'dog', a: 225, b: 245, light: 'day' },
  { id: 'daily', a: 246, b: 296, light: 'day' }, { id: 'night', a: 297, b: 386, light: 'night' }, { id: 'flood', a: 387, b: 431, light: 'night' },
  { id: 'roof', a: 432, b: 479, light: 'night' }, { id: 'drain', a: 480, b: 528, light: 'night' }, { id: 'hole', a: 529, b: 593, light: 'night' },
  { id: 'ask', a: 594, b: 667, light: 'morning' }, { id: 'smile', a: 668, b: 717, light: 'morning' }, { id: 'twist', a: 718, b: 758, light: 'morning' }, { id: 'pay', a: 759, b: 851, light: 'morning' },
];
export const shotAt = (f) => SHOTS.find((s) => f >= s.a && f <= s.b) || SHOTS[SHOTS.length - 1];
const day = { az: 62, el: 48, sky: '#cfdcf2', ground: '#8f8a5c', hemi: 1.2, sun: '#fff1dc', sunI: 2.4, fog: '#cfe4f0', fogNear: 90, fogFar: 900, skyTop: '#3f8ad8', skyHor: '#c9e4f2', sat: 1.14, waterDeep: '#7a6a44', waterShal: '#a8905c', glint: '#f4ecd0', vig: 0.2, shadowExt: 20 };
export const LIGHTS = { day, cut: { ...day, az: 80, el: 35, hemi: 1.35, sunI: 1.9, fogNear: 200, fogFar: 1400, shadowExt: 26 },
  night: { az: 50, el: 42, sky: '#5f78b8', ground: '#2c3350', hemi: 1.2, sun: '#b9ceff', sunI: 1.35, fog: '#24345c', fogNear: 30, fogFar: 320, skyTop: '#0c1430', skyHor: '#2b3d6b', sat: 1.05, gain: '#dfe8ff', waterDeep: '#2b4866', waterShal: '#4c7794', glint: '#cfe6f5', vig: 0.34, shadowExt: 24 },
  morning: { ...day, az: 35, el: 24, sun: '#ffe9cc', sunI: 2.3, sat: 1.06, sky: '#dfe2f0', skyTop: '#5a9ad8', skyHor: '#ffe2b4', fog: '#ffe6c4', sunDisc: '#fff0c8', sunSize: 0.003, gain: '#fffaf2', waterDeep: '#3d86a6', waterShal: '#79bfd2', glint: '#ffffff' } };
export const lightFor = (S, f) => { const L = { ...LIGHTS[S.light] };
  if (S.id === 'daily') { const k = ((f - 246) % 17) / 17; L.az = 150 - k * 130; L.el = 16 + 40 * Math.sin(Math.PI * k); const g = Math.abs(k - 0.5) * 2; L.sun = g > 0.6 ? '#ffb46c' : '#fff1dc'; L.skyHor = g > 0.6 ? '#ffd09a' : '#c9e4f2'; L.hemi = 1.25 - 0.4 * g * g; }
  if (S.id === 'pay') L.shadowExt = 34;
  const b = bolt(f); if (S.light === 'night' && b) { L.hemi = 1.2 + 1.4 * b; L.skyTop = '#5b6fae'; L.skyHor = '#a9bbec'; }
  return L; };
const BOLTS = [322, 352, 398, 446]; const bolt = (f) => { for (const b of BOLTS) { const d = f - b; if (d >= 0 && d < 9) return [1, 0.5, 0, 0.8, 0.6, 0.4, 0.2, 0.1, 0][d]; } return 0; };
const K = {
  hook: [{ f: 0, pos: [CX + 0.45, CB + 1.6, 1.75], look: [CX + 0.05, CB + 1.42, -1.6], fov: 40 }, { f: 17, pos: [CX + 0.35, CB + 1.6, 2.2], look: [CX + 0.05, CB + 1.4, -1.6], fov: 40 }, { f: 62, pos: [CX + 2, -13, 62], look: [CX + 0.6, -15.2, -2], fov: 42 }, { f: 80, pos: [CX + 1.6, -13, 59], look: [CX + 0.6, -15.2, -2], fov: 41 }],
  dry: [{ f: 81, pos: [CX + 0.2, CB + 1.35, 2.6], look: [CX, CB + 1.3, -1.6], fov: 42 }, { f: 113, pos: [CX + 0.1, CB + 1.4, 2.1], look: [CX, CB + 1.35, -1.6], fov: 40, roll: 2 }],
  laugh: [{ f: 114, pos: [WX + 1.4, G + 3.4, 13.2], look: [WX, G + 1.2, -0.4], fov: 40 }, { f: 199, pos: [WX - 0.8, G + 2.9, 12.0], look: [WX, G + 1.15, -0.4], fov: 38 }],
  wife: [{ f: 200, pos: [WX + 0.5, G + 1.7, 9.0], look: [WX + 0.3, G + 1.3, 1], fov: 38 }, { f: 224, pos: [WX + 0.45, G + 1.7, 8.2], look: [WX + 0.3, G + 1.35, 1], fov: 37 }],
  dog: [{ f: 225, pos: [WX + 1.2, G + 1.1, 7.2], look: [WX + 1.2, G + 1.15, 0], fov: 38 }, { f: 245, pos: [WX + 2.6, G + 1.1, 7.0], look: [WX + 3.0, G + 1.15, 0], fov: 38 }],
  daily: [{ f: 246, pos: [WX + 5.5, G + 3.2, 8.2], look: [WX, G + 1.4, -1], fov: 42 }, { f: 296, pos: [WX - 4.5, G + 3.6, 8.6], look: [WX, G + 1.6, -1], fov: 42 }],
  night: [{ f: 297, pos: [WX + 2, G + 9, 21], look: [WX, G + 3.2, -6], fov: 44 }, { f: 345, pos: [WX + 0.6, G + 5, 14], look: [WX, G + 3.2, -8], fov: 42 }, { f: 386, pos: [WX, G + 4.4, 12.6], look: [WX, G + 3.2, -8], fov: 40 }],
  flood: [{ f: 387, pos: [WX - 6, G + 2.6, 6.5], look: [-16, G + 1.6, -5], fov: 46 }, { f: 431, pos: [WX - 8.5, G + 4.6, 8.5], look: [-18, G + 1.2, -5], fov: 48, roll: -3 }],
  roof: [{ f: 432, pos: [WX + 2.0, G + 8.0, 3.6], look: [WX, G + 6.7, -6.4], fov: 40 }, { f: 479, pos: [WX + 1.0, G + 7.7, 2.2], look: [WX, G + 6.8, -6.4], fov: 38 }],
  drain: [{ f: 480, pos: [WX + 1.0, G + 7.7, 3], look: [WX, G + 6.6, -6.4], fov: 40 }, { f: 496, pos: [WX + 1.2, G + 8.5, 12], look: [WX, G + 2.0, -5], fov: 44 }, { f: 528, pos: [WX + 1.0, G + 9.5, 14], look: [WX, G + 0.8, -3], fov: 44 }],
  hole: [{ f: 529, pos: [WX + 3, G + 12, 9.5], look: [WX, G, 0], fov: 44, roll: -4 }, { f: 570, pos: [WX + 0.8, G + 6.4, 4.6], look: [WX, G, 0], fov: 42, roll: 5 }, { f: 593, pos: [WX + 0.5, G + 4.6, 3.6], look: [WX, G, 0], fov: 42, roll: 8 }],
  ask: [{ f: 594, pos: [WX + 0.3, G + 3.0, 14.6], look: [WX, G + 1.2, 1], fov: 40 }, { f: 630, pos: [WX, G + 2.2, 12.2], look: [WX, G + 1.25, 1], fov: 38 }, { f: 667, pos: [WX, G + 2.1, 11.2], look: [WX, G + 1.35, 1], fov: 38 }],
  smile: [{ f: 668, pos: [WX + 0.5, G + 1.75, 6.0], look: [WX + 0.05, G + 1.5, 2.6], fov: 38 }, { f: 717, pos: [WX + 0.3, G + 1.75, 5.5], look: [WX + 0.05, G + 1.55, 2.6], fov: 36 }],
  twist: [{ f: 718, pos: [WX + 0.25, G + 1.75, 5.35], look: [WX + 0.03, G + 1.6, 2.6], fov: 36 }, { f: 758, pos: [WX + 0.1, G + 1.78, 5.0], look: [WX, G + 1.62, 2.6], fov: 34, roll: -2 }],
  pay: [{ f: 759, pos: [WX + 0.1, G + 1.8, 5.1], look: [WX, G + 1.6, 2.6], fov: 35 }, { f: 775, pos: [WX + 0.2, G + 2.6, 7.6], look: [WX, G + 1.2, 1.6], fov: 38, ease: 'smooth' }, { f: 815, pos: [WX + 1.6, G + 5.2, 12.6], look: [WX, G + 1.3, 0.6], fov: 42 }, { f: 851, pos: [WX + 2.2, G + 5.8, 13.6], look: [WX, G + 1.7, 0.2], fov: 42 }],
};
const KICKS = [{ f: 100, a: 0.02 }, { f: 322, a: 0.03 }, { f: 398, a: 0.04 }, { f: 418, a: 0.05 }, { f: 482, a: 0.05 }, { f: 771, a: 0.03 }];
export const camAt = (f) => { const S = shotAt(f), c = camFromKeys(K[S.id], f, { creep: 0.0008, kicks: KICKS });
  c.flash = f >= 594 && f < 602 ? (1 - (f - 594) / 8) * 0.9 : S.light === 'night' ? bolt(f) * 0.35 : f >= 114 && f < 117 ? 0.4 * (1 - (f - 114) / 3) : 0;
  if (S.light === 'cut') c.shadowAt = [CX, CB + 1, 0]; else if (S.id === 'flood') c.shadowAt = [WX + 6, G, -4]; else c.shadowAt = [WX, G + 1, -1]; return c; };
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export const dofAt = (f) => { const S = shotAt(f), C = camAt(f); switch (S.id) {
  case 'hook': return { focus: 4.8, cinf: 0 }; case 'dry': return { focus: dist(C.pos, [CX, CB + 1.4, -1.6]), cinf: 4 };
  case 'laugh': return { focus: dist(C.pos, [WX, G + 1, 0]), cinf: 5 }; case 'wife': return { focus: dist(C.pos, [WX + 1, G + 1.5, 0.6]), cinf: 9 };
  case 'dog': return { focus: 7, cinf: 7 }; case 'roof': return { focus: dist(C.pos, [WX, G + 6, -7]), cinf: 4 };
  case 'ask': return { focus: dist(C.pos, [WX, G + 1, 1.5]), cinf: 5 }; case 'smile': case 'twist': return { focus: dist(C.pos, [WX, G + 1.6, 2.6]), cinf: 12 };
  case 'pay': return { focus: dist(C.pos, [WX, G + 1.5, 1.6]), cinf: lerp(11, 0, M.smooth(ramp(f, 765, 790))) }; } return { focus: 20, cinf: 0 }; };
// ระดับน้ำ
const level = (f) => { if (f < 480) return 1.75; if (f < 485) return 1.75 + 0.1 * Math.sin((f - 480) * 2); return lerp(1.75, -0.1, M.easeIn(ramp(f, 485, 588)) * 0.55 + M.smooth(ramp(f, 485, 588)) * 0.45); };
export const worldAt = (f) => { const S = shotAt(f), W = { cut: S.light === 'cut', pile: S.id === 'laugh' ? 0.35 : S.id === 'wife' || S.id === 'dog' ? 0.45 : S.id === 'daily' ? 0.45 + 0.55 * ramp(f, 246, 294) : 1, wind: 0.2, river: 2.2 };
  if (S.light === 'night') { W.rain = S.id !== 'hole' || f < 560; W.wind = S.id === 'drain' || S.id === 'hole' ? 0.5 : 1.6; W.river = lerp(3.2, 5.8, ramp(f, 320, 386)); }
  if (S.id === 'flood') { const t = M.smooth(ramp(f, 387, 431)); W.river = 5.9; W.flood = { x: lerp(-16, -38, t), y: lerp(0.5, 0.95, t), front: true }; }
  if (S.id === 'roof' || S.id === 'drain' || S.id === 'hole') W.flood = { y: level(f) };
  if (S.id === 'drain' || S.id === 'hole') { const k = M.smooth(ramp(f, 486, 530)), e = 1 - M.smooth(ramp(f, 568, 590)); W.swirl = k * e > 0.02 ? { y: Math.max(0.06, level(f)), r: 5.4 * k * (0.28 + 0.72 * e) } : null; }
  if (S.id === 'pay' || S.id === 'twist' || S.id === 'ask' || S.id === 'smile') W.full = true; return W; };
const TINT = { night: '#8ea2d8', morning: '#fff3e2', day: '#ffffff', cut: '#ffffff' };
const P_ = (T, who, o, pos, ex = {}) => ({ key: who + JSON.stringify(o), draw: (p) => T.romanFront(p, who, o), x: pos[0], y: pos[1], z: pos[2], ...ex });
const C_ = (key, draw, pos, s, ex = {}) => ({ key, draw, x: pos[0], y: pos[1], z: pos[2], s, blob: false, shadow: false, order: 4, ...ex });
const digAng = (f, sp = 20) => { const t = (f % sp) / sp; return t < 0.35 ? lerp(112, 22, M.easeIn(t / 0.35)) : t < 0.5 ? 22 + 5 * Math.sin((t - 0.35) * 40) : lerp(22, 118, M.back((t - 0.5) / 0.5, 1.1)); };
export const actorsAt = (f, T) => { const S = shotAt(f), out = [], tint = TINT[S.light]; const life = (s) => { const i = idle(f, s); return { seed: s, blink: blinkAt(f, s), bob: q(i.bob, 3), tilt: q(i.tilt, 1), headTilt: q(i.headTilt, 1) }; };
  const add = (who, o, pos, ex = {}) => out.push(P_(T, who, o, pos, { tint, ...ex }));
  const dig = (ff, sp = 20) => { const t = (ff % sp) / sp; return { prop: 'dig', dig: q(digAng(ff, sp), 0), load: t > 0.45 && t < 0.92, tilt: q(t < 0.45 ? 9 : -3, 0), bob: q(t < 0.45 ? -0.03 : 0.015, 3) }; };
  const ha = (s, a = 0.026) => q(Math.abs(Math.sin((f + s) * 0.5)) * a, 3);
  switch (S.id) {
    case 'hook': add('lung', { ...life(3), ...dig(f), expr: 'stubborn' }, [CX, CB, -1.7]); break;
    case 'dry': { const sh = f > 92 ? q(2.5 * Math.sin(f * 1.3), 1) : 0; add('lung', { ...life(3), prop: 'bucket', expr: f > 103 ? 'squint' : 'neutral', headTilt: f > 103 ? 7 : sh, look: 0 }, [CX, CB, -1.7]); break; }
    case 'laugh': { add('lung', { ...life(3), ...dig(f, 24), expr: 'stubborn' }, [WX, G - 0.72, 0.2], { blob: false });
      add('ta', { ...life(11), L: 'belly', R: 'point', expr: 'laugh', facing: 1, bob: ha(0), tilt: q(4 * Math.sin(f * 0.5), 1) }, [WX - 2.05, G, 0.5]);
      add('noom', { ...life(12), L: f > 165 ? 'hang' : 'belly', R: f > 165 ? 'temple' : 'belly', swirl: q((f * 0.35) % 6.283, 1), expr: 'laugh', facing: -1, bob: ha(6), tilt: q(-4 * Math.sin(f * 0.46), 1) }, [WX + 2.1, G, 0.3]);
      add('pa', { ...life(13), L: 'cheek', R: 'hip', expr: 'grin', facing: 1, bob: ha(3) }, [WX - 1.45, G, -2.6]); add('dek', { ...life(14), L: 'point', R: 'belly', expr: 'laugh', bob: ha(9, 0.04) }, [WX + 1.5, G, -2.3], { s: 0.68 }); break; }
    case 'wife': { add('lung', { ...life(3), prop: 'lean', expr: 'pained', look: 0.5, facing: 1, headTilt: -4 }, [WX - 0.6, G, 2.3]); add('mia', { ...life(21), L: 'point', R: 'hip', expr: f % 8 < 5 ? 'shock' : 'stern', facing: -1, look: -0.5, tilt: q(-5 + 4 * Math.sin(f * 0.9), 1), bob: ha(1) }, [WX + 1.1, G, 2.2]); break; }
    case 'dog': { const k = ramp(f, 225, 245); add('lung', { ...life(3), prop: 'lean', expr: 'shock', look: 0.6, facing: 1 }, [WX - 0.6, G, -0.6]); out.push({ key: 'dog' + q(f * 0.85 % 6.283, 1), draw: (p) => T.dogCard(p, q(f * 0.85 % 6.283, 1)), x: WX + lerp(0.2, 4.9, k), y: G, z: 1.6, s: 0.72, tint }); break; }
    case 'daily': add('lung', { ...life(3), ...dig((f - 246) * 1.0, 13), expr: 'stubborn' }, [WX, G - 0.72, 0.2], { blob: false }); break;
    case 'flood': { for (const [w, s, dx, dz, o] of [['ta', 11, 0, -0.75, 0], ['pa', 13, 0.9, 0.55, 5], ['dek', 14, -0.8, 0.35, 9]]) { const k = ramp(f, 387, 431); add(w, { seed: s, L: 'up', R: 'up', expr: 'shock', step: q(((f + o) % 12) / 12, 1) || 0.1, facing: -1, tilt: -7, bob: ha(o, 0.04) }, [lerp(-28.5, -36.2, k) + dx, G, lerp(0.9, 5.0, k) + dz], { s: w === 'dek' ? 0.68 : 1 }); } break; }
    case 'roof': case 'drain': { const up = f >= 482, e = up ? 'shock' : 'nervous', Y = G + 6.0, Z = -6.15; // เกาะอยู่บนหลังคา
      add('ta', { ...life(11), L: up ? 'cheek' : 'up', R: up ? 'cheek' : 'wave', wv: q(f * 0.4, 1), expr: e }, [WX - 1.05, Y - 0.2, Z], { blob: false }); add('pa', { ...life(13), L: 'cheek', R: 'cheek', expr: e }, [WX + 1.05, Y - 0.2, Z], { blob: false });
      add('dek', { ...life(14), L: 'up', R: 'up', expr: e }, [WX, Y + 1.15, Z - 0.1], { s: 0.66, blob: false, order: 3 }); break; }
    case 'ask': { const run = (a) => M.easeOut(ramp(f, 596, 622 + a)); add('lung', { ...life(3), prop: 'lean', expr: 'smile', look: f > 640 ? 0.4 : 0 }, [WX, G, 2.6], { order: 3 });
      const who = [['ta', 11, -1.3, 3.0, -6, 0], ['noom', 12, 1.4, 2.9, 6, 3], ['pa', 13, -2.15, 1.6, -7, 5], ['mia', 21, 2.2, 1.5, 7, 2]]; for (const [w, s, x, z, from, o] of who) { const k = run(o), mv = k < 0.97; add(w, { ...life(s), L: f > 634 ? 'cheek' : 'hang', R: f > 634 ? (x < 0 ? 'point' : 'hip') : 'hang', expr: f > 630 ? 'shock' : 'grin', facing: x < 0 ? 1 : -1, look: x < 0 ? 0.5 : -0.5, step: mv ? q(((f + o * 2) % 10) / 10, 1) || 0.1 : 0 }, [WX + x + from * (1 - k), G, z]); } break; }
    case 'smile': case 'twist': add('lung', { ...life(3), prop: 'lean', expr: f < 690 ? 'smile' : f < 752 ? 'grin' : 'smile', headTilt: q(4 * Math.sin((f - 668) * 0.09), 1), look: 0 }, [WX, G, 2.6], { order: 3 }); if (S.id === 'smile') { add('ta', { ...life(11), expr: 'shock', facing: 1 }, [WX - 1.7, G, -0.6]); add('mia', { ...life(21), expr: 'shock', facing: -1 }, [WX + 1.7, G, -0.7]); } break;
    case 'pay': { const j = (s) => q(Math.abs(Math.sin((f + s) * 0.28)) * 0.09, 3) * (f > 790 ? 1 : 0); add('lung', { ...life(3), ...(f > 790 ? { L: 'thumb', prop: 'lean' } : { prop: 'lean' }), expr: f < 800 ? 'grin' : 'laugh' }, [WX, G, 2.6], { order: 3 });
      for (const [w, s, x, z, o] of [['ta', 11, -1.9, 1.9, 0], ['noom', 12, 2.0, 1.8, 4], ['pa', 13, -2.6, -0.2, 7], ['mia', 21, 2.6, -0.3, 2]]) add(w, { ...life(s), L: 'up', R: 'up', expr: 'laugh' }, [WX + x, G + j(o), z]); add('dek', { ...life(14), L: 'up', R: 'up', expr: 'laugh' }, [WX - 1.1, G + j(5) * 1.6, 3.6], { s: 0.66 });
      out.push({ key: 'dogS', draw: (p) => T.dogCard(p, 0.2), x: WX + 1.3 + 3 * (1 - M.easeOut(ramp(f, 790, 812))), y: G, z: 3.7, s: 0.56, flip: true, tint }); break; }
  } return out; };
export const fxAt = (f, T) => { const S = shotAt(f), out = [];
  const clods = (x, y, z, sp, f0 = 0) => { const t = ((f - f0) % sp) / sp; if (t > 0.6) { const k = (t - 0.6) / 0.4; for (let i = 0; i < 4; i++) out.push(C_('clod' + i, (p) => T.clodCard(p, i), [x + 0.55 + k * (0.8 + i * 0.22), y + 1.5 + Math.sin(k * Math.PI) * (0.8 + i * 0.15) - k * 0.5, z + 0.1 * i], 0.11 + 0.03 * (i % 2), { roll: q(k * 5 + i, 1) })); } };
  if (S.id === 'hook') clods(CX, CB, -1.4, 20); if (S.id === 'laugh') clods(WX, G - 1.02, 0.4, 24); if (S.id === 'daily') clods(WX, G - 1.1, 0.4, 13, 246);
  if (S.id === 'dry' && f > 98) { const t = q((f - 98) / 15, 2); out.push(C_('dryp' + t, (p) => { p.g.translate(150, 560); p.g.scale(0.8, 0.8); T.fxPuff(p, t); }, [CX, CB + 0.42, -1.2], 0.4)); }
  if (S.id === 'wife') { const t = q(((f - 200) % 12) / 12, 2); out.push(C_('cr' + t, (p) => { p.g.translate(150, 400); T.fxCreak(p, t); }, [WX + 0.15, G + 1.75, 2.6], 0.4)); }
  if (S.id === 'dog') for (let i = 0; i < 3; i++) { const t = q(((f + i * 4) % 12) / 12, 2); out.push(C_('dp' + t, (p) => { p.g.translate(150, 700); T.fxPuff(p, t); }, [WX + lerp(-0.6, 4.1, ramp(f, 225, 245)) - i * 0.5, G, 1.7], 0.42)); }
  if (S.id === 'night') out.push(C_('moon', (p) => T.moonCard(p), [WX - 26, G + 46, -110], 12, { tint: '#cfd8ff', alpha: 0.75, order: 1 }));
  if (S.id === 'ask' && f > 636) { const k = M.back(ramp(f, 636, 646)); out.push(C_('q', (p) => T.questCard(p, '?'), [WX - 1.0, G + 2.1, 3.1], 0.42 * k, { roll: -0.15 })); out.push(C_('q', (p) => T.questCard(p, '?'), [WX + 1.15, G + 2.1, 3.0], 0.38 * k, { roll: 0.15 })); }
  if (S.id === 'hole' && f > 574) { for (const [x, z, o] of [[0.85, 1.75, 0], [-0.95, 1.7, 4]]) { const a = q(Math.sin((f + o) * 0.9) * 0.5, 1); out.push(C_('fish' + a, (p) => T.fishCard(p, a), [WX + x, G + 0.2 + Math.abs(Math.sin((f + o) * 0.45)) * 0.35, z], 0.42, { tint: TINT.night, alpha: ramp(f, 574, 580) })); } }
  if (S.id === 'pay' && f > 796) { const t = ramp(f, 796, 826); if (t < 1) { const a = q(lerp(-0.9, 1.1, t), 1); out.push(C_('fj' + a, (p) => T.fishCard(p, a), [WX - 0.7 + t * 1.4, G - 0.3 + Math.sin(t * Math.PI) * 2.1, 0.1], 0.42)); } for (const t0 of [796, 822]) { const t2 = q((f - t0) / 16, 2); if (t2 > 0 && t2 < 1) out.push(C_('sp' + t2, (p) => { p.g.translate(0, 130); p.g.scale(0.75, 0.75); T.fxSplash(p, t2); }, [WX + (t0 === 796 ? -0.6 : 0.6), G + 0.1, 0.5], 0.7)); } }
  return out; };
