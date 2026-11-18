// Cast for "How To Be French": Kevin (a geometric 1950s everyman, front view, held body, moving arms)
// and the product: a white can with a blue base, red crossed ribbons and an oval "1664" (cartoon of the user's photo).
import { PAL, shape, ink, ellipse, spline, xform, move, rrect, rect, TAU, clamp, lerp, text, reg, path, starPts, sparkle } from './toon.js';
import { drawHand } from './chars.js';

export const K = {
  shirt: '#3F9C96', shirtD: '#2C746F', trouser: '#7B4B2E', trouserD: '#5E3820', hair: '#3A2621',
  navy: '#2E3A5C', lemon: '#F2CF3A', lemonD: '#D3A91F', beer: '#EFC25A', beerD: '#D9A43C', foam: '#FBF6EA',
  canBlue: '#2F4E9E', canBlueD: '#223A78', canRed: '#C9432F', canRedD: '#9E3020', swirl: '#E8C33A',
};

// ---------------------------------------------------------------- 2-bone IK (local units)
const UA = 104, FA = 98;
export function ik(sh, tg, bend = 1) {
  let dx = tg[0] - sh[0], dy = tg[1] - sh[1], d = Math.hypot(dx, dy);
  const D = clamp(d, 20, UA + FA - 1); if (d > D) { dx *= D / d; dy *= D / d; d = D; }
  const base = Math.atan2(dy, dx), c = clamp((UA * UA + d * d - FA * FA) / (2 * UA * d), -1, 1);
  const a1 = base - bend * Math.acos(c), el = [sh[0] + Math.cos(a1) * UA, sh[1] + Math.sin(a1) * UA];
  const ha = [sh[0] + dx, sh[1] + dy];
  return { sh, el, ha, a2: Math.atan2(ha[1] - el[1], ha[0] - el[0]) };
}
function sleeve(ctx, J, seed, col, colD) {
  const P = spline([J.sh, [(J.sh[0] + J.el[0]) / 2, (J.sh[1] + J.el[1]) / 2], J.el, [(J.el[0] + J.ha[0]) / 2, (J.el[1] + J.ha[1]) / 2], J.ha], false, 6);
  ink(ctx, P, 28, { seed, taper: false, wob: 0.08 });
  const o = reg(seed, 1);
  ink(ctx, move(P, o[0] * 0.6, o[1] * 0.6), 19, { seed: seed + 1, taper: false, wob: 0.05, color: col });
  const a = J.a2, cx = J.ha[0] - Math.cos(a) * 8, cy = J.ha[1] - Math.sin(a) * 8;
  ink(ctx, [[cx + Math.cos(a + 1.57) * 13, cy + Math.sin(a + 1.57) * 13], [cx - Math.cos(a + 1.57) * 13, cy - Math.sin(a + 1.57) * 13]], 3, { seed: seed + 2, taper: false, color: colD });
}

// ---------------------------------------------------------------- Kevin
// pose: { x, y, s, shrug 0..1, hF:{x,y,kind,bend}, hB:{...} (hand targets in local units, null = rest),
//         face:'neutral'|'happy'|'wow'|'wince'|'smug'|'sip', blink, look:[dx,dy], tash 0..1 (moustache draw-on),
//         beret: null | {y (drop offset), squash}, stripes 0..1, propF: {kind:'lemon'|'glass', ...} }
export const restF = { x: 92, y: -196, kind: 'open', bend: -1 };
export const restB = { x: -92, y: -196, kind: 'open', bend: 1 };
export function kevinArms(p) {
  const sy = -388 + (p.shrug || 0) * -26;
  const JF = ik([56, sy], [(p.hF || restF).x, (p.hF || restF).y], (p.hF || restF).bend ?? -1);
  const JB = ik([-56, sy], [(p.hB || restB).x, (p.hB || restB).y], (p.hB || restB).bend ?? 1);
  return { JF, JB };
}
export function drawKevin(ctx, p, t = 0) {
  const shrug = p.shrug || 0, face = p.face || 'neutral', stripes = p.stripes || 0;
  const { JF, JB } = kevinArms(p);
  ctx.save(); ctx.translate(p.x, p.y); ctx.scale(p.s ?? 1, p.s ?? 1);
  ctx.save(); ctx.globalAlpha = 0.16; ctx.fillStyle = PAL.ink; ctx.beginPath(); ctx.ellipse(6, 2, 96, 11, 0, 0, TAU); ctx.fill(); ctx.restore();
  // legs + shoes
  [[[-50, -282], [-3, -282], [-8, -24], [-42, -24]], [[3, -282], [50, -282], [42, -24], [8, -24]]].forEach((L, i) => {
    shape(ctx, L, { fill: K.trouser, line: 3.8, seed: 42 + i, grain: 0.3, breaks: 0.15, shade: i === 1 ? [{ pts: [[28, -290], [60, -290], [60, 0], [24, 0]], color: K.trouserD, alpha: 0.7 }] : null });
    const fx = i ? 30 : -30;
    shape(ctx, spline([[fx - 30, -4], [fx - 24, -26], [fx + 22, -26], [fx + 34, -6], [fx + 24, 2], [fx - 24, 2]], true, 4), { fill: PAL.ink, line: 0, off: [0, 0], grain: 0 });
    shape(ctx, ellipse(fx + 12, -18, 7, 3, 8), { fill: PAL.white, line: 0, off: [0, 0], grain: 0, alpha: 0.7 });
  });
  const sy = shrug * -26;
  // back arm first
  sleeve(ctx, JB, 70, K.shirt, K.shirtD);
  drawHand(ctx, JB.ha[0], JB.ha[1], JB.a2, (p.hB || restB).kind || 'open', 1);
  // torso (rises with the shrug)
  const torso = spline([[-60, -384 + sy], [-46, -406 + sy], [46, -406 + sy], [60, -384 + sy], [56, -310], [54, -278], [-54, -278], [-56, -310]], true, 6);
  shape(ctx, torso, { fill: K.shirt, line: 4.2, seed: 50, grain: 0.35, breaks: 0.2, shade: [{ pts: [[26, -420], [80, -420], [80, -260], [30, -260]], color: K.shirtD, alpha: 0.5 }] });
  if (stripes > 0) {   // Breton stripes print on from the top, one stripe at a time
    ctx.save(); path(ctx, torso); ctx.clip();
    const o = reg(55, 1);
    for (let i = 0; i < 6; i++) {
      const k = clamp(stripes * 6 - i); if (k <= 0) break;
      const y = -392 + sy * 0.6 + i * 21;
      ctx.fillStyle = PAL.white; ctx.fillRect(-80 + o[0], y + o[1], 160 * k, 10);
      ctx.fillStyle = K.navy; ctx.fillRect(-80 + o[0], y + 10 + o[1], 160 * k, 11);
    }
    ctx.restore();
    ink(ctx, torso, 4.2, { closed: true, seed: 50, breaks: 0.2 });
  }
  shape(ctx, rrect(-55, -292, 110, 12, 4), { fill: K.trouserD, line: 2.6, seed: 51, grain: 0.2, breaks: 0.3 });
  // head group sinks into the shoulders on a shrug
  ctx.save(); ctx.translate(0, -shrug * 12);
  shape(ctx, rect(-13, -428, 26, 28), { fill: PAL.skin, line: 3, seed: 52, grain: 0.1, breaks: 0.4 });
  // collar
  shape(ctx, [[-30, -408 + sy], [0, -398 + sy], [-8, -380 + sy]], { fill: PAL.white, line: 3, seed: 53, grain: 0.1 });
  shape(ctx, [[30, -408 + sy], [0, -398 + sy], [8, -380 + sy]], { fill: PAL.white, line: 3, seed: 54, grain: 0.1 });
  drawHead(ctx, p, face, t);
  ctx.restore();
  // front arm + prop
  const pr = p.propF;
  if (pr && pr.behind) drawPropF(ctx, pr, JF);
  sleeve(ctx, JF, 60, K.shirt, K.shirtD);
  drawHand(ctx, JF.ha[0], JF.ha[1], JF.a2, (p.hF || restF).kind || 'open', -1);
  if (pr && !pr.behind) drawPropF(ctx, pr, JF);
  ctx.restore();
}
function drawHead(ctx, p, face, t) {
  const blink = p.blink || 0, look = p.look || [0, 0];
  // ears
  [-1, 1].forEach((sx, i) => shape(ctx, ellipse(sx * 60, -486, 13, 19, 16), { fill: PAL.skin, line: 3.6, seed: 58 + i, grain: 0.1 }));
  // the bean head: wider jaw, narrower crown
  const head = spline([[0, -566], [44, -556], [62, -512], [64, -462], [50, -428], [0, -414], [-50, -428], [-64, -462], [-62, -512], [-44, -556]], true, 6);
  shape(ctx, head, { fill: PAL.skin, line: 4, seed: 61, grain: 0.15, breaks: 0.2, shade: [{ pts: [[34, -580], [80, -580], [80, -400], [40, -400]], color: PAL.skinD, alpha: 0.45 }] });
  // hair: a flat cap with a side part and one cowlick
  if (!p.beret || (p.beret.y || 0) < -60) {
    shape(ctx, spline([[-62, -508], [-58, -548], [-20, -572], [30, -570], [60, -540], [64, -508], [40, -530], [-10, -536], [-40, -526]], true, 6), { fill: K.hair, line: 0, seed: 62, grain: 0.3 });
    ink(ctx, spline([[4, -568], [10, -592], [26, -598], [30, -584]], false, 6), 4.5, { seed: 63, color: K.hair });
  }
  if (p.beret && (p.beret.y || 0) >= -60) {
    shape(ctx, spline([[-62, -508], [-58, -540], [58, -540], [64, -508], [40, -526], [-40, -524]], true, 6), { fill: K.hair, line: 0, seed: 62, grain: 0.3 });
  }
  // eyes + brows
  [-24, 24].forEach((x, i) => eye(ctx, x + look[0], -494 + look[1], face, blink, i));
  // a big bulb nose
  shape(ctx, ellipse(2, -468, 15, 13, 20), { fill: PAL.skin, line: 3.6, seed: 64, grain: 0.1, breaks: 0.1, shade: [{ pts: ellipse(8, -464, 12, 11, 12), color: PAL.skinD, alpha: 0.5 }] });
  mouth(ctx, 0, -440, face);
  [[-38, -462], [38, -462]].forEach(([x, y], i) => shape(ctx, ellipse(x, y, 11, 7.5, 14), { fill: PAL.pink, line: 0, grain: 0, seed: 101 + i, alpha: 0.85 }));
  // the moustache draws itself on, curling up at the ends
  const u = p.tash || 0;
  if (u > 0) [-1, 1].forEach((sx, i) => {
    const pts = spline([[sx * 2, -455], [sx * 18, -452], [sx * 36, -455], [sx * 48, -466], [sx * 44, -478], [sx * 36, -474]], false, 8);
    ink(ctx, pts, 11, { seed: 120 + i, upto: u, taper: true, wob: 0.25 });
  });
  // the beret drops on
  if (p.beret) {
    const b = p.beret, sq = b.squash || 0;
    ctx.save(); ctx.translate(-6, -560 + (b.y || 0)); ctx.rotate(-0.16); ctx.scale(1 + sq * 0.18, 1 - sq * 0.3);
    shape(ctx, spline([[-78, 6], [-60, -22], [-10, -36], [52, -28], [82, 0], [60, 14], [-40, 16]], true, 8), { fill: K.navy, line: 4, seed: 125, grain: 0.3, shade: [{ pts: [[-90, 2], [90, 2], [90, 20], [-90, 20]], color: '#1F2944', alpha: 0.6 }] });
    ink(ctx, [[-2, -34], [2, -50], [10, -54]], 5, { seed: 126, taper: false });
    ctx.restore();
  }
}
function eye(ctx, x, y, face, blink, i) {
  if (face === 'happy' || face === 'sip' || blink > 0.5) {
    const up = face === 'happy' || face === 'sip';
    ink(ctx, up ? [[x - 9, y + 3], [x, y - 6], [x + 9, y + 3]] : [[x - 9, y], [x + 9, y]], 4, { seed: 80 + i, taper: false });
  } else if (face === 'wince') {
    const s = i ? -1 : 1; ink(ctx, [[x - 10 * s, y - 7], [x + 6 * s, y], [x - 10 * s, y + 7]], 4, { seed: 82 + i, taper: false });
  } else {
    const r = face === 'wow' ? 9 : 7.2;
    shape(ctx, ellipse(x, y, r * 0.8, r * 1.3, 14), { fill: PAL.ink, line: 0, grain: 0, off: [0, 0] });
    shape(ctx, ellipse(x + 1.5, y - 3.5, 2.3, 2.7, 8), { fill: PAL.white, line: 0, grain: 0, off: [0, 0] });
    if (face === 'smug') ink(ctx, [[x - 11, y - 5], [x + 11, y - 5]], 4, { seed: 84 + i, taper: false }); // heavy lids
  }
  const s = i ? 1 : -1;     // inner end = toward the nose
  let by = y - 22, inner = 0, outer = 0;
  if (face === 'wow') by = y - 30;
  if (face === 'wince') { inner = 6; outer = -3; }         // pinched
  if (face === 'smug') { inner = -2; outer = -8; by = y - 20; }  // one knowing arch
  ink(ctx, [[x - s * 10, by + inner], [x + s * 10, by + outer]], 3.6, { seed: 90 + i, taper: true });
}
function mouth(ctx, x, y, face) {
  if (face === 'happy') shape(ctx, spline([[x - 18, y - 6], [x + 18, y - 6], [x + 8, y + 12], [x - 8, y + 12]], true, 6), { fill: PAL.coralD, line: 3.2, seed: 95, grain: 0, breaks: 0 });
  else if (face === 'wow') shape(ctx, ellipse(x, y + 2, 8, 11, 16), { fill: PAL.coralD, line: 3.2, seed: 96, grain: 0, breaks: 0 });
  else if (face === 'wince') ink(ctx, [[x - 16, y], [x - 8, y - 5], [x, y], [x + 8, y - 5], [x + 16, y]], 3.6, { seed: 97, taper: false });
  else if (face === 'smug') ink(ctx, spline([[x - 14, y + 1], [x + 2, y + 3], [x + 16, y - 7]], false, 5), 3.6, { seed: 98 });
  else if (face === 'sip') shape(ctx, ellipse(x, y, 6, 5, 12), { fill: PAL.coralD, line: 3, seed: 99, grain: 0, breaks: 0 });
  else ink(ctx, [[x - 12, y], [x + 12, y]], 3.4, { seed: 100 });
}
function drawPropF(ctx, pr, J) {
  const [hx, hy] = J.ha;
  if (pr.kind === 'lemon') drawLemon(ctx, hx + (pr.dx ?? 0), hy + (pr.dy ?? -34), pr.s ?? 1, pr.squash ?? 0);
  else if (pr.kind === 'glass') drawGlass(ctx, hx + (pr.dx ?? 10), hy + (pr.dy ?? 70), pr.s ?? 0.5, { fill: pr.fill ?? 0.8, foam: pr.foam ?? 0.12, rot: pr.rot ?? 0 });
}

// ---------------------------------------------------------------- lemon
export function drawLemon(ctx, x, y, s = 1, squash = 0) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s * (1 + squash * 0.25), s * (1 - squash * 0.35));
  const L = spline([[-46, 0], [-38, -20], [0, -30], [38, -20], [50, 0], [38, 20], [0, 30], [-38, 20]], true, 6);
  shape(ctx, L, { fill: K.lemon, line: 4, seed: 140, grain: 0.35, shade: [{ pts: ellipse(14, 12, 40, 22, 20), color: K.lemonD, alpha: 0.6 }] });
  shape(ctx, ellipse(-22, -10, 8, 4, 8, 0, TAU, -0.4), { fill: PAL.white, line: 0, off: [0, 0], grain: 0, alpha: 0.7 });
  ctx.restore();
}
export function drop(ctx, x, y, r, col = K.lemon) {
  shape(ctx, [[x, y - r * 2.2], ...ellipse(x, y, r, r, 14, -0.3, Math.PI + 0.3)], { fill: col, line: 2.4, seed: 150 + Math.round(x), grain: 0, breaks: 0.2 });
}

// ---------------------------------------------------------------- the can (bottom centre at 0,0; 300 tall)
// o: { open (tab lifted 0..1), rot, label (draw the label art) }
export function canBody() {
  return [...spline([[-65, -262], [-60, -282], [-50, -292], [50, -292], [60, -282], [65, -262]], false, 4), [65, 0], ...ellipse(0, 0, 65, 11, 20, 0, Math.PI).slice(1), [-65, 0]];
}
export function drawCan(ctx, x, y, s = 1, o = {}) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(o.rot || 0); ctx.scale(s, s);
  if (o.shadow !== false) { ctx.save(); ctx.globalAlpha = 0.18; ctx.fillStyle = PAL.ink; ctx.beginPath(); ctx.ellipse(10, 4, 80, 13, 0, 0, TAU); ctx.fill(); ctx.restore(); }
  const body = canBody(), off = reg(160, 1);
  // white body
  shape(ctx, body, { fill: PAL.white, line: 0, seed: 160, grain: 0.2, off });
  ctx.save(); path(ctx, move(body, off[0], off[1])); ctx.clip(); ctx.translate(off[0], off[1]);
  // blue base rising toward the right
  path(ctx, [[-80, -96], ...spline([[-66, -98], [-10, -120], [40, -158], [70, -184]], false, 6), [80, -186], [80, 20], [-80, 20]]);
  ctx.fillStyle = K.canBlue; ctx.fill();
  // red crossed ribbons
  const band = (x0, y0, x1, y1, w) => { const a = Math.atan2(y1 - y0, x1 - x0), nx = -Math.sin(a) * w / 2, ny = Math.cos(a) * w / 2; return [[x0 + nx, y0 + ny], [x1 + nx, y1 + ny], [x1 - nx, y1 - ny], [x0 - nx, y0 - ny]]; };
  [[-70, -214, 70, -62], [70, -214, -70, -62]].forEach((b, i) => {
    path(ctx, band(...b, 30)); ctx.fillStyle = K.canRed; ctx.fill();
    ctx.strokeStyle = K.canRedD; ctx.lineWidth = 1.6;
    for (let k = -3; k <= 3; k++) { const q = band(...b, 30 - 10), u = 0.5 + k * 0.035; ctx.beginPath(); ctx.moveTo(lerp(q[0][0], q[3][0], .5) + (b[2] - b[0]) * (u - .5), lerp(q[0][1], q[3][1], .5) + (b[3] - b[1]) * (u - .5) - 9); ctx.lineTo(lerp(q[0][0], q[3][0], .5) + (b[2] - b[0]) * (u - .5), lerp(q[0][1], q[3][1], .5) + (b[3] - b[1]) * (u - .5) + 9); ctx.stroke(); }
  });
  // one flat shade plane on the right
  ctx.fillStyle = 'rgba(43,36,32,0.13)'; ctx.fillRect(34, -320, 60, 360);
  ctx.restore();
  // oval badge + lettering (ink cel, printed on the line layer)
  shape(ctx, ellipse(0, -140, 52, 34, 40), { fill: PAL.white, line: 3, seed: 161, grain: 0.1, breaks: 0.1 });
  text(ctx, '1664', -1, -127, { font: 'italic 38px Slab', fill: K.canBlue, align: 'center', rot: -0.06, off: [0, 0] });
  text(ctx, 'BLANC', 0, -232, { font: '30px Slab', fill: K.canBlue, align: 'center', track: 3 });
  text(ctx, 'FRENCH BEER', 0, -258, { font: '600 10px Jost', fill: PAL.inkSoft, align: 'center', track: 3 });
  ink(ctx, spline([[-16, -212], [-8, -206], [0, -216], [8, -206], [16, -214]], false, 6), 4, { seed: 162, color: K.swirl, taper: true });
  // lid + tab
  shape(ctx, ellipse(0, -291, 50, 9, 30), { fill: PAL.chrome, line: 3, seed: 163, grain: 0.15 });
  const op = o.open || 0;
  ctx.save(); ctx.translate(6, -292); ctx.rotate(-op * 1.1);
  shape(ctx, rrect(-4, -4, 26, 8, 4), { fill: PAL.chromeD, line: 2.4, seed: 164, grain: 0 });
  ctx.restore();
  if (op > 0.5) shape(ctx, ellipse(-18, -292, 11, 4, 12), { fill: PAL.ink, line: 0, off: [0, 0], grain: 0 });
  ink(ctx, body, 4, { closed: true, seed: 165, breaks: 0.15 });
  ctx.restore();
}
// can mouth (opening) in screen space for a can drawn at (x,y,s,rot)
export function canMouth(x, y, s, rot) { const lx = -18, ly = -292; return [x + (lx * Math.cos(rot) - ly * Math.sin(rot)) * s, y + (lx * Math.sin(rot) + ly * Math.cos(rot)) * s]; }

// ---------------------------------------------------------------- the glass (bottom centre 0,0; 300 tall)
export function glassPts() { return spline([[-40, 0], [-44, -80], [-54, -190], [-62, -300], [62, -300], [54, -190], [44, -80], [40, 0]], false, 6); }
export function drawGlass(ctx, x, y, s = 1, o = {}) {
  const fill = o.fill ?? 0, foam = o.foam ?? 0;
  ctx.save(); ctx.translate(x, y); ctx.rotate(o.rot || 0); ctx.scale(s, s);
  if (o.shadow) { ctx.save(); ctx.globalAlpha = 0.16; ctx.fillStyle = PAL.ink; ctx.beginPath(); ctx.ellipse(8, 4, 66, 10, 0, 0, TAU); ctx.fill(); ctx.restore(); }
  const G = glassPts(), poly = [...G, [40, 0]];
  shape(ctx, poly, { fill: 'rgba(251,246,234,0.55)', line: 0, seed: 170, grain: 0 });
  ctx.save(); path(ctx, poly); ctx.clip();
  const top = -300 * fill, ftop = top - 300 * foam;
  if (fill > 0) {
    shape(ctx, rect(-80, top, 160, -top + 20), { fill: K.beer, line: 0, seed: 171, grain: 0.25, shade: [{ pts: rect(20, top, 60, -top + 20), color: K.beerD, alpha: 0.6 }] });
    for (let i = 0; i < 14; i++) { const bx = -40 + ((i * 37) % 80), by = top + ((i * 53 + (o.t || 0) * 160 * (1 + i % 3)) % Math.max(1, -top)); if (by < -4) shape(ctx, ellipse(bx, -4 - ((by - top) % Math.max(1, -top - 8)), 3, 3, 8), { fill: PAL.white, line: 0, off: [0, 0], grain: 0, alpha: 0.7 }); }
  }
  if (foam > 0) {
    const fp = [[-80, top + 6], ...spline([[-64, ftop + 10], [-36, ftop - 6], [-6, ftop + 6], [24, ftop - 8], [52, ftop + 4], [70, ftop + 10]], false, 6), [80, top + 6]];
    shape(ctx, fp, { fill: K.foam, line: 0, seed: 172, grain: 0.15 });
  }
  ctx.restore();
  if (foam > 0) { const fx = [[-62, ftop + 8], ...spline([[-58, ftop + 8], [-36, ftop - 6], [-6, ftop + 6], [24, ftop - 8], [56, ftop + 6]], false, 6)]; ink(ctx, fx, 3, { seed: 173, breaks: 0.3 }); }
  ink(ctx, G, 4.5, { seed: 174, breaks: 0.12 });
  ink(ctx, ellipse(0, -300, 62, 9, 30), 3.5, { closed: true, seed: 175, breaks: 0.2 });
  ink(ctx, [[-36, -260], [-30, -120]], 4, { seed: 176, color: PAL.white, taper: true });   // glint
  ctx.restore();
}
