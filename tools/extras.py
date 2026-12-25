#!/usr/bin/env python3
"""ปกแวบต้นคลิป + ฉากคำถามท้ายคลิป (ทำเป็นขั้นสุดท้าย หลังเบิร์นซับ)
ใช้: python3 extras.py คลิป.mp4 cover.jpg ผลลัพธ์.mp4 [--question "จะช่วย|ลุงไหม?"] [--style yesno|choice|comment|count]
     [--choices "ช่วย,ไม่ช่วย"] [--sec 6] [--cover-sec 0.5]
ปกวางทับต้นคลิป ไม่เลื่อนเสียง | คำถามต่อท้ายโดยค้างภาพสุดท้าย ปุ่มเด้งขยาย/หดตลอด"""
import argparse, subprocess, tempfile, os, math
a = argparse.ArgumentParser(); a.add_argument('video'); a.add_argument('cover'); a.add_argument('out')
a.add_argument('--question', default=''); a.add_argument('--style', default='yesno', choices=['yesno', 'choice', 'comment', 'count'])
a.add_argument('--choices', default='YES,NO'); a.add_argument('--sec', type=float, default=6); a.add_argument('--cover-sec', type=float, default=0.5); o = a.parse_args()
def probe(*e): return subprocess.run(['ffprobe', '-v', 'error', *e, '-of', 'csv=p=0', o.video], capture_output=True, text=True, check=True).stdout.strip()
D = float(probe('-show_entries', 'format=duration')); W, H = map(int, probe('-select_streams', 'v:0', '-show_entries', 'stream=width,height').split(',')[:2])
T = lambda t: f"{int(t//3600)}:{int(t//60)%60:02d}:{t%60:05.2f}"
FONT = os.environ.get('FONT', 'Loma')
def ev(t0, t1, x, y, size, text, color='&HFFFFFF&', box=None, extra=''):
    return f"Dialogue: 1,{T(t0)},{T(t1)},Q,{{\\an5\\pos({x},{y})\\fs{size}\\c{color}{extra}" + (f"\\3c{box}\\bord26" if box else '') + f"}}{text}\n"
def pulse(phase):   # ขยาย-หด คาบ 0.8 วิ สลับจังหวะกันด้วย phase
    s = ''
    for k in range(int(o.sec / .4) + 1):
        big = (k + phase) % 2 == 0; v = 118 if big else 90
        s += f"\\t({k*400},{k*400+400},\\fscx{v}\\fscy{v})"
    return s
E_ = D + o.sec; lines = ''
if o.question:
    q = o.question.replace('|', r'\N'); lines += ev(D, E_, 540, 520, 112, q, '&H1FD2FF&', extra=r'\fscx30\fscy30\t(0,350,\fscx108\fscy108)\t(350,500,\fscx100\fscy100)')
    c = o.choices.split(','); t1 = D + .6
    if o.style == 'yesno':
        for i, (lab, col) in enumerate(zip(c, ['&H4FAE2E&', '&H3C3CE0&'])): lines += ev(t1, E_, 290 + i * 500, 960, 160, lab, box=col, extra=pulse(i))
    elif o.style == 'choice':
        for i, (lab, col) in enumerate(zip(c, ['&HC87828&', '&H2890E8&', '&H8C46A0&', '&H4FAE2E&'])): lines += ev(t1 + i * .35, E_, 540, 840 + i * 170, 86, f"{i+1}. {lab}", box=col, extra=pulse(i) if i == 0 else r'\fscx20\t(0,300,\fscx100)')
    elif o.style == 'comment':
        lines += ev(t1, E_, 540, 960, 88, 'พิมพ์ตอบในคอมเมนต์', box='&H261724&', extra=pulse(0)); lines += ev(t1, E_, 540, 1180, 150, '▼', extra=pulse(1))
    else:
        for i, n in enumerate(range(int(o.sec) - 1, 0, -1)): lines += ev(D + i + .6, D + i + 1.55, 540, 980, 280, str(n), extra=r'\fscx160\fscy160\t(0,300,\fscx100\fscy100)')
v = f"[1:v]scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H}[c];[0:v]"; af = 'anull'; ass = None
if lines:
    f = tempfile.NamedTemporaryFile('w', suffix='.ass', delete=False, encoding='utf-8')
    f.write(f"[Script Info]\nScriptType: v4.00+\nPlayResX: 1080\nPlayResY: 1920\nWrapStyle: 2\n[V4+ Styles]\nFormat: Name,Fontname,Fontsize,PrimaryColour,OutlineColour,BackColour,Bold,BorderStyle,Outline,Shadow,Alignment,MarginL,MarginR,MarginV,Encoding\nStyle: Q,{FONT},100,&H00FFFFFF,&H00261724,&H80000000,-1,1,9,3,5,60,60,60,1\n[Events]\nFormat: Layer,Start,End,Style,Text\n" + lines); f.close(); ass = f.name
    v += f"tpad=stop_mode=clone:stop_duration={o.sec},boxblur=8:1:enable='gte(t,{D})',ass={ass}[b];[b]"; af = f'apad=pad_dur={o.sec}'
v += f"[c]overlay=enable='lt(t,{o.cover_sec})':eof_action=repeat[v]"
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', o.video, '-i', o.cover, '-filter_complex', v + f";[0:a]{af}[a]", '-map', '[v]', '-map', '[a]',
    '-c:v', 'libx264', '-b:v', '1400k', '-maxrate', '2000k', '-bufsize', '4000k', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '112k', '-movflags', '+faststart', o.out], check=True)
if ass: os.unlink(ass)
print('DONE', o.out, round(os.path.getsize(o.out) / 1048576, 1), 'MB')
