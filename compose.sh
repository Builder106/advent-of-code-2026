#!/usr/bin/env bash
# Lay a transparent twin clip over screen footage and burn its captions.
# compose.sh SCREEN TWIN.webm OUT.mp4 [START_SECONDS]
# The twin carries the voice, so the screen take can stay silent.
set -euo pipefail

if [[ $# -lt 3 ]]; then
  echo "usage: compose.sh SCREEN TWIN.webm OUT.mp4 [START_SECONDS]" >&2
  exit 2
fi
screen=$1 twin=$2 out=$3 start=${4:-0}
here=$(cd "$(dirname "$0")" && pwd)
fonts=$here/fonts

for f in "$screen" "$twin"; do
  [[ -f $f ]] || { echo "not found: $f" >&2; exit 1; }
done
[[ ! -e $out ]] || { echo "already exists: $out" >&2; exit 1; }

len=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$twin")

# Captions are burned from an ASS file we lay out ourselves. libass defaults to
# a 288 line canvas, and force_style cannot fix the box colour it picks.
srt=${twin%.webm}.srt
sub=""
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
if [[ -f $srt ]]; then
  python3 - "$srt" "$work/c.ass" <<'PY'
import re, sys
src, dst = sys.argv[1], sys.argv[2]
blocks = re.split(r"\n\s*\n", open(src, encoding="utf-8-sig").read().strip())
head = """[Script Info]
ScriptType: v4.00+
PlayResX: 1920
PlayResY: 1080
WrapStyle: 2
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Cap,Atkinson Hyperlegible Mono,34,&H001A1714,&H001A1714,&H10FFFFFF,&H10FFFFFF,-1,0,0,0,100,100,0,0,3,16,0,2,80,80,44,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
def stamp(t):
    h, m, rest = t.split(":")
    s, ms = rest.split(",")
    return f"{int(h)}:{int(m):02d}:{int(s):02d}.{int(ms)//10:02d}"
rows = []
for b in blocks:
    lines = [ln for ln in b.splitlines() if ln.strip()]
    if len(lines) < 3:
        continue
    a, _, z = lines[1].partition("-->")
    text = "\\N".join(ln.strip() for ln in lines[2:]).replace("{", "(").replace("}", ")")
    rows.append(f"Dialogue: 0,{stamp(a.strip())},{stamp(z.strip())},Cap,,0,0,0,,{text}")
open(dst, "w", encoding="utf-8").write(head + "\n".join(rows) + "\n")
PY
  sub=",ass=${work}/c.ass"
  [[ -d $fonts ]] && sub=",ass=${work}/c.ass:fontsdir=${fonts}"
fi

ffmpeg -hide_banner -loglevel error -ss "$start" -i "$screen" -c:v libvpx-vp9 -i "$twin" -filter_complex "
  [0:v]fps=30,scale=1920:1080:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:(oh-ih)/2,setsar=1,tpad=stop=-1:stop_mode=clone[bg];
  [1:v]fps=30,scale=460:460:flags=lanczos,format=yuva420p,setsar=1[twin];
  [bg][twin]overlay=W-w-48:H-h-48:format=auto:eof_action=pass,format=yuv420p${sub}[v];
  [1:a]loudnorm=I=-16:TP=-1.5:LRA=11,aresample=48000,apad[a]
" -map '[v]' -map '[a]' -t "$len" \
  -c:v libx264 -crf 20 -preset veryfast -c:a aac -b:a 160k -movflags +faststart "$out"

echo "wrote $out"
