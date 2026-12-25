#!/usr/bin/env python3
"""สร้างเพลงประกอบ + เสียงเอฟเฟกต์ + เสียงบรรยากาศ (สังเคราะห์เอง) จาก cues.json
ใช้: python3 sound.py cues.json  -> music.wav sfx.wav     ดูชื่อทั้งหมด: python3 sound.py --list
cues.json: {"duration":60, "music":[{"from":0,"to":20,"mood":"comedy"}],
            "amb":[{"from":0,"to":20,"name":"market"}], "sfx":[{"t":3.2,"name":"boing","gain":1}]}
ช่วงที่ไม่มี music = เงียบ (เว้นก่อนประโยคพีคได้)"""
import sys, os, json, wave
CUES = json.load(open(sys.argv[1], encoding='utf-8')) if len(sys.argv) > 1 and sys.argv[1] != '--list' else {"duration": 1}
os.environ["DUR"] = str(CUES["duration"])
from synth import *

def tt(d): return np.arange(int(d * SR)) / SR
def tone(f, d, r=None, a=0.005):  # f = ตัวเลข หรือ array ความถี่
    t = tt(d); ph = 2 * np.pi * np.cumsum(np.ones_like(t) * f) / SR
    return (np.sin(ph) * np.minimum(1, t / a) * np.minimum(1, (d - t) / 0.02) * np.exp(-t / (r or d))).astype(np.float32)
def seq(*parts): return np.concatenate(parts).astype(np.float32)
def gap(d): return np.zeros(int(d * SR), np.float32)
def sweep(a, b, d): return tone(a * (b / a) ** (tt(d) / d), d, r=d)
def burst(d, lo, hi, r): t = tt(d); return (hp_fast(lp_fast(noise(d), hi), lo) * np.exp(-t / r)).astype(np.float32)

SFX = {
 # ตลก
 'boing': lambda: tone(180 + 140 * np.abs(np.sin(2*np.pi*7*tt(.6))) * np.exp(-tt(.6)*4), .6, .25),
 'pop': lambda: sweep(300, 1400, .07), 'slide_up': lambda: sweep(300, 1600, .6), 'slide_down': lambda: sweep(1600, 250, .7),
 'fail': lambda: seq(*(brass([midi(m)], d) for m, d in [(58, .35), (57, .35), (56, .35), (55, .9)])),
 'tada': lambda: seq(brass([midi(60), midi(64), midi(67)], .18), gap(.04), brass([midi(65), midi(69), midi(72)], .9)),
 'squeak': lambda: sweep(1800, 2600, .15),
 # กระแทก / ตกใจ
 'thud': lambda: thunk(60, .6), 'knock': lambda: seq(thunk(220, .15), gap(.08), thunk(220, .15), gap(.08), thunk(220, .15)),
 'crash': crash, 'snap': snap, 'sting': sting, 'rumble': lambda: rumble(2.5),
 'boom': lambda: (tone(55, 1.6, .5) + burst(1.6, 20, 600, .3)).astype(np.float32),
 'slap': lambda: burst(.2, 700, 7000, .03), 'punch': lambda: (thunk(100, .3) + burst(.3, 300, 3000, .03)).astype(np.float32),
 'heartbeat': lambda: seq(thunk(55, .3), thunk(48, .3), gap(.35)),
 # เคลื่อนไหว / ของใช้
 'whoosh': whoosh, 'step': lambda: thunk(130, .12), 'steps': lambda: seq(*[seq(thunk(130, .12), gap(.3)) for _ in range(5)]),
 'door': lambda: seq(creak(.8), thunk(90, .3)), 'creak': creak, 'scrape': scrape,
 'typing': lambda: seq(*[seq(burst(.03, 1500, 8000, .008), gap(rng.uniform(.04, .12))) for _ in range(14)]),
 'camera': lambda: seq(burst(.05, 2000, 9000, .01), gap(.06), burst(.08, 1000, 7000, .02)),
 'coin': lambda: seq(tone(988, .08), tone(1319, .45, .15)), 'cash': lambda: seq(burst(.15, 1000, 8000, .05), ting()),
 'bell': ting, 'notify': lambda: seq(tone(880, .12), tone(1175, .35, .12)),
 'phone': lambda: seq(*[seq(tone(950, .05), tone(1250, .05)) for _ in range(10)]),
 'alarm': lambda: seq(*[seq(tone(1500, .1), gap(.07)) for _ in range(6)]),
 'clock': lambda: seq(*[seq(burst(.03, 2500, 9000, .006), gap(.47)) for _ in range(6)]),
 'horn': lambda: brass([midi(65), midi(69)], .7), 'engine': lambda: (lp_fast((np.mod(np.cumsum(45 + 30*tt(1.8))/SR, 1) < .4).astype(np.float32), 600) * np.sin(np.pi*tt(1.8)/1.8)).astype(np.float32),
 # ธรรมชาติ / สัตว์ / คน
 'splash': splash, 'drop': lambda: sweep(600, 1800, .09),
 'thunder': lambda: (lp_fast(noise(2.2), 220) * 5 * np.exp(-tt(2.2) * 1.7)).astype(np.float32),
 'dog': lambda: seq(sweep(520, 300, .15), gap(.1), sweep(540, 300, .15)),
 'cat': lambda: tone(600 + 350*np.sin(np.pi*tt(.7)/.7), .7, .7, .08),
 'bird': lambda: seq(*[seq(sweep(2500, 3800, .08), gap(.05)) for _ in range(3)]),
 'rooster': lambda: seq(sweep(600, 900, .15), gap(.05), sweep(700, 1000, .15), sweep(1100, 650, .7)),
 'snore': snore, 'cuckoo': cuckoo,
 'applause': lambda: (sum(np.roll(seq(*[seq(burst(.02, 800, 6000, .006), gap(.11)) for _ in range(20)]), int(k*997)) for k in range(12)) * .2).astype(np.float32),
 # แฟนตาซี / ไซไฟ
 'sparkle': lambda: seq(*[tone(midi(m), .09, .06) for m in (84, 88, 91, 96, 100)]),
 'magic': lambda: seq(sweep(400, 2400, .5), ting()), 'laser': lambda: sweep(2200, 200, .25),
 'teleport': lambda: (sweep(150, 2500, .9) * np.sin(2*np.pi*25*tt(.9))).astype(np.float32),
 'robot': lambda: seq(*[tone(rng.uniform(300, 1500), .07) for _ in range(8)]),
 'glitch': lambda: seq(*[burst(.04, rng.uniform(100, 2000), 8000, .05) if i % 2 else tone(rng.uniform(100, 3000), .04) for i in range(10)]),
}

def bed(d): t = tt(d); return (np.minimum(1, t / .4) * np.minimum(1, (d - t) / .4).clip(0)).astype(np.float32)
def sprinkle(d, name, every):
    out = np.zeros(int(d * SR), np.float32); t = .3
    while t < d - .8:
        s = SFX[name](); i = int(t * SR); j = min(len(out), i + len(s)); out[i:j] += s[:j - i] * .25; t += every * rng.uniform(.6, 1.5)
    return out
def band(d, lo, hi, g): return (hp_fast(lp_fast(noise(d), hi), lo) * g).astype(np.float32)
AMB = {
 'rain': lambda d: band(d, 900, 7000, .5), 'wind': lambda d: band(d, 80, 500, 1.2) * (.6 + .4*np.sin(2*np.pi*.2*tt(d))),
 'sea': lambda d: band(d, 80, 2500, 1.0) * (.15 + .85*np.sin(2*np.pi*.12*tt(d))**2), 'river': water, 'leaves': leaves,
 'forest': lambda d: leaves(d) * .5 + sprinkle(d, 'bird', 2), 'night': lambda d: (np.sin(2*np.pi*4200*tt(d)) * (np.sin(2*np.pi*14*tt(d)) > .3) * (np.sin(2*np.pi*.9*tt(d)) > 0) * .06).astype(np.float32),
 'city': lambda d: band(d, 60, 900, .7) + sprinkle(d, 'horn', 7) * .4, 'market': lambda d: band(d, 250, 1800, .5) * (.7 + .3*np.sin(2*np.pi*3.3*tt(d))) + sprinkle(d, 'coin', 3) * .5,
 'office': lambda d: band(d, 60, 400, .4) + sprinkle(d, 'typing', 2.5) * .6, 'space': lambda d: (tone(55, d, 99) * .3 + tone(82.7, d, 99) * .2 + sprinkle(d, 'robot', 6) * .3),
 'farm': lambda d: sprinkle(d, 'rooster', 8) + sprinkle(d, 'bird', 3),
}

# mood: bpm, สเกล, โน้ตเบส, เครื่องนำ, ความถี่โน้ต, กลอง, แพด
MAJ, MIN, PEN, DARK, DOR = [0,2,4,5,7,9,11], [0,2,3,5,7,8,10], [0,2,4,7,9], [0,1,3,6,7,8], [0,2,3,5,7,9,10]
MOODS = {
 'happy': (116, PEN, 48, 'pluck', .85, 'pop', 0), 'comedy': (104, MAJ, 45, 'wood', .6, 'tick', 0),
 'thai': (112, PEN, 48, 'wood', .95, 'ching', 0), 'warm': (80, MAJ, 48, 'pluck', .7, None, .5),
 'sad': (64, MIN, 45, 'bell', .5, None, .7), 'romantic': (76, MAJ, 53, 'bell', .6, None, .6),
 'suspense': (92, MIN, 38, 'pluck', .35, 'pulse', .6), 'horror': (56, DARK, 36, 'bell', .25, 'pulse', .9),
 'mystery': (84, DOR, 43, 'wood', .4, 'tick', .5), 'action': (140, MIN, 40, 'brass', .6, 'rock', 0),
 'adventure': (112, MAJ, 43, 'brass', .6, 'rock', .3), 'epic': (88, MIN, 38, 'brass', .5, 'pulse', .8),
 'scifi': (100, DOR, 41, 'synth', .8, 'tick', .6), 'lofi': (76, DOR, 46, 'pluck', .5, 'pop', .4),
 'kids': (108, MAJ, 55, 'bell', .8, 'tick', 0), 'lullaby': (60, PEN, 55, 'bell', .6, None, .4),
}
def lead(kind, f, d):
    if kind == 'pluck': return pluck(f, d, .5)
    if kind == 'wood': return (tone(f, d, .09, .002) + .3 * tone(f * 3.9, d, .03, .002)).astype(np.float32)
    if kind == 'bell': return (tone(f * 2, d * 2, d * .7) + .25 * tone(f * 5.4, d * 2, d * .2)).astype(np.float32)
    if kind == 'brass': return brass([f], d)
    return lp_fast((np.sign(tone(f, d, d)) * np.exp(-tt(d) * 6)).astype(np.float32), 2500) * .5
def music_block(mood, d, seed):
    bpm, scale, root, ld, dens, kit, pad = MOODS[mood]; r = np.random.default_rng(seed)
    out = np.zeros(int(d * SR), np.float32); step = 30 / bpm
    def put(s, t, g):
        i = int(t * SR); j = min(len(out), i + len(s))
        if j > i: out[i:j] += s[:j - i] * g
    note = lambda deg: midi(root + 12 * (deg // len(scale)) + scale[deg % len(scale)])
    chords = [0] + list(r.choice([2, 3, 4, 5 % len(scale)], 3))
    motif = [int(x) for x in r.integers(0, 8, 8)]
    for i in range(int(d / step)):
        t = i * step; ch = int(chords[(i // 8) % 4])
        if i % 8 == 0 and pad:
            for k in (0, 2, 4): put(tone(note(ch + k + len(scale)), step * 8, 99, .5), t, .09 * pad)
        if i % 4 == 0: put(pluck(note(ch) / 2, step * 3, .4), t, .4)
        if r.random() < dens: put(lead(ld, note(motif[(i + i // 32) % 8] + ch + len(scale)), step * 1.6), t, .25)
        if kit == 'rock': put(drum('kick' if i % 2 == 0 else 'snare'), t, .4 if i % 2 == 0 else .15)
        elif kit == 'pop' and i % 2 == 0: put(drum('kick' if i % 4 == 0 else 'snare'), t, .35 if i % 4 == 0 else .12)
        elif kit == 'pulse' and i % 8 in (0, 1): put(thunk(52, .3), t, .5)
        elif kit == 'tick' and i % 2 == 1: put(burst(.04, 3000, 9000, .008), t, .15)
        elif kit == 'ching' and i % 4 == 2: put(ting(), t, .12)
    return out * bed(d)

def save(p, x):
    x = x * (0.9 / max(1e-6, np.abs(x).max()))
    with wave.open(p, "wb") as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x * 32767).astype(np.int16).tobytes())

if __name__ == '__main__':
    if '--list' in sys.argv:
        print('mood:', *MOODS); print('amb:', *AMB); print('sfx:', *SFX); sys.exit()
    music = np.zeros(N, np.float32); sfx = np.zeros(N, np.float32)
    for k, c in enumerate(CUES.get('music', [])): place(music, music_block(c['mood'], c['to'] - c['from'], c.get('seed', k + int(CUES['duration']))), c['from'])
    for c in CUES.get('amb', []):
        d = c['to'] - c['from']; a = AMB[c['name']](d); a = a / max(1e-6, np.abs(a).max())
        place(sfx, a * bed(d), c['from'], .18 * c.get('gain', 1))
    for c in CUES.get('sfx', []):
        s = SFX[c['name']](); place(sfx, s / max(1e-6, np.abs(s).max()), c['t'], .8 * c.get('gain', 1))
    save('music.wav', music); save('sfx.wav', sfx); print('OK music.wav sfx.wav', CUES['duration'], 's')
