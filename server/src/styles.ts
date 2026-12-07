import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { LIB_DIR } from './paths.ts';

export interface Style { slug: string; name: string; category: string; /** Marked ✦: draws with an image generator. */ needs_images?: boolean; }

/** Styles that need an image generator (`"needs": ["image-generation"]` in their style.json). */
function needsImages(slug: string): boolean {
  try { return (JSON.parse(fs.readFileSync(path.join(LIB_DIR, 'styles', slug, 'style.json'), 'utf8')).needs ?? []).includes('image-generation'); } catch { return false; }
}

/** Is an image generator set up for the library (its own check, cached for 10 minutes)? */
let imageCheck: { ok: boolean; at: number } | null = null;
export function imagesAvailable(): boolean {
  if (process.env.VA_IMAGE_GEN === '1') return true;
  if (process.env.VA_IMAGE_GEN === '0') return false;
  if (imageCheck && Date.now() - imageCheck.at < 10 * 60_000) return imageCheck.ok;
  let ok = false;
  try { execFileSync('python3', [path.join(LIB_DIR, 'core', 'image', 'gen_image.py'), '--check'], { cwd: LIB_DIR, stdio: 'ignore', timeout: 20_000 }); ok = true; } catch {}
  imageCheck = { ok, at: Date.now() };
  return ok;
}
/** Can this machine make a film in this style? */
export const styleUsable = (slug: string) => !needsImages(slug) || imagesAvailable();

let cache: Style[] | null = null;

/** Styles from the Lemo-Opuscar library's index (styles/README.md). */
export function listStyles(): Style[] {
  if (cache) return cache;
  const file = path.join(LIB_DIR, 'styles', 'README.md');
  if (!fs.existsSync(file)) return [];
  const out: Style[] = [];
  let category = '';
  for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
    const h = line.match(/^##\s+(.+?)(?:\s+·.*)?$/);
    if (h) { category = h[1].trim(); continue; }
    const r = line.match(/^\|\s*([^|]+?)\s*\|\s*[^|]*\|\s*\[`([a-z0-9-]+)`\]/);
    if (r && category) out.push({ name: r[1], slug: r[2], category, needs_images: needsImages(r[2]) });
  }
  cache = out;
  return out;
}

/** The styles offered to the script step. Styles this machine can't make (✦ without an image generator) are left out. */
export function styleListText(allowed: string[]): string {
  const usable = (s: Style) => !s.needs_images || imagesAvailable();
  let styles = listStyles().filter((s) => (!allowed.length || allowed.includes(s.slug)) && usable(s));
  // Only unusable styles allowed: offer the whole usable library rather than a style that can't be made.
  if (!styles.length && allowed.length) styles = listStyles().filter(usable);
  if (!styles.length) return allowed.length ? allowed.map((s) => `- ${s}`).join('\n') : '- choose any style from the library';
  return styles.map((s) => `- \`${s.slug}\` — ${s.name} (${s.category})`).join('\n');
}
