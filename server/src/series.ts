// Mini-series: one plan, several episodes made and published in order with the same look and voice.
//
// Part 1's research step researches the whole subject and writes `series.json` (the plan). Its research is the
// series plan the owner reviews. The other parts are created from the plan and skip fresh research. Each part
// starts once the part before it is published (or when the owner presses "Start now"); later parts keep part
// 1's style and voice, and are published after the parts before them.
import fs from 'node:fs';
import path from 'node:path';
import { all, get, run, now, getVideo, type Video } from './db.ts';
import { PROJECTS_DIR, videoDir } from './paths.ts';
import { changed } from './events.ts';
import { storyBudget } from './fiction.ts';

export const MAX_PARTS = 8;

export interface Series { id: number; project_id: number; title: string; topic: string | null; parts: number; experiment: number; created_at: string; }
export interface EpisodePlan { n: number; title: string; angle?: string; covers?: string[]; facts?: { fact: string; source?: string }[]; teaser?: string; }
export interface SeriesPlan { title: string; pitch?: string; episodes: EpisodePlan[]; }

export const getSeries = (id: number) => get<Series>('SELECT * FROM series WHERE id=?', id);
export const seriesDir = (s: Pick<Series, 'id' | 'project_id'>) => path.join(PROJECTS_DIR, `p${s.project_id}`, 'series', `s${s.id}`);
export const episodes = (seriesId: number) => all<Video>('SELECT * FROM videos WHERE series_id=? ORDER BY episode', seriesId);

function readJson(file: string): any {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return null; }
}
export function readPlan(s: Series): SeriesPlan | null {
  return readJson(path.join(seriesDir(s), 'series.json'));
}

function insertEpisode(s: Series, episode: number, topic: string | null): Video {
  const r = run(`INSERT INTO videos(project_id, stage, status, custom_topic, experiment, series_id, episode, created_at, updated_at)
    VALUES (?, 'research', 'queued', ?, ?, ?, ?, ?, ?)`, s.project_id, topic, s.experiment, s.id, episode, now(), now());
  const v = getVideo(Number(r.lastInsertRowid))!;
  fs.mkdirSync(videoDir(s.project_id, v.id), { recursive: true });
  changed('video', v.id);
  return v;
}

/** Start a series: only part 1 exists until its research has planned the rest. */
export function createSeries(projectId: number, opts: { topic?: string; parts: number; experiment?: boolean }): Video {
  const parts = Math.round(opts.parts);
  if (!(parts >= 2 && parts <= MAX_PARTS)) throw new Error(`a series has 2 to ${MAX_PARTS} parts`);
  const topic = opts.topic?.trim().slice(0, 2000) || null;
  const r = run('INSERT INTO series(project_id, title, topic, parts, experiment, created_at) VALUES (?,?,?,?,?,?)',
    projectId, topic?.slice(0, 120) ?? '', topic, parts, opts.experiment ? 1 : 0, now());
  const s = getSeries(Number(r.lastInsertRowid))!;
  fs.mkdirSync(seriesDir(s), { recursive: true });
  return insertEpisode(s, 1, topic);
}

/** Check part 1's plan, save it for the series, and create the remaining parts. Returns an error text if the plan is unusable. */
export function acceptPlan(v: Video, dir: string): string | null {
  const s = getSeries(v.series_id!)!;
  const plan = readJson(path.join(dir, 'series.json')) as SeriesPlan | null;
  if (!plan?.title || !Array.isArray(plan.episodes)) return 'research did not write series.json with a title and episodes';
  if (plan.episodes.length !== s.parts) return `series.json plans ${plan.episodes.length} episodes; the series has ${s.parts}`;
  if (plan.episodes.some((e) => !e?.title)) return 'every episode in series.json needs a title';
  plan.episodes = plan.episodes.map((e, i) => ({ ...e, n: i + 1 }));
  fs.mkdirSync(seriesDir(s), { recursive: true });
  fs.writeFileSync(path.join(seriesDir(s), 'series.json'), JSON.stringify(plan, null, 2));
  fs.copyFileSync(path.join(dir, 'research.md'), path.join(seriesDir(s), 'research.md'));
  run('UPDATE series SET title=? WHERE id=?', String(plan.title).slice(0, 120), s.id);
  const have = new Set(episodes(s.id).map((e) => e.episode));
  for (let n = 2; n <= s.parts; n++) if (!have.has(n)) insertEpisode(s, n, null);
  return null;
}

/** Parts 2+: research comes from the plan (no Claude run). */
export function writeEpisodeResearch(v: Video, dir: string): string | null {
  const s = getSeries(v.series_id!)!;
  const plan = readPlan(s);
  const ep = plan?.episodes[v.episode! - 1];
  if (!plan || !ep) return 'the series plan is missing; redo part 1’s research';
  const shared = fs.existsSync(path.join(seriesDir(s), 'research.md')) ? fs.readFileSync(path.join(seriesDir(s), 'research.md'), 'utf8') : '';
  const list = (xs?: string[]) => (xs ?? []).map((x) => `- ${x}`).join('\n') || '- (see the series research)';
  const facts = (ep.facts ?? []).map((f) => `- ${f.fact}${f.source ? ` — ${f.source}` : ''}`).join('\n');
  fs.writeFileSync(path.join(dir, 'research.md'), `# Part ${ep.n} of ${s.parts}: ${ep.title}\n\nSeries: **${plan.title}**\n\n` +
    `## This episode\n- Angle: ${ep.angle ?? ''}\n\n### Covers\n${list(ep.covers)}\n\n${facts ? `### Key facts\n${facts}\n\n` : ''}` +
    `${ep.teaser ? `### Teaser for the next part\n${ep.teaser}\n\n` : ''}---\n\n# Series research (shared by all parts)\n\n${shared}`);
  fs.writeFileSync(path.join(dir, 'topics.json'), JSON.stringify({
    chosen: { topic: ep.title, angle: ep.angle ?? '', working_title: ep.title, why: `Part ${ep.n} of the series “${plan.title}”` },
    ideas: [], facts: ep.facts ?? [],
  }, null, 2));
  return null;
}

/** Part 1's script picks the style and voice; later parts keep them. */
export function lockedLook(v: Video): { style?: string; voice?: string } | null {
  if (!v.series_id || (v.episode ?? 1) <= 1) return null;
  const first = get<Video>('SELECT * FROM videos WHERE series_id=? AND episode=1', v.series_id);
  const meta = first && readJson(path.join(videoDir(first.project_id, first.id), 'metadata.json'));
  return meta?.style ? { style: meta.style, voice: meta.voice } : null;
}

/** Folders of the other parts, so Claude may read earlier scripts and reuse part 1's film code. */
export function seriesDirs(v: Video): string[] {
  if (!v.series_id) return [];
  const s = getSeries(v.series_id)!;
  return [seriesDir(s), ...episodes(s.id).filter((e) => e.id !== v.id && e.episode! < v.episode!).map((e) => videoDir(e.project_id, e.id))];
}

/** Planning brief for part 1's research step. */
export function planBrief(v: Video, fiction = false): string {
  if (!v.series_id || v.episode !== 1) return '';
  const s = getSeries(v.series_id)!;
  const dur = get<{ duration_sec: number }>('SELECT duration_sec FROM projects WHERE id=?', s.project_id)?.duration_sec ?? 60;
  const b = storyBudget(dur);
  if (fiction) return `## This is a ${s.parts}-part mini-series — plan the whole story
Develop ONE story told across ${s.parts} episodes, like a short serial. In step 1 compare series ideas, not single stories.
- The story bible in \`research.md\` is shared by every part: the full truth, every character and the complete plot, decided now.
- Split the plot into exactly ${s.parts} episodes. Each one opens with the hook of its own, moves the story forward, and (except the last) ends on a cliffhanger. Plant the clues in early parts that the finale pays off; the solution or twist lands in the last part.
- **Keep each part small** — it is only ${dur} seconds: one dramatic question and one turn, at most ${b.locations} location${b.locations > 1 ? 's' : ''}, ${b.characters} characters on screen and ${b.clues} clue${b.clues > 1 ? 's' : ''}. A story too big for ${s.parts} parts of this length should be a smaller story, not faster parts.
- Someone who only sees one part should still follow it (a one-line "previously" is fine).
- In \`topics.json\`, \`chosen\` is the story (the series); \`facts\` holds story facts every part must keep.
- Also write \`series.json\` in the current folder:
\`\`\`json
{
  "title": "series name, short",
  "pitch": "one sentence: the premise",
  "episodes": [
    { "n": 1, "title": "episode title", "angle": "what happens in this part, in one line", "covers": ["beat", "…"], "facts": [ { "fact": "clue or story fact this part must show", "source": "story bible" } ], "teaser": "the cliffhanger it ends on (empty for the last)" }
  ]
}
\`\`\`
with exactly ${s.parts} entries in \`episodes\`. In \`research.md\`, add a section with the episode plan (one short paragraph per part).
`;
  return `## This is a ${s.parts}-part mini-series — plan the whole series
${s.topic ? 'Research the owner’s topic above as a series.' : `Choose a subject that is big enough for ${s.parts} connected videos (in step 2, compare series ideas instead of single topics).`}
- Research the whole subject, not just the first part: \`research.md\` is shared by every part, so collect the facts and sources all ${s.parts} parts need.
- Split it into exactly ${s.parts} episodes that follow on from each other (chronological, step by step, or building up to a reveal). Each one must stand on its own for a viewer who missed the others, cover different ground, and leave a reason to watch the next.
- In \`topics.json\`, \`chosen\` is part 1.
- Also write \`series.json\` in the current folder:
\`\`\`json
{
  "title": "series name, short",
  "pitch": "one sentence: why this deserves a series",
  "episodes": [
    { "n": 1, "title": "…", "angle": "…", "covers": ["point", "…"], "facts": [ { "fact": "…", "source": "https://…" } ], "teaser": "one line that sets up the next part (empty for the last)" }
  ]
}
\`\`\`
with exactly ${s.parts} entries in \`episodes\`. In \`research.md\`, add a section with the series plan (one short paragraph per part).
`;
}

/** Continuity brief for the script, production and film steps of any part. */
export function seriesBrief(v: Video, stage: 'script' | 'production' | 'produce'): string {
  if (!v.series_id) return '';
  const s = getSeries(v.series_id)!;
  const plan = readPlan(s);
  const k = v.episode!;
  const eps = episodes(s.id);
  const dirOf = (n: number) => { const e = eps.find((x) => x.episode === n); return e ? videoDir(e.project_id, e.id) : null; };
  const outline = (plan?.episodes ?? []).map((e) => `${e.n === k ? '→' : ' '} Part ${e.n}: ${e.title}${e.angle ? ` — ${e.angle}` : ''}`).join('\n');
  const lines = [`## Series: this is part ${k} of ${s.parts} of “${plan?.title || s.title}”`, '```', outline, '```',
    `The full plan is in \`${path.join(seriesDir(s), 'series.json')}\`.`];
  const earlier = Array.from({ length: k - 1 }, (_, i) => dirOf(i + 1)).filter(Boolean) as string[];
  const fiction = get<{ content_type: string }>('SELECT content_type FROM projects WHERE id=?', s.project_id)?.content_type === 'fiction';
  if (stage === 'script' && fiction) {
    const ep = plan?.episodes[k - 1];
    lines.push(
      `- Tell only this part of the story (see "This episode" in \`research.md\`), true to the story bible.`,
      earlier.length ? `- Read the earlier parts' scripts and pick up exactly where part ${k - 1} ended: ${earlier.map((d) => `\`${path.join(d, 'script.md')}\``).join(', ')}. Same character names, voices and facts. Open with a one-line "previously" only if it helps a new viewer.` : '',
      k < s.parts ? `- End on this part's cliffhanger${ep?.teaser ? ` (“${ep.teaser}”)` : ''}, then a short line that part ${k + 1} is next. No generic call to follow.` : `- This is the finale: reveal the truth from the story bible and pay off the clues planted earlier.`,
      `- The title must end with “(${k}/${s.parts})”, and the title, thumbnail text and hashtags should read as one series (use the same series hashtag in every part).`,
      k > 1 ? `- Keep the style and voice of part 1 (given above); don't pick another.` : `- Your style and voice choice is used for every part, so pick one that suits the whole story.`,
    );
  } else if (stage === 'script') {
    lines.push(
      `- Cover only this part's ground (see "This episode" in \`research.md\`); don't repeat what earlier parts covered.`,
      earlier.length ? `- Read the earlier parts' scripts for continuity and to avoid repeating them: ${earlier.map((d) => `\`${path.join(d, 'script.md')}\``).join(', ')}. A one-line callback is fine.` : '',
      `- Make it stand on its own for someone who missed the other parts.`,
      k < s.parts ? `- End by teasing part ${k + 1} (“${plan?.episodes[k]?.title ?? ''}”) in one short line, instead of a generic call to follow.` : `- This is the finale: pay off the series.`,
      `- The title must end with “(${k}/${s.parts})”, and the title, thumbnail text and hashtags should read as one series (use the same series hashtag in every part).`,
      k > 1 ? `- Keep the style and voice of part 1 (given above); don't pick another.` : `- Your style and voice choice is used for every part, so pick one that suits the whole series.`,
    );
  } else if (k > 1 && earlier[0]) {
    const first = earlier[0];
    lines.push(stage === 'production'
      ? `- Keep the look identical to part 1: read \`${path.join(first, 'production.md')}\` and reuse its palette, typography, recurring characters (same look and costume), recurring sets and continuity rules. Design only what is new in this part.`
      : `- Keep the look and sound identical to part 1: its film is in \`${path.join(first, 'film')}\` (read \`TREATMENT.md\` first). Reuse its palette, fonts, characters, caption design, intro/outro and music mood; you may copy its code and assets into this film folder and change only what this part needs. This also saves time.`);
  }
  return lines.filter(Boolean).join('\n') + '\n';
}

// ─── When a part may start ───────────────────────────────────────────────────
// A part starts once the part before it is published (for experiments, which are never published: once it is
// finished), so each part can be judged before the next is made. "Start now" skips that wait. Either way a part
// never starts before every earlier part has its script, because its own script builds on them.
// Skipped parts (rejected or archived) don't hold anything up.
const PREV_DONE = `(pv.status='published' OR (v.experiment=1 AND pv.stage IN ('approval','publish','done')))`;
/** SQL condition on a candidate video `v`: true when it may run now. */
export const SERIES_GATE = `(v.series_id IS NULL OR NOT EXISTS (SELECT 1 FROM videos pv WHERE pv.series_id=v.series_id AND pv.episode<v.episode
  AND pv.status NOT IN ('rejected','archived') AND (pv.stage IN ('research','script') OR (v.start_early=0 AND NOT ${PREV_DONE}))))`;

export interface Waiting { episode: number; for: 'script' | 'published' | 'finished'; }
/** What a queued part is waiting for, if anything (shown in the dashboard). */
export function waitingFor(v: Video): Waiting | null {
  if (!v.series_id || (v.episode ?? 1) <= 1 || !['queued', 'waiting_usage'].includes(v.status)) return null;
  const before = all<Video>(`SELECT * FROM videos WHERE series_id=? AND episode<? AND status NOT IN ('rejected','archived') ORDER BY episode`, v.series_id, v.episode);
  const noScript = before.find((e) => e.stage === 'research' || e.stage === 'script');
  const done = (e: Video) => e.status === 'published' || (!!v.experiment && ['approval', 'publish', 'done'].includes(e.stage));
  const notOut = v.start_early ? undefined : before.find((e) => !done(e));
  // Report the earliest blocker, preferring the publish wait (it is the one the owner can lift with Start now).
  if (notOut) return { episode: notOut.episode!, for: v.experiment ? 'finished' : 'published' };
  if (noScript) return { episode: noScript.episode!, for: 'script' };
  return null;
}

/** "Start now": this part, and the parts before it that are still waiting, stop waiting for publication. */
export function startNow(videoId: number) {
  const v = getVideo(videoId);
  if (!v?.series_id) throw new Error('only a series part can be started early');
  run(`UPDATE videos SET start_early=1 WHERE series_id=? AND episode<=? AND stage NOT IN ('approval','publish','done')`, v.series_id, v.episode);
  for (const e of episodes(v.series_id)) changed('video', e.id);
}

/** Parts publish in order: a part can't be approved before the parts before it, nor be scheduled ahead of them. */
export function publishFloor(v: Video): string | null {
  if (!v.series_id || (v.episode ?? 1) <= 1) return null;
  const before = all<Video>(`SELECT * FROM videos WHERE series_id=? AND episode<? AND status NOT IN ('rejected','archived') ORDER BY episode`, v.series_id, v.episode);
  const waiting = before.find((e) => !['scheduled', 'ready_to_publish', 'published'].includes(e.status));
  if (waiting) throw new Error(`Approve part ${waiting.episode} first: the parts of a series are published in order.`);
  return before.map((e) => e.scheduled_at).filter(Boolean).sort().pop() ?? null;
}

/** Moving a part on the calendar keeps the series in order: after the part before it, before the part after it. */
export function checkOrder(v: Video, when: string) {
  if (!v.series_id) return;
  const live = `series_id=? AND status NOT IN ('rejected','archived') AND scheduled_at IS NOT NULL`;
  const prev = get<Video>(`SELECT * FROM videos WHERE ${live} AND episode<? ORDER BY episode DESC LIMIT 1`, v.series_id, v.episode);
  const next = get<Video>(`SELECT * FROM videos WHERE ${live} AND episode>? ORDER BY episode LIMIT 1`, v.series_id, v.episode);
  if (prev && when <= prev.scheduled_at!) throw new Error(`Part ${v.episode} must go out after part ${prev.episode} (${new Date(prev.scheduled_at!).toLocaleString()}).`);
  if (next && when >= next.scheduled_at!) throw new Error(`Part ${v.episode} must go out before part ${next.episode} (${new Date(next.scheduled_at!).toLocaleString()}).`);
}
