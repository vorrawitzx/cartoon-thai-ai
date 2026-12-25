// ของตกแต่ง + พื้นผิว + ชีวิตในฉาก (ใบไม้ปลิว ผีเสื้อ หิ่งห้อย ต้นไม้ไหว) เรียกจาก buildSets ทุกฉาก
// ทุกอย่างกำหนดค่าตายตัว (seed) และขยับตามเฟรม f เท่านั้น เรนเดอร์ต่อ (RESUME) ได้ภาพตรงกัน
export function makeDecor({ THREE, toon, P, add }) {
  const R = P.rng(2024);
  const cache = {}; const m = (c, side) => cache[c + (side || '')] || (cache[c + (side || '')] = toon({ color: c, side: side || THREE.FrontSide }));
  const paint = (w, h, draw, rx = 1, ry = 1) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return P.tex(c, rx, ry); };
  // ---------- พื้นผิว ----------
  const barkTex = paint(128, 256, (g, w, h) => { g.fillStyle = '#8a6444'; g.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { g.strokeStyle = R() < 0.6 ? 'rgba(48,28,16,.55)' : 'rgba(214,176,128,.35)'; g.lineWidth = 1 + R() * 3; const x = R() * w, y = R() * h; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + 5, y + 14, x - 5, y + 30, x + R() * 6 - 3, y + 24 + R() * 40); g.stroke(); } for (let i = 0; i < 5; i++) { g.fillStyle = '#4a2e1c'; g.beginPath(); g.ellipse(R() * w, R() * h, 5, 11, 0, 0, 7); g.fill(); } }, 1, 2);
  const bambooTex = paint(64, 256, (g, w, h) => { g.fillStyle = '#9ab448'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,200,.3)'; g.fillRect(10, 0, 9, h); for (let y = 10; y < h; y += 62) { g.fillStyle = '#5a6a24'; g.fillRect(0, y, w, 5); g.fillStyle = '#d8d890'; g.fillRect(0, y + 5, w, 3); } });
  const jarTex = paint(256, 128, (g, w, h) => { g.fillStyle = '#8a4a2c'; g.fillRect(0, 0, w, h); for (let i = 0; i < 500; i++) { g.fillStyle = R() < 0.5 ? 'rgba(40,16,8,.25)' : 'rgba(230,160,100,.2)'; g.fillRect(R() * w, R() * h, 3, 3); } g.strokeStyle = '#e8b860'; g.lineWidth = 4; for (const y of [34, 92]) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } g.beginPath(); for (let x = 0; x <= w; x += 4) g.lineTo(x, 63 + Math.sin(x * Math.PI / 32) * 14); g.stroke(); });
  const bark = toon({ map: barkTex }), bamboo = toon({ map: bambooTex }), jarM = toon({ map: jarTex });
  const flatNd = new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: `varying float vD; void main(){ vec4 p=vec4(position,1.);
    #ifdef USE_INSTANCING
    p=instanceMatrix*p;
    #endif
    vec4 mv=modelViewMatrix*p; vD=-mv.z; gl_Position=projectionMatrix*mv; }`, fragmentShader: `varying float vD; void main(){ gl_FragColor=vec4(0.,0.,0.,vD); }` });
  // ใบไม้/กลีบดอก: แผ่นใบจริง (ไม่ใช่ก้อน)
  const leafShape = new THREE.Shape(); leafShape.moveTo(0, -1); leafShape.quadraticCurveTo(0.7, -0.2, 0, 1); leafShape.quadraticCurveTo(-0.7, -0.2, 0, -1);
  const leafG = new THREE.ShapeGeometry(leafShape, 5);
  const inst = (par, geo, n, cols, place) => { const im = new THREE.InstancedMesh(geo, toon({ color: '#ffffff', side: THREE.DoubleSide }), n), d = new THREE.Object3D(), c = new THREE.Color();
    for (let i = 0; i < n; i++) { d.position.set(0, 0, 0); d.rotation.set(0, 0, 0); d.scale.set(1, 1, 1); place(d, i); d.updateMatrix(); im.setMatrixAt(i, d.matrix); im.setColorAt(i, c.set(cols[(R() * cols.length) | 0])); }
    im.castShadow = false; im.receiveShadow = false; im.frustumCulled = false; im.userData.nd = flatNd; par.add(im); return im; };
  const clump = (par, x, y, z, r, n, size, cols) => inst(par, leafG, n, cols, (d) => { const a = R() * 6.283, b = Math.acos(2 * R() - 1), k = 0.5 + 0.5 * R(); d.position.set(x + Math.sin(b) * Math.cos(a) * r * k, y + Math.cos(b) * r * 0.75 * k, z + Math.sin(b) * Math.sin(a) * r * k); d.rotation.set(R() * 6, R() * 6, R() * 6); d.scale.setScalar(size * (0.7 + R() * 0.6)); });
  const GREEN = ['#4f8a34', '#66a63c', '#82c048', '#3f7030'];
  const cyl = (par, rt, rb, h, mat, x, y, z, n = 10) => add(new THREE.CylinderGeometry(rt, rb, h, n), mat, x, y, z, par);

  // ---------- ชิ้นตกแต่ง (คืน group เพื่อให้ไหวตามลมได้) ----------
  const grp = (par, x, z, y = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); par.add(g); return g; };
  const banana = (par, sway, x, z, k = 1) => { const g = grp(par, x, z); cyl(g, 0.09 * k, 0.13 * k, 1.5 * k, m('#8aa446'), 0, 0.75 * k, 0); const top = grp(g, 0, 0, 1.45 * k);
    for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283 + R(), L = (1.1 + R() * 0.5) * k; const geo = new THREE.PlaneGeometry(0.46 * k, L, 4, 8); const p = geo.attributes.position;
      for (let v = 0; v < p.count; v++) { const t = p.getY(v) / L + 0.5, x0 = p.getX(v); p.setXYZ(v, x0 * Math.sin(Math.PI * Math.min(0.95, t * 0.9 + 0.06)), L * t * 0.75 - L * t * t * 0.45, L * t * 0.75 + Math.abs(x0) * 0.35); }
      geo.computeVertexNormals(); const leaf = add(geo, m(i % 2 ? '#5c9c38' : '#74b444', THREE.DoubleSide), 0, 0, 0, top); leaf.rotation.y = a; }
    for (let i = 0; i < 8; i++) add(new THREE.SphereGeometry(0.06 * k, 8, 6), m('#e8c83a'), 0.17 * k + (i % 3) * 0.06 * k, -0.05 - (i / 3 | 0) * 0.1 * k, 0.06, top).scale.y = 1.6; sway.push([top, 0.05, R() * 6]); return g; };
  const bambooClump = (par, sway, x, z, k = 1) => { const g = grp(par, x, z); for (let i = 0; i < 6; i++) { const s = grp(g, (R() - 0.5) * 0.7 * k, (R() - 0.5) * 0.4 * k), h = (2.6 + R() * 1.4) * k; cyl(s, 0.035 * k, 0.05 * k, h, bamboo, 0, h / 2, 0, 7); s.rotation.z = (R() - 0.5) * 0.18; clump(s, 0, h, 0, 0.45 * k, 60, 0.13 * k, ['#8ab83c', '#a8cc4c', '#6c9a30']); sway.push([s, 0.025, i]); } return g; };
  const flowerTree = (par, sway, x, z, k = 1, petal = ['#f8d030', '#ffe25a', '#f0b820']) => { const g = grp(par, x, z); cyl(g, 0.11 * k, 0.22 * k, 2.2 * k, bark, 0, 1.1 * k, 0);
    for (const [dx, dy] of [[-0.6, 0.2], [0.65, 0.35], [0, 0.8]]) { const br = cyl(g, 0.05 * k, 0.09 * k, 1.1 * k, bark, dx * 0.5 * k, (2.2 + dy * 0.4) * k, 0, 6); br.rotation.z = -dx * 0.8; const c = grp(g, dx * k, 0, (2.5 + dy) * k); clump(c, 0, 0, 0, 0.8 * k, 230, 0.13 * k, GREEN); clump(c, 0, -0.1 * k, 0.1 * k, 0.85 * k, 170, 0.085 * k, petal); sway.push([c, 0.03, R() * 6]); }
    inst(g, leafG, 70, petal, (d) => { d.position.set((R() - 0.5) * 2.4 * k, 0.015 + R() * 0.01, (R() - 0.5) * 1.8 * k); d.rotation.set(-Math.PI / 2, 0, R() * 6); d.scale.setScalar(0.06); }); return g; };
  const flowers = (par, sway, x, z, k = 1) => { const g = grp(par, x, z); const col = [['#e8486a', '#ff7a94'], ['#f0c030', '#ffe060'], ['#ffffff', '#f4ecff'], ['#a060d0', '#c890f0']][(R() * 4) | 0];
    inst(g, leafG, 46, GREEN, (d) => { d.position.set((R() - 0.5) * 0.6 * k, 0.07 * k + R() * 0.1 * k, (R() - 0.5) * 0.35 * k); d.rotation.set(R() - 0.5, R() * 6, R() - 0.5); d.scale.setScalar(0.1 * k); });
    const heads = []; for (let i = 0; i < 7; i++) heads.push([(R() - 0.5) * 0.6 * k, (0.18 + R() * 0.16) * k, (R() - 0.5) * 0.3 * k]);
    inst(g, leafG, 35, col, (d, i) => { const h = heads[i / 5 | 0], a = (i % 5) * 1.2566; d.position.set(h[0] + Math.sin(a) * 0.045 * k, h[1] + Math.cos(a) * 0.045 * k, h[2]); d.rotation.z = -a; d.scale.set(0.05 * k, 0.05 * k, 1); });
    for (const h of heads) { add(new THREE.SphereGeometry(0.024 * k, 8, 6), m('#8a5a20'), h[0], h[1], h[2] + 0.01, g); cyl(g, 0.008, 0.008, h[1], m('#4a7a30'), h[0], h[1] / 2, h[2] - 0.01, 5); } sway.push([g, 0.04, R() * 6]); return g; };
  const jar = (par, x, z, k = 1) => { const pts = [[0, 0], [0.22, 0], [0.38, 0.2], [0.42, 0.42], [0.34, 0.66], [0.2, 0.76], [0.24, 0.82]].map(([a, b]) => new THREE.Vector2(a * k, b * k)); const g = grp(par, x, z); add(new THREE.LatheGeometry(pts, 22), jarM, 0, 0, 0, g); add(new THREE.CylinderGeometry(0.25 * k, 0.25 * k, 0.05 * k, 18), m('#a8774a'), 0, 0.84 * k, 0, g); add(new THREE.SphereGeometry(0.05 * k, 8, 6), m('#5a3a24'), 0, 0.9 * k, 0, g); return g; };
  const rocks = (par, x, z, k = 1) => { for (let i = 0; i < 4; i++) { const r = add(new THREE.DodecahedronGeometry((0.09 + R() * 0.12) * k, 0), m(['#9a9c96', '#80847e', '#b0aca0'][i % 3]), x + (R() - 0.5) * 0.6 * k, 0.06 * k, z + (R() - 0.5) * 0.3); r.scale.y = 0.65; r.rotation.set(R(), R() * 6, R()); } };
  const pot = (par, sway, x, z, k = 1, y = 0) => { const g = grp(par, x, z, y); cyl(g, 0.22 * k, 0.15 * k, 0.4 * k, m('#c06a42'), 0, 0.2 * k, 0, 14); cyl(g, 0.25 * k, 0.25 * k, 0.07 * k, m('#d88258'), 0, 0.41 * k, 0, 14); const top = grp(g, 0, 0, 0.42 * k);
    inst(top, leafG, 16, GREEN, (d, i) => { const a = i * 2.4, t = i / 16; d.position.set(Math.sin(a) * 0.22 * k, (0.18 + t * 0.5) * k, Math.cos(a) * 0.14 * k); d.rotation.set(0.3, Math.sin(a) * 0.6, -Math.sin(a) * 0.9); d.scale.set(0.2 * k, 0.24 * k, 1); }); sway.push([top, 0.03, R() * 6]); return g; };
  const books = (par, x, y, z) => { add(new THREE.BoxGeometry(1.0, 0.07, 0.3), m('#7a4e30'), x, y, z, par); let p = -0.46; while (p < 0.2) { const w = 0.07 + R() * 0.05, h = 0.26 + R() * 0.16; add(new THREE.BoxGeometry(w, h, 0.2), m(['#d8493f', '#3b6fb0', '#e8b23a', '#3f8a6a', '#8a5ab0', '#f0e8d8'][(R() * 6) | 0]), x + p + w / 2, y + 0.035 + h / 2, z, par); p += w + 0.012; } add(new THREE.SphereGeometry(0.1, 12, 8), m('#e8a0a0'), x + 0.36, y + 0.13, z, par); };
  const vine = (par, sway, x, y, z, len) => { const g = grp(par, x, z, y); add(new THREE.CylinderGeometry(0.14, 0.1, 0.2, 12), m('#e8e0d0'), 0, 0, 0, g); add(new THREE.CylinderGeometry(0.006, 0.006, 2.2, 4), m('#5a4a3a'), 0, 1.15, 0, g); clump(g, 0, 0.14, 0, 0.22, 50, 0.09, GREEN);
    for (const dx of [-0.14, 0.02, 0.15]) { const L = len * (0.6 + R() * 0.5); inst(g, leafG, 14, GREEN, (d, i) => { d.position.set(dx + Math.sin(i * 1.4) * 0.05, -i / 14 * L, 0.12); d.rotation.z = Math.sin(i * 2.1) * 1.1; d.scale.setScalar(0.07); }); } sway.push([g, 0.025, R() * 6]); };
  const bunting = (par, sway, y, z, half = 3.4) => { const cols = ['#e8584a', '#f0c030', '#48a878', '#4a80c8', '#d870a0']; const tri = new THREE.Shape(); tri.moveTo(-0.11, 0); tri.lineTo(0.11, 0); tri.lineTo(0, -0.26); tri.closePath(); const tg = new THREE.ShapeGeometry(tri);
    for (let i = 0; i <= 22; i++) { const t = i / 22, x = -half + t * half * 2, yy = y - Math.sin(Math.PI * t) * 0.3; const f = add(tg, m(cols[i % 5], THREE.DoubleSide), x, yy, z, par, { cast: false }); sway.push([f, 0.12, i * 0.8]); }
    for (let i = 0; i < 22; i++) { const t0 = i / 22, t1 = (i + 1) / 22, y0 = y - Math.sin(Math.PI * t0) * 0.3, y1 = y - Math.sin(Math.PI * t1) * 0.3, w = half * 2 / 22; const s = add(new THREE.BoxGeometry(Math.hypot(w, y1 - y0), 0.012, 0.012), m('#5a4a3a'), -half + (i + 0.5) * w, (y0 + y1) / 2, z, par, { cast: false }); s.rotation.z = Math.atan2(y1 - y0, w); } };
  const lanterns = (par, sway, y, z, half = 3) => { for (let i = 0; i < 7; i++) { const t = i / 6, g = grp(par, -half + t * half * 2, z, y - Math.sin(Math.PI * t) * 0.25); const c = ['#ff9a48', '#ffd060', '#ff6a58'][i % 3]; const b = add(new THREE.SphereGeometry(0.14, 14, 10), new THREE.MeshBasicMaterial({ color: c }), 0, -0.2, 0, g, { cast: false }); b.scale.y = 1.2; for (const dy of [-0.03, -0.37]) add(new THREE.CylinderGeometry(0.07, 0.07, 0.04, 10), m('#4a2a20'), 0, dy, 0, g, { cast: false }); add(new THREE.CylinderGeometry(0.01, 0.01, 0.14, 4), m('#4a2a20'), 0, 0.04, 0, g, { cast: false }); sway.push([g, 0.06, i]); } };

  // ---------- จัดชุดตกแต่งตามฉาก ----------
  const WATER = ['beach', 'pier'], URBAN = ['street', 'road', 'gas_station', 'airport', 'rooftop', 'worksite', 'garage', 'bus_stop', 'fire_station', 'playground', 'court'], FLOAT = ['pier', 'waterfall'];
  // ลานหมู่บ้าน (โลกหลักใน main.js) พิกัดเทียบปากบ่อ
  const village = (g) => { const sway = [];
    for (const [x, z, k] of [[-3.1, -1.6, 1.15], [3.4, -1.2, 1], [-7.5, 1.5, 1]]) banana(g, sway, x, z, k);
    bambooClump(g, sway, 7.4, -5.5, 1.2); bambooClump(g, sway, -8.2, -6, 1.1);
    flowerTree(g, sway, 6.8, 0.8, 0.9); flowerTree(g, sway, -6.6, -7.5, 1.1, ['#e86a90', '#ff94b0', '#ffc0d0']);
    for (const [x, z, k] of [[-2.2, -2.1, 1], [-2.75, -1.7, 0.7], [2.45, -2, 0.95]]) jar(g, x, z, k);
    for (const [x, z] of [[-2.5, 0.9], [2.6, 1.1], [-2.8, -0.6], [2.9, -0.5], [-1.9, 3.6], [2.1, 3.9]]) flowers(g, sway, x, z, 1.1);
    for (const [x, z] of [[-2.6, 2.4], [2.9, 2.6], [-4.8, -0.6], [4.9, -0.4]]) rocks(g, x, z, 1);
    const base = sway.map(([o]) => o.rotation.z);
    return (f, wind = 0.25) => sway.forEach(([o, a, p], i) => { o.rotation.z = base[i] + a * (0.6 + wind) * (Math.sin(f / 30 * 1.7 + p) + 0.35 * Math.sin(f / 30 * 4.3 + p * 2)); }); };
  const decorate = function decorate(name, g, indoor) {
    const sway = [], fly = [];
    if (name === 'car') return null;
    if (indoor) {
      pot(g, sway, -2.35, -2.35, 1.35); pot(g, sway, 2.4, -2.3, 1.05);
      vine(g, sway, -2.1, 4.25, -2.6, 0.9); vine(g, sway, 2.15, 4.5, -2.6, 1.1);
      if (!['stage', 'studio'].includes(name)) bunting(g, sway, 5.0, -2.75, 3.2);
    } else {
      const wet = WATER.includes(name), urban = URBAN.includes(name);
      const low = !FLOAT.includes(name);
      if (low) { // ของเตี้ยฉากหน้าและข้างตัวละคร (ไม่บังคน)
        for (const [x, z, k] of [[-2.1, -0.9, 1.25], [2.15, -1.1, 1.15], [-1.45, 3.1, 0.95], [1.55, 3.6, 1]]) { if (urban) pot(g, sway, x, z, k * 0.9); else if (wet) rocks(g, x, z, k * 1.3); else flowers(g, sway, x, z, k); }
        rocks(g, -1.5, -1.9, 0.8); rocks(g, 2.4, 1.2, 1);
      }
      if (!urban && !wet && low) { banana(g, sway, -2.6, -3.1, 1.15); bambooClump(g, sway, 3.15, -4.2, 1); flowerTree(g, sway, 3.3, -8.5, 1.05); flowerTree(g, sway, -3.7, -9.5, 1.1, ['#e86a90', '#ff94b0', '#ffc0d0']); jar(g, 2.35, -2.2, 0.95); jar(g, 2.85, -1.7, 0.65); }
      if (name === 'beach') { banana(g, sway, -3.2, -4.8, 1.2); }
      if (['market', 'night_market', 'street', 'playground'].includes(name)) bunting(g, sway, 4.7, -2.4, 4.2);
      const night = ['street', 'night_market'].includes(name);
      if (night) lanterns(g, sway, 4.1, -2, 3.4);
      // สิ่งมีชีวิต: ผีเสื้อ/หิ่งห้อย/ใบไม้ปลิว
      if (night) { const gm = new THREE.MeshBasicMaterial({ color: '#f4ff90' }); for (let i = 0; i < 16; i++) { const o = add(new THREE.SphereGeometry(0.022, 6, 5), gm, 0, 0, 0, g, { cast: false }); o.userData.ndSkip = true; fly.push({ o, type: 'glow', x: (R() - 0.5) * 7, y: 0.5 + R() * 2.4, z: -2.5 + R() * 3, p: R() * 6.28 }); } }
      else {
        if (!urban && !wet) for (let i = 0; i < 3; i++) { const o = grp(g, 0, 0); const wm = m(['#f8a030', '#f4f4f4', '#60b0f0'][i], THREE.DoubleSide); const wings = [-1, 1].map((s) => { const w = grp(o, 0, 0); const q = add(leafG, wm, s * 0.07, 0, 0, w, { cast: false }); q.rotation.set(-Math.PI / 2, 0, -s * 1.1); q.scale.set(0.09, 0.115, 1); q.userData.ndSkip = true; return w; }); fly.push({ o, wings, type: 'bfly', x: [-2.3, 2.4, 0.4][i], y: [1.4, 1.9, 3.1][i], z: [-1.2, -0.8, -2][i], p: i * 2.1 }); }
        for (let i = 0; i < 14; i++) { const o = add(leafG, m(['#c8a838', '#88b040', '#d87830'][i % 3], THREE.DoubleSide), 0, 0, 0, g, { cast: false }); o.scale.setScalar(0.075); o.userData.ndSkip = true; fly.push({ o, type: 'leaf', x: (R() - 0.5) * 9, y: R() * 5, z: -3 + R() * 4, p: R() * 6.28 }); }
      }
    }
    // update(f): เรียกทุกเฟรม
    const base = sway.map(([o]) => o.rotation.z);
    return (f, wind = 0.25) => { const t = f / 30, w = 0.6 + wind;
      sway.forEach(([o, a, p], i) => { o.rotation.z = base[i] + a * w * (Math.sin(t * 1.7 + p) + 0.35 * Math.sin(t * 4.3 + p * 2)); });
      for (const b of fly) { const o = b.o;
        if (b.type === 'leaf') { const k = (((b.y - t * 0.45) % 5) + 5) % 5; o.position.set(b.x + Math.sin(t * 1.3 + b.p) * 0.45 + t * wind * 0.3 % 2, k, b.z + Math.cos(t + b.p) * 0.3); o.rotation.set(t * 2 + b.p, t * 1.4 + b.p, t + b.p); }
        else if (b.type === 'glow') { o.position.set(b.x + Math.sin(t * 0.7 + b.p) * 0.5, b.y + Math.sin(t * 1.1 + b.p * 2) * 0.3, b.z); o.scale.setScalar(0.6 + 0.6 * Math.max(0, Math.sin(t * 3 + b.p * 3))); }
        else { o.position.set(b.x + Math.sin(t * 0.9 + b.p) * 0.7, b.y + Math.sin(t * 2.2 + b.p) * 0.22, b.z + Math.cos(t * 0.7 + b.p) * 0.4); o.rotation.y = Math.cos(t * 0.9 + b.p) * 0.8; const a = Math.sin(t * 17 + b.p) * 0.9; b.wings[0].rotation.z = -a; b.wings[1].rotation.z = a; o.rotation.x = 0.7; } } };
  };
  decorate.village = village;
  return decorate;
}
