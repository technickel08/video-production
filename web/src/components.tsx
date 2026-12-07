import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Film, Check, Loader2, AlertTriangle, Hourglass, Circle, FlaskConical, Sparkles, Layers } from 'lucide-react';
import { fileUrl, ago, post, STAGE_LABEL, stepsFor, type Video } from './api';
import { StatusBadge, Modal, Button, useAction, toast } from './ui';

export function Poster({ video, className = '' }: { video: Video; className?: string }) {
  const vertical = (video.aspect_ratio ?? '9:16') === '9:16' || video.aspect_ratio === '4:5';
  return (
    <div className={`relative overflow-hidden rounded-xl bg-gradient-to-br from-zinc-100 to-zinc-200 dark:from-zinc-800 dark:to-zinc-900 ${vertical ? 'aspect-[9/16]' : 'aspect-video'} ${className}`}>
      {video.has_poster
        ? <img src={fileUrl(video.id, 'poster.jpg', video.updated_at)} alt="" className="absolute inset-0 size-full object-cover" loading="lazy" />
        : <div className="absolute inset-0 grid place-items-center text-zinc-400"><Film className="size-6" /></div>}
    </div>
  );
}

export function VideoRow({ v }: { v: Video }) {
  return (
    <Link to={`/videos/${v.id}`} className="flex items-center gap-3 rounded-xl px-2 py-2 transition hover:bg-zinc-50 dark:hover:bg-zinc-800/60">
      <div className="w-10 shrink-0"><Poster video={v} className="!rounded-lg" /></div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5"><span className="truncate text-sm font-medium">{v.title || v.topic || v.custom_topic || `Video #${v.id}`}</span>{!!v.series_parts && <PartBadge episode={v.episode!} parts={v.series_parts} />}{!!v.experiment && <ExperimentBadge />}</div>
        <div className="truncate text-xs text-zinc-500">{v.project_name} · {STAGE_LABEL[v.stage]} · {ago(v.updated_at)}</div>
      </div>
      <StatusBadge status={v.status} />
    </Link>
  );
}

/** Compact progress dots for a video's stages. */
export function StageDots({ v }: { v: Video }) {
  const STEPS = stepsFor(v.stage === 'production' ? true : v.production_step);
  const idx = v.stage === 'done' ? STEPS.length : STEPS.indexOf(v.stage);
  return (
    <div className="flex items-center gap-1" title={STAGE_LABEL[v.stage]}>
      {STEPS.map((s, i) => {
        const done = i < idx || v.status === 'published';
        const cur = i === idx && v.status !== 'published';
        const color = done ? 'bg-emerald-500' : cur ? (v.status === 'failed' ? 'bg-red-500' : v.status === 'running' ? 'bg-accent-500 animate-pulse' : 'bg-accent-500/60') : 'bg-zinc-200 dark:bg-zinc-700';
        return <span key={s} className={`h-1.5 flex-1 rounded-full ${color}`} />;
      })}
    </div>
  );
}

export function StepIcon({ state }: { state: 'done' | 'running' | 'failed' | 'waiting' | 'todo' }) {
  const m = {
    done: <span className="grid size-6 place-items-center rounded-full bg-emerald-500 text-white"><Check className="size-3.5" /></span>,
    running: <span className="grid size-6 place-items-center rounded-full bg-accent-600 text-white"><Loader2 className="size-3.5 animate-spin" /></span>,
    failed: <span className="grid size-6 place-items-center rounded-full bg-red-500 text-white"><AlertTriangle className="size-3.5" /></span>,
    waiting: <span className="grid size-6 place-items-center rounded-full bg-amber-500 text-white"><Hourglass className="size-3.5" /></span>,
    todo: <span className="grid size-6 place-items-center rounded-full text-zinc-300 dark:text-zinc-600"><Circle className="size-5" /></span>,
  };
  return m[state];
}

export function ExperimentBadge() {
  return (
    <span title="Experiment: made for you only. Never published automatically; publish it yourself if you like it."
      className="inline-flex shrink-0 items-center gap-1 rounded-full bg-violet-100 px-2 py-0.5 text-[11px] font-medium text-violet-700 dark:bg-violet-500/15 dark:text-violet-300">
      <FlaskConical className="size-3" />Experiment
    </span>
  );
}

/** "Make a video now": let research pick the topic, or give your own; optionally keep it as a private experiment.
 *  In a mini-series project this starts a whole series. */
export function MakeVideoModal({ projectId, parts = 1, open, onClose }: { projectId: number; parts?: number; open: boolean; onClose: () => void }) {
  const [topic, setTopic] = useState('');
  const [experiment, setExperiment] = useState(false);
  const { busy, run } = useAction();
  const nav = useNavigate();
  const series = parts > 1;
  const start = () => run('go', async () => {
    const v = await post<Video>(`/projects/${projectId}/run`, { topic: topic.trim() || undefined, experiment });
    toast(series ? `Started a ${parts}-part series — part 1 plans the whole series` : experiment ? 'Started an experiment — it won’t be published unless you choose to' : 'Started a new video');
    setTopic(''); setExperiment(false); onClose();
    nav(`/videos/${v.id}`);
  });
  return (
    <Modal open={open} onClose={onClose} title={series ? `Make a ${parts}-part series` : 'Make a video'}
      footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button>
        <Button variant="primary" icon={<Sparkles className="size-4" />} loading={busy === 'go'} onClick={start}>Start</Button></>}>
      {series && <p className="flex gap-2 rounded-xl bg-sky-50 p-3 text-xs text-sky-900 dark:bg-sky-500/10 dark:text-sky-200"><Layers className="size-4 shrink-0" />
        This project makes mini-series. Part 1’s research plans all {parts} parts; they share one look and voice, build on each other and are published in order.</p>}
      <div>
        <label className="label">{series ? 'Series topic (optional)' : 'Topic (optional)'}</label>
        <textarea className="input min-h-24" value={topic} onChange={(e) => setTopic(e.target.value)} autoFocus
          placeholder={series ? 'Leave empty and research picks a subject big enough for a series — or write your own, e.g. “The rise and fall of the Roman Republic”'
            : 'Leave empty and research picks a topic from the niche — or write your own, e.g. “Why the Moon is drifting away from Earth — keep it playful, end with what it means in a billion years”'} />
        <p className="mt-1 text-xs text-zinc-500">With a topic, research works on it (finds the facts and the best angle) instead of choosing one. Any angle, tone or points you mention are followed.</p>
      </div>
      <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-zinc-200 p-3 dark:border-zinc-700">
        <input type="checkbox" checked={experiment} onChange={(e) => setExperiment(e.target.checked)} className="mt-1" />
        <span><span className="flex items-center gap-1.5 text-sm font-medium"><FlaskConical className="size-4 text-violet-600" />Experiment — don’t publish</span>
          <span className="block text-xs text-zinc-500">{series ? 'Applies to every part. ' : ''}Made for you only: it’s never published automatically (even with auto-publish on) and doesn’t count toward the autopilot’s videos. When it’s done you can keep it, archive it, or publish it yourself.</span></span>
      </label>
    </Modal>
  );
}

export function PartBadge({ episode, parts }: { episode: number; parts: number }) {
  return (
    <span title={`Part ${episode} of a ${parts}-part series`}
      className="inline-flex shrink-0 items-center gap-1 rounded-full bg-sky-100 px-2 py-0.5 text-[11px] font-medium text-sky-800 dark:bg-sky-500/15 dark:text-sky-300">
      <Layers className="size-3" />Part {episode}/{parts}
    </span>
  );
}
