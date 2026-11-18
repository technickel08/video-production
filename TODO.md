# To do

Ideas agreed on 2026-11-17, to pick up later.

## Channel kits: reusable components per project

Goal: the same look and characters in every video of a channel, and faster, more reliable Produce runs.

What it saves: Claude's build time and usage (Produce, ~5–40 min per video). It does **not** shorten rendering: every new frame
still has to be drawn (~2 h 10 min for a 4-minute film on this 2-core machine). Only clips that are identical in every video
(intro, outro) can skip rendering.

Decisions needed first:
- [ ] Which project to start with (one channel first, then copy the approach).
- [ ] What the avatar looks like: human or mascot, art style. Approve a style frame before building.

Build:
- [ ] Create the channel kit as one of the library's own styles in `~/lemo-my-styles/<slug>/` (see `MY-STYLES.md` in the
      Lemo-Opuscar library), so library updates never touch it.
- [ ] `STYLE.md`: the channel's look and rules (palette, fonts, captions, pacing).
- [ ] `components/`: code-drawn parts, each with a preview image and short usage notes:
  - [ ] Avatar: fixed character, a set of poses and expressions, mouth movement synced to the voice.
  - [ ] Captions, lower third, end card / subscribe card.
- [ ] `clips/`: intro and outro rendered once and pasted into each film as finished clips (no re-render).
- [ ] Prompts (`prompts/produce.md`, `prompts/production.md`): use the kit's parts instead of rebuilding them.
- [ ] When Claude writes a new part worth keeping, propose it for the kit and let the owner approve it in the dashboard.
- [ ] Keep the avatar in code-drawn styles only: styles marked ✦ (image generator) can't keep a character consistent.

## Faster rendering

- [ ] Render on a GPU (e.g. AWS g4dn/g5/g6 with NVIDIA drivers; Settings → Graphics for rendering → Vulkan) or on a machine with
      more CPU cores (Settings → Render workers). Benchmark a short clip on the new machine first.
- [ ] For long videos, prefer lighter styles (2D renders much faster than 3D, e.g. the globe in video 11).

## Housekeeping

- [ ] Commit the scene-by-scene Render step (new Render stage, `server/render/scenes.mjs`, `server/src/render.ts`, prompt and
      dashboard changes); deployed 2026-11-17 but not committed yet.
- [ ] Check the first few films made with the new Render step: Claude must write `scenes.json` and a `build.sh` that skips
      rendering when `out/video.mp4` exists.
- [ ] Video 5's film hangs on screenshots under software rendering on this machine (probably made on the Mac); re-render or
      redo it if it's needed.
