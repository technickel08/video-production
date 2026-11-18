// "How To Be French" — a 1664 Blanc spec ad in the mid-century cartoon style.
// One timeline (SEC, VO, beats at 120 BPM) drives picture, sound events and captions.
import { PAL, setClock, shape, plane, ink, rays, ellipse, rect, rrect, spline, move, star, sparkle, text, fit, measure, arrow, dashed,
  paperFinish, kidney, boomerang, clamp, lerp, seg, ss, eo, eio, back, twos, TAU, hash } from './engine/toon.js';
import { drawHand } from './engine/chars.js';
import { K, drawKevin, drawCan, drawGlass, drawLemon, drop, canMouth, kevinArms, restF, restB } from './engine/cast.js';

const W = 1920, H = 1080;
export const BPM = 120, BEAT = 0.5, BAR = 2;
export const DUR = 50.0;
const COL = { paper: '#F2E6CC', ink: PAL.ink, mustard: '#E3B23C', coral: '#E07A5F', sage: '#9DAA6B', pink: '#F0B4A8', blue: '#7F9CC0', accent: PAL.coral };
const STEPC = [COL.coral, COL.sage, COL.pink];

export const SEC = [
  { id: 'intro', t0: 0, t1: 4.5 }, { id: 'title', t0: 4.5, t1: 9 }, { id: 's1', t0: 9, t1: 16, i: 0 }, { id: 's2', t0: 16, t1: 25.5, i: 1 },
  { id: 's3', t0: 25.5, t1: 31.5, i: 2 }, { id: 'pay', t0: 31.5, t1: 37 }, { id: 'prod', t0: 37, t1: 43 }, { id: 'end', t0: 43, t1: DUR },
];
export const VO = [
  { id: 'l1', t: 0.45, text: 'This is Kevin. Kevin is not French.' },
  { id: 'l2', t: 4.6, text: "Let's fix that. In 3 easy steps." },
  { id: 'l3', t: 8.8, text: 'Step 1. The shrug. Use it for everything.' },
  { id: 'l4', t: 15.8, text: 'Step 2. A hint of citrus.' },
  { id: 'l5', t: 19.6, text: 'No, Kevin. No.' },
  { id: 'l6', t: 22.0, text: "It's already in the beer." },
  { id: 'l7', t: 27.4, text: 'Step 3. Pour slowly. Sip. Say nothing.' },
  { id: 'l8', t: 32.5, text: 'Congratulations, Kevin. You are now French. Approximately.' },
  { id: 'l9', t: 37.5, text: '1664 Blanc. French wheat beer, with a hint of citrus.' },
  { id: 'l10', t: 44.4, text: 'Want a funny little ad like this one? Write to us.' },
];
let VD = {};
export function setup(durs) { VD = durs || {}; buildEvents(); }
export function srtCues() {
  return VO.map((v, i) => {
    const d = VD[v.id] ?? v.text.split(' ').length / 2.8, nx = VO[i + 1];
    let t1 = v.t + Math.max(1.8, d + 0.6, v.text.length / 14 + 1);
    if (nx) t1 = Math.min(t1, nx.t - 0.1); else t1 = Math.min(t1, DUR - 0.3);
    return { t0: v.t, t1: Math.max(t1, v.t + d + 0.6), text: v.text };
  });
}
const sec = id => SEC.find(s => s.id === id);
export function section(t) { return SEC.find(s => t >= s.t0 && t < s.t1) || SEC[SEC.length - 1]; }

// ---------------------------------------------------------------- helpers
function cam(ctx, c) { ctx.translate(W / 2, H / 2); ctx.scale(c.z, c.z); ctx.translate(-c.cx, -c.cy); }
const w2s = (x, y, c) => [W / 2 + (x - c.cx) * c.z, H / 2 + (y - c.cy) * c.z];
function bg(ctx, col) { ctx.fillStyle = col; ctx.fillRect(-4000, -4000, 9920, 9080); }
const pop = (t, t0, d = 0.28) => back(seg(t, t0, t0 + d), 1.9);
const hx = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const mix = (a, b, k) => { const A = hx(a), B = hx(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
const tint = (c, k) => mix(c, '#FFFFFF', k), shade = (c, k) => mix(c, '#2B2420', k);
function floor(ctx, col, y) {
  plane(ctx, rect(-2000, y, 6000, 2000), shade(col, 0.16), { grain: 0.3 });
  ink(ctx, [[-300, y], [700, y + 1]], 4, { breaks: 0.3, seed: 801 }); ink(ctx, [[820, y + 1], [2300, y]], 4, { breaks: 0.3, seed: 802 });
}
// texts for readcheck: every readable word registers its box in screen space
let TX = [];
function say(ctx, id, str, x, y, o) {
  text(ctx, str, x, y, o);
  const w = measure(ctx, str, o.font, o.track || 0), px = parseFloat(o.font.match(/(\d+)px/)[1]);
  const x0 = o.align === 'center' ? x - w / 2 : o.align === 'right' ? x - w : x;
  const m = ctx.getTransform(), P = [[x0, y - px * 0.8], [x0 + w, y + px * 0.25]].map(([a, b]) => [m.a * a + m.c * b + m.e, m.b * a + m.d * b + m.f]);
  if ((ctx.globalAlpha ?? 1) > 0.5) TX.push({ id, text: str, x0: Math.min(P[0][0], P[1][0]), y0: Math.min(P[0][1], P[1][1]), x1: Math.max(P[0][0], P[1][0]), y1: Math.max(P[0][1], P[1][1]) });
}
// detail tag: paper card with a star, pops on its beat
function tag(ctx, t, t0, id, str, x, y, o = {}) {
  const k = pop(t, t0); if (k <= 0) return;
  const font = `500 ${o.px || 38}px Jost`, w = measure(ctx, str, font) + 100, h = 76;
  const X = o.align === 'right' ? x - w : o.align === 'center' ? x - w / 2 : x;
  ctx.save(); ctx.translate(X + w / 2, y + h / 2); ctx.scale(k, k); ctx.translate(-(X + w / 2), -(y + h / 2));
  shape(ctx, rrect(X, y, w, h, 14), { fill: COL.paper, line: 3.6, seed: 710, grain: 0.15, off: [6, 5] });
  star(ctx, X + 38, y + h / 2, 17, { n: 8, inner: 0.42, fill: o.star || COL.accent, off: [0, 0], rot: t * 0.6 });
  if (k > 0.9) say(ctx, id, str, X + 66, y + h / 2 + 13, { font, fill: COL.ink }); else text(ctx, str, X + 66, y + h / 2 + 13, { font, fill: COL.ink });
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
function medallionAt(ctx, t, tStamp, x, y, i, r = 104) {
  const k = pop(t, tStamp, 0.24); if (k <= 0) return;
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.rotate((1 - k) * 0.4);
  star(ctx, 0, 0, r * 1.2, { n: 16, inner: 0.84, fill: PAL.white, off: [0, 0], rot: i * 0.2 });
  shape(ctx, ellipse(0, 0, r, r, 64), { fill: STEPC[i], line: 5, seed: 730 + i, grain: 0.3 });
  text(ctx, String(i + 1), 0, r * 0.38, { font: `${Math.round(r * 1.1)}px Slab`, fill: COL.ink, plate: PAL.white, off: [5, 5], align: 'center' });
  ctx.restore();
}
function stepHeader(ctx, t, s, label) {
  const k = eo(seg(twos(t), s.t0 + 0.05, s.t0 + 0.4)); if (k <= 0) return;
  ctx.save(); ctx.translate(-(1 - k) * 640, 0);
  shape(ctx, ellipse(128, 132, 54, 54, 40), { fill: COL.ink, line: 0, seed: 700, grain: 0.1, off: [0, 0] });
  text(ctx, String(s.i + 1), 128, 154, { font: '62px Slab', fill: COL.paper, align: 'center' });
  text(ctx, `STEP ${s.i + 1} OF 3`, 206, 104, { font: '600 22px Jost', fill: COL.ink, track: 6 });
  if (k > 0.95) say(ctx, 'hdr' + s.i, label, 204, 172, { font: '66px Slab', fill: COL.ink, plate: PAL.white, off: [4, 4] });
  else text(ctx, label, 204, 172, { font: '66px Slab', fill: COL.ink, plate: PAL.white, off: [4, 4] });
  ctx.restore();
}
function blink(t, ts) { return ts.some(b => t > b && t < b + 0.13) ? 1 : 0; }
// ease between keyed hand targets: keys [[t, {x,y,kind,bend}], ...]
function keyed(t, keys) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) {
    const [ta, a] = keys[i], [tb, b] = keys[i + 1];
    if (t < tb) { const u = eio((twos(t) - ta) / (tb - ta)); return { x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), bend: u < 0.5 ? a.bend : b.bend, kind: u < 0.5 ? a.kind : b.kind }; }
  }
  return keys[keys.length - 1][1];
}
const SHRUG_F = { x: 184, y: -424, kind: 'open', bend: -1 }, SHRUG_B = { x: -184, y: -424, kind: 'open', bend: 1 };
// a shrug: anticipation dip, snap up, hold, settle (on twos)
function shrugK(t, t0, hold = 0.6) {
  const u = twos(t) - t0; if (u < -0.15 || u > hold + 0.6) return 0;
  if (u < 0) return -0.15 * ss((u + 0.15) / 0.15);
  if (u < 0.16) return lerp(-0.15, 1.08, eo(u / 0.16));
  if (u < hold) return lerp(1.08, 1, ss((u - 0.16) / 0.2));
  return 1 - ss((u - hold) / 0.5);
}
function shrugPose(k) { const a = clamp(k); return { hF: { x: lerp(restF.x, SHRUG_F.x, a), y: lerp(restF.y, SHRUG_F.y, a), kind: 'open', bend: -1 }, hB: { x: lerp(restB.x, SHRUG_B.x, a), y: lerp(restB.y, SHRUG_B.y, a), kind: 'open', bend: 1 }, shrug: k }; }

// ---------------------------------------------------------------- INTRO: Kevin, not French
function sceneIntro(ctx, t, s) {
  const c = { cx: 960, cy: 560, z: lerp(1.0, 1.06, ss(t / 4.5)) };
  bg(ctx, COL.mustard);
  ctx.save(); cam(ctx, c);
  floor(ctx, COL.mustard, 860);
  shape(ctx, kidney(1500, 420, 170, 0.2), { fill: tint(COL.mustard, 0.35), line: 0, grain: 0.2, off: [0, 0] });
  boomerang && shape(ctx, boomerang(430, 360, 120, -0.3), { fill: shade(COL.mustard, 0.1), line: 0, grain: 0.2, off: [0, 0] });
  sparkle(ctx, 1380, 300, 30, { fill: PAL.white, rot: 0.2 }); sparkle(ctx, 520, 620, 20, { fill: PAL.white });
  const look = t > 1.6 && t < 3.2 ? [6, 0] : [0, 0];
  drawKevin(ctx, { x: 960, y: 860, s: 1.0, face: t > 2.6 ? 'wow' : 'neutral', blink: blink(t, [1.4, 3.6]), look });
  ctx.restore();
  // name tag pops with "Kevin", the verdict stamp lands with "French"
  tag(ctx, t, 1.0, 'kevin', 'Kevin, 34, accountant', 1150, 330, {});
  const ks = pop(t, 2.2, 0.2);
  if (ks > 0) {
    const [sx, sy] = w2s(960, 860 - 250, c);
    ctx.save(); ctx.translate(sx, sy); ctx.rotate(-0.16); ctx.scale(lerp(1.6, 1, clamp(ks)), lerp(1.6, 1, clamp(ks)));
    ctx.globalAlpha = 0.92;
    ink(ctx, rrect(-230, -62, 460, 124, 14), 9, { closed: true, color: '#C9432F', breaks: 0.25, seed: 830 });
    say(ctx, 'stamp', 'NOT FRENCH', 0, 26, { font: '78px Slab', fill: '#C9432F', align: 'center' });
    ctx.restore();
  }
  return { focus: [960, 540] };
}

// ---------------------------------------------------------------- TITLE: How to be FRENCH
function sceneTitle(ctx, t, s) {
  bg(ctx, COL.paper);
  rays(ctx, 960, 520, 30, 1500, tint(COL.mustard, 0.25), { rot: t * 0.05, alpha: 0.55 });
  const k1 = pop(t, 4.65, 0.3), k2 = pop(t, 5.0, 0.32), k3 = pop(t, 5.4, 0.3);
  ctx.save(); ctx.translate(960, 300); ctx.scale(k1, k1);
  if (k1 > 0.95) say(ctx, 'how', 'How to be', 0, 0, { font: '700 110px Oleo', fill: COL.ink, plate: COL.coral, off: [6, 5], align: 'center' });
  else text(ctx, 'How to be', 0, 0, { font: '700 110px Oleo', fill: COL.ink, plate: COL.coral, off: [6, 5], align: 'center' });
  ctx.restore();
  ctx.save(); ctx.translate(960, 560); ctx.scale(k2, k2); ctx.rotate(-0.03);
  if (k2 > 0.95) say(ctx, 'french', 'FRENCH', 0, 0, { font: '250px Slab', fill: COL.ink, plate: PAL.white, off: [9, 8], align: 'center' });
  else text(ctx, 'FRENCH', 0, 0, { font: '250px Slab', fill: COL.ink, plate: PAL.white, off: [9, 8], align: 'center' });
  ctx.restore();
  if (k3 > 0) {
    ctx.save(); ctx.translate(960, 680); ctx.scale(k3, k3);
    shape(ctx, rrect(-330, -50, 660, 76, 38), { fill: COL.coral, line: 3.5, seed: 840, grain: 0.2 });
    if (k3 > 0.95) say(ctx, 'easy', 'IN THREE EASY STEPS', 0, 2, { font: '600 34px Jost', fill: PAL.white, align: 'center', track: 8 });
    ctx.restore();
  }
  star(ctx, 380, 300, 50, { n: 12, inner: 0.5, fill: COL.coral, rot: t * 0.4 });
  star(ctx, 1560, 640, 40, { n: 10, inner: 0.5, fill: COL.mustard, rot: -t * 0.4 });
  sparkle(ctx, 1480, 240, 34, { fill: COL.ink }); sparkle(ctx, 460, 700, 24, { fill: COL.ink });
  medallionAt(ctx, t, 8.5, 960, 470, 0);
  return { focus: [960, 470] };
}

// ---------------------------------------------------------------- STEP 1: the shrug
function sceneS1(ctx, t, s) {
  const c = { cx: 960, cy: 560, z: lerp(1.0, 1.05, ss(seg(t, 9, 16))) };
  bg(ctx, tint(COL.coral, 0.25));
  ctx.save(); cam(ctx, c);
  floor(ctx, COL.coral, 880);
  shape(ctx, kidney(1520, 760, 150, 0.1), { fill: tint(COL.coral, 0.45), line: 0, grain: 0.2, off: [0, 0] });
  const k = Math.max(shrugK(t, 10.0, 0.55), shrugK(t, 11.6, 1.6));
  const face = k > 0.5 ? (t > 11.4 ? 'smug' : 'neutral') : 'neutral';
  const P = { x: 700, y: 880, s: 1.0, face, blink: blink(t, [9.6, 13.9, 15.0]), ...shrugPose(k) };
  drawKevin(ctx, P);
  ctx.restore();
  stepHeader(ctx, t, s, 'The Shrug');
  // call-out on the shoulder: the angle, measured
  const shS = w2s(700 + 56, 880 - 388 - 26, c);
  callout(ctx, t, 11.9, 1380, 520, 230, g => {
    drawKevin(g, { ...P, x: -150, y: 690, s: 1.6, face: 'smug', ...shrugPose(1) });
    const u = eo(seg(t, 12.2, 12.7));
    const ox = -60, oy = 25;
    ink(g, [[ox, oy], [ox + 220, oy]], 4, { seed: 850, taper: false });
    ink(g, [[ox, oy], [ox + 220 * Math.cos(-0.6), oy + 220 * Math.sin(-0.6)]], 4, { seed: 851, taper: false, upto: u });
    const arc = []; for (let i = 0; i <= 20; i++) { const a = -0.6 * i / 20 * u; arc.push([ox + Math.cos(a) * 120, oy + Math.sin(a) * 120]); }
    if (u > 0.05) ink(g, arc, 5, { seed: 852, color: COL.coral, taper: false });
    if (u > 0.9) text(g, '34°', ox + 150, oy - 30, { font: '56px Slab', fill: COL.ink, plate: PAL.white, off: [3, 3] });
  }, tint(COL.mustard, 0.3), shS, 15.3);
  tag(ctx, t, 12.6, 's1tag', 'Ideal shrug: 34°', 1380, 800, { align: 'center' });
  medallionAt(ctx, t, 15.5, w2s(700, 880 - 330, c)[0], w2s(700, 880 - 330, c)[1], 1);
  return { focus: w2s(700, 880 - 330, c) };
}

// ---------------------------------------------------------------- STEP 2: citrus (the disaster)
function sceneS2(ctx, t, s) {
  const tilt = ss(seg(t, 21.2, 22.0));
  const c = { cx: lerp(900, 1000, tilt), cy: lerp(520, 580, tilt), z: lerp(1.0, 1.04, tilt) };
  bg(ctx, tint(COL.sage, 0.3));
  ctx.save(); cam(ctx, c);
  floor(ctx, COL.sage, 880);
  shape(ctx, boomerang(1580, 330, 140, 0.4), { fill: tint(COL.sage, 0.5), line: 0, grain: 0.2, off: [0, 0] });
  // hand keys: raise the lemon over his head, squeeze at 19.0, lower after
  const up = { x: 70, y: -560, kind: 'grip', bend: -1 };
  const hF = keyed(t, [[16.6, restF], [17.4, { x: 120, y: -470, kind: 'grip', bend: -1 }], [17.9, up], [20.4, up], [21.0, { x: 112, y: -230, kind: 'grip', bend: -1 }]]);
  const sq = t >= 19.0 ? 1 - 0.4 * ss(seg(t, 19.3, 19.8)) : (t > 18.5 ? -0.08 : 0);  // anticipation: a tiny stretch, then SQUEEZE
  const hB = keyed(t, [[17.0, restB], [17.6, { x: -70, y: -300, kind: 'flat', bend: 1 }]]);  // hand on hip (ish)
  const wet = t >= 19.08;
  let face = 'neutral'; if (t > 17.9 && t < 19.0) face = 'happy'; if (wet) face = 'wince'; if (t > 20.6) face = 'wow';
  if (t > 22.3) face = 'neutral';
  const look = t > 21.6 ? [8, 2] : [0, 0];
  const P = { x: 820, y: 880, s: 1.0, face, hF, hB, blink: blink(t, [16.8, 24.0]), look, propF: { kind: 'lemon', squash: Math.max(0, sq), dx: 4, dy: -36 } };
  if (t > 21.0) P.propF = { kind: 'lemon', squash: 0.4, dx: 4, dy: -20, s: 0.8 };
  drawKevin(ctx, P);
  // juice: drops fall on his head, then dribble down his face
  if (t >= 19.0 && t < 21.4) {
    const { JF } = kevinArms(P), lx = 820 + JF.ha[0] + 4, ly = 880 + JF.ha[1] - 10;
    for (let i = 0; i < 5; i++) { const td = twos(t) - 19.0 - i * 0.07; if (td < 0) continue; const y = ly + 700 * td * td + 160 * td; if (y < 880 - 556) drop(ctx, lx - 10 + i * 9, y, 7); }
    const u = seg(t, 19.1, 20.4);
    [[-34, 0], [12, 0.1], [40, 0.2]].forEach(([dx, d0], i) => { const v = clamp(u * 1.3 - d0); if (v > 0) ink(ctx, [[820 + dx, 880 - 548], [820 + dx + 2, 880 - 548 + 120 * v]], 7, { seed: 860 + i, color: K.lemon, taper: true }); });
    if (t < 19.5) star(ctx, lx, 880 - 560, 60 * pop(t, 19.0, 0.12), { n: 10, inner: 0.45, fill: K.lemon, line: 3 });
  }
  // the can slides in from the right and lands on a beat
  const ci = eo(seg(twos(t), 21.5, 22.0));
  const canX = lerp(2200, 1240, ci);
  if (ci > 0) drawCan(ctx, canX, 880, 1.1, { rot: (1 - ci) * 0.2 });
  ctx.restore();
  stepHeader(ctx, t, s, 'A Hint of Citrus');
  if (ci > 0) {
    const swirlS = w2s(1240, 880 - 210 * 1.1, c);
    callout(ctx, t, 22.3, 1560, 400, 190, g => {
      drawCan(g, 0, 210 * 2.6, 2.6, {});
      [[-110, -60], [110, 40], [-90, 90]].forEach(([x, y], i) => sparkle(g, x, y, 22, { fill: PAL.white, rot: t + i }));
    }, tint(COL.mustard, 0.35), swirlS);
    tag(ctx, t, 22.3, 's2tag', 'Citrus: already inside', 1560, 650, { align: 'center' });
  }
  const canTop = w2s(1240, 880 - 150 * 1.1, c);
  medallionAt(ctx, t, 25.0, canTop[0], canTop[1], 2);
  return { focus: canTop };
}

// ---------------------------------------------------------------- STEP 3: the pour (a tabletop close-up)
const TABLE = 840, GX = 1150, CS = 1.3;
function canState(t) {
  // [x, y, rot, open]
  const home = [760, TABLE, 0], held = [690, 333, 1.75];
  const lift = eio(seg(twos(t), 27.5, 28.0)), down = eio(seg(twos(t), 29.6, 30.0));
  const k = lift * (1 - down);
  return { x: lerp(home[0], held[0], k), y: lerp(home[1], held[1], k), rot: lerp(0, held[2], k), open: eo(seg(t, 27.0, 27.12)), k };
}
function sceneS3(ctx, t, s) {
  const c = { cx: lerp(960, 1000, ss(seg(t, 25.5, 31.5))), cy: lerp(560, 540, ss(seg(t, 25.5, 31.5))), z: lerp(1.0, 1.08, ss(seg(t, 25.5, 31.5))) };
  bg(ctx, tint(COL.pink, 0.2));
  ctx.save(); cam(ctx, c);
  // a mid-century table top seen from the side
  plane(ctx, rect(-2000, TABLE, 6000, 2000), '#A8704A', { grain: 0.35 });
  plane(ctx, rect(-2000, TABLE, 6000, 26), '#C08A5C', { grain: 0.2 });
  ink(ctx, [[-200, TABLE], [2400, TABLE]], 4, { seed: 870, breaks: 0.2 });
  shape(ctx, kidney(420, 420, 150, -0.2), { fill: tint(COL.pink, 0.5), line: 0, grain: 0.2, off: [0, 0] });
  sparkle(ctx, 1620, 260, 28, { fill: PAL.white });
  const cs = canState(t);
  // the pour stream
  const pour = seg(t, 28.0, 29.6), fill = 0.82 * ss(seg(t, 28.1, 29.4)), foam = 0.15 * ss(seg(t, 28.5, 29.7));
  drawGlass(ctx, GX, TABLE, CS, { fill, foam, t, shadow: true });
  if (pour > 0 && pour < 1) {
    const m = canMouth(cs.x, cs.y, CS, cs.rot), surf = TABLE - 300 * CS * Math.max(fill, 0.03);
    const pts = spline([m, [m[0] + 30, m[1] + 40], [GX - 10, (m[1] + surf) / 2], [GX - 4, surf]], false, 8);
    ink(ctx, pts, 22, { color: K.beer, taper: false, wob: 0.3, seed: Math.floor(t * 12) });
    ink(ctx, pts, 4, { color: PAL.white, taper: false, wob: 0.5, seed: 880 + Math.floor(t * 12), alpha: 0.6 });
  }
  drawCan(ctx, cs.x, cs.y, CS, { rot: cs.rot, open: cs.open, shadow: cs.k < 0.05 });
  // the hand (Kevin's, from off-frame left): reach to the tab, flick it, then grip the can
  const tabP = canMouth(cs.x, cs.y, CS, cs.rot);
  let hx, hy, ha, kind;
  if (t < 27.25) {
    const reach = eo(seg(twos(t), 25.8, 26.4)), lift = t > 26.4 && t < 27.0 ? -14 : 0, flick = t >= 27.0 ? -26 * (1 - seg(t, 27.0, 27.5)) : 0;
    hx = lerp(200, tabP[0] - 70, reach); hy = lerp(500, tabP[1] - 28, reach) + lift + flick; ha = 0.3; kind = 'point';
  } else {
    const gp = canMouth(cs.x, cs.y, CS, cs.rot), side = [cs.x + (-80 * Math.cos(cs.rot) + 150 * Math.sin(cs.rot)) * CS, cs.y + (-80 * Math.sin(cs.rot) - 150 * Math.cos(cs.rot)) * CS];
    const g = eo(seg(twos(t), 27.25, 27.5));
    hx = lerp(tabP[0] - 70, side[0] - 46, g); hy = lerp(tabP[1] - 28, side[1], g); ha = cs.rot * 0.6; kind = 'grip';
    void gp;
  }
  const sl = [[-80, hy + 140], [hx - 160, hy + 60], [hx - 20, hy]];
  ink(ctx, spline(sl, false, 8), 40, { seed: 890, taper: false, wob: 0.06 });
  ink(ctx, spline(sl, false, 8).map(([x, y]) => [x + 5, y + 4]), 28, { seed: 891, taper: false, wob: 0.05, color: K.shirt });
  drawHand(ctx, hx, hy, ha, kind, -1, 1.7);
  // PSSHT!
  const kp = pop(t, 27.0, 0.18);
  if (kp > 0 && t < 29.0) {
    const m = canMouth(760, TABLE, CS, 0);
    for (let i = 0; i < 8; i++) { const a = -Math.PI / 2 + (i - 3.5) * 0.3, r = 40 + 90 * eo(seg(t, 27.0, 27.4)); drop(ctx, m[0] + Math.cos(a) * r, m[1] + Math.sin(a) * r, 5, PAL.white); }
    ctx.save(); ctx.translate(m[0] + 230, m[1] - 230); ctx.scale(kp, kp); ctx.rotate(-0.1);
    star(ctx, 0, -20, 150, { n: 14, inner: 0.7, fill: PAL.white, line: 3.5 });
    say(ctx, 'pssht', 'PSSHT!', 0, 6, { font: '70px Slab', fill: COL.ink, plate: COL.mustard, off: [5, 4], align: 'center' });
    ctx.restore();
  }
  // foam measure: two fingers
  const ku = eo(seg(t, 29.0, 29.4));
  if (ku > 0) {
    const top = TABLE - 300 * CS * (fill + foam), bot = TABLE - 300 * CS * fill, x = GX + 100;
    ink(ctx, [[x, bot], [x, lerp(bot, top, ku)]], 5, { seed: 900, taper: false });
    ink(ctx, [[x - 14, bot], [x + 14, bot]], 4, { seed: 901 }); if (ku > 0.9) ink(ctx, [[x - 14, top], [x + 14, top]], 4, { seed: 902 });
  }
  ctx.restore();
  stepHeader(ctx, t, s, 'The Pour');
  const tp = w2s(GX + 120, TABLE - 300 * CS * 0.9, c);
  tag(ctx, t, 29.0, 's3tag', 'Foam: 2 fingers', tp[0], tp[1] - 40, {});
  return { focus: w2s(GX, TABLE - 200, c) };
}

// ---------------------------------------------------------------- PAYOFF: Kevin becomes French
function scenePay(ctx, t, s) {
  const pull = eio(seg(t, 33.6, 34.6));
  const c = { cx: lerp(960, 960, pull), cy: lerp(430, 540, pull), z: lerp(1.35, 1.0, pull) };
  bg(ctx, tint(COL.blue, 0.15));
  const kr = eo(seg(t, 34.5, 34.9));
  if (kr > 0) rays(ctx, 960, 420, 30, 1600 * kr, tint(COL.blue, 0.45), { rot: t * 0.08, alpha: 0.7 });
  ctx.save(); cam(ctx, c);
  floor(ctx, COL.blue, 880);
  // sip: glass up to the mouth, down again
  const sipK = ss(seg(twos(t), 31.7, 32.1)) * (1 - ss(seg(twos(t), 32.6, 33.0)));
  const hF = { x: lerp(110, 24, sipK), y: lerp(-300, -470, sipK), kind: 'grip', bend: -1 };
  const sh = Math.max(shrugK(t, 36.0, 0.7), 0);
  const base = shrugPose(sh);
  const P = { x: 960, y: 880, s: 1.0, shrug: sh, hF: sh > 0.05 ? { ...base.hF, kind: 'grip' } : hF, hB: base.hB,
    face: sipK > 0.5 ? 'sip' : t > 34.5 ? 'smug' : 'happy', blink: blink(t, [33.2]),
    propF: { kind: 'glass', s: 0.42, fill: lerp(0.8, 0.62, seg(t, 31.8, 32.6)), foam: 0.1, dx: sipK > 0.5 ? 6 : 10, dy: sipK > 0.5 ? 40 : 66, rot: sipK * -0.5, behind: false },
    tash: eo(seg(t, 32.8, 33.4)), stripes: seg(twos(t), 34.5, 35.0) };
  // the beret drops in from above, lands on "Kevin" with a squash
  const bd = seg(t, 33.4, 33.8);
  if (bd > 0) P.beret = { y: -600 * (1 - bd * bd), squash: t > 33.8 ? Math.max(0, Math.sin((t - 33.8) * 18) * Math.exp(-(t - 33.8) * 8)) : 0 };
  drawKevin(ctx, P);
  if (t > 33.4 && t < 33.8) for (let i = 0; i < 3; i++) ink(ctx, [[930 + i * 30, 880 - 760 - 600 * (1 - bd * bd) + 140], [930 + i * 30, 880 - 760 - 600 * (1 - bd * bd) + 60]], 4, { seed: 910 + i });
  ctx.restore();
  if (kr > 0) { [[560, 300], [1380, 260], [1460, 620], [480, 680]].forEach(([x, y], i) => sparkle(ctx, x, y, 34 * pop(t, 34.5 + i * 0.12), { fill: PAL.white, rot: t * 0.5 + i })); }
  const kt = pop(t, 34.6, 0.3);
  if (kt > 0) {
    ctx.save(); ctx.translate(1440, 470); ctx.scale(kt, kt); ctx.rotate(0.06);
    if (kt > 0.95) say(ctx, 'voila', 'Voilà.', 0, 0, { font: '700 120px Oleo', fill: COL.ink, plate: PAL.white, off: [6, 5], align: 'center' }); else text(ctx, 'Voilà.', 0, 0, { font: '700 120px Oleo', fill: COL.ink, plate: PAL.white, off: [6, 5], align: 'center' });
    ctx.restore();
  }
  return {};
}

// ---------------------------------------------------------------- PRODUCT card
const PROD = { x: 640, y: 960, s: 2.45 };
function prodCam(t) { return { cx: 960, cy: 540, z: lerp(1.0, 1.04, ss(seg(t, 37, 43))) }; }
function sceneProd(ctx, t, s) {
  const c = prodCam(t);
  bg(ctx, COL.mustard);
  ctx.save(); cam(ctx, c);
  rays(ctx, PROD.x, 560, 30, 1700, tint(COL.mustard, 0.4), { rot: t * 0.06, alpha: 0.65 });
  shape(ctx, ellipse(PROD.x, 560, 380, 380, 80), { fill: tint(COL.mustard, 0.55), line: 4, seed: 920, grain: 0.2, breaks: 0.3 });
  const ci = back(seg(t, 37.2, 37.55), 1.6);
  drawCan(ctx, PROD.x, PROD.y + (1 - ci) * 500, PROD.s, {});
  [[380, 300], [880, 260], [900, 720], [360, 760]].forEach(([x, y], i) => sparkle(ctx, x, y, 30 * pop(t, 37.6 + i * 0.1), { fill: PAL.white, rot: t * 0.6 + i }));
  const X = 1010;
  const a = pop(t, 37.8, 0.3);
  if (a > 0) { ctx.save(); ctx.translate(X, 360); ctx.scale(a, a); if (a > 0.95) say(ctx, 'p1', '1664 BLANC', 0, 0, { font: '104px Slab', fill: COL.ink, plate: PAL.white, off: [6, 5] }); else text(ctx, '1664 BLANC', 0, 0, { font: '104px Slab', fill: COL.ink, plate: PAL.white, off: [7, 6] }); ctx.restore(); }
  if (pop(t, 39.4) > 0.95) say(ctx, 'p2', 'FRENCH WHEAT BEER', X + 6, 450, { font: '600 40px Jost', fill: COL.ink, track: 10 });
  const b = pop(t, 40.3, 0.3);
  if (b > 0) { ctx.save(); ctx.translate(X, 570); ctx.scale(b, b); ctx.rotate(-0.04); if (b > 0.95) say(ctx, 'p3', 'with a hint of citrus', 0, 0, { font: '700 78px Oleo', fill: '#C9432F', plate: PAL.white, off: [4, 4] }); ctx.restore();
    ink(ctx, spline([[X + 10, 610], [X + 160, 600], [X + 320, 616], [X + 520, 598]], false, 8), 6, { seed: 925, color: K.swirl, upto: eo(seg(t, 40.5, 41.0)) }); }
  if (t > 38.4) say(ctx, 'p4', 'Please enjoy responsibly.', X + 6, 760, { font: '500 28px Jost', fill: PAL.inkSoft });
  ctx.restore();
  return { focus: w2s(PROD.x, PROD.y - 140 * PROD.s, c) };
}

// ---------------------------------------------------------------- CONTACT card
function sceneEnd(ctx, t, s) {
  bg(ctx, COL.paper);
  rays(ctx, 960, 1180, 30, 1500, tint(COL.coral, 0.6), { rot: t * 0.04, alpha: 0.45 });
  const k1 = pop(t, 44.3, 0.3), k2 = pop(t, 44.7, 0.32), k3 = pop(t, 45.2, 0.3);
  if (k1 > 0) { ctx.save(); ctx.translate(960, 250); ctx.scale(k1, k1); const o = { font: '700 84px Oleo', fill: COL.ink, plate: COL.mustard, off: [5, 4], align: 'center' }; if (k1 > 0.95) say(ctx, 'e1', 'Want an ad like this?', 0, 0, o); else text(ctx, 'Want an ad like this?', 0, 0, o); ctx.restore(); }
  if (k2 > 0) {
    ctx.save(); ctx.translate(960, 470); ctx.scale(k2, k2);
    shape(ctx, rrect(-640, -100, 1280, 160, 26), { fill: PAL.white, line: 5, seed: 940, grain: 0.15 });
    star(ctx, -580, -20, 30, { n: 8, inner: 0.42, fill: COL.coral, off: [0, 0], rot: t * 0.6 }); star(ctx, 580, -20, 30, { n: 8, inner: 0.42, fill: COL.coral, off: [0, 0], rot: -t * 0.6 });
    const o = { font: '74px Slab', fill: COL.ink, plate: COL.coral, off: [4, 4], align: 'center' };
    if (k2 > 0.95) say(ctx, 'e2', 'technickel69@gmail.com', 0, 6, o); else text(ctx, 'technickel69@gmail.com', 0, 6, o);
    ctx.restore();
  }
  if (k3 > 0.95) say(ctx, 'e3', 'Quirky, funny ads for your brand or project.', 960, 640, { font: '500 40px Jost', fill: COL.ink, align: 'center' });
  // Kevin, now French, waves from the corner
  const wave = Math.sin(twos(t) * Math.PI * 4) * 30;
  ctx.save(); ctx.translate(0, (1 - eo(seg(t, 45.4, 45.9))) * 500);
  drawKevin(ctx, { x: 300, y: 1060, s: 0.82, face: 'happy', tash: 1, stripes: 1, beret: { y: 0 }, hF: { x: 150, y: -560 + wave * 0.3, kind: 'open', bend: 1 }, hB: restB, blink: blink(t, [47.2]) });
  ctx.restore();
  sparkle(ctx, 1620, 300, 34, { fill: COL.coral, rot: t * 0.5 });
  return {};
}

// ---------------------------------------------------------------- renderer + transitions
const SCENE = { intro: sceneIntro, title: sceneTitle, s1: sceneS1, s2: sceneS2, s3: sceneS3, pay: scenePay, prod: sceneProd, end: sceneEnd };
function draw(ctx, t, s) { ctx.save(); const r = SCENE[s.id](ctx, t, s) || {}; ctx.restore(); return r; }
function caption(ctx, t) {
  const cue = srtCues().find(s => t >= s.t0 && t < s.t1); if (!cue) return;
  const a = Math.min(ss(seg(t, cue.t0, cue.t0 + 0.16)), 1 - ss(seg(t, cue.t1 - 0.16, cue.t1)));
  const f = fit(ctx, cue.text, '500 {px}px Jost', 42, 1400, 1, 30);
  const w = measure(ctx, f.lines[0], f.font) + 120, h = 78, x = W / 2 - w / 2, y = H - 50 - h;
  ctx.save(); ctx.globalAlpha = a; ctx.translate(0, (1 - a) * 10);
  shape(ctx, rrect(x, y, w, h, 12), { fill: COL.paper, line: 3.2, seed: 990, grain: 0.15, breaks: 0.08, off: [5, 5] });
  star(ctx, x + 30, y + h / 2, 14, { n: 8, inner: 0.4, fill: COL.accent, off: [0, 0], rot: t * 0.8 });
  star(ctx, x + w - 30, y + h / 2, 14, { n: 8, inner: 0.4, fill: COL.accent, off: [0, 0], rot: -t * 0.8 });
  text(ctx, f.lines[0], W / 2, y + h / 2 + f.px * 0.34, { font: f.font, fill: COL.ink, align: 'center' });
  ctx.restore();
}
export function renderFilm(ctx, t, Q) {
  TX = []; setClock(t);
  const i = SEC.indexOf(section(t)), s = SEC[i], nx = SEC[i + 1], pv = SEC[i - 1];
  ctx.save();
  const irisOut = nx && nx.i !== undefined && t >= nx.t0 - BEAT * 0.5 ? nx : null;
  const irisIn = s.i !== undefined && pv && t < s.t0 + BEAT * 0.4 ? s : null;
  const wipe = (s.id === 'title' && t < 4.8) || (s.id === 'pay' && t < 31.8) || (s.id === 'prod' && t < 37.25);
  if (irisOut || irisIn) {
    const inc = irisOut || irisIn, prev = SEC[SEC.indexOf(inc) - 1];
    const k = eio(seg(t, inc.t0 - BEAT * 0.5, inc.t0 + BEAT * 0.4));
    const f = draw(ctx, Math.min(t, inc.t0 - 1e-3), prev).focus || [W / 2, H / 2];
    TX = [];
    const cx = lerp(f[0], W / 2, k), cy = lerp(f[1], H / 2, k), r = lerp(104, 1250, k * k);
    ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.clip(); draw(ctx, Math.max(t, inc.t0 + 1e-3), inc); ctx.restore();
    TX = [];
    ink(ctx, ellipse(cx, cy, r, r, 90), 7, { closed: true, seed: 960 });
    if (k < 0.5) { ctx.save(); ctx.globalAlpha = 1 - k * 2; ctx.translate(cx, cy); ctx.scale(1 + k * 3, 1 + k * 3);
      text(ctx, String(inc.i + 1), 0, 104 * 0.38, { font: '114px Slab', fill: COL.ink, plate: PAL.white, off: [5, 5], align: 'center' }); ctx.restore(); }
  } else if (wipe) {
    const d = s.id === 'pay' ? 0.3 : s.id === 'title' ? 0.3 : 0.25, k = eio(seg(t, s.t0, s.t0 + d));
    draw(ctx, pv.t1 - 1e-3, pv); TX = [];
    ctx.save(); ctx.beginPath();
    if (s.id === 'pay') ctx.rect(W * (1 - k), 0, W, H); else ctx.rect(0, H * (1 - k), W, H);
    ctx.clip(); draw(ctx, t, s); ctx.restore(); TX = [];
    if (s.id === 'pay') ink(ctx, [[W * (1 - k), -10], [W * (1 - k), H + 10]], 6, { seed: 962 }); else ink(ctx, [[-10, H * (1 - k)], [W + 10, H * (1 - k)]], 6, { seed: 963 });
  } else if (s.id === 'end' && t < 44.4) {
    // iris-out onto the can, a beat of black, then the contact card opens in a circle
    const close = eio(seg(t, 43.0, 43.6)), f = sceneFocusProd();
    if (t < 43.7) {
      draw(ctx, Math.min(t, 42.999), sec('prod')); TX = [];
      const r = lerp(2300, 0, close);
      ctx.save(); ctx.fillStyle = COL.ink; ctx.beginPath(); ctx.rect(-10, -10, W + 20, H + 20); if (r > 1) ctx.arc(f[0], f[1], r, 0, TAU, true); ctx.fill(); ctx.restore();
      if (r > 1) ink(ctx, ellipse(f[0], f[1], r, r, 80), 5, { closed: true, color: COL.paper, seed: 950 });
    } else {
      bg(ctx, COL.ink);
      const k = eio(seg(t, 43.8, 44.4)), r = lerp(0, 1250, k * k);
      ctx.save(); ctx.beginPath(); ctx.arc(W / 2, H / 2, r, 0, TAU); ctx.clip(); draw(ctx, t, s); ctx.restore(); TX = [];
      if (r > 1) ink(ctx, ellipse(W / 2, H / 2, r, r, 90), 6, { closed: true, color: COL.ink, seed: 951 });
    }
  } else draw(ctx, t, s);
  ctx.restore();
  paperFinish(ctx, W, H, 1);
  if (!(Q && Q.has('nosubs'))) caption(ctx, t);
}
function sceneFocusProd() { return w2s(PROD.x, PROD.y - 140 * PROD.s, prodCam(43)); }
export function texts() { return TX; }

// ---------------------------------------------------------------- sound events (the same times drive the pictures)
let EVS = [];
const ev = (t, type, o = {}) => EVS.push({ t: +t.toFixed(4), type, ...o });
function buildEvents() {
  EVS = [];
  VO.forEach(v => ev(v.t, 'vo', { id: v.id }));
  // intro
  ev(1.0, 'pop', {}); ev(2.2, 'stamp', { gain: 1.1 }); ev(2.2, 'boing', {});
  // title
  ev(4.5, 'paper_swish', {}); ev(4.65, 'pop', {}); ev(5.0, 'stamp', {}); ev(5.4, 'pop', { gain: 0.7 });
  // medallion stamps + irises
  [[8.5, 9], [15.5, 16], [25.0, 25.5]].forEach(([a, b]) => { ev(a, 'stamp', {}); ev(b - BEAT * 0.5, 'whoosh', { dur: 0.4 }); });
  // step 1: shrugs, call-out, measure
  ev(10.0, 'cloth', {}); ev(10.0, 'whistle_up', {}); ev(11.6, 'cloth', {}); ev(11.6, 'whistle_up', { gain: 0.7 }); ev(11.9, 'pop', {}); ev(12.2, 'whistle_up', { gain: 0.5 }); ev(12.6, 'pop', { gain: 0.7 });
  // step 2: the lemon
  ev(17.4, 'whoosh', { dur: 0.3, gain: 0.5 }); ev(19.0, 'squelch', {}); ev(19.12, 'splat', {}); [19.3, 19.5, 19.75].forEach((x, i) => ev(x, 'drip', { n: i }));
  ev(21.5, 'whoosh', { dur: 0.45 }); ev(22.0, 'can_land', {}); ev(22.3, 'pop', {}); ev(22.45, 'pop', { gain: 0.7 }); ev(22.3, 'sparkle', {});
  // step 3: the pour
  ev(25.9, 'whoosh', { dur: 0.3, gain: 0.35 }); ev(27.0, 'pssht', {}); ev(27.5, 'can_lift', {}); ev(28.0, 'pour', { dur: 1.6 }); ev(28.6, 'fizz', { dur: 2.4 });
  ev(29.0, 'whistle_up', { gain: 0.6 }); ev(29.0, 'pop', { gain: 0.7 }); ev(30.0, 'can_land', { gain: 0.7 });
  // payoff
  ev(31.5, 'paper_swish', { gain: 0.8 }); ev(31.75, 'sip', {}); ev(32.8, 'pen', { dur: 0.6 }); ev(33.4, 'whistle_down', {}); ev(33.8, 'beret', {});
  ev(34.5, 'stamp', { gain: 0.8 }); ev(34.5, 'sparkle', {}); ev(34.6, 'pop', {}); ev(36.0, 'cloth', {}); ev(36.0, 'whistle_up', { gain: 0.6 });
  // product
  ev(37.0, 'paper_swish', {}); ev(37.2, 'can_land', {}); ev(37.8, 'pop', {}); ev(39.4, 'pop', { gain: 0.6 }); ev(40.3, 'pop', { gain: 0.7 }); ev(40.5, 'pen', { dur: 0.5 });
  // contact
  ev(43.0, 'iris', { dur: 0.6 }); ev(43.8, 'iris', { dur: 0.5, gain: 0.6 }); ev(44.3, 'pop', {}); ev(44.7, 'stamp', {}); ev(45.2, 'pop', { gain: 0.6 }); ev(45.5, 'whoosh', { dur: 0.35, gain: 0.4 });
  EVS.sort((a, b) => a.t - b.t);
}
export function events() { return EVS; }
