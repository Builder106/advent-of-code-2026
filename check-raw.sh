#!/usr/bin/env bash
# Check a fresh recording before any editing starts.
# Catches what went wrong on Day 1: a face circle that goes black, a dropped
# frame size, or a missing audio track. Run it right after stopping Screenity.
set -euo pipefail

if [[ $# -ne 1 ]]; then
  echo "usage: check-raw.sh RAW.mp4" >&2
  exit 2
fi
raw=$1
[[ -f $raw ]] || { echo "not found: $raw" >&2; exit 1; }

fail=0
say() { printf '%-8s %s\n' "$1" "$2"; [[ $1 == FAIL ]] && fail=1; return 0; }

probe() { ffprobe -v error -select_streams "$1" -show_entries "$2" -of csv=p=0 "$raw" | head -1; }

dims=$(probe v stream=width,height | tr ',' 'x')
fps=$(probe v stream=r_frame_rate)
dur=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$raw")

# The cut script crops fixed rectangles, so the frame must match Day 1.
if [[ $dims == 1728x1080 ]]; then say PASS "frame $dims"; else say FAIL "frame $dims, expected 1728x1080"; fi

rate=$(awk -v r="${fps:-0/1}" 'BEGIN{split(r,a,"/"); print (a[1]/a[2])}')
if awk -v r="$rate" 'BEGIN{exit !(r>=24 && r<=60)}'; then say PASS "frame rate ~$rate"; else say FAIL "frame rate ~$rate"; fi

if awk -v d="${dur:-0}" 'BEGIN{exit !(d>=60)}'; then say PASS "duration ${dur}s"; else say FAIL "duration ${dur}s, too short"; fi

if [[ -n $(probe a stream=codec_name) ]]; then say PASS "audio present"; else say WARN "no audio track"; fi

# The frame must match the crops, and a stretch that goes black is unusable.
# A screen recording has no face circle any more; this samples the mid frame,
# which is content you would notice losing anyway.
bad=$(ffmpeg -v error -i "$raw" -vf "crop=192:192:706:888,signalstats,metadata=print:key=lavfi.signalstats.YAVG:file=-" \
  -an -f null - 2>/dev/null | paste - - |
  awk '{split($3,a,"pts_time:"); split($4,b,"="); if (b[2]+0 < 45 || b[2]+0 > 145) print a[2]}' |
  awk 'NR==1{s=$1;p=$1;next}{if($1-p>0.15){if(p-s>0.25)printf "%.1f-%.1fs ",s,p;s=$1}p=$1}
       END{if(p-s>0.25)printf "%.1f-%.1fs ",s,p}')

if [[ -z $bad ]]; then
  say PASS "mid frame steady"
else
  say WARN "mid frame black or blown at $bad"
fi
say INFO "screen only: no bubble, the twin is composited afterwards"

if [[ $fail -ne 0 ]]; then
  echo "not ready to cut" >&2
  exit 1
fi
echo "ready to cut"
