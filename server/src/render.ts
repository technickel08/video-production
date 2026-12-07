import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { getSetting } from './db.ts';
import { LIB_DIR } from './paths.ts';
import { toolPath } from './tools.ts';

const RENDERER = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'render', 'scenes.mjs');

/** The process the render step is running right now (scene render or build.sh), so it can be cancelled. */
let stopCurrent: (() => void) | null = null;
let cancelled = false;
export const cancelRender = () => { cancelled = true; stopCurrent?.(); };

export interface RunResult { ok: boolean; error?: string }

/** Run a command, passing each output line to `onLine`; kill it after `timeoutMs`. */
function runCmd(cmd: string, args: string[], o: { cwd: string; env?: Record<string, string>; timeoutMs: number; onLine: (l: string) => void }): Promise<RunResult> {
  return new Promise((resolve) => {
    cancelled = false;
    const child = spawn(cmd, args, { cwd: o.cwd, env: { ...process.env, PATH: toolPath(), ...o.env }, stdio: ['ignore', 'pipe', 'pipe'], detached: true });
    const tail: string[] = [];
    const feed = (buf: Buffer) => {
      for (const l of buf.toString().split(/\r?\n|\r/)) {
        const t = l.replace(/\x1b\[[0-9;]*m/g, '').trimEnd();
        if (!t) continue;
        tail.push(t); if (tail.length > 12) tail.shift();
        o.onLine(t);
      }
    };
    child.stdout!.on('data', feed);
    child.stderr!.on('data', feed);
    // detached: the whole process group (browsers, ffmpeg) is stopped together.
    const killAll = () => { try { process.kill(-child.pid!, 'SIGTERM'); } catch { child.kill('SIGTERM'); } };
    stopCurrent = killAll;
    let timedOut = false;
    const timer = setTimeout(() => { timedOut = true; killAll(); }, o.timeoutMs);
    child.on('error', (e) => { clearTimeout(timer); stopCurrent = null; resolve({ ok: false, error: e.message }); });
    child.on('close', (code) => {
      clearTimeout(timer); stopCurrent = null;
      if (code === 0) resolve({ ok: true });
      else resolve({ ok: false, error: cancelled ? 'cancelled' : timedOut ? `${path.basename(args[0] || cmd)} took longer than ${Math.round(o.timeoutMs / 60_000)} minutes and was stopped` : `${path.basename(args[0] || cmd)} failed (exit ${code}): ${tail.slice(-4).join(' | ')}` });
    });
  });
}

/** A real GPU this process can draw on (NVIDIA, or a DRM render node from AMD/Intel drivers). */
const hasGpu = () => fs.existsSync('/dev/nvidia0') || (fs.existsSync('/dev/dri') && fs.readdirSync('/dev/dri').some((n) => n.startsWith('renderD')));

/**
 * Which WebGL backend to draw with: the Settings choice, else what the film's build.sh asks for, else — on a Linux
 * machine without a GPU — SwiftShader. Left to itself, Chrome there starts WebGL on the VM's virtual Vulkan device and
 * then drops the context as soon as a second page opens, so every film using WebGL failed to render.
 */
export function glBackend(filmDir: string): string {
  const s = getSetting<string>('render_gl', '');
  if (/^[a-z0-9_-]+$/i.test(s)) return s;
  let asked = '';
  try { asked = /LEMO_ANGLE=([A-Za-z0-9_-]+)/.exec(fs.readFileSync(path.join(filmDir, 'build.sh'), 'utf8'))?.[1] ?? ''; } catch {}
  if (asked) return asked;
  return process.platform === 'linux' && !hasGpu() ? 'swiftshader' : '';
}

export const renderWorkers = () => getSetting<number>('render_workers', 0) || Math.max(1, Math.min(6, os.cpus().length));

/** Draw the film's frames scene by scene into film/out/video.mp4, reusing scenes that did not change. */
export function renderScenes(filmDir: string, o: { fps: number; size: string; force: string[]; onLine: (l: string) => void }) {
  const gl = glBackend(filmDir);
  const args = [RENDERER, filmDir, '--lib', LIB_DIR, '--out', path.join(filmDir, 'out', 'video.mp4'), '--fps', String(o.fps), '--size', o.size,
    '--workers', String(renderWorkers()), ...(o.force.length ? ['--force', o.force.join(',')] : [])];
  return runCmd(process.execPath, args, {
    cwd: filmDir, env: gl ? { LEMO_ANGLE: gl } : {}, timeoutMs: getSetting('render_timeout_min', 720) * 60_000, onLine: o.onLine,
  });
}

/** Run the film's build.sh: with the picture already drawn it only mixes the audio, adds subtitles and writes film.mp4. */
export function finishFilm(filmDir: string, onLine: (l: string) => void) {
  return runCmd('sh', [path.join(filmDir, 'build.sh')], {
    cwd: filmDir, env: { LIB: LIB_DIR, LEMO_SKIP_RENDER: '1' }, timeoutMs: 60 * 60_000, onLine,
  });
}
