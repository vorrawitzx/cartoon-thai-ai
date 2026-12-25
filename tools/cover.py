#!/usr/bin/env python3
"""ทำปกคลิป 1080x1920 เป็นไฟล์ภาพ
ใช้: python3 cover.py ภาพพื้น.jpg "พาดหัว|บรรทัดสอง" [cover.jpg] [--tag "ตอนที่ 1"] [--color "#ffd21f"]
ใช้ | แบ่งบรรทัดเอง (1-3 บรรทัด) ฟอนต์เปลี่ยนได้ด้วย FONT=/path/font.ttf"""
import os, argparse, subprocess
from PIL import Image, ImageDraw, ImageFont, ImageEnhance, features
a = argparse.ArgumentParser(); a.add_argument('bg'); a.add_argument('title'); a.add_argument('out', nargs='?', default='cover.jpg')
a.add_argument('--tag', default=''); a.add_argument('--color', default='#ffd21f'); o = a.parse_args()

def font_path():
    if os.environ.get('FONT'): return os.environ['FONT']
    found = subprocess.run(['fc-list', ':lang=th', 'file'], capture_output=True, text=True).stdout.split('\n')
    found = [f.split(':')[0] for f in found if f.strip()]
    if not found: raise SystemExit('NO_THAI_FONT: ตั้ง FONT=/path/to/thai-font.ttf')
    rank = lambda f: (not any(k in f for k in ('Kanit', 'Prompt', 'NotoSansThai', 'Loma', 'Waree', 'Garuda')), 'Bold' not in f, 'Oblique' in f, f)
    return sorted(found, key=rank)[0]
FP = font_path()
if not features.check('raqm'): print('WARN: ไม่มี raqm สระ/วรรณยุกต์อาจซ้อนผิด ต้องเปิดตรวจ')

W, H = 1080, 1920
im = Image.open(o.bg).convert('RGB'); k = max(W / im.width, H / im.height)
im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
x, y = (im.width - W) // 2, (im.height - H) // 2; im = im.crop((x, y, x + W, y + H))
im = ImageEnhance.Contrast(ImageEnhance.Color(im).enhance(1.25)).enhance(1.08)
# ไล่เงาด้านบนให้ตัวหนังสือเด่น
shade = Image.new('L', (1, H), 0)
for i in range(820): shade.putpixel((0, i), int(170 * (1 - i / 820)))
im.paste(Image.new('RGB', (W, H), '#120a1e'), (0, 0), shade.resize((W, H)))
d = ImageDraw.Draw(im)

lines = o.title.split('|')[:3]
# พาดหัวอยู่ในโซนกลางบน พ้นการครอปตารางโปรไฟล์ (บน/ล่างหายได้ ~240px)
top = 300
if o.tag:
    f = ImageFont.truetype(FP, 52); w = d.textlength(o.tag, font=f)
    d.rounded_rectangle((W/2 - w/2 - 34, top - 20, W/2 + w/2 + 34, top + 76), 48, fill='#e8323c')
    d.text((W/2, top + 26), o.tag, font=f, fill='white', anchor='mm'); top += 120
for i, t in enumerate(lines):
    size = 190
    while True:
        f = ImageFont.truetype(FP, size); sw = max(8, size // 11); b = d.textbbox((0, 0), t, font=f, stroke_width=sw)
        if b[2] - b[0] <= W - 100 or size <= 60: break
        size -= 6
    cx = W / 2 - (b[0] + b[2]) / 2; yy = top - b[1]
    d.text((cx + 8, yy + 12), t, font=f, fill='#120a1e', stroke_width=sw, stroke_fill='#120a1e')
    d.text((cx, yy), t, font=f, fill=o.color if i == len(lines) - 1 else 'white', stroke_width=sw, stroke_fill='#120a1e')
    top += b[3] - b[1] + 34
im.save(o.out, quality=93); print('OK', o.out, FP)
