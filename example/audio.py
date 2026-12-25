"""ดนตรี + เสียงประกอบของ "ลุงขุดบ่อ 20 ปี" -> music.wav, sfx.wav (แล้วผสมด้วย mix.py)"""
import os; os.environ["DUR"] = str(852 / 30)
from synth import *
music = np.zeros(N, np.float32); sfx = np.zeros(N, np.float32); F = lambda f: f / 30
def ranat(m, d=0.5):  # ระนาด: ไม้เคาะ หางสั้น
    n = int(d * SR); t = np.arange(n) / SR; f = midi(m)
    return ((np.sin(2*np.pi*f*t)*np.exp(-t*9) + 0.35*np.sin(2*np.pi*f*3.9*t)*np.exp(-t*26) + 0.15*np.sin(2*np.pi*f*9.2*t)*np.exp(-t*60)) * np.minimum(1, t/0.002)).astype(np.float32)
def ching(d=0.6):
    n = int(d * SR); t = np.arange(n) / SR; return (sum(np.sin(2*np.pi*f*t) for f in (3150, 4730, 6210)) * np.exp(-t*9) * 0.12).astype(np.float32)
PENTA = [60, 62, 64, 67, 69, 72, 74, 76]
def happy(t0, t1, bpm, lead, g=1.0):
    b = 60 / bpm / 2; i = 0; t = t0
    while t < t1 - 0.05:
        place(music, ranat(lead[i % len(lead)]), t, 0.30 * g)
        if i % 2 == 0: place(music, pluck(midi([36, 43, 41, 43][(i // 4) % 4]), 0.4, 0.4), t, 0.34 * g)
        if i % 4 == 0: place(music, drum("kick"), t, 0.42 * g)
        if i % 4 == 2: place(music, ching(), t, 0.5 * g); place(music, drum("snare"), t, 0.10 * g)
        i += 1; t += b
A = [72, 69, 67, 69, 72, 74, 72, 69, 67, 64, 67, 69, 67, 64, 62, 64]
happy(0, F(294), 112, A)
# กลางคืน: เบสต่ำ + กลองเร่ง
def drone(t0, t1, f0, g):
    n = int((t1 - t0) * SR); t = np.arange(n) / SR; s = np.sin(2*np.pi*f0*t) + .5*np.sin(2*np.pi*f0*1.5*t) + .35*np.sin(2*np.pi*f0*2.02*t)
    place(music, lp_fast((s*np.minimum(1, t/.5)*np.minimum(1, (t1-t0-t)/.25).clip(0)).astype(np.float32), 700), t0, g)
drone(F(297), F(481), 49, 0.16); t = F(330); gap = 0.55
while t < F(479): place(music, drum("kick"), t, 0.6); place(music, ranat(48, .4), t, 0.22); place(music, ranat(51, .4), t + gap/2, 0.15); t += gap; gap = max(0.24, gap * 0.95)
drone(F(484), F(592), 55, 0.10); 
for i in range(34): place(music, ranat(84 - i, .3), F(490) + i * 0.088, 0.16)   # ไล่เสียงลงตามน้ำวน
happy(F(596), F(662), 100, [67, 69, 72, 69], 0.75)                            # เช้า แล้วเงียบก่อนเฉลย
happy(F(771), F(848), 126, [72, 74, 76, 79, 76, 74, 72, 74, 76, 79, 81, 79], 1.15)
def rainbed(d):
    n = int(d*SR); t = np.arange(n)/SR; return (hp_fast(lp_fast(noise(d), 7000), 900)*0.5*np.minimum(1, t/.5)*np.minimum(1, (d-t)/.4).clip(0)).astype(np.float32)
def thunder(d=2.2):
    n = int(d*SR); t = np.arange(n)/SR; return (lp_fast(noise(d), 220)*5*np.exp(-t*1.7)*(0.6+0.4*np.sin(2*np.pi*5*t)) + hp_fast(noise(d), 700)*np.exp(-t*20)).astype(np.float32)
def dogbark():
    n = int(.16*SR); t = np.arange(n)/SR; f = 520 - 1300*t; one = (np.sign(np.sin(2*np.pi*np.cumsum(f)/SR))*0.4+noise(.16)*.25)*np.sin(np.pi*t/.16)**.7; return np.concatenate([lp_fast(one.astype(np.float32), 2200), np.zeros(int(.09*SR)), lp_fast(one.astype(np.float32), 2200)]).astype(np.float32)
def gurgle(d):
    n = int(d*SR); t = np.arange(n)/SR; f = 180+70*np.sin(2*np.pi*(3+5*t/d)*t); return (np.sin(2*np.pi*np.cumsum(f)/SR)*(0.5+0.5*np.sin(2*np.pi*(6+9*t/d)*t))*np.sin(np.pi*np.minimum(1, t/d*1.02))).astype(np.float32)
for f in range(7, 60, 20): place(sfx, thunk(120, .2), F(f), 0.7)
place(sfx, whoosh(0.9), F(20), 0.8); place(sfx, thunk(200, .15), F(99), 0.6)
for f in range(122, 198, 24): place(sfx, thunk(115, .2), F(f), 0.45)
def haha(f0, n_=6):
    out = []
    for k in range(n_): n = int(.11*SR); t = np.arange(n)/SR; out += [(np.mod(np.cumsum((f0*(1.1-.04*k))*np.ones(n))/SR, 1) < .35).astype(np.float32)*np.sin(np.pi*t/.11), np.zeros(int(.05*SR), np.float32)]
    return lp_fast(np.concatenate(out).astype(np.float32), 1500)
place(sfx, haha(210), F(118), 0.35); place(sfx, haha(300), F(134), 0.28); place(sfx, haha(180, 5), F(166), 0.3)
place(sfx, dogbark(), F(225), 0.8); place(sfx, whoosh(.45), F(229), 0.8)
for f in range(250, 296, 13): place(sfx, thunk(120, .18), F(f), 0.6)
place(sfx, rainbed(F(560-297)), F(297), 0.8)
for f, g in [(322, .9), (352, .6), (398, 1.0), (446, .6)]: place(sfx, thunder(), F(f), g)
place(sfx, rumble(2.4), F(385), 1.3); place(sfx, splash(1.4), F(402), 1.0); place(sfx, water(F(480-400)), F(400), 0.5)
place(sfx, snap(), F(482), 0.5); place(sfx, gurgle(F(590-492)), F(492), 0.55); place(sfx, whoosh(1.5), F(530), 0.7); place(sfx, thunk(60, .6), F(589), 1.0)
for k in range(5): place(sfx, thunk(300, .07), F(598+k*5), 0.3)
place(sfx, ting(), F(637), 0.4); place(sfx, ting(), F(668), 0.3)
place(sfx, sting(), F(770), 0.5); place(sfx, ting(), F(772), 0.7); place(sfx, splash(.7), F(796), 0.6); place(sfx, splash(.8), F(823), 0.7); place(sfx, dogbark(), F(812), 0.5); place(sfx, haha(260), F(806), 0.25)
def wav(p, x):
    x = x / max(1e-6, np.abs(x).max()) * 0.9
    with wave.open(p, "wb") as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x*32767).astype(np.int16).tobytes())
wav("music.wav", music); wav("sfx.wav", sfx); print("stems ok", DUR)
