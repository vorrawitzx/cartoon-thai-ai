#!/usr/bin/env bash
# รวมเฟรม+เสียง -> out/<ชื่อ>.mp4   ใช้: bash finish.sh <ชื่อไฟล์> [fps: ไม่ใส่ = ตรวจเอง]
set -e; T="${1:-cartoon}";
# หา fps จากระยะห่างเลขเฟรม (เรนเดอร์ทุกเฟรม = 30, เว้นเฟรม = 15) กันคลิปเร็ว/ช้าผิด
AUTO=$(ls frames/f*.jpg | sort | head -2 | sed 's/.*f0*\([0-9]\)/\1/; s/\.jpg//' | paste -sd" " | awk '{d=$2-$1; print (d>0)?30/d:30}'); FPS="${2:-$AUTO}"; F="out/$T.mp4"; i=0; rm -rf _seq; mkdir _seq
for f in $(ls frames/f*.jpg | sort); do ln "$f" "_seq/$(printf %05d $i).jpg" 2>/dev/null || cp "$f" "_seq/$(printf %05d $i).jpg"; i=$((i+1)); done
ffmpeg -v error -y -framerate "$FPS" -i _seq/%05d.jpg -i mix_raw.wav -vf "scale=1080:1920:flags=lanczos,unsharp=5:5:0.5" -af "loudnorm=I=-14:TP=-1.5:LRA=9" -r 30 -c:v libx264 -preset medium -crf 18 -pix_fmt yuv420p -c:a aac -b:a 192k -ar 48000 -shortest -movflags +faststart "$F"
rm -rf _seq; ffprobe -v error -show_entries format=duration:stream=width,height -of compact "$F"; echo "DONE $F"
