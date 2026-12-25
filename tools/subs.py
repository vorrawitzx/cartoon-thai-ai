#!/usr/bin/env python3
"""ทำซับจาก work/phrases.json -> subs.ass  พอดีจอ (วัดความกว้างจริง) + ไฮไลต์คำทีละคำ
ใช้: python3 subs.py [--mode word|key|plain] [--color "#ffd21f"] [--keys "ทุเรียน,กาว"]
  word = คำที่กำลังพูดเปลี่ยนสี (ประมาณเวลาตามความยาวคำ)  key = เน้นเฉพาะคำใน --keys  plain = ไม่เน้น
แล้ว: ffmpeg -i out/<ชื่อ>.mp4 -vf ass=subs.ass -c:a copy out/<ชื่อ>-sub.mp4"""
import json, os, re, subprocess, argparse
from PIL import ImageFont
a = argparse.ArgumentParser(); a.add_argument('--mode', default='word', choices=['word', 'key', 'plain'])
a.add_argument('--color', default='#ffd21f'); a.add_argument('--keys', default=''); o = a.parse_args()
try:
    from pythainlp.tokenize import word_tokenize
    split = lambda s: word_tokenize(s, keep_whitespace=True)
except ImportError:
    print('WARN: ไม่มี pythainlp ตัดคำตามช่องว่างแทน (pip install pythainlp)'); split = lambda s: re.split(r'(\s+)', s)
FONT = os.environ.get('FONT', 'Loma')
fp = subprocess.run(['fc-match', '-f', '%{file}', FONT + ':bold'], capture_output=True, text=True).stdout
MAXW, BASE = 880, 84
d = json.load(open('work/phrases.json', encoding='utf-8')); P = d['phrases']
T = lambda t: f"{int(t//3600)}:{int(t//60)%60:02d}:{t%60:05.2f}"
hl = o.color.lstrip('#'); hl = f"&H{hl[4:]}{hl[2:4]}{hl[:2]}&"
keys = [k for k in o.keys.split(',') if k]
def pages(words, font):   # ตัดเป็นบรรทัดตามความกว้างจริง แล้วจัดหน้าละไม่เกิน 2 บรรทัด
    lines, cur = [], []
    for w in words:
        if cur and font.getlength(''.join(cur) + w) > MAXW and w.strip() not in ('', '...', '?', '!', 'ๆ'): lines.append(cur); cur = []
        if cur or w.strip(): cur.append(w)
    if cur: lines.append(cur)
    return [lines[i:i + 2] for i in range(0, len(lines), 2)]
out = f"""[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 2
[V4+ Styles]
Format: Name,Fontname,Fontsize,PrimaryColour,OutlineColour,BackColour,Bold,BorderStyle,Outline,Shadow,Alignment,MarginL,MarginR,MarginV,Encoding
Style: A,{FONT},{BASE + 16},&H00FFFFFF,&H00261724,&H80000000,-1,1,7,2,2,80,80,400,1
[Events]
Format: Layer,Start,End,Style,Text
"""
font = ImageFont.truetype(fp, BASE)
for i, p in enumerate(P):
    words = split(p['text']); end = min(p['e'] + .25, P[i + 1]['s'] if i + 1 < len(P) else d['duration'])
    total = sum(len(w.strip()) for w in words) or 1; t = p['s']
    for page in pages(words, font):
        flat = [w for l in page for w in l]; n = sum(len(w.strip()) for w in flat); dur = (p['e'] - p['s']) * n / total
        def render(active):
            k = 0; res = []
            for l in page:
                s = ''
                for w in l:
                    on = (o.mode == 'word' and k == active) or (o.mode == 'key' and w.strip() in keys)
                    s += f"{{\\c{hl}}}{w}{{\\c&HFFFFFF&}}" if on and w.strip() else w; k += 1
                res.append(s.strip())
            return r'\N'.join(res)
        stop = t + dur
        if o.mode == 'word':
            at = t; idx = [j for j, w in enumerate(flat) if w.strip()]
            for q, j in enumerate(idx):
                nxt = at + dur * len(flat[j].strip()) / max(n, 1); e = max(stop, end if stop >= p['e'] - .05 else stop) if q == len(idx) - 1 else nxt
                out += f"Dialogue: 0,{T(at)},{T(e)},A,{render(j)}\n"; at = nxt
        else:
            out += f"Dialogue: 0,{T(t)},{T(end if stop >= p['e'] - .05 else stop)},A,{render(-1)}\n"
        t = stop
open('subs.ass', 'w', encoding='utf-8').write(out); print('subs.ass', len(P), o.mode)
