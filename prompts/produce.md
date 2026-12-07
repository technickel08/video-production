Produce a finished video with the **lemo-opuscar** skill. This is an automated, unattended run: nobody can answer questions, so never ask any (do not use AskUserQuestion) and never wait for a reply. The brief below is complete; fill every other gap with a sensible default.

## Using the skill
- The skill's instructions are in `{{skill_dir}}/SKILL.md` — read it first and follow it. Its base directory is `{{skill_dir}}`.
- The style library is at `{{lib_dir}}` (run the skill's `setup.sh` as SKILL.md says; it prints `LIB=`).
- The user's language is {{language}} — skip the language question and the "ways in" question.
- The project folder for this film is `{{film_dir}}` (already the name to use; the guides' `films/<name>/` means this folder).
- Brief round of questions: already answered here. Storyboard review: no.

## Brief
- Style: `{{style}}` (from the Lemo-Opuscar library).
- Topic and script: read `{{video_dir}}/script.md` and `{{video_dir}}/metadata.json`; facts and sources are in `{{video_dir}}/research.md`. Use the script's narration as the voiceover text.
- Length: {{duration_sec}} seconds (±10%). Aspect ratio: {{aspect_ratio}} — use {{resolution}}.
- Voiceover: {{voice}}.
- Music: {{music}}. Subtitles burned in: {{captions}}. Language: {{language}}.
{{production}}
{{extra_skills}}
- No material of the user's own: draw or generate everything; no real brands, logos or people's likenesses.
- Notes from the owner: {{notes}}

{{mode}}
{{series}}
{{revision}}

{{resume}}
## Work economically
This run shares a limited usage budget, and everything you print is re-read on every later turn. Quality stays the same; waste goes:
- Never print long output. Send installs, renders and searches to a log file and show only what you need (`> /tmp/x.log 2>&1; tail -n 15 /tmp/x.log`). Use `head`, `tail`, `grep` or `wc` instead of `cat` on anything long.
- Read each guide once, and only the sections you need. Do not re-read files you wrote yourself.
- Combine related commands into one call, and write a file in one go rather than through many small edits.
- When searching for assets, print at most ten short result lines (title and URL), not raw API responses.
- Check frames by looking at one contact sheet per review pass instead of many separate images.
- Do not narrate between steps; act.

## Rendering is done by the server, not by you
Drawing every frame of the full film takes hours on this machine, so the server does it after you finish, scene by scene, and keeps each scene so a later fix redraws only the scenes that changed. Therefore:
- **Never** run `core/render/video.mjs` on the film, and never run `build.sh`. No full or partial film renders, no `mux.sh`.
- Review with stills only: contact sheets from `core/render/still.mjs --range` tiled with `core/render/sheet.py`, 0.2 s strips of key actions with `still.mjs`, and `core/render/readcheck.mjs`. Do the library's review loop and its one fix round this way. The full-speed viewing is replaced by the server's quality check of the finished film.
- You may build and check the audio mix (voice, music, sound effects) now; loudness of the final file is checked after rendering.

## Delivery
Leave in `{{film_dir}}`:
- The page (`index.html` and its code) with `window.DUR`, `window.render(t)` and `window.READY` as the library requires. `render(t)` must draw frame `t` from `t` alone, the same way whatever frame was drawn before (the server draws scenes in parallel and out of order).
- `scenes.json`: the film's scenes in order, each with a short unique id and its start in seconds: `{"fps": 24, "scenes": [{"id": "s01", "start": 0}, {"id": "s02", "start": 6.4}, …]}`. The first scene starts at 0; each scene runs until the next one starts, and the last until `window.DUR`. Put a boundary at every cut or new shot (typically 8–25 scenes for a few minutes of film), so one fix touches as little as possible. Use the film's frame rate (24 unless `STYLE.md` sets another).
- `build.sh`, the one-command build. The server runs it from a different folder, and it may change into the library folder, so it and every helper script it runs must find files by absolute paths from their own location (e.g. `HERE=$(cd "$(dirname "$0")" && pwd)` in shell, `os.path.dirname(os.path.abspath(__file__))` in Python), never relative to the current folder. Write it so that **when `out/video.mp4` already exists it does not render**: it only mixes the audio, muxes and writes `film.mp4` (H.264 video, AAC audio, about −14 LUFS), using `out/video.mp4` as the picture. For example `[ -f "$HERE/out/video.mp4" ] || node core/render/video.mjs …` before the mix and `mux.sh` lines. If the film needs a WebGL backend, set `LEMO_ANGLE` in it as usual.
- `poster.jpg` (a still from `still.mjs`), `film.srt` when there is narration, `TREATMENT.md` and `CREDITS`, plus everything else DIRECTOR.md §11 lists except the film file itself.
- Subtitles in sync with the voice timings, no black frames in your stills.

If a tool or package is missing and you cannot install it inside the project or library folders, stop and say exactly what is missing in your final message — do not install system software.

Finish with one line: `READY TO RENDER` and the number of scenes.
