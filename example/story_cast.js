// แคตตาล็อกตัวละคร (ใช้ตรวจหน้าตา): เฟรม 0..n-1 เฟรมละ 4 คน
import { CAST } from './cast.js';
import { setX, PRESET } from './sets.js';
const N = Object.keys(CAST), x = setX('living');
export const FPS = 30, DECK = 6, TOTAL = Math.ceil(N.length / 4);
export const SHOTS = [{ id: 'c', a: 0, b: TOTAL - 1 }]; export const shotAt = () => SHOTS[0]; export const LIGHTS = PRESET; export const lightFor = () => ({ ...PRESET.room });
export const camAt = () => ({ pos: [x, 1.4, 13], look: [x, 1.2, 0], fov: 40, roll: 0, shadowAt: [x, 1, 0] });
export const dofAt = () => ({ focus: 13, cinf: 0 }); export const worldAt = () => ({ set: 'living' });
export const actorsAt = (f, T) => N.slice(f * 4, f * 4 + 4).map((w, i) => ({ key: w, draw: (p) => T.romanFront(p, w, { seed: 3 + i }), x: x - 1.8 + i * 1.2, y: 0, z: 1, s: T.OUTFITS[w].child ? 0.7 : 1 }));
export const fxAt = () => [];
