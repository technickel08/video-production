#!/bin/sh
# Rebuild "Neu or Never!" (Tata Neu spec ad) from scratch: sh build.sh   (voices need a network connection: edge-tts)
set -e
LIB=${LIB:-/home/ubuntu/lemo-opuscar}
export LIB
HERE=$(cd "$(dirname "$0")" && pwd)
PY="$LIB/.venv/bin/python"
cd "$LIB"
"$PY" core/tts/tts_zh.py "$HERE/lines.json" "$HERE/voices"                       # 1. announcer (edge-tts en-IN-PrabhatNeural)
"$PY" core/tts/tts_zh.py "$HERE/shouts.json" "$HERE/voices_s"                    #    shouts
WHISPER_MODEL=small.en "$PY" core/tts/asr_check.py "$HERE/lines.json" "$HERE/voices"   # 2. speech check
node core/render/events.mjs "$HERE"                                             # 3. picture events -> events.json
"$PY" "$HERE/music/music.py"                                                    # 4. synthesized score + SFX + voices -> out/mix.wav
node "$HERE/tools/cues.mjs" > "$HERE/out/cues.json"
"$PY" core/render/srt.py "$HERE/out/cues.json" "$HERE/subtitles_en.srt"         # 5. subtitles (burned in + .srt)
node core/render/readcheck.mjs "$HERE" || true                                  #    reading-time check (round cards are 1 bar by design)
node core/render/video.mjs "$HERE" --fps 24 --workers 4 --out "$HERE/out/video.mp4"   # 6. frames
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/neu-or-never.mp4" 24 0   # 7. -14 LUFS, no grain (flat vector)
node core/render/still.mjs "$HERE" 47.3 --q nosubs=1 --prefix poster_ --out "$HERE/out"
cp "$HERE/out/poster_47.3.jpg" "$HERE/poster.jpg"
