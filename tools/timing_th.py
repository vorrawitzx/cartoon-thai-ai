#!/usr/bin/env python3
"""จับเวลาบทไทยกับไฟล์เสียง โดยไม่ต้องมีระบบถอดเสียง
ใช้: python3 timing_th.py voice.mp3 script.txt   (script.txt = บทที่พูดจริง ขึ้นบรรทัดใหม่ทุกวลี)
ผล: work/phrases.json (วินาทีและเฟรมที่ 30fps ของแต่ละวลี)"""
import sys, re, json, subprocess, os, functools
sys.stdout.reconfigure(encoding="utf-8"); audio, script = sys.argv[1:3]
D = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", audio], capture_output=True, text=True).stdout)
lines = [re.sub(r"\[[^\]]*\]", "", l).strip() for l in open(script, encoding="utf-8")]; lines = [l for l in lines if l]
wt = [max(1, len(re.sub(r"[\s\u0e31\u0e34-\u0e3a\u0e47-\u0e4e.,!?…\"“”]", "", l))) for l in lines]
def pauses(db, d):
    e = subprocess.run(["ffmpeg", "-i", audio, "-af", f"silencedetect=n={db}dB:d={d}", "-f", "null", "-"], capture_output=True, text=True, errors="replace").stderr
    return list(zip([float(x) for x in re.findall(r"silence_start: ([\d.]+)", e)], [float(x) for x in re.findall(r"silence_end: ([\d.]+)", e)]))
P = [p for p in pauses(-30, 0.07) if 0.2 < p[0] and p[1] < D - 0.1]; end = D; tail = [p for p in pauses(-30, 0.07) if p[1] > D - 0.1]
if tail: end = tail[-1][0]
cuts = [(0.0, 0.0)] + P + [(end, end)]; rate = sum(wt) / end; n = len(lines); INF = 1e9
@functools.lru_cache(None)
def best(i, c):  # วลี i เริ่มหลังช่วงเงียบ c
    if i == n: return (0.0, ()) if c == len(cuts) - 1 else (INF, ())
    out = (INF, ())
    for k in range(c + 1, len(cuts)):
        dur = cuts[k][0] - cuts[c][1]; want = wt[i] / rate
        if dur < want * 0.35: continue
        if dur > want * 2.8 + 0.6: break
        gap = cuts[k][1] - cuts[k][0]; s = best(i + 1, k); cost = (dur - want) ** 2 / max(want, 0.3) - min(gap, 0.5) * 0.9 + s[0]
        if cost < out[0]: out = (cost, (k,) + s[1])
    return out
cost, ks = best(0, 0); out = []; c = 0
if not ks or cost >= INF / 2: print("ALIGN_FAILED: จำนวนวลีไม่ตรงกับจังหวะเว้น ลองแบ่งบรรทัดใหม่"); sys.exit(2)
for l, k in zip(lines, ks): s, e = cuts[c][1], cuts[k][0]; out.append({"text": l, "s": round(s, 2), "e": round(e, 2), "f0": round(s * 30), "f1": round(e * 30)}); c = k
os.makedirs("work", exist_ok=True); json.dump({"duration": D, "frames30": round(D * 30), "phrases": out}, open("work/phrases.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(f"{D:.2f} s = {round(D*30)} frames"); [print(f"{p['s']:6.2f}-{p['e']:6.2f}  f{p['f0']:4d}-{p['f1']:4d}  {p['text']}") for p in out]
