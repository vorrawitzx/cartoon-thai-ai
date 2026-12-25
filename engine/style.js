// สไตล์ตัวละคร: เลือก 1 สไตล์ต่อคลิป ตั้งใน story.js: export const STYLE = 'sticker';
// ทำงานกับการ์ดตัวละคร/ของทุกใบ จึงเหมือนกันทั้งคลิป
export const STYLES = {
  classic: {}, chibi: { sx: 1.12, sy: .8 }, lanky: { sx: .86, sy: 1.12 }, chunky: { sx: 1.25, sy: .95 }, tiny: { sx: .75, sy: .75 },
  sticker: { edge: '#ffffff', w: 18 }, goldline: { edge: '#ffd23a', w: 14 }, neon: { glow: '#35f0ff', filter: 'saturate(1.5) brightness(1.08)' },
  pastel: { filter: 'saturate(.65) brightness(1.14)' }, vivid: { filter: 'saturate(1.6) contrast(1.1)' }, mono: { filter: 'grayscale(1) contrast(1.15)' },
  retro: { filter: 'sepia(.6) saturate(1.1)' }, dream: { glow: '#ffc4ee', filter: 'brightness(1.07) saturate(.9)' },
  paper: { edge: '#f3e6c8', w: 12, filter: 'saturate(.85)' }, candy: { filter: 'hue-rotate(25deg) saturate(1.35)', edge: '#ffffff', w: 10 },
  midnight: { filter: 'hue-rotate(-20deg) brightness(.82) saturate(.9)', glow: '#8aa8ff' },
};
let tmp;
export function applyStyle(canvas, g, name) {
  const S = STYLES[name]; if (!S || name === 'classic') return;
  const W = canvas.width, H = canvas.height; tmp ||= Object.assign(document.createElement('canvas'), { width: W, height: H });
  const t = tmp.getContext('2d'); t.clearRect(0, 0, W, H); t.drawImage(canvas, 0, 0);
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H);
  const sx = S.sx || 1, sy = S.sy || 1, foot = H * .975;   // ยึดเท้าไว้ที่เดิม
  g.translate(W / 2, foot); g.scale(sx, sy); g.translate(-W / 2, -foot);
  if (S.edge) { g.filter = 'brightness(0) invert(1)'; const e = document.createElement('canvas'); e.width = W; e.height = H; const x = e.getContext('2d');
    x.drawImage(tmp, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = S.edge; x.fillRect(0, 0, W, H); g.filter = 'none';
    for (let a = 0; a < 16; a++) g.drawImage(e, Math.cos(a / 16 * 6.283) * S.w, Math.sin(a / 16 * 6.283) * S.w); }
  if (S.glow) { g.shadowColor = S.glow; g.shadowBlur = 36; }
  g.filter = S.filter || 'none'; g.drawImage(tmp, 0, 0); g.restore();
}
