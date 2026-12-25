import os; os.environ["DUR"] = str(2105 / 30)
from synth import *
music = np.zeros(N, np.float32); sfx = np.zeros(N, np.float32); F = lambda f: f / 30
def ranat(m, d=0.5):
    n = int(d*SR); t = np.arange(n)/SR; f = midi(m)
    return ((np.sin(2*np.pi*f*t)*np.exp(-t*9) + .35*np.sin(2*np.pi*f*3.9*t)*np.exp(-t*26))*np.minimum(1, t/.002)).astype(np.float32)
def song(f0, f1, bpm, lead, g=1.0):
    b = 30/bpm; t = F(f0); i = 0
    while t < F(f1) - .05:
        place(music, ranat(lead[i % len(lead)]), t, .30*g)
        if i % 2 == 0: place(music, pluck(midi([36,43,41,43][(i//4)%4]), .4, .4), t, .32*g)
        if i % 4 == 0: place(music, drum("kick"), t, .35*g)
        i += 1; t += b
A = [72,69,67,69,72,74,72,69,67,64,67,69,67,64,62,64]
song(0, 634, 104, A); song(634, 900, 116, [67,70,72,70,67,65,67,70], .9)
song(904, 1138, 76, [64,62,60,57,60,62], .8); song(1140, 1330, 120, [72,74,76,79,76,74], 1.0)
song(1335, 1470, 132, [60,63,66,63], .8); song(1494, 1650, 126, [72,74,76,79,81,79,76,74], 1.1)
song(1653, 1822, 90, [67,69,72,69], .7)            # เงียบก่อนเฉลย
song(1958, 2100, 128, [72,76,79,76,81,79,76,74], 1.1)
def haha(f0, k_=6):
    out = []
    for k in range(k_):
        n = int(.11*SR); t = np.arange(n)/SR; out += [(np.mod(np.cumsum((f0*(1.1-.04*k))*np.ones(n))/SR, 1) < .35).astype(np.float32)*np.sin(np.pi*t/.11), np.zeros(int(.05*SR), np.float32)]
    return lp_fast(np.concatenate(out).astype(np.float32), 1500)
for f, g in [(175,.8),(265,.6),(492,.5),(904,.5),(981,.5),(1140,.5),(1494,.8),(2030,.4)]: place(sfx, whoosh(.6), F(f), g)
for k in range(8): place(sfx, thunk(260+k*25, .08), F(182+k*9), .35)
for f in (552, 1442, 1728): place(sfx, ting(), F(f), .4)
for k, f in enumerate((1345, 1375)): place(sfx, thunk(70, .5), F(f+6), .9)
for k in range(10): place(sfx, ting(), F(1578+k*6), .22)
place(sfx, sting(), F(1888), .55); place(sfx, ting(), F(1920), .5)
place(sfx, haha(260), F(760), .3); place(sfx, haha(230), F(2068), .25)
def wav(p, x):
    x = x/max(1e-6, np.abs(x).max())*.9
    with wave.open(p, "wb") as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x*32767).astype(np.int16).tobytes())
wav("music.wav", music); wav("sfx.wav", sfx); print("ok", DUR)
