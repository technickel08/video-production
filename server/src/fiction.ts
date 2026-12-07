// Fiction projects: how much story fits in a video, and the rules each step follows so a short film stays
// followable — one question, few places, bridged scene changes, uncluttered frames — instead of an explainer's pace.
import type { Project } from './db.ts';

/** How much story a video of this length can carry. Tuned so a 60-second part is one clear scene sequence. */
export function storyBudget(durationSec: number) {
  const d = Math.max(15, durationSec);
  return {
    scenes: [Math.max(3, Math.round(d / 15)), Math.max(4, Math.round(d / 10))] as [number, number],
    locations: Math.max(1, Math.min(4, Math.round(d / 40))),
    characters: d <= 90 ? 2 : 3,
    clues: Math.max(1, Math.round(d / 40)),
    words: Math.round(d * 2.0 * 0.85),   // ~2 words/s, with ~15% of the film left to silence and sound
  };
}

const COMMON = `\`research.md\` is the story bible (characters, setting, the truth behind the story, plot beats, clues). It replaces facts and sources: stay true to it — same names, looks, events, clues and solution — and invent freely only within it (dialogue, small details, atmosphere). Where any instruction here mentions facts or sources, read it as the story bible.
- No real crimes, victims or living people, and no real brands; it must never look like a true story.`;

/** What a viewer of a 9:16 short can take in: one subject, room around it, nothing under the platform's buttons. */
const framesRules = (aspect: string) => `- **One focal subject per shot.** At most three distinct elements in a frame (for example: a character, one prop, the setting). Leave real empty space — at least a third of the frame calm.
- **Text on screen is the captions only.** Add another text element only when the story itself needs it to be read (one phone message, one sign), big and alone in the frame. No title cards except the end card of a series part, no labels, no HUD.
- **No decorative overlays** (speed lines, scanlines, light leaks, glitches, particles) unless the style's own rules call for them, and then sparingly.
${aspect === '9:16' || aspect === '4:5' ? `- **Platform safe zones (vertical video):** keep faces, key props and text out of the top 12%, the bottom 20% and the right 15% of the frame, where YouTube Shorts and Reels draw their buttons and captions.\n` : ''}- **Hold shots.** A shot lasts long enough to be read (about 2 s or more); no rapid inserts or several cuts inside one beat unless the script marks a deliberate burst.`;

/** The fiction brief for a step, added to that step's prompt. Where it conflicts with the step's generic task, it wins. */
export function fictionRules(stage: string, p: Project): string {
  const b = storyBudget(p.duration_sec);
  const head = `## This channel tells original fiction — these rules override the generic ones above and below\n${COMMON}\n`;
  if (stage === 'script') return `${head}
### Scope: what fits in ${p.duration_sec} seconds
- **One dramatic question** the viewer holds the whole time, and **one** turn or reveal. Not a chain of twists.
- At most **${b.locations} location${b.locations > 1 ? 's' : ''}**, **${b.characters} characters on screen**, **${b.clues} clue${b.clues > 1 ? 's' : ''}** shown. Use only the parts of the story bible this video needs; the rest stays off screen.
- **${b.scenes[0]}–${b.scenes[1]} scenes** (a scene is one place and moment; it may contain a few shots). No scene shorter than about 6 seconds.
- **About ${b.words} narration words** (~2 words per second), leaving room for silence, sound and looks. This replaces the 2.5 words per second rule.

### How to write it
1. First write the video as a short piece of prose in \`script.md\` under "## Story" (120–250 words): what we see and feel, in order. Read it back: if it feels crowded, cut a location, a character or a clue — never speed it up.
2. Then adapt it into the beat table, with these columns: **Time · Scene (place, moment) · Narration · What we see · Transition in**. "Transition in" says how we get into this beat from the last one; every change of place or time needs a bridge — a line ("Two hours later, the motel…"), a sound carried over, a match cut, a door, a look — never a hard jump the viewer has to guess.
3. **Show, don't tell.** Narration adds what pictures can't (thought, irony, stakes); it never describes what is on screen. Characters can speak; keep lines short.
4. **The hook** is a moment of tension in the first 2 seconds — an image plus a line — not a "surprising fact". It must belong to the story, not be a flash-forward the video never explains.
5. **Visual notes stay simple**: per beat, one focal subject and the camera's one move. The designers will follow them exactly, so don't list more than the frame can hold.
6. The description has no sources line; end it with "A work of fiction." Set \`tags.timeliness\` to "evergreen" and \`tags.topic_type\` to the story's genre.

### Choosing the style
Choose the style for the story, not for the subject's props: the mood (dread, melancholy, menace, warmth), the light (night, neon, daylight), and whether the style is good at characters and faces. Avoid styles built for explainers, data, products or news unless the story is told through that device. Say in one line how the style serves the mood.
`;
  if (stage === 'production') return `${head}
### Design for a short film, not a catalogue
- **The script's scenes are the scene list**, one-to-one, in order, with the script's transitions. Don't add inserts, extra shots or cutaways the script doesn't have.
- Keep \`production.md\` short and decisive (under ~1,500 words): the look in a few lines, only the cast and sets that appear, and for each scene one focal subject, one camera move, the transition in.
- Design every frame to the rules below; if a scene in the script can't be shown simply, simplify the shot, never pack it.
${framesRules(p.aspect_ratio)}
`;
  if (stage === 'produce') return `${head}
### Make it read as one continuous story
- Follow the script's scene list and its **Transition in** column: cut, dissolve, match or carry sound across exactly as written, so place and time changes are bridged.
- Follow the chosen style's \`STYLE.md\`; don't borrow effects from other styles.
${framesRules(p.aspect_ratio)}
`;
  return '';
}

/** Extra checks for the final review of a fiction video. */
export function fictionReview(): string {
  return `
## This is a fiction short — also judge it as a story
\`grid.jpg\` holds more frames than usual for this. Read \`script.md\` (its "## Story" section is the intended story) and the subtitles.
- **Followable:** from the frames and subtitles alone, could a new viewer say where we are, who this is and what just changed? Fail it when a scene change comes with no bridge and the viewer would be lost (for example a phone, then suddenly a motel, with nothing linking them), and say which transition to add.
- **Uncluttered:** fail frames that are crowded — more than one focal subject, several text elements, decorative overlays — and say what to remove.
- **Style:** the film must look like the style named in \`metadata.json\`; fail it if it has drifted into another look.
`;
}

/** Inputs for the story-editor prompt. */
export function storyEditVars(p: Project) {
  const b = storyBudget(p.duration_sec);
  return { scene_range: `${b.scenes[0]}–${b.scenes[1]}`, locations: b.locations, characters: b.characters, clues: b.clues, words: b.words };
}
