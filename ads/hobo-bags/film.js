// "Operating Instructions" — a 60 s ad for the Scrunch Hobo bag, mid-century cartoon style, 1080×1920.
// One timeline (SEC, VO, events at 120 BPM) drives picture, sound events and captions.
import { PAL, setClock, shape, plane, ink, rays, ellipse, rect, rrect, spline, star, sparkle, text, fit, measure, arrow, dashed,
  paperFinish, kidney, boomerang, clamp, lerp, seg, ss, eo, eio, back, twos, TAU, xform } from './engine/toon.js';
import { drawHand } from './engine/chars.js';
import { drawBag, handlePoint, BAGS } from './bag.js';

const W = 1080, H = 1920;
export const BPM = 120, BEAT = 0.5, BAR = 2;
export const DUR = 60.0;
const COL = { paper: '#F2E6CC', ink: PAL.ink, mustard: '#E3B23C', coral: '#E07A5F', sage: '#B4BC78', pink: '#F0B4A8', blue: '#9DB4D0',
  turq: '#86C6BE', red: '#C9432F', accent: PAL.coral, sleeve: '#3B4766' };
const STEPC = [COL.blue, COL.sage, COL.turq];

export const SEC = [
  { id: 'intro', t0: 0, t1: 6 }, { id: 'title', t0: 6, t1: 10 }, { id: 's1', t0: 10, t1: 20, i: 0 }, { id: 's2', t0: 20, t1: 29, i: 1 },
  { id: 's3', t0: 29, t1: 40, i: 2 }, { id: 'pick', t0: 40, t1: 51.3 }, { id: 'prod', t0: 51.3, t1: DUR },
];
export const VO = [
  { id: 'l1', t: 1.0, text: 'Congratulations. You are now the owner of a bag.' },
  { id: 'l2', t: 6.4, text: 'Please read these instructions carefully.' },
  { id: 'l3', t: 10.3, text: 'Step 1. The handle. Give it a squeeze.' },
  { id: 'l4', t: 14.0, text: 'Soft. Ruched. It has done more crunches than you.' },
  { id: 'l5', t: 20.3, text: 'Step 2. The chain. Jewellery, for your bag.' },
  { id: 'l6', t: 24.6, text: 'Your bag deserves nice things too.' },
  { id: 'l7', t: 29.3, text: 'Step 3. Pack the essentials.' },
  { id: 'l8', t: 32.0, text: 'Phone. Keys. Wallet. Lipstick.' },
  { id: 'l9', t: 35.3, text: 'A baguette. Your bag does not judge.' },
  { id: 'l10', t: 40.3, text: 'Finally, the hard part. Choose a colour.' },
  { id: 'l11', t: 43.0, text: 'Burgundy, for meetings. Mint, for weekends. Black, for everything else.' },
  { id: 'l12', t: 48.0, text: "Can't decide? Then don't." },
  { id: 'l13', t: 51.8, text: 'The Scrunch Hobo. Pick your colour. Or all three.' },
  { id: 'l14', t: 55.5, text: 'Congratulations.' },
];
let VD = {}, IMG = {};
export function setup(durs, imgs) { VD = durs || {}; IMG = imgs || {}; buildEvents(); }
export function srtCues() {
  return VO.map((v, i) => {
    const d = VD[v.id] ?? v.text.split(' ').length / 2.8, nx = VO[i + 1];
    let t1 = v.t + Math.max(1.8, d + 0.6, v.text.length / 14 + 1);
    if (nx) t1 = Math.min(t1, nx.t - 0.1); else t1 = Math.min(t1, DUR - 0.3);
    return { t0: v.t, t1: Math.max(t1, v.t + d + 0.5), text: v.text };
  });
}
const sec = id => SEC.find(s => s.id === id);
export function section(t) { return SEC.find(s => t >= s.t0 && t < s.t1) || SEC[SEC.length - 1]; }

// ---------------------------------------------------------------- helpers
function cam(ctx, c) { ctx.translate(W / 2, H / 2); ctx.scale(c.z, c.z); ctx.translate(-c.cx, -c.cy); }
const w2s = (x, y, c) => [W / 2 + (x - c.cx) * c.z, H / 2 + (y - c.cy) * c.z];
function bg(ctx, col) { ctx.fillStyle = col; ctx.fillRect(-4000, -4000, 9080, 9920); }
const pop = (t, t0, d = 0.28) => back(seg(t, t0, t0 + d), 1.9);
const hx = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const mix = (a, b, k) => { const A = hx(a), B = hx(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
const tint = (c, k) => mix(c, '#FFFFFF', k), shade = (c, k) => mix(c, '#2B2420', k);
function floor(ctx, col, y) {
  plane(ctx, rect(-2000, y, 5000, 2000), shade(col, 0.16), { grain: 0.3 });
  ink(ctx, [[-300, y], [420, y + 1]], 4, { breaks: 0.3, seed: 801 }); ink(ctx, [[520, y + 1], [1500, y]], 4, { breaks: 0.3, seed: 802 });
}
let TX = [];
function say(ctx, id, str, x, y, o) {
  text(ctx, str, x, y, o);
  const w = measure(ctx, str, o.font, o.track || 0) * (o.maxW && measure(ctx, str, o.font, o.track || 0) > o.maxW ? o.maxW / measure(ctx, str, o.font, o.track || 0) : 1), px = parseFloat(o.font.match(/(\d+)px/)[1]);
  const x0 = o.align === 'center' ? x - w / 2 : o.align === 'right' ? x - w : x;
  const m = ctx.getTransform(), P = [[x0, y - px * 0.8], [x0 + w, y + px * 0.25]].map(([a, b]) => [m.a * a + m.c * b + m.e, m.b * a + m.d * b + m.f]);
  if ((ctx.globalAlpha ?? 1) > 0.5) TX.push({ id, text: str, pass: !!o.pass, x0: Math.min(P[0][0], P[1][0]), y0: Math.min(P[0][1], P[1][1]), x1: Math.max(P[0][0], P[1][0]), y1: Math.max(P[0][1], P[1][1]) });
}
const sayOrText = (ctx, k, id, str, x, y, o) => (k > 0.95 ? say : (c, _i, s2, a, b, oo) => text(c, s2, a, b, oo))(ctx, id, str, x, y, o);
function tag(ctx, t, t0, id, str, x, y, o = {}) {
  const k = pop(t, t0); if (k <= 0) return;
  const font = `500 ${o.px || 40}px Jost`, w = measure(ctx, str, font) + 104, h = 80;
  const X = o.align === 'right' ? x - w : o.align === 'center' ? x - w / 2 : x;
  ctx.save(); ctx.translate(X + w / 2, y + h / 2); ctx.scale(k, k); ctx.rotate(o.rot || 0); ctx.translate(-(X + w / 2), -(y + h / 2));
  shape(ctx, rrect(X, y, w, h, 14), { fill: COL.paper, line: 3.6, seed: 710, grain: 0.15, off: [6, 5] });
  star(ctx, X + 40, y + h / 2, 18, { n: 8, inner: 0.42, fill: o.star || COL.accent, off: [0, 0], rot: t * 0.6 });
  sayOrText(ctx, k, id, str, X + 70, y + h / 2 + 14, { font, fill: COL.ink, pass: o.pass });
  ctx.restore();
}
function callout(ctx, t, t0, cx, cy, r, inner, bgc, leader, t1 = 1e9) {
  const k = back(seg(t, t0, t0 + 0.32), 1.5) * (1 - eio(seg(t, t1, t1 + 0.25))); if (k <= 0.01) return;
  const R = r * k;
  if (leader) { const a = Math.atan2(leader[1] - cy, leader[0] - cx); dashed(ctx, [[cx + Math.cos(a) * (R + 14), cy + Math.sin(a) * (R + 14)], leader], 4, 14, 10, -t * 40, COL.ink, clamp(k)); shape(ctx, ellipse(leader[0], leader[1], 9, 9, 12), { fill: COL.ink, line: 0, off: [0, 0], grain: 0 }); }
  shape(ctx, ellipse(cx, cy, R + 16, R + 16, 72), { fill: COL.paper, line: 4.5, seed: 720, grain: 0.15, breaks: 0.05 });
  ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.clip();
  ctx.fillStyle = bgc; ctx.fillRect(cx - R, cy - R, 2 * R, 2 * R);
  ctx.translate(cx, cy); ctx.scale(k, k); inner(ctx); ctx.restore();
  ink(ctx, ellipse(cx, cy, R, R, 72), 4, { closed: true, seed: 721, breaks: 0.1 });
}
function medallionAt(ctx, t, tStamp, x, y, i, r = 110) {
  const k = pop(t, tStamp, 0.24); if (k <= 0) return;
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.rotate((1 - k) * 0.4);
  star(ctx, 0, 0, r * 1.2, { n: 16, inner: 0.84, fill: PAL.white, off: [0, 0], rot: i * 0.2 });
  shape(ctx, ellipse(0, 0, r, r, 64), { fill: STEPC[i], line: 5, seed: 730 + i, grain: 0.3 });
  text(ctx, String(i + 1), 0, r * 0.38, { font: `${Math.round(r * 1.1)}px Slab`, fill: COL.ink, plate: PAL.white, off: [5, 5], align: 'center' });
  ctx.restore();
}
function stepHeader(ctx, t, s, label) {
  const k = eo(seg(twos(t), s.t0 + 0.05, s.t0 + 0.4)); if (k <= 0) return;
  ctx.save(); ctx.translate(-(1 - k) * 700, 0);
  shape(ctx, ellipse(120, 170, 58, 58, 40), { fill: COL.ink, line: 0, seed: 700, grain: 0.1, off: [0, 0] });
  text(ctx, String(s.i + 1), 120, 194, { font: '66px Slab', fill: COL.paper, align: 'center' });
  text(ctx, `STEP ${s.i + 1} OF 3`, 202, 140, { font: '600 26px Jost', fill: COL.ink, track: 6 });
  sayOrText(ctx, k, 'hdr' + s.i, label, 200, 216, { font: '76px Slab', fill: COL.ink, plate: PAL.white, off: [4, 4] });
  ctx.restore();
}
// an arm from off-frame: sleeve ribbon to the wrist + glove hand
function arm(ctx, from, hx_, hy, a, kind, k = 2.1, side = -1) {
  const dx = Math.cos(a), dy = Math.sin(a);
  const wr = [hx_ - dx * 6 * k, hy - dy * 6 * k];
  const sl = spline([from, [lerp(from[0], wr[0], 0.55) - dx * 40, lerp(from[1], wr[1], 0.55) + 40], wr], false, 8);
  ink(ctx, sl, 30 * k, { seed: 890, taper: false, wob: 0.06 });
  ink(ctx, sl.map(([x, y]) => [x + 5, y + 4]), 21 * k, { seed: 891, taper: false, wob: 0.05, color: COL.sleeve });
  ink(ctx, [[wr[0] - dy * 13 * k, wr[1] + dx * 13 * k], [wr[0] + dy * 13 * k, wr[1] - dx * 13 * k]], 4, { seed: 892, taper: false, color: PAL.white });
  drawHand(ctx, hx_, hy, a, kind, side, k);
}
const imp = (t, t0, f = 9, d = 5) => t < t0 ? 0 : Math.sin((t - t0) * f) * Math.exp(-(t - t0) * d);

// ---------------------------------------------------------------- INTRO: the bag lands
const BX = 540, BY = 1330, BS = 1.45;
function sceneIntro(ctx, t) {
  const c = { cx: 540, cy: 960, z: lerp(1.0, 1.06, ss(t / 6)) };
  bg(ctx, COL.mustard);
  ctx.save(); cam(ctx, c);
  rays(ctx, 540, 1000, 30, 1600, tint(COL.mustard, 0.3), { rot: t * 0.04, alpha: 0.5 });
  floor(ctx, COL.mustard, BY);
  shape(ctx, kidney(820, 520, 150, 0.2), { fill: tint(COL.mustard, 0.35), line: 0, grain: 0.2, off: [0, 0] });
  shape(ctx, boomerang(230, 640, 110, -0.3), { fill: shade(COL.mustard, 0.1), line: 0, grain: 0.2, off: [0, 0] });
  sparkle(ctx, 860, 380, 34, { fill: PAL.white, rot: 0.2 }); sparkle(ctx, 170, 980, 22, { fill: PAL.white });
  const fall = seg(t, 0, 0.5), y = t < 0.5 ? lerp(-500, BY, fall * fall) : BY;
  const land = imp(t, 0.5, 26, 7);
  drawBag(ctx, BX, y, BS, { col: 'burgundy', bulge: t < 0.5 ? -0.08 : land * 0.16, swing: imp(t, 0.5, 9, 2.4) * 0.8, shadow: t > 0.4 });
  if (t > 0.5 && t < 0.9) for (let i = 0; i < 6; i++) { const a = Math.PI + i * Math.PI / 5, r = 300 + 120 * eo(seg(t, 0.5, 0.9)); ink(ctx, [[BX + Math.cos(a) * r, BY - 20 + Math.sin(a) * r * 0.2], [BX + Math.cos(a) * (r + 50), BY - 20 + Math.sin(a) * (r + 50) * 0.2]], 5, { seed: 820 + i }); }
  ctx.restore();
  // Fig. 1: a bag — the manual's label, with a leader arrow
  const ka = eo(seg(t, 3.3, 3.8));
  if (ka > 0) arrow(ctx, w2s(330, 560, c), w2s(380, 820, c), { u: ka, bend: 0.25, fill: COL.coral, head: 34 });
  tag(ctx, t, 3.3, 'fig1', 'Fig. 1: A bag.', 110, 420, { rot: -0.03 });
  return { focus: w2s(BX, BY - 200 * BS, c) };
}

// ---------------------------------------------------------------- TITLE: Operating Instructions
function sceneTitle(ctx, t) {
  bg(ctx, COL.paper);
  rays(ctx, 540, 900, 30, 1600, tint(COL.mustard, 0.3), { rot: t * 0.05, alpha: 0.55 });
  const k1 = pop(t, 6.4, 0.3), k2 = pop(t, 6.6, 0.32), k3 = pop(t, 6.8, 0.3), k4 = pop(t, 7.0, 0.3);
  if (k1 > 0) { ctx.save(); ctx.translate(540, 470); ctx.scale(k1, k1); ctx.rotate(-0.04); sayOrText(ctx, k1, 'op', 'Operating', 0, 0, { font: '700 150px Oleo', fill: COL.ink, plate: COL.coral, off: [6, 5], align: 'center' }); ctx.restore(); }
  if (k2 > 0) { ctx.save(); ctx.translate(540, 650); ctx.scale(k2, k2); sayOrText(ctx, k2, 'ins', 'INSTRUCTIONS', 0, 0, { font: '112px Slab', fill: COL.ink, plate: PAL.white, off: [7, 6], align: 'center', maxW: 960 }); ctx.restore(); }
  if (k3 > 0) { ctx.save(); ctx.translate(540, 760); ctx.scale(k3, k3); sayOrText(ctx, k3, 'fy', 'for your new bag', 0, 0, { font: '600 46px Jost', fill: COL.ink, align: 'center', track: 6 }); ctx.restore(); }
  if (k4 > 0) {
    ctx.save(); ctx.translate(540, 900); ctx.scale(k4, k4); ctx.rotate(0.02);
    shape(ctx, rrect(-370, -52, 740, 82, 41), { fill: COL.coral, line: 3.5, seed: 840, grain: 0.2 });
    sayOrText(ctx, k4, 'prc', 'PLEASE READ CAREFULLY', 0, 4, { font: '600 36px Jost', fill: PAL.white, align: 'center', track: 7 });
    ctx.restore();
  }
  star(ctx, 150, 330, 50, { n: 12, inner: 0.5, fill: COL.coral, rot: t * 0.4 });
  star(ctx, 940, 1080, 40, { n: 10, inner: 0.5, fill: COL.mustard, rot: -t * 0.4 });
  sparkle(ctx, 900, 300, 34, { fill: COL.ink }); sparkle(ctx, 160, 1150, 24, { fill: COL.ink });
  const kb = back(seg(t, 6.2, 6.6), 1.6);
  drawBag(ctx, 540, 1560 + (1 - kb) * 700, 0.95, { col: 'burgundy', swing: Math.sin(t * 2.4) * 0.15 });
  medallionAt(ctx, t, 9.5, 540, 1320, 0);
  return { focus: [540, 1320] };
}

// ---------------------------------------------------------------- STEP 1: the handle (squeeze)
const SQUEEZES = [12.0, 15.5, 16.0, 16.5, 17.0];
function squeezeK(t) { let k = 0; for (const s of SQUEEZES) { const u = twos(t) - s; if (u > -0.1 && u < 0.45) k = Math.max(k, u < 0 ? -0.15 * ss((u + 0.1) / 0.1) : u < 0.12 ? eo(u / 0.12) : 1 - ss((u - 0.12) / 0.33)); } return k; }
function sceneS1(ctx, t, s) {
  const c = { cx: 540, cy: 960, z: lerp(1.0, 1.05, ss(seg(t, 10, 20))) };
  bg(ctx, tint(COL.blue, 0.2));
  ctx.save(); cam(ctx, c);
  floor(ctx, COL.blue, BY);
  shape(ctx, kidney(860, 560, 140, 0.1), { fill: tint(COL.blue, 0.45), line: 0, grain: 0.2, off: [0, 0] });
  const k = squeezeK(t), sq = { u: 0.5, k: Math.max(0, k) };
  const bob = Math.max(0, k) * 0.05;
  drawBag(ctx, BX, BY, BS, { col: 'burgundy', sq, bulge: -bob, swing: imp(t, 12.1, 8, 3) * 0.3 });
  // the hand comes in from the upper right, grips the top of the handle
  const reach = eo(seg(twos(t), 11.3, 11.9)) * (1 - eio(seg(twos(t), 18.4, 19.0)));
  if (reach > 0) {
    const [gx, gy] = handlePoint(BX, BY, BS, 0.5, { sq });
    const hxp = lerp(1300, gx + 18, reach), hyp = lerp(150, gy - 40 + k * 10, reach);
    arm(ctx, [1400, -100], hxp, hyp, 2.1, k > 0.2 ? 'grip' : 'open', 2.3);
  }
  ctx.restore();
  stepHeader(ctx, t, s, 'The Handle');
  // squeeze lines
  if (k > 0.5) { const [gx, gy] = w2s(...handlePoint(BX, BY, BS, 0.5, { sq }), c); for (let i = 0; i < 3; i++) { const a = -2.6 + i * 0.5; ink(ctx, [[gx + Math.cos(a) * 110, gy + Math.sin(a) * 110], [gx + Math.cos(a) * 160, gy + Math.sin(a) * 160]], 5, { seed: 830 + i }); } }
  // call-out on the ruching
  const lead = w2s(...handlePoint(BX, BY, BS, 0.22), c);
  callout(ctx, t, 14.2, 820, 1420, 200, g => {
    g.save(); g.scale(2.4, 2.4); g.translate(150, 430); drawBag(g, 0, 0, 1, { col: 'burgundy', shadow: false, sq }); g.restore();
  }, tint(COL.mustard, 0.3), lead, 18.6);
  tag(ctx, t, 14.5, 's1tag', 'Soft ruched handle', 60, 1430, {});
  // the crunch counter
  const n = SQUEEZES.slice(1).filter(x => t >= x + 0.06).length;
  if (t > 15.4) tag(ctx, t, 15.4, 's1cnt', `Crunches today: ${(1000 + n).toLocaleString('en-US')}`, 60, 1540, { star: COL.mustard, pass: true });
  medallionAt(ctx, t, 19.5, ...w2s(BX, BY - 150 * BS, c), 1);
  return { focus: w2s(BX, BY - 150 * BS, c) };
}

// ---------------------------------------------------------------- STEP 2: the chain
function sceneS2(ctx, t, s) {
  const tilt = ss(seg(t, 20, 29));
  const c = { cx: 540, cy: lerp(960, 1000, tilt), z: lerp(1.0, 1.06, tilt) };
  bg(ctx, tint(COL.sage, 0.25));
  ctx.save(); cam(ctx, c);
  floor(ctx, COL.sage, BY);
  shape(ctx, boomerang(860, 560, 130, 0.4), { fill: tint(COL.sage, 0.5), line: 0, grain: 0.2, off: [0, 0] });
  const swing = clamp(imp(t, 21.05, 7, 1.1) * 1.3 + imp(t, 25.6, 9, 2.5) * 0.4, -1, 1);
  drawBag(ctx, BX, BY, BS, { col: 'burgundy', swing });
  // the flick: point finger draws back (anticipation), flicks, lifts away
  const inn = eo(seg(twos(t), 20.3, 20.8)) * (1 - eio(seg(twos(t), 22.2, 22.8)));
  if (inn > 0) {
    const tip = [BX - 120 * BS, BY - 230 * BS];
    const pull = t > 20.7 && t < 21.0 ? -30 * ss(seg(t, 20.7, 20.95)) : 0, fl = t >= 21.0 ? 60 * eo(seg(t, 21.0, 21.15)) * (1 - ss(seg(t, 21.2, 21.8))) : 0;
    arm(ctx, [-300, 1900], lerp(-200, tip[0] - 90 + pull + fl, inn), lerp(1800, tip[1] + 40, inn), -0.35, 'point', 2.3, 1);
  }
  ctx.restore();
  stepHeader(ctx, t, s, 'The Chain');
  // a jingle of sparkles on the flick
  if (t > 21.0 && t < 22.2) [[300, 960], [560, 880], [780, 990]].forEach(([x, y], i) => sparkle(ctx, ...w2s(x, y, c), 30 * pop(t, 21.05 + i * 0.08) * (1 - seg(t, 21.8, 22.2)), { fill: PAL.white, rot: t * 2 + i }));
  const lead = w2s(BX, BY - 200 * BS, c);
  callout(ctx, t, 21.7, 760, 1460, 190, g => {
    g.save(); g.scale(3.4, 3.4); g.translate(0, 205); drawBag(g, 0, 0, 1, { col: 'burgundy', shadow: false, swing: swing * 0.5 }); g.restore();
    sparkle(g, -80, -60, 26, { fill: PAL.white, rot: t }); sparkle(g, 90, 40, 20, { fill: PAL.white, rot: -t });
  }, tint(COL.mustard, 0.3), lead, 28.0);
  tag(ctx, t, 22.1, 's2tag', 'Chunky gunmetal chain', 40, 1470, { align: 'left' });
  // "nice things": the FANCY stamp
  const ks = pop(t, 25.6, 0.2);
  if (ks > 0) {
    ctx.save(); ctx.translate(...w2s(780, 600, c)); ctx.rotate(0.14); const z = lerp(1.6, 1, clamp(ks)); ctx.scale(z, z); ctx.globalAlpha = 0.93;
    star(ctx, 0, -10, 150, { n: 14, inner: 0.72, fill: PAL.white, line: 3.5, off: [6, 5] });
    say(ctx, 'fancy', 'FANCY.', 0, 18, { font: '64px Slab', fill: COL.red, align: 'center' });
    ctx.restore();
  }
  medallionAt(ctx, t, 28.5, ...w2s(BX, BY - 150 * BS, c), 2);
  return { focus: w2s(BX, BY - 150 * BS, c) };
}

// ---------------------------------------------------------------- STEP 3: capacity (items vanish; the baguette)
const ITEMS = [{ k: 'phone', t: 32.0 }, { k: 'keys', t: 32.28 }, { k: 'wallet', t: 32.62 }, { k: 'lipstick', t: 33.06 }];
function drawItem(ctx, kind, x, y, a, s = 1) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.scale(s, s);
  if (kind === 'phone') { shape(ctx, rrect(-42, -80, 84, 160, 14), { fill: '#3B4766', line: 4, seed: 501 }); shape(ctx, rrect(-32, -66, 64, 122, 6), { fill: '#B5C8DE', line: 0, seed: 502, off: [0, 0] }); sparkle(ctx, 8, -20, 16, { fill: PAL.white }); }
  else if (kind === 'keys') { ink(ctx, ellipse(0, -30, 26, 26, 24), 7, { closed: true, color: '#8E9894', seed: 503 }); for (const [dx, r] of [[-10, 0.3], [14, -0.2]]) { ctx.save(); ctx.translate(dx, 0); ctx.rotate(r); shape(ctx, [[-7, -6], [7, -6], [7, 70], [16, 70], [16, 82], [7, 82], [7, 92], [-7, 92]], { fill: '#E3B23C', line: 3, seed: 504 }); shape(ctx, ellipse(0, -8, 18, 18, 20), { fill: '#E3B23C', line: 3, seed: 505 }); ctx.restore(); } }
  else if (kind === 'wallet') { shape(ctx, rrect(-80, -52, 160, 104, 12), { fill: '#C9955D', line: 4, seed: 506 }); shape(ctx, [[-80, -20], [80, -20], [80, 20], [10, 20], [10, 0], [-80, 0]], { fill: '#A2713F', line: 3, seed: 507 }); }
  else if (kind === 'lipstick') { shape(ctx, rrect(-20, -10, 40, 80, 6), { fill: '#C9A13A', line: 3.5, seed: 508 }); shape(ctx, [[-14, -10], [-14, -50], [14, -66], [14, -10]], { fill: COL.red, line: 3.5, seed: 509 }); }
  else if (kind === 'baguette') {
    const B = xform(spline([[-34, -250], [0, -270], [34, -250], [40, 0], [34, 250], [0, 270], [-34, 250], [-40, 0]], true, 8), 0, 0);
    shape(ctx, B, { fill: '#D9A35A', line: 4.5, seed: 510, shade: [{ pts: ellipse(20, 0, 30, 270, 30), color: '#B98336', alpha: 0.8 }] });
    for (let i = -3; i <= 3; i++) ink(ctx, [[-22, i * 64 - 16], [22, i * 64 + 16]], 5, { color: '#F1D49A', seed: 511 + i });
  }
  ctx.restore();
}
function sceneS3(ctx, t, s) {
  const p = ss(seg(t, 29, 40));
  const c = { cx: 540, cy: lerp(960, 1010, p), z: lerp(1.0, 1.08, p) };
  bg(ctx, tint(COL.turq, 0.25));
  ctx.save(); cam(ctx, c);
  floor(ctx, COL.turq, BY);
  shape(ctx, kidney(220, 560, 140, -0.2), { fill: tint(COL.turq, 0.5), line: 0, grain: 0.2, off: [0, 0] });
  sparkle(ctx, 880, 470, 28, { fill: PAL.white });
  let bul = 0;
  ITEMS.forEach(it => { bul += imp(t, it.t + 0.42, 20, 8) * 0.12; });
  bul += imp(t, 36.95, 16, 5) * 0.1;
  const mouth = [BX, BY - 282 * BS];
  const behind = g => {
    g.save(); g.scale(1 / BS, 1 / BS); g.translate(-BX, -BY);   // back to world units
    for (const it of ITEMS) {
      const u = seg(t, it.t - 0.05, it.t + 0.42); if (u <= 0 || t > it.t + 1.0) continue;
      const x = lerp(1250, mouth[0] + 20, u), y = lerp(350, mouth[1] - 40, u) - Math.sin(u * Math.PI) * 260 + (u >= 1 ? 300 * seg(t, it.t + 0.42, it.t + 0.75) : 0);
      drawItem(g, it.k, x, y, (1 - u) * 3.2, 1.1);
    }
    // the baguette: arrives upright over the mouth, hovers, then sinks slowly, completely
    const bu = eo(seg(twos(t), 35.35, 35.85));
    if (bu > 0 && t < 37.3) {
      const sink = eio(seg(t, 36.0, 37.0)) * 760;
      drawItem(g, 'baguette', lerp(1300, mouth[0], bu), lerp(200, mouth[1] - 270, bu) + sink, (1 - bu) * -1.2, 1.15);
    }
    g.restore();
  };
  drawBag(ctx, BX, BY, BS, { col: 'burgundy', bulge: bul, behind });
  ctx.restore();
  stepHeader(ctx, t, s, 'The Capacity');
  // a manual arrow points at the mouth while the items rain in
  const ka = eo(seg(t, 31.4, 31.9)) * (1 - seg(t, 34.3, 34.5));
  if (ka > 0) arrow(ctx, w2s(170, 700, c), w2s(330, 860, c), { u: ka, bend: -0.2, fill: COL.mustard, bob: (t * 2) % 1 });
  tag(ctx, t, 37.0, 's3tag', 'Capacity: generous', 540, 1450, { align: 'center' });
  tag(ctx, t, 37.3, 's3tag2', 'Judgement: none', 540, 1560, { align: 'center', star: COL.mustard });
  return { focus: w2s(BX, BY - 150 * BS, c) };
}

// ---------------------------------------------------------------- PICK: choose a colour (the real photos)
const CROP = { burgundy: [110, 370, 470, 580], mint: [110, 420, 470, 580], black: [330, 310, 470, 580] };
const BANDS = [
  { col: 'burgundy', name: 'BURGUNDY', mood: 'for meetings', t: 43.0, bg: COL.mustard },
  { col: 'mint', name: 'MINT', mood: 'for weekends', t: 44.7, bg: COL.pink },
  { col: 'black', name: 'BLACK', mood: 'for everything else', t: 45.84, bg: COL.blue },
];
const BAND_Y0 = 380, BAND_H = 430;
function photo(ctx, col, x, y, w, h, seed) {
  shape(ctx, rrect(x - 14, y - 14, w + 28, h + 28, 16), { fill: PAL.white, line: 4, seed, grain: 0.1 });
  const im = IMG[col];
  ctx.save(); ctx.beginPath(); ctx.roundRect(x, y, w, h, 8); ctx.clip();
  if (im) { const [sx, sy, sw, sh] = CROP[col]; ctx.drawImage(im, sx, sy, sw, sh, x, y, w, h); } else { ctx.fillStyle = BAGS[col].body; ctx.fillRect(x, y, w, h); }
  ctx.restore();
  ink(ctx, rrect(x, y, w, h, 8), 3, { closed: true, seed: seed + 1, breaks: 0.1 });
}
function scenePick(ctx, t) {
  bg(ctx, COL.paper);
  rays(ctx, 540, 200, 30, 1400, tint(COL.coral, 0.6), { rot: t * 0.04, alpha: 0.35 });
  const kh = pop(t, 40.35, 0.3), kc = pop(t, 41.6, 0.3);
  if (kh > 0) { ctx.save(); ctx.translate(540, 150); ctx.scale(kh, kh); sayOrText(ctx, kh, 'hp', 'Finally, the hard part:', 0, 0, { font: '600 40px Jost', fill: COL.ink, align: 'center', track: 3 }); ctx.restore(); }
  if (kc > 0) { ctx.save(); ctx.translate(540, 290); ctx.scale(kc, kc); ctx.rotate(-0.03); sayOrText(ctx, kc, 'cc', 'Choose a colour.', 0, 0, { font: '700 112px Oleo', fill: COL.ink, plate: COL.coral, off: [6, 5], align: 'center' }); ctx.restore(); }
  BANDS.forEach((b, i) => {
    const k = eio(seg(t, b.t - 0.15, b.t + 0.2)); if (k <= 0) return;
    const y = BAND_Y0 + i * BAND_H, x0 = W * (1 - k);
    ctx.save(); ctx.translate(x0, 0);
    plane(ctx, rect(0, y, W, BAND_H), b.bg, { grain: 0.3 });
    ink(ctx, [[0, y], [W, y]], 5, { seed: 970 + i, breaks: 0.2 });
    photo(ctx, b.col, 60, y + 40, 290, 358, 975 + i * 3);
    sayOrText(ctx, k, 'bn' + i, b.name, 400, y + 190, { font: '88px Slab', fill: COL.ink, plate: PAL.white, off: [5, 5], maxW: 620 });
    sayOrText(ctx, k, 'bm' + i, b.mood, 404, y + 290, { font: '700 64px Oleo', fill: COL.ink, maxW: 620 });
    sparkle(ctx, 980, y + 70, 24, { fill: PAL.white, rot: t + i });
    ctx.restore();
  });
  ink(ctx, [[0, BAND_Y0 + 3 * BAND_H], [W, BAND_Y0 + 3 * BAND_H]], 5, { seed: 979, breaks: 0.2 });
  // the indecisive hand: ping-pong between the bands, then ALL THREE
  const hk = eo(seg(twos(t), 46.6, 47.0));
  if (hk > 0) {
    const stops = [1, 0, 2, 1, 0, 2], i = clamp(Math.floor((twos(t) - 47.0) / 0.27), 0, 5);
    const tgt = BAND_Y0 + BAND_H * (stops[i] + 0.5) - 40;
    const prev = BAND_Y0 + BAND_H * ((i ? stops[i - 1] : 1) + 0.5) - 40;
    const u = eo(seg(twos(t) - 47.0 - i * 0.27, 0, 0.14));
    const yy = t < 47.0 ? BAND_Y0 + BAND_H * 1.5 - 40 : t > 48.62 ? lerp(tgt, BAND_Y0 + BAND_H * 1.5 - 40, eo(seg(t, 48.62, 49.0))) : lerp(prev, tgt, u);
    arm(ctx, [1400, yy + 260], lerp(1250, 900, hk), yy, Math.PI, t > 49.0 ? 'open' : 'point', 2.3, 1);
  }
  const ks = pop(t, 49.06, 0.2);
  if (ks > 0) {
    ctx.save(); ctx.translate(540, BAND_Y0 + BAND_H * 1.5); ctx.rotate(-0.16); const z = lerp(1.8, 1, clamp(ks)); ctx.scale(z, z); ctx.globalAlpha = 0.94;
    shape(ctx, rrect(-420, -95, 840, 190, 18), { fill: PAL.white, line: 0, seed: 985, alpha: 0.85, off: [0, 0] });
    ink(ctx, rrect(-420, -95, 840, 190, 18), 11, { closed: true, color: COL.red, breaks: 0.25, seed: 986 });
    say(ctx, 'all3', 'ALL THREE.', 0, 40, { font: '118px Slab', fill: COL.red, align: 'center' });
    ctx.restore();
  }
  return { focus: [540, 960] };
}

// ---------------------------------------------------------------- PRODUCT card + iris-out
const TRIO = [{ col: 'mint', x: 235, y: 1130, s: 0.76, t: 51.65 }, { col: 'black', x: 845, y: 1130, s: 0.76, t: 51.65 }, { col: 'burgundy', x: 540, y: 1330, s: 1.0, t: 51.85 }];
function sceneProd(ctx, t) {
  bg(ctx, COL.mustard);
  rays(ctx, 540, 1100, 30, 1700, tint(COL.mustard, 0.4), { rot: t * 0.05, alpha: 0.6 });
  shape(ctx, ellipse(540, 1130, 470, 470, 80), { fill: tint(COL.mustard, 0.55), line: 4, seed: 920, grain: 0.2, breaks: 0.3 });
  for (const b of TRIO) {
    const f = seg(t, b.t - 0.4, b.t); if (f <= 0) continue;
    const y = t < b.t ? lerp(-400, b.y, f * f) : b.y;
    drawBag(ctx, b.x, y, b.s, { col: b.col, bulge: t < b.t ? -0.06 : imp(t, b.t, 26, 7) * 0.15, swing: imp(t, b.t, 9, 2.4) * 0.6, shadow: t > b.t - 0.1 });
  }
  const a = pop(t, 51.95, 0.3), h = pop(t, 52.2, 0.32);
  if (a > 0) { ctx.save(); ctx.translate(540, 260); ctx.scale(a, a); ctx.rotate(-0.04); sayOrText(ctx, a, 'p1', 'The Scrunch', 0, 0, { font: '700 130px Oleo', fill: COL.ink, plate: COL.coral, off: [6, 5], align: 'center' }); ctx.restore(); }
  if (h > 0) { ctx.save(); ctx.translate(540, 470); ctx.scale(h, h); sayOrText(ctx, h, 'p2', 'HOBO', 0, 0, { font: '210px Slab', fill: COL.ink, plate: PAL.white, off: [9, 8], align: 'center' }); ctx.restore(); }
  if (pop(t, 52.7) > 0.95) say(ctx, 'p3', 'BURGUNDY · MINT · BLACK', 540, 570, { font: '600 40px Jost', fill: COL.ink, align: 'center', track: 8 });
  const k = pop(t, 52.6, 0.3);
  if (k > 0) {
    ctx.save(); ctx.translate(540, 1500); ctx.scale(k, k); ctx.rotate(0.015);
    shape(ctx, rrect(-420, -62, 840, 112, 56), { fill: COL.coral, line: 4, seed: 940, grain: 0.2 });
    star(ctx, -360, -6, 22, { n: 8, inner: 0.42, fill: PAL.white, off: [0, 0], rot: t * 0.6 }); star(ctx, 360, -6, 22, { n: 8, inner: 0.42, fill: PAL.white, off: [0, 0], rot: -t * 0.6 });
    sayOrText(ctx, k, 'p4', 'Pick your colour.', 0, 14, { font: '58px Slab', fill: PAL.white, align: 'center' });
    ctx.restore();
  }
  const k2 = pop(t, 53.7, 0.3);
  if (k2 > 0) { ctx.save(); ctx.translate(540, 1640); ctx.scale(k2, k2); ctx.rotate(-0.03); sayOrText(ctx, k2, 'p5', 'Or all three.', 0, 0, { font: '700 76px Oleo', fill: COL.ink, plate: PAL.white, off: [4, 4], align: 'center' }); ctx.restore(); }
  [[140, 880], [940, 860], [960, 1380], [120, 1400]].forEach(([x, y], i) => sparkle(ctx, x, y, 30 * pop(t, 51.8 + i * 0.1), { fill: PAL.white, rot: t * 0.6 + i }));
  if (t > 55.5 && t < 57.0) [[380, 1000], [700, 980], [540, 1180]].forEach(([x, y], i) => sparkle(ctx, x, y, 34 * pop(t, 55.6 + i * 0.12), { fill: PAL.white, rot: t + i }));
  return {};
}
const IRIS = { x: 540, y: 1330 - 200, r: 310 };

// ---------------------------------------------------------------- renderer + transitions
const SCENE = { intro: sceneIntro, title: sceneTitle, s1: sceneS1, s2: sceneS2, s3: sceneS3, pick: scenePick, prod: sceneProd };
function draw(ctx, t, s) { ctx.save(); const r = SCENE[s.id](ctx, t, s) || {}; ctx.restore(); return r; }
function caption(ctx, t) {
  const cue = srtCues().find(s => t >= s.t0 && t < s.t1); if (!cue) return;
  const a = Math.min(ss(seg(t, cue.t0, cue.t0 + 0.16)), 1 - ss(seg(t, cue.t1 - 0.16, cue.t1)));
  const f = fit(ctx, cue.text, '500 {px}px Jost', 42, 980, 2, 34);
  const lw = Math.max(...f.lines.map(l => measure(ctx, l, f.font)));
  const lh = f.px * 1.25, w = lw + 130, h = 40 + lh * f.lines.length, x = W / 2 - w / 2, y = H - 90 - h;
  ctx.save(); ctx.globalAlpha = a; ctx.translate(0, (1 - a) * 10);
  shape(ctx, rrect(x, y, w, h, 14), { fill: COL.paper, line: 3.2, seed: 990, grain: 0.15, breaks: 0.08, off: [5, 5] });
  star(ctx, x + 32, y + h / 2, 15, { n: 8, inner: 0.4, fill: COL.accent, off: [0, 0], rot: t * 0.8 });
  star(ctx, x + w - 32, y + h / 2, 15, { n: 8, inner: 0.4, fill: COL.accent, off: [0, 0], rot: -t * 0.8 });
  f.lines.forEach((l, i) => text(ctx, l, W / 2, y + 20 + lh * (i + 0.5) + f.px * 0.34, { font: f.font, fill: COL.ink, align: 'center' }));
  ctx.restore();
}
export function renderFilm(ctx, t, Q) {
  TX = []; setClock(t);
  const i = SEC.indexOf(section(t)), s = SEC[i], nx = SEC[i + 1], pv = SEC[i - 1];
  ctx.save();
  const irisOut = nx && nx.i !== undefined && t >= nx.t0 - BEAT * 0.5 ? nx : null;
  const irisIn = s.i !== undefined && pv && t < s.t0 + BEAT * 0.4 ? s : null;
  const wipe = (s.id === 'title' && t < 6.3) || (s.id === 'pick' && t < 40.3) || (s.id === 'prod' && t < 51.6);
  if (irisOut || irisIn) {
    const inc = irisOut || irisIn, prev = SEC[SEC.indexOf(inc) - 1];
    const k = eio(seg(t, inc.t0 - BEAT * 0.5, inc.t0 + BEAT * 0.4));
    const f = draw(ctx, Math.min(t, inc.t0 - 1e-3), prev).focus || [W / 2, H / 2];
    TX = [];
    const cx = lerp(f[0], W / 2, k), cy = lerp(f[1], H / 2, k), r = lerp(110, 1250, k * k);
    ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.clip(); draw(ctx, Math.max(t, inc.t0 + 1e-3), inc); ctx.restore();
    TX = [];
    ink(ctx, ellipse(cx, cy, r, r, 90), 7, { closed: true, seed: 960 });
    if (k < 0.5) { ctx.save(); ctx.globalAlpha = 1 - k * 2; ctx.translate(cx, cy); ctx.scale(1 + k * 3, 1 + k * 3);
      text(ctx, String(inc.i + 1), 0, 110 * 0.38, { font: '121px Slab', fill: COL.ink, plate: PAL.white, off: [5, 5], align: 'center' }); ctx.restore(); }
  } else if (wipe) {
    const k = eio(seg(t, s.t0, s.t0 + 0.3));
    draw(ctx, pv.t1 - 1e-3, pv); TX = [];
    ctx.save(); ctx.beginPath();
    if (s.id === 'pick') ctx.rect(W * (1 - k), 0, W, H); else ctx.rect(0, H * (1 - k), W, H);
    ctx.clip(); draw(ctx, t, s); ctx.restore(); TX = [];
    if (s.id === 'pick') ink(ctx, [[W * (1 - k), -10], [W * (1 - k), H + 10]], 6, { seed: 962 }); else ink(ctx, [[-10, H * (1 - k)], [W + 10, H * (1 - k)]], 6, { seed: 963 });
  } else if (s.id === 'prod' && t >= 57.0) {
    // iris-out onto the burgundy bag; the circle holds to the end
    const close = eio(seg(t, 57.0, 57.9)), r = lerp(2300, IRIS.r, close);
    draw(ctx, t, s); TX = [];
    ctx.save(); ctx.fillStyle = COL.ink; ctx.beginPath(); ctx.rect(-10, -10, W + 20, H + 20); ctx.arc(IRIS.x, IRIS.y, r, 0, TAU, true); ctx.fill(); ctx.restore();
    ink(ctx, ellipse(IRIS.x, IRIS.y, r, r, 80), 6, { closed: true, color: COL.paper, seed: 950 });
    const kt = pop(t, 57.4, 0.3);
    if (kt > 0) { ctx.save(); ctx.translate(540, IRIS.y + IRIS.r + 150); ctx.scale(kt, kt); sayOrText(ctx, kt, 'fin', 'The Scrunch Hobo', 0, 0, { font: '700 84px Oleo', fill: COL.paper, plate: COL.coral, off: [4, 4], align: 'center' }); ctx.restore(); }
  } else draw(ctx, t, s);
  ctx.restore();
  paperFinish(ctx, W, H, 1);
  if (!(Q && Q.has('nosubs'))) caption(ctx, t);
}
export function texts() { return TX; }

// ---------------------------------------------------------------- sound events
let EVS = [];
const ev = (t, type, o = {}) => EVS.push({ t: +t.toFixed(4), type, ...o });
function buildEvents() {
  EVS = [];
  VO.forEach(v => ev(v.t, 'vo', { id: v.id }));
  // intro
  ev(0.05, 'whoosh', { dur: 0.45, gain: 0.8 }); ev(0.5, 'bag_land', { gain: 1.1 }); ev(0.52, 'clink', { gain: 0.6 }); ev(3.3, 'pop', {}); ev(3.3, 'pen', { dur: 0.45 });
  // title
  ev(6.0, 'paper_swish', {}); ev(6.25, 'whoosh', { dur: 0.3, gain: 0.5 }); ev(6.4, 'pop', {}); ev(6.6, 'stamp', {}); ev(6.8, 'pop', { gain: 0.7 }); ev(7.0, 'pop', { gain: 0.8 });
  // medallion stamps + irises
  [[9.5, 10], [19.5, 20], [28.5, 29]].forEach(([a, b]) => { ev(a, 'stamp', {}); ev(b - BEAT * 0.5, 'iris', { dur: 0.5 }); });
  // step 1: squeezes (rubber squeak), call-out, counter
  ev(11.3, 'whoosh', { dur: 0.3, gain: 0.4 });
  SQUEEZES.forEach((s, i) => { ev(s, 'squeak', { n: i }); if (i) ev(s + 0.06, 'tick', {}); });
  ev(14.2, 'pop', {}); ev(14.5, 'pop', { gain: 0.7 }); ev(15.4, 'pop', { gain: 0.6 }); ev(18.4, 'whoosh', { dur: 0.3, gain: 0.35 });
  // step 2: the chain
  ev(20.3, 'whoosh', { dur: 0.3, gain: 0.4 }); ev(21.0, 'flick', {}); ev(21.05, 'jingle', { dur: 1.6 }); ev(21.05, 'sparkle', {});
  ev(21.7, 'pop', {}); ev(22.1, 'pop', { gain: 0.7 }); ev(25.6, 'stamp', { gain: 0.9 }); ev(25.6, 'sparkle', {}); ev(25.65, 'jingle', { dur: 0.8, gain: 0.5 });
  // step 3: the items + the baguette
  ev(31.4, 'whistle_up', { gain: 0.5 });
  ITEMS.forEach((it, i) => { ev(it.t, 'whoosh', { dur: 0.3, gain: 0.35 }); ev(it.t + 0.42, 'plop', { n: i }); });
  ev(35.35, 'whoosh', { dur: 0.5, gain: 0.5 }); ev(36.0, 'shloop', { dur: 1.0 }); ev(36.95, 'plop', { n: 5, gain: 1.2 });
  ev(37.0, 'pop', {}); ev(37.3, 'pop', { gain: 0.7 });
  // pick
  ev(40.0, 'paper_swish', {}); ev(40.35, 'pop', { gain: 0.7 }); ev(41.6, 'stamp', { gain: 0.8 });
  BANDS.forEach(b => ev(b.t - 0.15, 'paper_swish', { gain: 0.8 }));
  ev(46.6, 'whoosh', { dur: 0.3, gain: 0.4 });
  for (let i = 0; i < 6; i++) ev(47.0 + i * 0.27, i % 2 ? 'whistle_down' : 'whistle_up', { gain: 0.45 });
  ev(49.06, 'stamp', { gain: 1.2 }); ev(49.06, 'boing', {});
  // product
  ev(51.3, 'paper_swish', {}); TRIO.forEach(b => { ev(b.t - 0.4, 'whoosh', { dur: 0.35, gain: 0.35 }); ev(b.t, 'bag_land', { gain: 0.8 }); ev(b.t + 0.02, 'clink', { gain: 0.4 }); });
  ev(51.95, 'pop', {}); ev(52.2, 'stamp', {}); ev(52.6, 'pop', {}); ev(53.7, 'pop', { gain: 0.8 }); ev(55.6, 'sparkle', {});
  ev(57.0, 'iris', { dur: 0.9 }); ev(57.4, 'pop', { gain: 0.6 });
  EVS.sort((a, b) => a.t - b.t);
}
export function events() { return EVS; }
