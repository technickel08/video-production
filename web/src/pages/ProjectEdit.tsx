import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { ArrowLeft, Plus, X, Trash2, Sparkles, Search, Play, Loader2 } from 'lucide-react';
import { useData } from '../live';
import { api, post, put, del, fmtDate, VISIBILITY, type BackfillEntry, type Project, type Channel, type Style, type Video, type Voice, type Insight } from '../api';
import { Button, Section, Toggle, useAction, toast, PlatformIcon } from '../ui';
import { VideoRow, MakeVideoModal } from '../components';

const FORMATS = [
  { id: 'Short', label: 'Short / Reel', aspect: '9:16', duration: 45, hint: 'Vertical · YouTube Shorts & Instagram Reels' },
  { id: 'Video', label: 'YouTube video', aspect: '16:9', duration: 240, hint: 'Horizontal · long-form' },
  { id: 'Square', label: 'Square post', aspect: '1:1', duration: 30, hint: 'Feeds' },
  { id: 'Portrait', label: 'Portrait post', aspect: '4:5', duration: 30, hint: 'Instagram feed' },
];
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const EMPTY: Partial<Project> = {
  name: '', niche: '', audience: '', language: 'English', format: 'Short', duration_sec: 45, aspect_ratio: '9:16', styles: [],
  voice: true, music: true, captions: true, notes: '', post_times: ['18:00'], post_days: [0, 1, 2, 3, 4, 5, 6], daily_cap: 1,
  autopilot: false, auto_publish: false, active: true, channel_ids: [], visibility: 'public',
  voice_name: '', voice_pool: [], voice_speed: 0, voice_style: '', music_mood: '', production_step: true, review_steps: true,
  adapt_mode: 'ask', focus: '', extra_skills: [], next_style: null, analyzed_at: null, series_parts: 1, content_type: 'factual',
};

export default function ProjectEdit() {
  const { id } = useParams();
  const isNew = !id;
  const nav = useNavigate();
  const [p, setP] = useState<Partial<Project> | null>(isNew ? EMPTY : null);
  const { data: channels } = useData<Channel[]>('/channels');
  const { data: styles } = useData<Style[]>('/styles');
  const { data: videos } = useData<Video[]>(isNew ? null : `/videos?project=${id}`);
  const { busy, run } = useAction();
  const [newTime, setNewTime] = useState('12:00');
  const [styleQuery, setStyleQuery] = useState('');
  const [makeOpen, setMakeOpen] = useState(false);

  useEffect(() => { if (!isNew) api<Project>(`/projects/${id}`).then(setP, (e) => toast(e.message, 'error')); }, [id, isNew]);
  const [tz, setTz] = useState<string | null>(null);
  useEffect(() => { api<{ timezone: string }>('/timezone').then((r) => setTz(r.timezone), () => {}); }, []);
  const set = <K extends keyof Project>(k: K, v: Project[K]) => setP((x) => ({ ...x!, [k]: v }));

  const grouped = useMemo(() => {
    const q = styleQuery.toLowerCase();
    const m = new Map<string, Style[]>();
    for (const s of styles ?? []) if (!q || s.name.toLowerCase().includes(q) || s.slug.includes(q) || s.category.toLowerCase().includes(q)) m.set(s.category, [...(m.get(s.category) ?? []), s]);
    return [...m];
  }, [styles, styleQuery]);

  if (!p) return null;
  const save = () => run('save', async () => {
    if (!p.name?.trim()) throw new Error('Give the project a name');
    if (!p.niche?.trim()) throw new Error('Describe the niche — research depends on it');
    const saved = isNew ? await post<Project>('/projects', p) : await put<Project>(`/projects/${id}`, p);
    toast('Project saved');
    if (isNew) nav(`/projects/${saved.id}`, { replace: true });
  });

  return (
    <>
      <Link to="/projects" className="mb-4 inline-flex items-center gap-1 text-sm text-zinc-500 hover:text-zinc-900 dark:hover:text-white"><ArrowLeft className="size-4" />Projects</Link>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">{isNew ? 'New project' : p.name}</h1>
        <div className="flex gap-2">
          {!isNew && <Button icon={<Sparkles className="size-4" />} onClick={() => setMakeOpen(true)}>Make a video now</Button>}
          <Button variant="primary" loading={busy === 'save'} onClick={save}>{isNew ? 'Create project' : 'Save changes'}</Button>
        </div>
      </div>

      {!isNew && <MakeVideoModal projectId={Number(id)} parts={p.series_parts} open={makeOpen} onClose={() => setMakeOpen(false)} />}
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <Section title="Basics" description="What the channel is about. Research and scripts follow this.">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2"><label className="label">Project name</label><input className="input" value={p.name} onChange={(e) => set('name', e.target.value)} placeholder="e.g. Space Facts Daily" /></div>
              <div className="sm:col-span-2"><label className="label">Niche / topic area</label><textarea className="input min-h-20" value={p.niche} onChange={(e) => set('niche', e.target.value)} placeholder="e.g. Astronomy and space exploration news, explained simply" /></div>
              <div><label className="label">Audience</label><input className="input" value={p.audience} onChange={(e) => set('audience', e.target.value)} placeholder="e.g. Curious teens and adults" /></div>
              <div><label className="label">Language</label><input className="input" value={p.language} onChange={(e) => set('language', e.target.value)} list="langs" />
                <datalist id="langs">{['English', 'Hindi', 'Spanish', 'Portuguese', 'French', 'German', 'Japanese', 'Chinese'].map((l) => <option key={l} value={l} />)}</datalist></div>
              <div className="sm:col-span-2"><label className="label">Extra instructions (optional)</label><textarea className="input min-h-16" value={p.notes} onChange={(e) => set('notes', e.target.value)} placeholder="Tone, things to avoid, recurring sign-off…" /></div>
            </div>
          </Section>

          <Section title="Current focus" description="An angle within the niche that research prefers. The learning loop proposes changes here (a “shift”); you can also set it yourself.">
            <input className="input" value={p.focus ?? ''} onChange={(e) => set('focus', e.target.value)} placeholder="None — any topic in the niche" />
            {p.next_style && <p className="mt-2 text-xs text-accent-700 dark:text-accent-300">The next video will try <b>{p.next_style.replace('skill:', '')}</b> once.</p>}
          </Section>

          <Section title="Content" description="What kind of videos this project makes. Fiction turns the research step into story development.">
            <div className="grid gap-2 sm:grid-cols-2">
              {([['factual', 'Factual', 'Researched from the web: real topics, checked facts and sources'], ['fiction', 'Fiction', 'Original stories: invented characters and plots (web search only for genre ideas and authentic detail)']] as const).map(([id, label, hint]) => (
                <button key={id} type="button" onClick={() => set('content_type', id)}
                  className={`rounded-xl border p-3 text-left transition ${(p.content_type ?? 'factual') === id ? 'border-accent-500 bg-accent-50 ring-4 ring-accent-500/10 dark:bg-accent-500/10' : 'border-zinc-200 hover:border-zinc-300 dark:border-zinc-700'}`}>
                  <div className="text-sm font-medium">{label}</div>
                  <div className="text-xs text-zinc-500">{hint}</div>
                </button>
              ))}
            </div>
          </Section>

          <Section title="Videos or mini-series" description="A mini-series project only makes series: every “Make a video now” and every autopilot run starts a whole series. Changes apply to new runs; series already started keep their parts.">
            <div className="grid gap-2 sm:grid-cols-2">
              {[{ series: false, label: 'Single videos', hint: 'Each video has its own topic' }, { series: true, label: 'Mini-series', hint: 'Connected parts with one plan, look and voice, published in order' }].map((o) => {
                const on = o.series === (p.series_parts ?? 1) > 1;
                return (
                  <button key={o.label} type="button" onClick={() => set('series_parts', o.series ? ((p.series_parts ?? 1) > 1 ? p.series_parts! : 4) : 1)}
                    className={`rounded-xl border p-3 text-left transition ${on ? 'border-accent-500 bg-accent-50 ring-4 ring-accent-500/10 dark:bg-accent-500/10' : 'border-zinc-200 hover:border-zinc-300 dark:border-zinc-700'}`}>
                    <div className="text-sm font-medium">{o.label}</div>
                    <div className="text-xs text-zinc-500">{o.hint}</div>
                  </button>
                );
              })}
            </div>
            {(p.series_parts ?? 1) > 1 && (
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <label className="label !mb-0">Parts per series</label>
                <div className="flex gap-1">
                  {[2, 3, 4, 5, 6, 7, 8].map((n) => (
                    <button key={n} type="button" onClick={() => set('series_parts', n)}
                      className={`size-9 rounded-lg border text-sm tabular-nums transition ${p.series_parts === n ? 'border-accent-500 bg-accent-50 font-semibold text-accent-700 ring-2 ring-accent-500/20 dark:bg-accent-500/15 dark:text-accent-100' : 'border-zinc-200 hover:border-zinc-300 dark:border-zinc-700'}`}>{n}</button>
                  ))}
                </div>
                <span className="text-xs text-zinc-500">Each part is made after the one before it is published (or press Start now on it). With autopilot on, a new series starts once the last one is out; the daily cap counts series.</span>
              </div>
            )}
          </Section>

          <Section title="Format">
            <div className="grid gap-2 sm:grid-cols-2">
              {FORMATS.map((f) => (
                <button key={f.id} type="button" onClick={() => setP((x) => ({ ...x!, format: f.id, aspect_ratio: f.aspect, duration_sec: x!.format === f.id ? x!.duration_sec : f.duration }))}
                  className={`rounded-xl border p-3 text-left transition ${p.format === f.id ? 'border-accent-500 bg-accent-50 ring-4 ring-accent-500/10 dark:bg-accent-500/10' : 'border-zinc-200 hover:border-zinc-300 dark:border-zinc-700'}`}>
                  <div className="text-sm font-medium">{f.label} <span className="text-zinc-400">· {f.aspect}</span></div>
                  <div className="text-xs text-zinc-500">{f.hint}</div>
                </button>
              ))}
            </div>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div><label className="label">Length: {p.duration_sec}s</label>
                <input type="range" min={10} max={p.format === 'Video' ? 900 : 180} step={5} value={p.duration_sec} onChange={(e) => set('duration_sec', Number(e.target.value))} className="w-full accent-[var(--color-accent-600)]" /></div>
              <div><label className="label">Aspect ratio</label>
                <select className="input" value={p.aspect_ratio} onChange={(e) => set('aspect_ratio', e.target.value)}>{['9:16', '16:9', '1:1', '4:5'].map((a) => <option key={a}>{a}</option>)}</select></div>
            </div>
          </Section>

          <Section title="Visual style" description={p.styles!.length ? `${p.styles!.length} selected — the script picks the best fit for each video.` : 'None selected — the script picks any style that fits each topic.'}
            actions={p.styles!.length ? <Button size="sm" variant="ghost" onClick={() => set('styles', [])}>Clear</Button> : undefined}>
            <div className="relative mb-3"><Search className="absolute left-3 top-2.5 size-4 text-zinc-400" /><input className="input pl-9" placeholder="Search styles" value={styleQuery} onChange={(e) => setStyleQuery(e.target.value)} /></div>
            {!styles?.length && <p className="text-sm text-zinc-500">The style library isn't downloaded yet — install video tools in Settings.</p>}
            <div className="max-h-80 space-y-3 overflow-y-auto pr-1">
              {grouped.map(([cat, list]) => (
                <div key={cat}>
                  <div className="mb-1.5 text-xs font-medium text-zinc-500">{cat}</div>
                  <div className="flex flex-wrap gap-1.5">
                    {list.map((s) => {
                      const on = p.styles!.includes(s.slug);
                      if (s.unavailable && !on) return <span key={s.slug} title="Draws with an image generator, and none is set up on this machine (the library's Codex image tool). Never chosen for a video until one is."
                        className="cursor-not-allowed rounded-full bg-zinc-50 px-3 py-1 text-xs text-zinc-400 line-through dark:bg-zinc-900 dark:text-zinc-600">✦ {s.name}</span>;
                      return <button key={s.slug} type="button" onClick={() => set('styles', on ? p.styles!.filter((x) => x !== s.slug) : [...p.styles!, s.slug])}
                        title={s.unavailable ? 'Needs an image generator that isn’t set up here — videos won’t use it until it is' : undefined}
                        className={`rounded-full px-3 py-1 text-xs transition ${on ? (s.unavailable ? 'bg-zinc-400 text-white line-through' : 'bg-accent-600 text-white') : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300'}`}>{s.needs_images ? '✦ ' : ''}{s.name}</button>;
                    })}
                  </div>
                </div>
              ))}
            </div>
            <a href="https://lemomo-ai.github.io/lemo-opuscar/" target="_blank" rel="noreferrer" className="mt-3 inline-block text-xs text-accent-600 underline">See every style's demo film</a>
          </Section>

          <Section title="Sound">
            <Toggle checked={!!p.voice} onChange={(v) => set('voice', v)} label="AI voiceover" hint="Narration generated from the script" />
            {p.voice && <VoiceSettings p={p} set={set} />}
            <ExtraSkills p={p} set={set} />
            <Toggle checked={!!p.music} onChange={(v) => set('music', v)} label="Background music" />
            {p.music && <div className="mb-2 ml-1 border-l-2 border-zinc-100 pl-4 dark:border-zinc-800">
              <label className="label">Music mood</label>
              <input className="input" list="music-moods" value={p.music_mood ?? ''} onChange={(e) => set('music_mood', e.target.value)} placeholder="Let Claude choose" />
              <datalist id="music-moods">{MOODS.map((m) => <option key={m} value={m} />)}</datalist></div>}
            <Toggle checked={!!p.captions} onChange={(v) => set('captions', v)} label="Burned-in captions" />
          </Section>
        </div>

        <div className="space-y-4">
          <Section title="Publishing">
            <label className="label">Channels</label>
            <div className="space-y-1.5">
              {channels?.length ? channels.map((c) => {
                const on = p.channel_ids!.includes(c.id);
                return (
                  <label key={c.id} className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-zinc-200 px-3 py-2 text-sm dark:border-zinc-700">
                    <input type="checkbox" checked={on} onChange={() => set('channel_ids', on ? p.channel_ids!.filter((x) => x !== c.id) : [...p.channel_ids!, c.id])} className="accent-[var(--color-accent-600)]" />
                    <PlatformIcon platform={c.platform} /> <span className="truncate">{c.name}</span>
                  </label>
                );
              }) : <p className="text-sm text-zinc-500">No channels connected yet. <Link to="/channels" className="text-accent-600 underline">Connect one</Link> — until then approved videos wait as “ready to publish”.</p>}
            </div>

            <label className="label mt-5">Posting days</label>
            <div className="flex flex-wrap gap-1">
              {DAYS.map((d, i) => {
                const on = p.post_days!.includes(i);
                return <button key={d} type="button" onClick={() => set('post_days', on ? p.post_days!.filter((x) => x !== i) : [...p.post_days!, i].sort())}
                  className={`h-8 w-11 rounded-lg text-xs font-medium ${on ? 'bg-accent-600 text-white' : 'bg-zinc-100 text-zinc-500 dark:bg-zinc-800'}`}>{d}</button>;
              })}
            </div>

            <label className="label mt-5">Posting times{tz && <span className="font-normal text-zinc-500"> ({tz} · <Link to="/settings" className="underline">change</Link>)</span>}</label>
            <div className="flex flex-wrap gap-1.5">
              {p.post_times!.map((t) => (
                <span key={t} className="inline-flex items-center gap-1 rounded-full bg-zinc-100 py-1 pl-3 pr-1.5 text-xs dark:bg-zinc-800">{t}
                  <button onClick={() => set('post_times', p.post_times!.filter((x) => x !== t))} className="rounded-full p-0.5 hover:bg-zinc-200 dark:hover:bg-zinc-700"><X className="size-3" /></button></span>
              ))}
            </div>
            <div className="mt-2 flex gap-2">
              <input type="time" className="input" value={newTime} onChange={(e) => setNewTime(e.target.value)} />
              <Button icon={<Plus className="size-4" />} onClick={() => newTime && !p.post_times!.includes(newTime) && set('post_times', [...p.post_times!, newTime].sort())}>Add</Button>
            </div>

            <label className="label mt-5">Default visibility</label>
            <VisibilityPicker value={p.visibility ?? 'public'} onChange={(v) => set('visibility', v)} />

            <div className="mt-5"><label className="label">Videos per day (max)</label>
              <input type="number" min={1} max={10} className="input" value={p.daily_cap} onChange={(e) => set('daily_cap', Math.max(1, Number(e.target.value)))} /></div>
          </Section>

          {!isNew && <OlderVideosCard projectId={Number(id)} />}

          <Section title="Automation">
            <Toggle checked={!!p.autopilot} onChange={(v) => set('autopilot', v)} label="Autopilot" hint="Start new videos by itself, up to the daily maximum" />
            <div className="mb-3 rounded-xl border border-zinc-200 p-3 dark:border-zinc-700">
              <div className="text-sm font-medium">Learning from results</div>
              <p className="mb-2 text-xs text-zinc-500">After a few published videos, the system writes a playbook from their numbers and proposes changes. Confident small tweaks (length, posting time, style, voice) always apply by themselves; pivots to a new niche always ask you.</p>
              <div className="grid gap-2 sm:grid-cols-2">
                {([['ask', 'Ask me before shifts', 'A new angle or focus waits for your approval.'], ['auto', 'Fully automatic', 'Shifts apply by themselves; you are notified and can undo.']] as const).map(([id, label, hint]) => (
                  <label key={id} className={`flex cursor-pointer items-start gap-2 rounded-lg border p-2.5 ${p.adapt_mode === id ? 'border-accent-500 bg-accent-50 dark:bg-accent-500/10' : 'border-zinc-200 dark:border-zinc-700'}`}>
                    <input type="radio" className="mt-1" checked={(p.adapt_mode ?? 'ask') === id} onChange={() => set('adapt_mode', id)} />
                    <span><span className="block text-sm font-medium">{label}</span><span className="block text-xs text-zinc-500">{hint}</span></span>
                  </label>
                ))}
              </div>
              {!isNew && p.adapt_stats && (p.adapt_stats.approved + p.adapt_stats.dismissed > 0) && (
                <p className="mt-2 text-xs text-zinc-500">You approved {p.adapt_stats.approved} of the last {p.adapt_stats.approved + p.adapt_stats.dismissed} proposals.
                  {p.adapt_stats.approved >= 5 && p.adapt_stats.approved / (p.adapt_stats.approved + p.adapt_stats.dismissed) >= 0.8 && p.adapt_mode !== 'auto' ? ' That is a good track record — fully automatic may save you time.' : ''}</p>
              )}
              {!isNew && <Link to={`/learning/${id}`} className="mt-2 inline-block text-xs text-accent-600 underline">Open the playbook</Link>}
            </div>
            <Toggle checked={!!p.production_step} onChange={(v) => set('production_step', v)} label="Production design step" hint="Before the film is made, Claude plans scenes, cast, costumes, sets and colours" />
            <Toggle checked={!!p.review_steps} onChange={(v) => set('review_steps', v)} label="Review each step" hint={`Pause after research, script${p.production_step ? ' and production' : ''} until you approve or ask for changes`} />
            <Toggle checked={!!p.auto_publish} onChange={(v) => set('auto_publish', v)} label="Skip final approval" hint="Schedule videos as soon as they pass checks" />
            <Toggle checked={!!p.active} onChange={(v) => set('active', v)} label="Project active" />
          </Section>

          {!isNew && (
            <Button variant="danger" className="w-full" icon={<Trash2 className="size-4" />} loading={busy === 'del'}
              onClick={() => confirm(`Delete “${p.name}” and all its videos and files?`) && run('del', async () => { await del(`/projects/${id}`); toast('Project deleted'); nav('/projects'); })}>
              Delete project
            </Button>
          )}
        </div>
      </div>

      {!isNew && <WhatWorks id={id!} />}
      {!isNew && (
        <section className="card mt-4 p-4">
          <h2 className="mb-2 px-2 font-semibold">Videos</h2>
          {videos?.length ? videos.map((v) => <VideoRow key={v.id} v={{ ...v, project_name: p.name }} />) : <p className="px-2 py-4 text-sm text-zinc-500">No videos yet.</p>}
        </section>
      )}
    </>
  );
}

function WhatWorks({ id }: { id: string }) {
  const { data } = useData<Insight[]>(`/projects/${id}/insights`);
  if (!data) return null;
  const enough = data.length >= 5;
  const max = Math.max(1, ...data.map((d) => d.views));
  return (
    <section className="card mt-4 p-4">
      <div className="mb-2 px-2"><h2 className="font-semibold">What's working</h2>
        <p className="text-xs text-zinc-500">{enough ? 'Claude reads the best and weakest of these before picking topics and writing hooks.'
          : `Claude starts learning from results after 5 published videos with at least a day of stats (${data.length} so far).`}</p></div>
      {data.slice(0, 8).map((d) => (
        <Link key={d.id} to={`/videos/${d.id}`} className="block rounded-lg px-2 py-2 hover:bg-zinc-50 dark:hover:bg-zinc-800/60">
          <div className="flex items-baseline justify-between gap-3 text-sm"><span className="truncate">{d.title}</span>
            <span className="shrink-0 text-xs text-zinc-500">{d.views.toLocaleString()} views · {d.likes} likes{d.hook_score != null ? ` · hook ${d.hook_score}/10` : ''}</span></div>
          <div className="mt-1 h-1 rounded-full bg-zinc-100 dark:bg-zinc-800"><div className="h-1 rounded-full bg-accent-500" style={{ width: `${Math.max(2, (d.views / max) * 100)}%` }} /></div>
        </Link>
      ))}
    </section>
  );
}

const MOODS = ['Epic and cinematic', 'Mysterious and dark', 'Calm and reflective', 'Upbeat and energetic', 'Tense, building suspense', 'Traditional Indian instruments', 'Light and playful', 'Minimal ambient'];
const SPEEDS = [{ v: 0, label: 'Auto' }, { v: 0.85, label: 'Slow' }, { v: 0.92, label: 'Relaxed' }, { v: 1, label: 'Normal' }, { v: 1.1, label: 'Fast' }];
const DELIVERY = ['Calm documentary narrator', 'Dramatic storyteller, builds suspense', 'Energetic and punchy', 'Warm and conversational', 'Serious news anchor'];

function ExtraSkills({ p, set }: { p: Partial<Project>; set: <K extends keyof Project>(k: K, v: Project[K]) => void }) {
  const { data } = useData<{ id: number; slug: string; name: string; kind: string; summary?: string }[]>('/skills/installed');
  const list = (data ?? []).filter((s) => s.kind !== 'visual');
  if (!list.length) return null;
  const on = p.extra_skills ?? [];
  return (
    <div className="mb-2 ml-1 space-y-1 border-l-2 border-zinc-100 pl-4 dark:border-zinc-800">
      <div className="label">Added skills</div>
      {list.map((s) => <Toggle key={s.slug} checked={on.includes(s.slug)} onChange={(v) => set('extra_skills', v ? [...on, s.slug] : on.filter((x) => x !== s.slug))}
        label={`${s.name} (${s.kind})`} hint={s.summary} />)}
    </div>
  );
}

function VoiceSettings({ p, set }: { p: Partial<Project>; set: <K extends keyof Project>(k: K, v: Project[K]) => void }) {
  const { data: voices } = useData<Voice[]>('/voices');
  const [playing, setPlaying] = useState<{ id: string; state: 'loading' | 'playing' } | null>(null);
  const [showAll, setShowAll] = useState(false);
  const audio = useMemo(() => new Audio(), []);
  useEffect(() => () => audio.pause(), [audio]);
  // One voice = always that voice; several = Claude picks one of them per video; none = Claude casts freely.
  const selected = p.voice_name ? [p.voice_name] : (p.voice_pool ?? []);
  const setSelected = (ids: string[]) => { set('voice_name', ids.length === 1 ? ids[0] : ''); set('voice_pool', ids.length > 1 ? ids : []); };
  const toggle = (id: string) => setSelected(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id]);
  const lang = (p.language ?? '').toLowerCase().split(' ')[0];
  const matches = (v: Voice) => !!lang && v.accent.toLowerCase().includes(lang);
  const groups = useMemo(() => {
    const m = new Map<string, Voice[]>();
    // Voices for the project language first; others behind "Show all languages" unless already ticked.
    const list = (voices ?? []).filter((v) => showAll || !lang || matches(v) || selected.includes(v.id) || !(voices ?? []).some(matches));
    for (const v of list) m.set(v.accent, [...(m.get(v.accent) ?? []), v]);
    return [...m];
  }, [voices, showAll, lang, selected.join()]);
  async function preview(id: string) {
    if (playing?.id === id && playing.state === 'playing') { audio.pause(); setPlaying(null); return; }
    audio.pause();
    setPlaying({ id, state: 'loading' });
    try {
      const r = await fetch(`/api/voices/${id}/preview?speed=${p.voice_speed || 0}`);
      if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || 'Preview failed');
      audio.src = URL.createObjectURL(await r.blob());
      audio.onended = () => setPlaying(null);
      await audio.play(); setPlaying({ id, state: 'playing' });
    } catch (e: any) { toast(e.message, 'error'); setPlaying(null); }
  }
  const off = selected.map((id) => voices?.find((v) => v.id === id)).filter((v) => v && lang && !matches(v)) as Voice[];
  return (
    <div className="mb-2 ml-1 space-y-3 border-l-2 border-zinc-100 pl-4 dark:border-zinc-800">
      <div>
        <div className="flex items-baseline justify-between gap-2"><label className="label">Narrator voices</label>
          {selected.length > 0 && <button type="button" className="text-xs text-zinc-500 underline" onClick={() => setSelected([])}>Clear</button>}</div>
        <p className="mb-2 text-xs text-zinc-500">
          {selected.length === 0 ? 'None ticked: Claude casts any voice that fits each video.'
            : selected.length === 1 ? 'One voice: every video uses it.'
            : `${selected.length} voices: for each video Claude picks the one that fits its topic and tone best.`}</p>
        <div className="max-h-72 space-y-2 overflow-y-auto rounded-xl border border-zinc-200 p-2 dark:border-zinc-700">
          {groups.map(([accent, list]) => (
            <div key={accent}>
              <div className="px-1 pb-1 text-[11px] font-medium uppercase tracking-wide text-zinc-400">{accent}</div>
              {list.map((v) => {
                const on = selected.includes(v.id); const pl = playing?.id === v.id ? playing.state : null;
                return (
                  <div key={v.id} className={`flex items-center gap-2 rounded-lg px-2 py-1 text-sm ${on ? 'bg-accent-50 dark:bg-accent-500/10' : ''}`}>
                    <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-2">
                      <input type="checkbox" checked={on} onChange={() => toggle(v.id)} className="accent-[var(--color-accent-600)]" />
                      <span className="truncate">{v.name} <span className="text-xs text-zinc-500">· {v.gender}{v.hint ? ` · ${v.hint}` : ''}</span></span>
                    </label>
                    <button type="button" title={pl === 'playing' ? 'Stop' : 'Listen'} disabled={pl === 'loading'} onClick={() => preview(v.id)}
                      className="rounded-md p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-900 dark:hover:bg-zinc-800 dark:hover:text-white">
                      {pl === 'loading' ? <Loader2 className="size-3.5 animate-spin" /> : pl === 'playing' ? <X className="size-3.5" /> : <Play className="size-3.5" />}</button>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
        {!!lang && (voices ?? []).some(matches) && (
          <button type="button" className="mt-1 text-xs text-zinc-500 underline" onClick={() => setShowAll((x) => !x)}>{showAll ? `Only ${p.language} voices` : 'Show all languages'}</button>)}
        {off.length > 0 && <p className="mt-1 text-xs text-amber-700 dark:text-amber-300">{off.map((v) => v.name).join(', ')} {off.length === 1 ? 'speaks' : 'speak'} {[...new Set(off.map((v) => v.accent))].join(' / ')}, but the project language is {p.language}.</p>}
      </div>
      <div><label className="label">Speaking speed</label>
        <div className="flex flex-wrap gap-1.5">
          {SPEEDS.map((s) => <button key={s.v} type="button" onClick={() => set('voice_speed', s.v)}
            className={`rounded-full px-3 py-1 text-xs transition ${(p.voice_speed ?? 0) === s.v ? 'bg-accent-600 text-white' : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300'}`}>{s.label}</button>)}
        </div></div>
      <div><label className="label">Delivery</label>
        <input className="input" list="voice-delivery" value={p.voice_style ?? ''} onChange={(e) => set('voice_style', e.target.value)} placeholder="e.g. Calm documentary narrator" />
        <datalist id="voice-delivery">{DELIVERY.map((d) => <option key={d} value={d} />)}</datalist>
        <p className="mt-1 text-xs text-zinc-500">Shapes how the script is written for the voice — pauses, emphasis, sentence length.</p></div>
    </div>
  );
}

export function VisibilityPicker({ value, onChange }: { value: Project['visibility']; onChange: (v: Project['visibility']) => void }) {
  return (
    <div>
      <div className="grid grid-cols-3 gap-1 rounded-xl bg-zinc-100 p-1 dark:bg-zinc-800">
        {VISIBILITY.map((o) => (
          <button key={o.id} type="button" onClick={() => onChange(o.id)}
            className={`rounded-lg py-1.5 text-xs font-medium transition ${value === o.id ? 'bg-white shadow-sm dark:bg-zinc-950' : 'text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200'}`}>{o.label}</button>
        ))}
      </div>
      <p className="mt-1.5 text-xs text-zinc-500">{VISIBILITY.find((o) => o.id === value)?.hint}{value !== 'public' && '. Instagram only posts public Reels, so it is skipped.'}</p>
    </div>
  );
}

/** Channels linked after videos were already published: offer to post those older videos there too. */
function OlderVideosCard({ projectId }: { projectId: number }) {
  const { data } = useData<BackfillEntry[]>(`/projects/${projectId}/backfill`);
  const { busy, run } = useAction();
  if (!data?.length) return null;
  const go = (c: BackfillEntry, mode: 'spread' | 'now') => run(`${c.id}-${mode}`, async () => {
    if (mode === 'now' && !confirm(`Post all ${c.missing} videos to ${c.name} right now? Posting many at once can look like spam to the platform.`)) return;
    const r = await post<{ posts: number; last: string }>(`/projects/${projectId}/backfill`, { channelId: c.id, mode });
    toast(mode === 'now' ? `Posting ${r.posts} videos to ${c.name}` : `${r.posts} videos scheduled for ${c.name}, one per posting slot, until ${fmtDate(r.last)}`);
  });
  return (
    <Section title="Older videos" description="Some published videos aren't on every channel yet, usually because the channel was added later.">
      <div className="space-y-3">
        {data.map((c) => (
          <div key={c.id} className="rounded-xl border border-zinc-200 p-3 dark:border-zinc-700">
            <div className="mb-2 flex items-center gap-2 text-sm"><PlatformIcon platform={c.platform} /><span className="truncate font-medium">{c.name}</span>
              <span className="ml-auto shrink-0 text-xs text-zinc-500">{c.missing} video{c.missing === 1 ? '' : 's'} missing</span></div>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="primary" loading={busy === `${c.id}-spread`} onClick={() => go(c, 'spread')}>Schedule over posting slots</Button>
              <Button size="sm" loading={busy === `${c.id}-now`} onClick={() => go(c, 'now')}>Post all now</Button>
            </div>
          </div>
        ))}
      </div>
    </Section>
  );
}
