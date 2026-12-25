#!/usr/bin/env python3
"""ผสมเสียง: ดนตรี -6 dB (50%) จากเสียงพากย์, SFX ไม่เกิน 50% และพีคไม่เกิน 0.7 ของพีคเสียงพากย์
ใช้: python mix.py voice.mp3 music.wav sfx.wav [ความยาววินาที]  -> mix_raw.wav"""
import sys, subprocess, wave, numpy as np
SR = 48000
def load(p): return np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", p, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True).stdout, np.float32).copy()
def rms(x):  # วัดเฉพาะช่วงที่มีเสียง
    n = SR // 20; k = len(x) // n; r = np.sqrt((x[:k*n].reshape(k, n) ** 2).mean(1)); g = r[r > max(r.max() * 0.1, 1e-5)]; return float(np.sqrt((g ** 2).mean())) if len(g) else 1.0
v, m, s = [load(p) for p in sys.argv[1:4]]; N = int(float(sys.argv[4]) * SR) if len(sys.argv) > 4 else max(map(len, (v, m, s)))
fit = lambda x: np.pad(x[:N], (0, max(0, N - len(x)))); v, m, s = fit(v), fit(m), fit(s); rv = rms(v)
m *= 0.5 * rv / rms(m); s *= 0.5 * rv / rms(s); cap = 0.7 * np.abs(v).max(); s = np.clip(s, -cap, cap)
db = lambda x: 20 * np.log10(rms(x) / rv); print(f"music {db(m):.1f} dB, sfx {db(s):.1f} dB vs voice")
x = v + m + s; x *= 0.89 / max(0.89, np.abs(x).max())
with wave.open("mix_raw.wav", "wb") as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x * 32767).astype(np.int16).tobytes())
