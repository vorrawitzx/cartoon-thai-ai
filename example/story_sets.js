// ตัวอย่างสั้นแสดงคลังฉาก+ตัวละคร: ฉากละ 1 ช็อต (เปลี่ยนชื่อเป็น web/story.js แล้วเรนเดอร์ดู)
import { camFromKeys } from './motion.js';
import { SET_NAMES, setX, SET_LIGHT, PRESET } from './sets.js';
export const FPS = 30, DECK = 6, TOTAL = SET_NAMES.length * 60;
export const SHOTS = SET_NAMES.map((id, i) => ({ id, a: i * 60, b: i * 60 + 59 }));
export const shotAt = (f) => SHOTS[Math.min(SHOTS.length - 1, Math.floor(f / 60))];
export const LIGHTS = PRESET;
export const lightFor = (S) => ({ ...PRESET[SET_LIGHT[S.id]] });
export const camAt = (f) => { const S = shotAt(f), x = setX(S.id); const c = camFromKeys([{ f: S.a, pos: [x - 0.6, 2.3, 11.5], look: [x, 1.6, 0], fov: 40 }, { f: S.b, pos: [x + 0.6, 2.1, 10.5], look: [x, 1.6, 0], fov: 40 }], f); c.shadowAt = [x, 1, -1]; return c; };
export const dofAt = () => ({ focus: 11, cinf: 0 });
export const worldAt = (f) => { const S = shotAt(f); return { set: S.id, rain: S.id === 'street' }; };
const WHO = { bedroom: ['fon', 'ton'], living: ['yai', 'nong_kao'], classroom: ['teacher', 'nong_fah'], office: ['office_m', 'office_f'], shop: ['vendor', 'ploy'], market: ['chef', 'mint'], field: ['farmer', 'pu'], street: ['rider', 'boy'], temple: ['police', 'nong_beam'], beach: ['doctor', 'mint'], road: ['builder', 'electrician'], park: ['runner', 'uncle_dam'], cafe: ['barista', 'influencer'], hospital: ['nurse', 'boss'], kitchen: ['aunt_nok', 'kid_tor'], worksite: ['builder', 'fire'], forest: ['fisher', 'kid_noi'], car: [], gym: ['coach', 'boxer'], library: ['librarian', 'professor'], bank: ['banker', 'guard'], salon: ['hairdresser', 'singer'], garage: ['mechanic', 'taxi'], factory: ['factory', 'engineer'], court: ['judge', 'lawyer'], police_station: ['police', 'reporter'], fire_station: ['fire', 'paramedic'], airport: ['pilot', 'attendant'], bus_stop: ['driver_bus', 'salesman'], pier: ['sailor', 'fisher'], waterfall: ['photographer', 'artist'], mountain: ['soldier', 'rancher'], night_market: ['somtam', 'delivery'], stage: ['magician', 'musician'], studio: ['youtuber', 'actor'], lab: ['scientist', 'dentist'], gas_station: ['cashier', 'tuktuk'], rooftop: ['architect', 'programmer'], orchard: ['gardener', 'village'], playground: ['kid_tor', 'lifeguard'] };  // ฉากในรถเป็นมุมคนขับ ไม่ต้องวางตัวเต็มตัว
export const actorsAt = (f, T) => { const S = shotAt(f), x = setX(S.id); return WHO[S.id].map((w, i) => { const o = { seed: w.length + i, expr: i ? 'grin' : 'smile', L: i ? 'wave' : 'hang', R: i ? 'hang' : 'thumb' }; return { key: w + o.expr, draw: (p) => T.romanFront(p, w, o), x: x + (i ? 0.95 : -0.95), y: 0, z: 0.8, s: T.OUTFITS[w].child ? 0.7 : 1, tint: ['night', 'room_night'].includes(SET_LIGHT[S.id]) ? '#c8d0f0' : '#ffffff' }; }); };
export const fxAt = () => [];
