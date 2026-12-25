// "ป้าร้อยร่ม"
import { M, ramp, lerp, camFromKeys, idle, blinkAt, q } from './motion.js';
export const FPS = 30, TOTAL = 2105, DECK = 6;
const X = -34, G = DECK;
const starts = [0,73,175,265,342,414,492,554,634,685,740,814,904,981,1066,1140,1214,1293,1335,1419,1494,1572,1653,1724,1834,1888,1958,2015];
export const SHOTS = starts.map((a, i) => ({ id: i, a, b: i < 27 ? starts[i + 1] - 1 : TOTAL - 1 }));
export const shotAt = (f) => SHOTS.find((s) => f >= s.a && f <= s.b) || SHOTS[SHOTS.length - 1];
const day = { az: 62, el: 48, sky: '#cfdcf2', ground: '#8f8a5c', hemi: 1.2, sun: '#fff1dc', sunI: 2.4, fog: '#cfe4f0', fogNear: 90, fogFar: 900, skyTop: '#3f8ad8', skyHor: '#c9e4f2', sat: 1.14, waterDeep: '#7a6a44', waterShal: '#a8905c', glint: '#f4ecd0', vig: 0.2, shadowExt: 20 };
export const LIGHTS = { day,
  hot: { ...day, el: 62, sun: '#ffe2a8', sunI: 2.7, skyTop: '#e89a48', skyHor: '#ffe6a8', fog: '#ffe0a8', sat: 1.2, gain: '#fff4dc', sunDisc: '#fff6c0', sunSize: 0.01 },
  morning: { ...day, az: 35, el: 28, sun: '#ffe9cc', sunI: 2.3, skyTop: '#5a9ad8', skyHor: '#ffe2b4', fog: '#ffe6c4' } };
export const lightFor = (S) => ({ ...LIGHTS[S.id < 6 ? 'morning' : S.id >= 12 && S.id <= 25 ? 'hot' : 'day'] });
// กล้อง: [จุดมอง x(เทียบกลางลาน), y(เหนือพื้น), z, ระยะ, ความสูงกล้อง, เยื้องข้าง]
const C = [
  [[0,1.5,2.4,8,.3,0],[0,1.6,2.4,6.8,.3,0]],
  [[0,1.8,2,7,-.4,1],[0,2.2,2,8,-.4,-.5]],
  [[0,1.3,0,9,2,-2],[0,1.3,-2,19,6,1]],
  [[-3,2.5,-4,18,5,-3],[2,4.2,-6,17,4,3]],
  [[-.4,1.2,2.6,9,.8,0],[-.5,1.2,2.6,8,.6,0]],
  [[0,1.6,2.4,6,.2,.5],[0,1.65,2.4,5,.2,.3]],
  [[-.2,1.3,2.8,10,1,-1],[0,1.3,2.8,9.5,1,1]],
  [[0,1.4,2.8,9,.4,0],[0,1.4,2.8,8.5,.4,0]],
  [[-.1,1.4,2.5,9.5,.6,.6],[-.1,1.5,2.5,8.8,.4,.3]],
  [[0,1.4,2.4,9,1.2,-.6],[0,1.3,1.8,11,2,-1]],
  [[-.1,1.5,2.6,9,-.2,0],[-.1,1.6,2.6,8.4,-.2,0]],
  [[0,1.5,2.5,9.5,.4,0],[0,1.6,2.5,8.4,.2,0]],
  [[0,3,-4,18,0,0],[0,2.2,0,14,.5,0]],
  [[0,.6,0,9,5,1],[0,.3,0,6.5,4.5,-1]],
  [[0,.9,2.6,8,1,-.5],[0,.8,2.6,7,.8,.5]],
  [[0,1.5,1,17,4,-4],[0,1.3,1,14,3,2]],
  [[0,1.2,3,12,1.5,3],[0,1.2,3,11,1.2,-3]],
  [[0,1.2,3,9,.6,1],[0,1,3,8,.5,0]],
  [[0,1,3,10,2,-1],[0,.7,3,9,3,1]],
  [[0,1.2,2,12,2.5,0],[-1,1.5,-1,14,3,2]],
  [[0,1.3,-1,10,2,0],[0,1.5,-2,18,7,0]],
  [[0,1.3,2.6,11,1.5,-2],[0,1.3,2.6,9,1.2,2]],
  [[.9,1.3,2.8,7,.2,0],[.9,1.3,2.8,6,.1,0]],
  [[0,1.4,2.7,9.5,.5,0],[0,1.5,2.8,8.4,.3,0]],
  [[-.8,1.65,2.6,5,.1,0],[-.8,1.7,2.6,4.4,.1,0]],
  [[-.8,1.7,2.6,4.2,0,.2],[-.8,1.75,2.6,3.6,-.1,.3]],
  [[0,1.4,2.7,8,.5,0],[.3,1.4,2.7,7.5,.5,0]],
  [[.5,1.4,2.8,8,.6,0],[0,1.6,0,18,6,3]],
];
export const camAt = (f) => { const S = shotAt(f);
  const keys = C[S.id].map(([x, y, z, d, h, s], i) => ({ f: i ? (S.id === 27 ? S.a + 70 : S.b) : S.a, pos: [X + x + s, G + y + h, z + d], look: [X + x, G + y, z], fov: 40 }));
  const c = camFromKeys(keys, f, { creep: 0.0006, kicks: [{ f: 265, a: 0.02 }, { f: 1370, a: 0.04 }, { f: 1494, a: 0.03 }, { f: 1888, a: 0.03 }] });
  c.shadowAt = [X, G + 1, -1]; c.flash = f >= 1494 && f < 1500 ? (1 - (f - 1494) / 6) * 0.6 : 0; return c; };
export const dofAt = (f) => { const S = shotAt(f), c = camAt(f); return { focus: Math.hypot(c.pos[0] - c.look[0], c.pos[1] - c.look[1], c.pos[2] - c.look[2]), cinf: [4,5,10,11,22,23,24,25].includes(S.id) ? 5 : 0 }; };
// ใครถือร่ม ตำแหน่ง [x, z]
const PA = (i) => (i === 7 ? null : [0, 2.4]);
const walkers = [['ta', 11, -1.6, 2.6], ['noom', 12, 0, 3.4], ['mia', 21, 1.6, 2.6], ['dek', 14, -.8, 4.2], ['lung', 3, 1.1, 1.6]];
export const worldAt = (f) => { const S = shotAt(f), i = S.id, H = [];
  const hold = (x, z, y = .95, r = -.18) => H.push([X + x + .42, G + y, z - .08, r]);
  if (i <= 1 || i === 4 || i === 5 || i === 11 || i === 8 || i === 10) hold(i === 8 || i === 10 || i === 11 || i === 4 ? -.9 : 0, 2.4);
  if (i === 20 || i === 23 || i === 24 || i === 25 || i === 26 || i === 27) hold(-.9, 2.6);
  if (i === 21) { walkers.slice(0, 4).forEach(([, , x, z]) => hold(x * 1.2, z)); }
  if (i === 22 || i === 23) {}
  if (i === 27) [[1.2, 2.2], [2.3, 3]].forEach(([x, z]) => hold(x, z));
  const umbN = i < 1 ? .12 : i === 1 ? .25 : i === 2 ? lerp(.3, 1, ramp(f, 180, 255)) : i < 21 ? 1 : i === 21 ? lerp(1, .15, ramp(f, 1575, 1632)) : .15;
  return { cut: false, noWell: i !== 13, full: false, pile: 0, wind: .2, river: i >= 13 && i <= 25 ? 1.2 : 2.2, umb: i === 13 ? .1 : umbN, held: H }; };
const chicken = (p) => { p.ell(300, 860, 110, 90, '#fff4e0', 12); p.ell(385, 765, 55, 55, '#fff4e0', 11); p.poly([[430, 765], [485, 785], [430, 800]], '#e8a23a', 8); p.ell(380, 705, 28, 24, '#d8493f', 8); p.ell(400, 755, 9, 9, '#241726', 0); p.stroke([[275, 940], [265, 975]], 12); p.stroke([[335, 940], [345, 975]], 12); };
export const actorsAt = (f, T) => { const S = shotAt(f), i = S.id, out = [], t = f - S.a;
  const add = (who, o, x, z, ex = {}) => { const l = idle(f, who.length + x); const oo = { seed: who.charCodeAt(0), blink: blinkAt(f, who.charCodeAt(1)), bob: q(l.bob, 3), tilt: q(l.tilt, 1), headTilt: q(l.headTilt, 1), ...o };
    out.push({ key: who + JSON.stringify(oo), draw: (p) => T.romanFront(p, who, oo), x: X + x, y: G + (ex.dy || 0), z, s: who === 'dek' ? .68 : 1, tint: i >= 12 && i <= 25 ? '#fff0d8' : '#ffffff', ...ex }); };
  const card = (key, draw, x, y, z, s, ex = {}) => out.push({ key, draw, x: X + x, y: G + y, z, s, tint: '#ffffff', ...ex });
  const walk = (o = 0) => q(((f + o) % 16) / 16, 2) || .1;
  const pa = (o, x = 0, z = 2.4) => add('pa', o, x, z);
  const crowd = (o) => { add('ta', { facing: 1, ...o }, -1.3, 2.8); add('noom', o, 0, 3.2); add('mia', { facing: -1, ...o }, 1.3, 2.7); };
  switch (i) {
    case 0: pa({ expr: 'smile', R: 'hip' }); break;
    case 1: pa({ expr: 'squint', L: 'temple' }); break;
    case 2: pa({ expr: 'grin', L: 'thumb' }, -1, 2.6); break;
    case 4: pa({ expr: 'smile' }, -.9); add('dek', { L: 'point', expr: 'nervous', facing: -1 }, .6, 2.7); break;
    case 5: pa({ expr: f > 440 ? 'grin' : 'smile', L: 'thumb' }); break;
    case 6: crowd({ expr: 'nervous', L: 'cheek' }); add('pa', { expr: 'smile' }, -.2, .9); break;
    case 7: add('mia', { L: 'temple', expr: 'nervous', facing: 1 }, -1.1, 2.8); add('noom', { L: 'cheek', R: 'cheek', expr: 'shock', facing: -1 }, 1.1, 2.8); break;
    case 8: case 10: pa({ expr: 'stern' }, -.9); add('lung', { expr: i === 8 ? 'grin' : 'laugh', R: i === 8 ? 'point' : 'thumb', L: 'hip', facing: -1 }, .7, 2.6); break;
    case 9: pa({ expr: 'neutral' }, -.9); add('lung', { expr: 'laugh', L: 'point', R: 'belly', facing: -1 }, .8, 2.6); break;
    case 11: pa({ expr: f > 850 ? 'grin' : 'smile', R: 'point' }, -.9); add('lung', { expr: 'squint', facing: -1 }, .9, 2.6); break;
    case 12: add('noom', { expr: 'pained', L: 'temple' }, -.8, 3); add('ta', { expr: 'pained', R: 'cheek' }, .9, 2.8); break;
    case 13: add('mia', { expr: 'shock', L: 'cheek', R: 'cheek' }, -2.2, -.3); break;
    case 14: card('dogsad', (p) => T.dogCard(p, .2, true), -.7, -.12, 2.7, .9, { roll: .12 }); card('chick', chicken, .85, 0, 2.8, .7); break;
    case 15: walkers.forEach(([w, , x, z], k) => add(w, { expr: 'laugh', L: 'wave', wv: q(f * .4, 1) }, x * 1.5, z - 1)); break;
    case 16: case 17: walkers.forEach(([w, , x, z], k) => add(w, { expr: i === 16 ? 'nervous' : 'pained', step: walk(k * 4), L: i === 17 ? 'temple' : 'hang' }, x + (i === 16 ? lerp(-1, 1, ramp(f, S.a, S.b)) : 0), z)); break;
    case 18: walkers.forEach(([w, , x, z], k) => { const at = k === 1 ? 10 : k === 2 ? 40 : 999, fall = M.easeIn(ramp(t, at, at + 9)); add(w, { expr: fall > 0 ? 'snore' : 'shock', L: 'cheek' }, x, z, fall > 0 ? { roll: (x > 0 ? -1.45 : 1.45) * fall, dy: .3 * fall, blob: false } : {}); }); break;
    case 19: add('ta', { expr: 'shock', facing: -1, L: 'point' }, -.6, 3); add('lung', { expr: 'shock', facing: -1 }, .9, 2.6); add('dek', { expr: 'shock', L: 'point' }, .2, 4); break;
    case 20: pa({ expr: 'grin', L: 'thumb' }, -.9, 2.6); break;
    case 21: pa({ expr: 'laugh', L: 'up', R: 'up' }, 0, 1.4); walkers.slice(0, 4).forEach(([w, , x, z]) => add(w, { expr: 'laugh', L: 'wave', wv: q(f * .5, 1) }, x * 1.2, z)); break;
    case 22: add('lung', { expr: 'nervous', L: 'cheek', facing: -1 }, .9, 2.8); break;
    case 23: pa({ expr: 'smile' }, -.9, 2.6); add('lung', { expr: f > 1780 ? 'shock' : 'nervous', L: 'point', facing: -1 }, .9, 2.8); break;
    case 24: pa({ expr: 'smile', headTilt: 6 }, -.9, 2.6); break;
    case 25: pa({ expr: f > 1915 ? 'grin' : 'neutral', L: f > 1915 ? 'thumb' : 'hang' }, -.9, 2.6); break;
    case 26: pa({ expr: 'grin', R: 'point' }, -.9, 2.6); add('lung', { expr: 'squint', facing: -1 }, .9, 2.8); break;
    case 27: { const k = M.smooth(ramp(f, 2030, 2100)); pa({ expr: 'laugh' }, -.9, 2.6); add('lung', { expr: 'pained', step: f > 2025 ? walk() : 0, facing: 1 }, .9 + 3 * k, 2.8); add('dek', { expr: 'laugh', L: 'up', R: 'up' }, 1.2, 2.2); add('noom', { expr: 'laugh', L: 'point' }, 2.3, 3); } break;
  } return out; };
export const fxAt = (f, T) => { const i = shotAt(f).id, out = [];
  const q_ = (key, draw, x, y, z, s, ex) => out.push({ key, draw, x: X + x, y: G + y, z, s, blob: false, shadow: false, order: 4, ...ex });
  if (i === 6 || i === 23) { const k = M.back(ramp(f - SHOTS[i].a, 8, 18)); q_('q', (p) => T.questCard(p, '?'), i === 6 ? -.9 : 1.5, 2, 3, .4 * k); if (i === 6) q_('q', (p) => T.questCard(p, '?'), .9, 2.1, 3, .35 * k); }
  if (i === 19) q_('ex', (p) => T.questCard(p, '!'), 0, 2.3, 3, .55 * M.back(ramp(f, 1440, 1450)));
  return out; };
