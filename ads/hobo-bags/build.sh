#!/bin/sh
# Rebuild "Operating Instructions" (Scrunch Hobo ad, 1080x1920, 60 s) from scratch: sh build.sh
set -e
LIB=${LIB:-/home/ubuntu/lemo-opuscar}
export LIB
HERE=$(cd "$(dirname "$0")" && pwd)
[ -f "$LIB/core/render/video.mjs" ] || { echo "set LIB to the lemo-opuscar library folder"; exit 1; }
PY="$LIB/.venv/bin/python"
sh "$HERE/tools/fonts.sh"                                              # OFL fonts -> fonts/
cd "$LIB"
"$PY" core/audio/sampler.py --need "$HERE/music/score.py"              # sample libraries up front
"$PY" core/tts/tts.py "$HERE/lines.json" "$HERE/voices"                 # 1. narration (Kokoro bf_emma)
"$PY" core/tts/asr_check.py "$HERE/lines.json" "$HERE/voices"           # 2. whisper check: every line OK
"$PY" "$HERE/music/score.py"                                            # 3. original cool-jazz score
node core/render/events.mjs "$HERE" --size 1080x1920                    # 4. picture events -> events.json
"$PY" "$HERE/mix.py"                                                    # 5. foley + voice + ducking + silences
mkdir -p "$HERE/out"; node "$HERE/tools/cues.mjs" > "$HERE/out/cues.json"
"$PY" core/render/srt.py "$HERE/out/cues.json" "$HERE/subtitles_en.srt" # 6. subtitles (burned in + .srt)
[ -f "$HERE/out/video.mp4" ] && [ -z "$FORCE" ] || node core/render/video.mjs "$HERE" --size 1080x1920 --fps 24 --workers 2 --out "$HERE/out/video.mp4"   # 7. frames
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/scrunch-hobo-ad.mp4" 24 4   # 8. -14 LUFS, light grain
node core/render/still.mjs "$HERE" 54.0 --size 1080x1920 --q nosubs=1 --prefix poster_ --out "$HERE/out"
cp "$HERE/out/poster_54.0.jpg" "$HERE/poster.jpg"
