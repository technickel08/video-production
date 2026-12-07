// Scene-by-scene film render with a per-scene cache.
//
//   node scenes.mjs <filmDir> --lib <lemo-opuscar dir> [--out <file>] [--fps 24] [--size 1920x1080]
//                   [--workers 2] [--probe-every 2] [--force id,id|all]
//
// Reads <filmDir>/scenes.json: { "scenes": [{ "id": "s01", "start": 0 }, …] } (or a bare array). Scene i runs from its start
// to the next scene's start; the last one runs to window.DUR. Frames are drawn the same way as the library's video.mjs
// (same page loader, JPEG q95 screenshots, libx264 medium CRF 14), so the picture is identical.
//
// Each scene is encoded to its own clip in <out dir>/.scenes/. On a later run a scene is reused only when its frame range,
// fps and size are the same and its probe frames (first, last, and one every --probe-every seconds) hash the same as
// last time; anything else, or a scene named in --force, is drawn again. Finished scenes are saved as they complete,
// so an interrupted render continues where it stopped. Finally the clips are joined losslessly into --out.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn, execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const dir = path.resolve(args[0] || '');
const LIB = path.resolve(opt('--lib', process.env.LEMO_OPUSCAR_HOME || ''));
const FPS = Number(opt('--fps', 24));
const [W, H] = String(opt('--size', '1920x1080')).split('x').map(Number);
const WK = Math.max(1, Number(opt('--workers', 2)) | 0);
const PROBE = Number(opt('--probe-every', 2));
const force = String(opt('--force', '')).split(',').map((s) => s.trim()).filter(Boolean);
const out = path.resolve(opt('--out', path.join(dir, 'out', 'video.mp4')));
const die = (m) => { console.error(`render: ${m}`); process.exit(1); };

if (!fs.existsSync(path.join(dir, 'index.html'))) die(`no index.html in ${dir}`);
if (!fs.existsSync(path.join(LIB, 'core', 'render', 'page.mjs'))) die(`library not found at "${LIB}" (pass --lib)`);
if (!(FPS > 0) || !(W > 0 && H > 0) || W % 2 || H % 2) die('bad --fps or --size');
const { openDemo, closeServer, glLost, GL_LOST_HELP } = await import(pathToFileURL(path.join(LIB, 'core', 'render', 'page.mjs')).href);

// —— scenes ——
let raw;
try { raw = JSON.parse(fs.readFileSync(path.join(dir, 'scenes.json'), 'utf8')); } catch (e) { die(`cannot read scenes.json: ${e.message}`); }
const list = (Array.isArray(raw) ? raw : raw?.scenes) || [];
if (!list.length) die('scenes.json lists no scenes');
for (const s of list) if (!/^[A-Za-z0-9_-]{1,40}$/.test(String(s.id)) || !Number.isFinite(Number(s.start))) die(`bad scene entry ${JSON.stringify(s)}: needs an id (letters, digits, - or _) and a start in seconds`);
if (new Set(list.map((s) => String(s.id))).size !== list.length) die('scene ids in scenes.json must be unique');
const sorted = [...list].sort((a, b) => a.start - b.start);

const probePage = await openDemo(dir, { w: W, h: H });
const DUR = await probePage.page.evaluate(() => window.DUR);
await probePage.browser.close();
if (!(DUR > 0)) die(`window.DUR must be a positive number of seconds (got ${DUR})`);
const TOTAL = Math.round(DUR * FPS);

const scenes = sorted.map((s, i) => ({ id: String(s.id), a: i === 0 ? 0 : Math.round(Number(s.start) * FPS) }));
scenes.forEach((s, i) => { s.b = i + 1 < scenes.length ? scenes[i + 1].a : TOTAL; });
for (const s of scenes) if (s.b <= s.a) die(`scene ${s.id} has no frames (start ${s.a / FPS}s is at or after the next scene or the end, ${DUR}s)`);
const probes = (s) => {
  const step = Math.max(1, Math.round(PROBE * FPS)), set = new Set([s.a, s.b - 1]);
  for (let f = s.a; f < s.b; f += step) set.add(f);
  return [...set].sort((x, y) => x - y);
};

// —— cache ——
const cacheDir = path.join(path.dirname(out), '.scenes');
fs.mkdirSync(cacheDir, { recursive: true });
for (const n of fs.readdirSync(cacheDir)) if (n.includes('.part')) fs.rmSync(path.join(cacheDir, n), { force: true });
const manifestFile = path.join(cacheDir, 'manifest.json');
let manifest = {};
try { manifest = JSON.parse(fs.readFileSync(manifestFile, 'utf8')); } catch {}
if (manifest.fps !== FPS || manifest.w !== W || manifest.h !== H) manifest = { fps: FPS, w: W, h: H, scenes: {} };
manifest.scenes ||= {};
const saveManifest = () => { fs.writeFileSync(manifestFile + '.part', JSON.stringify(manifest, null, 1)); fs.renameSync(manifestFile + '.part', manifestFile); };
const clipOf = (id) => path.join(cacheDir, `${id}.mp4`);
const forceAll = force.includes('all');

// —— browser workers ——
const pages = await Promise.all([...Array(WK)].map(() => openDemo(dir, { w: W, h: H })));
const procs = new Set();
const stop = () => { for (const p of procs) p.kill('SIGKILL'); };
// Any crash: stop the encoders first (otherwise their "no stream" complaints are the last lines anyone sees),
// then say what actually went wrong.
const crash = (e) => { stop(); console.error(`render: ${String(e?.message || e).split('\n')[0]}`); process.exit(1); };
process.on('uncaughtException', crash);
process.on('unhandledRejection', crash);
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => { stop(); process.exit(128 + (sig === 'SIGINT' ? 2 : 15)); });
const hash = (buf) => crypto.createHash('sha1').update(buf).digest('hex').slice(0, 16);
// Heavy styles under software WebGL can take tens of seconds per frame on a small machine (Impasto: ~15 s at
// 1080×1920 on 2 cores), well past Playwright's 30 s default, so a frame gets up to 10 minutes. A real hang is
// still caught by the render step's overall time limit.
const FRAME_TIMEOUT = 10 * 60_000;
async function frame(page, f) {
  await page.evaluate((t) => window.render(t), f / FPS);
  return page.screenshot({ type: 'jpeg', quality: 95, timeout: FRAME_TIMEOUT });
}
// A probe frame is drawn twice before it is captured: the first draw of a moment can differ slightly while the page is still
// loading images for it, so only the settled second draw is stable enough to compare between runs.
async function settled(page, f) {
  await page.evaluate((t) => window.render(t), f / FPS);
  return hash(await frame(page, f));
}
async function pool(jobs, fn) {
  let next = 0;
  await Promise.all(pages.map(async (p, w) => { while (next < jobs.length) { const j = jobs[next++]; await fn(p.page, j, w); } }));
}

const t0 = Date.now();
const secs = () => ((Date.now() - t0) / 1000).toFixed(0) + 's';

// 1) Which cached scenes are still the same? Draw only their probe frames and compare.
const candidates = scenes.filter((s) => {
  const m = manifest.scenes[s.id];
  return !forceAll && !force.includes(s.id) && m && m.a === s.a && m.b === s.b && fs.existsSync(clipOf(s.id));
});
const probeJobs = candidates.flatMap((s) => probes(s).map((f) => ({ s, f })));
const seen = new Map();
if (probeJobs.length) {
  console.log(`checking ${candidates.length} saved scene(s): ${probeJobs.length} probe frames`);
  await pool(probeJobs, async (page, { s, f }) => { (seen.get(s.id) || seen.set(s.id, {}).get(s.id))[f] = await settled(page, f); });
}
const same = new Set(candidates.filter((s) => {
  const old = manifest.scenes[s.id].probes || {}, now = seen.get(s.id) || {};
  return probes(s).every((f) => old[f] && old[f] === now[f]);
}).map((s) => s.id));
const todo = scenes.filter((s) => !same.has(s.id));
const todoFrames = todo.reduce((n, s) => n + s.b - s.a, 0);
console.log(`scenes: ${scenes.length} total, ${same.size} unchanged, ${todo.length} to draw (${todoFrames} of ${TOTAL} frames) with ${WK} worker(s)`);

// 2) Draw the scenes that changed, split into chunks the workers pull from a queue.
const chunkMax = Math.max(48, Math.ceil(todoFrames / WK));
const chunks = [];
for (const s of todo) {
  const n = Math.ceil((s.b - s.a) / chunkMax), size = Math.ceil((s.b - s.a) / n);
  for (let k = 0; k < n; k++) chunks.push({ s, k, a: s.a + k * size, b: Math.min(s.b, s.a + (k + 1) * size) });
}
const left = new Map(todo.map((s) => [s.id, chunks.filter((c) => c.s.id === s.id).length]));
const probeHashes = new Map(todo.map((s) => [s.id, {}]));
let drawn = 0, lastLog = 0;
const drawStart = Date.now();

function encodeChunk(c) {
  const file = path.join(cacheDir, `${c.s.id}.${c.k}.part.mp4`);
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '14', '-pix_fmt', 'yuv420p', path.basename(file)], { cwd: cacheDir, stdio: ['pipe', 'inherit', 'inherit'] });
  procs.add(ff);
  let dead = null, done;
  const closed = new Promise((r) => { done = r; });
  ff.on('close', (code) => { procs.delete(ff); done(code); });
  ff.on('error', (e) => { dead = e.code === 'ENOENT' ? 'ffmpeg is not installed (or not on PATH)' : e.message; done(-1); });
  ff.stdin.on('error', () => { dead ??= 'ffmpeg closed its input early'; });
  return { file, ff, closed, isDead: () => dead };
}

function joinClips(files, dest) {
  const listFile = dest + '.list.txt';
  fs.writeFileSync(listFile, files.map((f) => `file '${path.basename(f)}'`).join('\n'));
  try { execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', path.basename(listFile), '-c', 'copy', path.basename(dest)], { cwd: path.dirname(dest), stdio: ['ignore', 'inherit', 'inherit'] }); }
  finally { fs.rmSync(listFile, { force: true }); }
}

await pool(chunks, async (page, c, w) => {
  const enc = encodeChunk(c);
  const want = new Set(probes(c.s).filter((f) => f >= c.a && f < c.b));
  if (c.a > 0) await page.evaluate((t) => window.render(t), (c.a - 1) / FPS);   // start from the same state as an unbroken render
  for (let f = c.a; f < c.b; f++) {
    if (enc.isDead()) break;
    const buf = await frame(page, f);
    if (want.has(f)) { probeHashes.get(c.s.id)[f] = await settled(page, f); }
    if (!enc.ff.stdin.write(buf)) await Promise.race([new Promise((r) => enc.ff.stdin.once('drain', r)), enc.closed]);
    drawn++;
    if ((f - c.a) % 60 === 59) { const lost = await glLost(page); if (lost) { stop(); die(`the WebGL context (${lost}) was lost in scene ${c.s.id}: ${GL_LOST_HELP}`); } }
    if (Date.now() - lastLog > 30_000) {
      lastLog = Date.now();
      const rate = drawn / ((Date.now() - drawStart) / 1000), eta = rate > 0 ? Math.round((todoFrames - drawn) / rate / 60) : '?';
      console.log(`progress ${drawn}/${todoFrames} frames  ${secs()}  about ${eta} min left`);
    }
  }
  enc.ff.stdin.end();
  const code = await enc.closed;
  if (enc.isDead() || code !== 0) { stop(); die(`ffmpeg failed on scene ${c.s.id}: ${enc.isDead() || 'exit code ' + code}`); }
  // Last chunk of a scene: join its chunks into the scene clip and save it to the manifest.
  left.set(c.s.id, left.get(c.s.id) - 1);
  if (left.get(c.s.id) === 0) {
    const parts = chunks.filter((x) => x.s.id === c.s.id).map((x) => path.join(cacheDir, `${x.s.id}.${x.k}.part.mp4`));
    const tmp = path.join(cacheDir, `${c.s.id}.part.mp4`);
    if (parts.length === 1) fs.renameSync(parts[0], tmp); else { joinClips(parts, tmp); parts.forEach((p) => fs.rmSync(p, { force: true })); }
    fs.renameSync(tmp, clipOf(c.s.id));
    manifest.scenes[c.s.id] = { a: c.s.a, b: c.s.b, probes: probeHashes.get(c.s.id) };
    saveManifest();
    console.log(`scene ${c.s.id} done (${((c.s.b - c.s.a) / FPS).toFixed(1)}s)  ${secs()}`);
  }
});
await Promise.all(pages.map((p) => p.browser.close()));

// 3) Join every scene into the film; forget scenes that no longer exist.
const ids = new Set(scenes.map((s) => s.id));
for (const id of Object.keys(manifest.scenes)) if (!ids.has(id)) { delete manifest.scenes[id]; fs.rmSync(clipOf(id), { force: true }); }
saveManifest();
fs.mkdirSync(path.dirname(out), { recursive: true });
const tmpOut = path.join(cacheDir, 'film.part.mp4');
joinClips(scenes.map((s) => clipOf(s.id)), tmpOut);
fs.renameSync(tmpOut, out);
console.log(`done ${out}  ${TOTAL} frames, drew ${todoFrames}  ${secs()}`);
closeServer();
process.exit(0);
