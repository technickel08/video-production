// The Scrunch Hobo, drawn in the mid-century engine, true to the owner's photos:
// a slouchy pleated body wider at the bottom, a ruched (scrunched) padded top handle,
// and a chunky gunmetal curb chain draped across the front between the two handle rings.
// Local units: bottom-centre at (0,0), body ~480 wide × 295 tall, handle top at ~-565.
import { PAL, shape, ink, ellipse, spline, xform, rrect, TAU, clamp, lerp, reg, path, move } from './engine/toon.js';

export const BAGS = {
  burgundy: { body: '#8E2F40', shade: '#6C2231', light: '#B35565', pleat: '#5E1B28', line: PAL.ink },
  mint: { body: '#A9D7C3', shade: '#85BBA4', light: '#D3EEE2', pleat: '#6E9F89', line: PAL.ink },
  black: { body: '#33302F', shade: '#1F1C1C', light: '#5E5856', pleat: '#141212', line: '#141011' },
};
const METAL = '#64686D', METAL_L = '#C9CED1', METAL_D = '#3E4145';

const BODY = spline([[-196, -292], [-70, -277], [70, -277], [196, -292], [234, -182], [242, -74], [208, -12], [104, 2], [-104, 2], [-208, -12], [-242, -74], [-234, -182]], true, 8);
const HANDLE = spline([[-168, -300], [-158, -440], [-92, -540], [0, -566], [92, -540], [158, -440], [168, -300]], false, 10);

function sampleHandle(n, sq) {
  // centre line + normals; sq = { u, k } pinches the tube where it's squeezed
  const out = [], L = HANDLE.length - 1;
  for (let i = 0; i <= n; i++) {
    const f = i / n * L, j = Math.min(L - 1, Math.floor(f)), u = f - j;
    const a = HANDLE[j], b = HANDLE[j + 1];
    let x = a[0] + (b[0] - a[0]) * u, y = a[1] + (b[1] - a[1]) * u;
    let nx = -(b[1] - a[1]), ny = b[0] - a[0]; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
    const t = i / n;
    let r = 23 * (1 + 0.2 * Math.abs(Math.sin(t * Math.PI * 15)));
    if (sq && sq.k > 0) {
      const g = Math.exp(-(((t - sq.u) / 0.07) ** 2)), g2 = Math.exp(-(((Math.abs(t - sq.u) - 0.13) / 0.06) ** 2));
      r *= 1 - 0.5 * sq.k * g + 0.22 * sq.k * g2;
      y += 22 * sq.k * g;
    }
    out.push({ x, y, nx, ny, r, t });
  }
  return out;
}

function drawHandle(ctx, C, o, seed) {
  const S = sampleHandle(90, o.sq);
  const left = S.map(p => [p.x + p.nx * p.r, p.y + p.ny * p.r]), right = S.map(p => [p.x - p.nx * p.r, p.y - p.ny * p.r]).reverse();
  shape(ctx, [...left, ...right], { fill: C.body, line: 4, seed, grain: 0.25, breaks: 0.12, lineColor: C.line,
    shade: [{ pts: S.map(p => [p.x - p.nx * p.r * 0.2, p.y - p.ny * p.r * 0.2]).concat(right.slice().reverse().reverse()), color: C.shade, alpha: 0.9 }] });
  // the ruching: little gathered creases across the tube
  for (let i = 0; i < 15; i++) {
    const p = S[Math.round((i + 0.5) / 15 * 90)], r = p.r * 0.8, bow = 0.35;
    const tx = -p.ny, ty = p.nx;
    const a = [p.x + p.nx * r, p.y + p.ny * r], m = [p.x + tx * r * bow, p.y + ty * r * bow], b = [p.x - p.nx * r, p.y - p.ny * r];
    ink(ctx, spline([a, m, b], false, 5), 2.6, { color: C.pleat, seed: seed + 10 + i, taper: true, wob: 0.3 });
  }
  // a highlight running along the top of the tube
  ink(ctx, S.slice(8, 82).map(p => [p.x + p.nx * p.r * 0.5, p.y + p.ny * p.r * 0.5]), 3, { color: C.light, seed: seed + 40, breaks: 0.45, alpha: 0.8 });
  // leather tabs + metal rings at both ends
  for (const sd of [-1, 1]) {
    const x = 168 * sd, y = -300;
    shape(ctx, rrect(x - 16, y - 34, 32, 40, 8), { fill: C.shade, line: 3.2, seed: seed + 50 + sd, grain: 0.2, lineColor: C.line });
    ink(ctx, ellipse(x, y + 12, 16, 12, 24), 6, { closed: true, color: METAL_D, seed: seed + 60 + sd, wob: 0.1 });
    ink(ctx, ellipse(x, y + 12, 16, 12, 24, Math.PI * 1.1, Math.PI * 1.6), 2.5, { color: METAL_L, seed: seed + 62 + sd });
  }
}

function drawChain(ctx, C, o, seed) {
  // the drape: a sagging curve between the rings, swinging with o.swing (-1..1)
  const sw = o.swing || 0, n = 15;
  const P = spline([[-168, -288], [-110 + sw * 30, -222], [sw * 70, -196 + Math.abs(sw) * 14], [110 + sw * 30, -222], [168, -288]], false, 10);
  const L = P.length - 1;
  for (let i = 0; i < n; i++) {
    const f = (i + 0.5) / n * L, j = Math.min(L - 1, Math.floor(f)), u = f - j;
    const x = P[j][0] + (P[j + 1][0] - P[j][0]) * u, y = P[j][1] + (P[j + 1][1] - P[j][1]) * u;
    const a = Math.atan2(P[j + 1][1] - P[j][1], P[j + 1][0] - P[j][0]) + (i % 2 ? 0.55 : -0.55);
    const off = reg(seed + i, 0.5);
    const outer = ellipse(x, y, 17, 10.5, 20, 0, TAU, a);
    ctx.save(); path(ctx, move(outer, off[0] * 0.5, off[1] * 0.5)); ctx.fillStyle = METAL; ctx.fill(); ctx.restore();
    ctx.save(); path(ctx, ellipse(x, y, 8, 3.6, 14, 0, TAU, a)); ctx.fillStyle = C.shade; ctx.fill(); ctx.restore();
    ink(ctx, outer, 2.8, { closed: true, seed: seed + 100 + i, wob: 0.2 });
    ink(ctx, ellipse(x, y, 13, 7, 12, Math.PI * 1.05, Math.PI * 1.55, a), 2.4, { color: METAL_L, seed: seed + 130 + i, taper: true });
  }
}

// o: { col:'burgundy'|'mint'|'black', sq:{u,k}, swing, bulge, rot, shadow, behind:(ctx)=>{} }
export function drawBag(ctx, x, y, s = 1, o = {}) {
  const C = BAGS[o.col || 'burgundy'], seed = 300 + (o.seed || 0), b = o.bulge || 0;
  ctx.save(); ctx.translate(x, y); ctx.rotate(o.rot || 0); ctx.scale(s * (1 + b * 0.5), s * (1 - b * 0.35));
  if (o.shadow !== false) { ctx.save(); path(ctx, ellipse(14, 4, 250, 22, 40)); ctx.fillStyle = 'rgba(60,40,25,0.22)'; ctx.fill(); ctx.restore(); }
  if (o.behind) o.behind(ctx);
  shape(ctx, BODY, { fill: C.body, line: 4.4, seed, grain: 0.3, breaks: 0.12, lineColor: C.line,
    shade: [{ pts: ellipse(100, -40, 230, 120, 40, 0, TAU, -0.15), color: C.shade, alpha: 0.95 },
            { pts: ellipse(-130, -200, 46, 20, 24, 0, TAU, -0.4), color: C.light, alpha: 0.7 }] });
  // the pleats gathered at the top centre
  for (let i = -3; i <= 3; i++) ink(ctx, spline([[i * 24, -280], [i * 36, -232], [i * 56, -168 + Math.abs(i) * 8]], false, 5), 3, { color: C.pleat, seed: seed + 200 + i, taper: true, breaks: 0.15 });
  ink(ctx, spline([[-190, -282], [-70, -268], [70, -268], [190, -282]], false, 6), 2.5, { color: C.light, seed: seed + 220, breaks: 0.4, alpha: 0.7 });
  drawChain(ctx, C, o, seed + 400);
  drawHandle(ctx, C, o, seed + 600);
  ctx.restore();
}
// screen position of a point on the handle (t 0..1) for hands that grab it
export function handlePoint(x, y, s, t, o = {}) {
  const S = sampleHandle(90, o.sq), p = S[Math.round(clamp(t) * 90)], b = o.bulge || 0;
  return [x + p.x * s * (1 + b * 0.5), y + (p.y - p.r * 0.2) * s * (1 - b * 0.35)];
}
export const MOUTH_Y = -280, CHAIN_MID = [0, -200];
void lerp; void xform;
