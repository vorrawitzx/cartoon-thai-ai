// ฉากยาว (เลื่อนซ้าย-ขวา) และฉากสูง (เลื่อนขึ้น-ลง) สร้างจาก seed จึงไม่ซ้ำกัน
// long_*: ใช้ x = setX(ชื่อ) + dx โดย dx ตั้งแต่ -28 ถึง 28 | tall_*: ใช้ y ตั้งแต่ 0 ถึง 36
export const LONG_NAMES = ['long_market', 'long_village', 'long_city', 'long_forest', 'tall_tower', 'tall_cliff'];
export function longSets(name, { THREE, add, box, toon, g, P, SEED }) {
  const rnd = P.rng(SEED + LONG_NAMES.indexOf(name) * 17 + 1), C = {}, m = (c) => C[c] || (C[c] = toon({ color: c }));
  const B = (w, h, d, c, x, y, z) => add(box(w, h, d), m(c), x, y, z, g), pick = (a) => a[(rnd() * a.length) | 0];
  const Sp = (r, c, x, y, z) => add(new THREE.SphereGeometry(r, 12, 9), m(c), x, y, z, g);
  const Cy = (rt, rb, h, c, x, y, z) => add(new THREE.CylinderGeometry(rt, rb, h, 10), m(c), x, y, z, g);
  const ROOF = ['#b8483a', '#3f6a8a', '#8a5a34', '#3f8a6a', '#a84a5a', '#d8a030'], WALL = ['#e8d0a8', '#c8d8d0', '#f0dcc0', '#e0b0a0', '#c8c0d8', '#f4e8b0'];
  const tree = (x, z, h) => { Cy(.14, .24, h, '#7a5a40', x, h / 2, z); const c = pick(['#4c7a30', '#5c9038', '#70a83c', '#8cc044']); for (let i = 0; i < 9; i++) Sp(.45 + rnd() * .35, c, x + (rnd() - .5) * 1.8, h + rnd() * 1.1, z + (rnd() - .5) * 1.2); };
  const ground = (c) => B(120, .2, 60, c, 0, -.1, -22);
  if (name.startsWith('long_')) {
    ground({ long_market: '#b9ab98', long_village: '#c8a878', long_city: '#6a6e78', long_forest: '#6a8a3c' }[name]);
    B(90, .06, 1.8, name === 'long_forest' ? '#b89868' : '#cfc4b0', 0, .02, .8);
    for (let x = -34; x < 34; x += 3.2 + rnd() * 1.4) {
      const z = -4.5 - rnd() * 1.5;
      if (name === 'long_market') { const c = pick(ROOF); B(2.4, .9, 1, '#8a5a34', x, .45, z + 1.4); for (let k = 0; k < 14; k++) Sp(.15, pick(['#e8742a', '#6aa83a', '#d83a3a', '#e8c83a', '#9a5ab0']), x - .9 + (k % 7) * .3, 1.02 + (k > 6 ? .18 : 0), z + 1.5 - (k > 6 ? .2 : 0)); for (const s of [-1, 1]) Cy(.05, .05, 2.8, '#d8d0c0', x + s * 1.15, 1.4, z + .8); B(2.7, .12, 1.7, c, x, 2.85, z + 1).rotation.x = .22; B(2.8, 3 + rnd() * 3, 1, pick(WALL), x, 2, z - 3); }
      else if (name === 'long_village') { for (const s of [-1, 1]) Cy(.1, .12, 1.3, '#7a5a40', x + s, .65, z); B(2.8, 1.9, 2, pick(WALL), x, 2.25, z); add(new THREE.ConeGeometry(2.3, 1.5, 4), m(pick(ROOF)), x, 3.95, z, g).rotation.y = .785; B(.7, 1.2, .06, '#5a3a24', x + (rnd() - .5), 1.9, z + 1.02); if (rnd() < .6) tree(x + 1.9, z + .5, 1.8 + rnd() * 1.6); }
      else if (name === 'long_city') { const h = 3.5 + rnd() * 6; B(2.9, h, 1.4, pick(WALL), x, h / 2, z - 1); for (let y = 1.6; y < h - .4; y += 1.2) for (const k of [-.7, .7]) B(.7, .7, .06, rnd() < .25 ? '#ffd890' : '#2b3040', x + k, y, z - .26); B(3, .14, 1, pick(ROOF), x, 2.5, z - .1).rotation.x = .25; if (rnd() < .35) Cy(.07, .09, 4, '#2a2e38', x + 1.6, 2, -1.8); }
      else { tree(x, z, 2.5 + rnd() * 2.5); tree(x + 1.7, z - 3 - rnd() * 3, 3 + rnd() * 3); }
      if (rnd() < .5) Sp(.25 + rnd() * .3, pick(['#5c9038', '#70a83c']), x + 1.5, .2, -2.2);
    }
  } else {
    ground(name === 'tall_tower' ? '#8a8e96' : '#8cb44a');
    if (name === 'tall_tower') { B(9, 40, 1, pick(WALL), 0, 20, -3.6); for (let y = 0, i = 0; y < 38; y += 3, i++) { B(9.4, .18, 1.5, '#d8d0c0', 0, y, -2.6); for (let x = -3; x <= 3; x += 2) { B(1.1, 1.5, .08, rnd() < .25 ? '#ffd890' : '#2b3040', x, y + 1.6, -3.06); if (rnd() < .3) { Cy(.18, .13, .3, '#b5663e', x, y + .25, -2.2); Sp(.25, '#5c9038', x, y + .6, -2.2); } if (rnd() < .2) B(.7, .5, .06, pick(ROOF), x + .3, y + .7, -2.1); } } }
    else { for (let y = 0; y < 40; y += 1.6) for (let x = -6; x <= 6; x += 1.7) Sp(1 + rnd() * .5, pick(['#9a8a78', '#8a7a68', '#a89886']), x + rnd(), y + rnd(), -4.2 - rnd()); for (let y = 3; y < 38; y += 4) { const x = (rnd() - .5) * 6; B(2.2, .25, 1.4, '#8a7a68', x, y, -2.4); Sp(.4, '#5c9038', x + .8, y + .4, -2.4); } }
    for (let i = 0; i < 16; i++) { const x = (rnd() < .5 ? -1 : 1) * (7 + rnd() * 10), y = 6 + rnd() * 32; for (let k = 0; k < 4; k++) Sp(.7 + rnd() * .5, '#ffffff', x + k * .7, y + rnd() * .3, -10); }
  }
}
