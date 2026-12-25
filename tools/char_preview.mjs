// ใช้ในโฟลเดอร์โปรเจกต์: node char_preview.mjs char.json  (object เดียว หรือหลายตัว {ชื่อ:{...}})
// ได้ web/story.js สำหรับดูตัวละคร (สำรองของเดิมเป็น web/story.js.bak) แล้วเรนเดอร์ preview/
import fs from 'fs'; import { execSync } from 'child_process';
let c = JSON.parse(fs.readFileSync(process.argv[2])); if (c.tunic) c = { me: c };
if (fs.existsSync('web/story.js') && !fs.existsSync('web/story.js.bak')) fs.copyFileSync('web/story.js', 'web/story.js.bak');
fs.writeFileSync('web/story.js', `import { setX, PRESET } from './sets.js';
import { shot } from './shots.js';
const C = ${JSON.stringify(c)}, N = Object.keys(C), x = setX('park');
const V = [['full',{expr:'smile',L:'wave'}],['close',{expr:'shock'}],['low',{expr:'grin',R:'thumb'}]];
export const FPS = 30, DECK = 6, TOTAL = N.length * V.length;
export const SHOTS = [{ id: 'c', a: 0, b: TOTAL - 1 }]; export const shotAt = () => SHOTS[0];
export const LIGHTS = PRESET; export const lightFor = () => ({ ...PRESET.morning });
const at = (f) => ({ who: N[Math.floor(f / V.length)], v: V[f % V.length] });
const s = (w) => C[w].child ? 0.7 : 1;
export const camAt = (f) => { const { who, v } = at(f), c = shot(v[0], [x, 0, 1], 0); c.pos[1] *= s(who); c.look[1] *= s(who); c.shadowAt = [x, 1, 0]; return c; };
export const dofAt = () => ({ focus: 8, cinf: 0 }); export const worldAt = () => ({ set: 'park' });
export const actorsAt = (f, T) => { const { who, v } = at(f); return [{ key: who + f, draw: (p) => T.romanFront(p, C[who], { seed: 5, ...v[1] }), x, y: 0, z: 1, s: s(who) }]; };
export const fxAt = () => [];
`);
execSync(`node render.mjs preview 0-${Object.keys(c).length * 3 - 1}`, { stdio: 'inherit' });
