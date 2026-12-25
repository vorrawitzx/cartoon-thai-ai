#!/usr/bin/env bash
# สร้างโปรเจกต์ใหม่:  bash <สกิล>/tools/setup.sh ~/cartoon     (ไม่ต้องต่อเน็ต ยกเว้นเครื่องไม่มี playwright)
set -e; K="$(cd "$(dirname "$0")/.." && pwd)"; P="${1:?project dir}"; mkdir -p "$P/web" "$P/work" "$P/out"
cp -r "$K"/engine/* "$P/web/"; python3 -c "import pythainlp" 2>/dev/null || pip install -q --break-system-packages pythainlp >/dev/null 2>&1 || true
cp "$K"/tools/*.mjs "$K"/tools/*.py "$K"/tools/finish.sh "$P/"; cp "$K"/example/audio.py "$P/audio.py"; cp "$K"/example/script.txt "$P/script_example.txt"
python3 -c "import numpy, PIL" 2>/dev/null || pip install -q numpy pillow --break-system-packages || true
command -v ffmpeg >/dev/null || echo "WARN: ไม่มี ffmpeg"; echo "node $(node -v)  ready: $P"
