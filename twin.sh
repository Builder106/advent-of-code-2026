#!/usr/bin/env bash
# Render one narrated clip from a script with the digital twin.
# Writes a transparent WebM (the twin alone, no background) plus an SRT.
# twin.sh script.txt out/clip.webm
set -euo pipefail

here=$(cd "$(dirname "$0")" && pwd)
[[ -f $here/twin.env ]] && . "$here/twin.env"
: "${TWIN_AVATAR_ID:?set TWIN_AVATAR_ID in twin.env}"
: "${TWIN_VOICE_ID:?set TWIN_VOICE_ID in twin.env}"
engine=${TWIN_ENGINE:-heygen-avatar-6-turbo}
export TWIN_AVATAR_ID TWIN_VOICE_ID
export TWIN_ENGINE=$engine
export PATH="$HOME/.local/bin:$PATH"

if [[ $# -lt 2 ]]; then
  echo "usage: twin.sh SCRIPT.txt OUT.webm [--dry-run]" >&2
  exit 2
fi
script=$1 out=$2 dry=${3:-}
[[ -f $script ]] || { echo "not found: $script" >&2; exit 1; }
[[ $out == *.webm ]] || { echo "out must end in .webm (mp4 has no alpha)" >&2; exit 1; }

chars=$(wc -c < "$script" | tr -d ' ')
words=$(wc -w < "$script" | tr -d ' ')
(( chars <= 5000 )) || { echo "script is $chars characters, the cap is 5000" >&2; exit 1; }
# About 150 spoken words a minute, so this is the 40 second mark.
(( words <= 100 )) || echo "note: $words words, roughly $((words * 60 / 150)) seconds" >&2

body=$(python3 - "$script" "$out" <<'PY'
import json, os, sys
script = open(sys.argv[1]).read().strip()
out = sys.argv[2]
title = os.path.splitext(os.path.basename(out))[0]
print(json.dumps({
    "type": "avatar",
    "avatar_id": os.environ["TWIN_AVATAR_ID"],
    "voice_id": os.environ["TWIN_VOICE_ID"],
    "script": script,
    "title": title,
    "engine": {"type": os.environ.get("TWIN_ENGINE", "heygen-avatar-6-turbo"),
               "motion_expressiveness": "less"},
    "resolution": "1080p",
    "aspect_ratio": "1:1",
    "output_format": "webm",
    "caption": {"file_format": "srt"},
}))
PY
)

if [[ $dry == --dry-run ]]; then
  echo "$body"
  exit 0
fi

mkdir -p "$(dirname "$out")"
key=$(uuidgen)
created=$(heygen video create -d "$body" --idempotency-key "$key" --wait --timeout 30m)
id=$(printf '%s' "$created" | python3 -c 'import json,sys; print(json.load(sys.stdin)["data"]["id"])')
heygen video download "$id" --output-path "$out" >/dev/null

# The subtitle link is presigned and short lived, so take it now.
srt=${out%.webm}.srt
url=$(heygen video get "$id" | python3 -c 'import json,sys; print(json.load(sys.stdin)["data"].get("subtitle_url") or "")')
[[ -n $url ]] && curl -fsSL "$url" -o "$srt" || echo "no subtitle file for $id" >&2

echo "wrote $out"
