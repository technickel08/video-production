#!/bin/sh
# Rebuild "How To Be French" (1664 Blanc spec ad) from scratch: sh build.sh
set -e
LIB=${LIB:-/home/ubuntu/lemo-opuscar}
export LIB
HERE=$(cd "$(dirname "$0")" && pwd)
[ -f "$LIB/core/render/video.mjs" ] || { echo "set LIB to the lemo-opuscar library folder"; exit 1; }
PY="$LIB/.venv/bin/python"
sh "$HERE/tools/fonts.sh"                                              # OFL fonts -> fonts/
cd "$LIB"
"$PY" core/audio/sampler.py --need "$HERE/music/score.py"              # sample libraries up front
"$PY" core/tts/tts.py "$HERE/lines.json" "$HERE/voices"                 # 1. narration (Kokoro bm_george)
"$PY" core/tts/asr_check.py "$HERE/lines.json" "$HERE/voices"           # 2. whisper check: every line OK
"$PY" "$HERE/music/score.py"                                            # 3. original cool-jazz score
node core/render/events.mjs "$HERE"                                     # 4. picture events -> events.json
"$PY" "$HERE/mix.py"                                                    # 5. foley + voice + ducking + silences
node "$HERE/tools/cues.mjs" > "$HERE/out/cues.json"
"$PY" core/render/srt.py "$HERE/out/cues.json" "$HERE/subtitles_en.srt" # 6. subtitles (burned in + .srt)
node core/render/video.mjs "$HERE" --fps 24 --workers 4 --out "$HERE/out/video.mp4"   # 7. frames
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/how-to-be-french.mp4" 24 4   # 8. -14 LUFS, light grain
node core/render/still.mjs "$HERE" 35.6 --q nosubs=1 --prefix poster_ --out "$HERE/out"
cp "$HERE/out/poster_35.6.jpg" "$HERE/poster.jpg"
