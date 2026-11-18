// "NEU OR NEVER!" — a Tata Neu spec ad in the Rhythm Game Show style (Canvas 2D).
// Rules of the style: flat fills, one 8 px ink outline, hard offset shadows, no gradients (except inside the official logo),
// every event on the 120 BPM grid, telops in Fredoka with the stroke painted under the fill.
const W = 1920, H = 1080;
export const BPM = 120, B = 0.5, BAR = 2, DUR = 60;
const at = (bar, beat = 0) => (bar * 4 + beat) * B;          // bar is 0-indexed: bar k starts at 2k s
const K = {
  ink: '#1A1A1A', white: '#FFFFFF', cream: '#FFF6E5', yellow: '#FFD23F',
  violet: '#9601FF', violetL: '#A836FF', violetD: '#6E00BD',
  blue: '#0096FF', blueL: '#33ABFF', blueD: '#006FBF',
  mag: '#FF0E88', magL: '#FF41A2', magD: '#C4006A',
  orange: '#FF9701', orangeL: '#FFAC3A', orangeD: '#C77400',
  lime: '#C6F16D', limeD: '#9CCB3E', cream2: '#FFE7C2', red: '#FF4D4D', gray: '#B9BEC9', grayD: '#7D8494', skin: '#FFD1A8', pink: '#FF9DC4',
};
const OW = 8;
let LOGO = null, MARK = null;
export function setAssets(logo) { LOGO = logo; }

// ------------------------------------------------------------------ timeline
export const VO = [
  { id: 'a1', t: 1.0, text: 'Welcome to Neu or Never! The show where paying is a sport!' },
  { id: 'a2', t: 6.0, text: 'Our contestants: Speedy Neha… and Slooow Suresh!' },
  { id: 'a3', t: 10.1, text: 'Round one: the chai dash!' },
  { id: 'a4', t: 13.0, text: 'Neha pays with Tata Neu UPI. One of the fastest UPI apps around!' },
  { id: 'a5', t: 18.3, text: 'And Suresh is… still processing.' },
  { id: 'a6', t: 24.1, text: 'Round two: the coin shower!' },
  { id: 'a7', t: 27.0, text: 'Every payment earns NeuCoins. And 1 NeuCoin is ₹1!' },
  { id: 'a8', t: 36.1, text: 'Round three: the spending spree!' },
  { id: 'a9', t: 38.2, text: 'Spend them on groceries, gadgets, fashion, flights and hotels, across Tata brands!' },
  { id: 'a10', t: 44.3, text: 'And Suresh? Finally switched!' },
  { id: 'a11', t: 48.3, text: "Tata Neu. Pay fast. Earn NeuCoins. It's Neu or never!" },
  { id: 'a12', t: 55.0, text: 'Want an ad like this? Just write to us!' },
];
const SEC = [
  { id: 'open', t0: 0, t1: 6 }, { id: 'cast', t0: 6, t1: 10 }, { id: 'card1', t0: 10, t1: 12 }, { id: 'r1', t0: 12, t1: 24 },
  { id: 'card2', t0: 24, t1: 26 }, { id: 'r2', t0: 26, t1: 36 }, { id: 'card3', t0: 36, t1: 38 }, { id: 'r3', t0: 38, t1: 44 },
  { id: 'fin', t0: 44, t1: 48 }, { id: 'end', t0: 48, t1: 54.5 }, { id: 'contact', t0: 54.5, t1: 60 },
];
let VD = {};
export function setup(durs) { VD = durs || {}; buildEvents(); }
export function srtCues() {
  return VO.map((v, i) => {
    const d = VD[v.id] ?? 3, nx = VO[i + 1];
    let t1 = v.t + Math.max(1.8, d + 0.6);
    if (nx) t1 = Math.min(t1, nx.t - 0.05); else t1 = Math.min(t1, DUR - 0.2);
    return { t0: v.t, t1, text: v.text };
  });
}
const section = t => SEC.find(s => t >= s.t0 && t < s.t1) || SEC[SEC.length - 1];

// ------------------------------------------------------------------ easing + beat helpers
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), lerp = (a, b, k) => a + (b - a) * k;
const seg = (t, a, b) => clamp((t - a) / (b - a));
const eOut = k => 1 - Math.pow(1 - clamp(k), 3), eIn = k => Math.pow(clamp(k), 3);
const eBack = (k, s = 1.9) => { k = clamp(k) - 1; return 1 + k * k * ((s + 1) * k + s); };
const pop = (t, t0, d = 0.25) => eBack(seg(t, t0, t0 + d));
const frac = t => ((t / B) % 1 + 1) % 1;
const hopY = (t, h = 24, off = 0) => { const f = frac(t + off * B); return -h * 4 * f * (1 - f); };
const hitSq = (t, t0, amt = 0.2) => (t >= t0 && t < t0 + 0.35) ? 1 - amt * Math.exp(-(t - t0) * 14) * Math.cos((t - t0) * 30) : 1;
const lastIn = (ts, t) => { let r = -9; for (const x of ts) if (x <= t) r = x; return r; };
const near = (ts, t, w = 0.25) => ts.some(x => t >= x && t < x + w);
function rng(seed) { let s = seed | 0 || 1; return () => { s = s + 0x6D2B79F5 | 0; let q = Math.imul(s ^ s >>> 15, 1 | s); q = q + Math.imul(q ^ q >>> 7, 61 | q) ^ q; return ((q ^ q >>> 14) >>> 0) / 4294967296; }; }

// ------------------------------------------------------------------ drawing kit
function P(d) { return new Path2D(d); }
function inked(c, path, fill, o = {}) {      // hard shadow, fill, ink line
  const sh = o.sh ?? 0, lw = o.lw ?? OW;
  if (sh) { c.save(); c.translate(sh, sh); c.fillStyle = K.ink; c.fill(path); c.restore(); }
  if (fill) { c.fillStyle = fill; c.fill(path); }
  if (lw) { c.lineWidth = lw; c.strokeStyle = K.ink; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke(path); }
}
function rr(x, y, w, h, r) { const p = new Path2D(); p.roundRect(x, y, w, h, r); return p; }
function circ(x, y, r) { const p = new Path2D(); p.arc(x, y, r, 0, Math.PI * 2); return p; }
function ell(x, y, rx, ry, rot = 0) { const p = new Path2D(); p.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); return p; }
const FONT = (px, w = 700) => `${w} ${px}px Fredoka`;
let TX = [];
function telop(c, str, x, y, px, o = {}) {
  c.save(); c.font = FONT(px, o.w || 700); c.textAlign = o.align || 'center'; c.textBaseline = 'alphabetic';
  if (o.ls) c.letterSpacing = o.ls + 'px';
  c.lineJoin = 'round'; c.lineWidth = (o.sw ?? px * 0.14) * 2; c.strokeStyle = o.stroke || K.ink;
  if (o.shadow) { c.save(); c.translate(o.shadow, o.shadow); c.strokeText(str, x, y); c.fillStyle = K.ink; c.fillText(str, x, y); c.restore(); }
  if (o.sw !== 0) c.strokeText(str, x, y);
  c.fillStyle = o.fill || K.white; c.fillText(str, x, y);
  if (o.id) {
    const w = c.measureText(str).width, x0 = o.align === 'left' ? x : o.align === 'right' ? x - w : x - w / 2, m = c.getTransform();
    const pts = [[x0, y - px * 0.8], [x0 + w, y + px * 0.2]].map(([a, b]) => [m.a * a + m.c * b + m.e, m.b * a + m.d * b + m.f]);
    if (c.globalAlpha > 0.5) TX.push({ id: o.id, text: str, x0: Math.min(pts[0][0], pts[1][0]), y0: Math.min(pts[0][1], pts[1][1]), x1: Math.max(pts[0][0], pts[1][0]), y1: Math.max(pts[0][1], pts[1][1]) });
  }
  c.restore();
}
function measure(c, str, px, w = 700) { c.save(); c.font = FONT(px, w); const m = c.measureText(str).width; c.restore(); return m; }
// sets: one hue + a lighter same-hue pattern + a darker floor band
function setBg(c, col) { c.fillStyle = col; c.fillRect(-200, -200, W + 400, H + 400); }
function stripes(c, col, t, w = 60, ang = -0.45, speed = 120) {
  c.save(); c.translate(W / 2, H / 2); c.rotate(ang); c.fillStyle = col;
  const off = (t * speed) % (w * 2);
  for (let x = -1800 + off; x < 1800; x += w * 2) c.fillRect(x, -1400, w, 2800);
  c.restore();
}
function dots(c, col, t, step = 80, r = 12) {
  c.fillStyle = col; const oy = (t * 30) % step;
  for (let y = -step; y < H + step; y += step) for (let x = ((Math.round((y - oy) / step) % 2 + 2) % 2) * step / 2 - step; x < W + step; x += step) { c.beginPath(); c.arc(x, y + oy, r, 0, Math.PI * 2); c.fill(); }
}
function rays(c, col, t, cx = W / 2, cy = H / 2, n = 28, rot = 0.15) {
  c.save(); c.translate(cx, cy); c.rotate(t * rot); c.fillStyle = col; c.beginPath();
  for (let i = 0; i < n; i += 2) { const a = i / n * Math.PI * 2, da = Math.PI / n; c.moveTo(0, 0); c.lineTo(Math.cos(a - da) * 2600, Math.sin(a - da) * 2600); c.lineTo(Math.cos(a + da) * 2600, Math.sin(a + da) * 2600); c.closePath(); }
  c.fill(); c.restore();
}
function floor(c, col, y = 880) { c.fillStyle = col; c.fillRect(-200, y, W + 400, H - y + 200); c.fillStyle = K.ink; c.fillRect(-200, y - 4, W + 400, 8); }
function starPath(n, r1, r2) { const p = new Path2D(); for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * Math.PI * 2 - Math.PI / 2, r = i % 2 ? r2 : r1; i ? p.lineTo(Math.cos(a) * r, Math.sin(a) * r) : p.moveTo(Math.cos(a) * r, Math.sin(a) * r); } p.closePath(); return p; }
function burst(c, t, t0, x, y, col = K.yellow, s = 1) {
  const k = (t - t0) / 0.3; if (k < 0 || k > 1) return;
  c.save(); c.globalAlpha = 1 - k * k; c.translate(x, y); c.rotate(k * 0.5); c.scale(s * (0.55 + 0.7 * eOut(k)), s * (0.55 + 0.7 * eOut(k)));
  c.lineWidth = 10 * (1 - k); c.strokeStyle = K.white; c.beginPath(); c.arc(0, 0, 50 + 60 * k, 0, Math.PI * 2); c.stroke();
  inked(c, starPath(8, 70, 28), col, { lw: 6 });
  c.strokeStyle = K.ink; c.lineWidth = 7; c.lineCap = 'round';
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + 0.2; c.beginPath(); c.moveTo(Math.cos(a) * 90, Math.sin(a) * 90); c.lineTo(Math.cos(a) * 130, Math.sin(a) * 130); c.stroke(); }
  c.restore();
}
function judge(c, t, t0, word, x, y, col = K.yellow, dur = 1.5, px = 130) {
  if (t < t0 || t > t0 + dur) return;
  c.save(); c.globalAlpha = 1 - seg(t, t0 + dur - 0.15, t0 + dur);
  c.translate(x, y - 20 * eOut(seg(t, t0, t0 + dur))); const k = pop(t, t0); c.scale(k, k); c.rotate(-0.1);
  telop(c, word, 0, 0, px, { fill: col, sw: px * 0.15, shadow: 10 });
  c.restore();
}
// corner banner (round title, a fact): cream plate with hard shadow
function banner(c, t, t0, t1, title, sub, col, x = 60, y = 48, id) {
  const kin = pop(t, t0, 0.3), kout = eIn(seg(t, t1 - 0.2, t1)); if (kin <= 0 || kout >= 1) return;
  const tw = Math.max(measure(c, title, 56), sub ? measure(c, sub, 34, 600) : 0) + 70, h = sub ? 150 : 96;
  c.save(); c.translate(lerp(-tw - 80, x, kin) - kout * (tw + 200), y);
  inked(c, rr(0, 0, tw, h, 26), col, { sh: 10, lw: 7 });
  telop(c, title, 34, 66, 56, { align: 'left', sw: 8, id: t > t0 + 0.3 ? id : null });
  if (sub) telop(c, sub, 36, 122, 34, { align: 'left', fill: K.ink, sw: 0, w: 600, id: t > t0 + 0.3 ? id + 's' : null });
  c.restore();
}
// the official logo as a white sticker (the gradient lives only inside the logo)
function logoSticker(c, x, y, w, k = 1, o = {}) {
  if (!LOGO || k <= 0) return;
  const ar = LOGO.height / LOGO.width, h = w * ar, pad = w * 0.06;
  c.save(); c.translate(x, y); c.scale(k, k); c.rotate(o.rot || 0);
  inked(c, rr(-w / 2 - pad, -h / 2 - pad, w + pad * 2, h + pad * 2, 28), K.white, { sh: o.sh ?? 12, lw: o.lw ?? 7 });
  c.drawImage(LOGO, -w / 2, -h / 2, w, h);
  c.restore();
}
function markImg(c, x, y, h) {   // the gradient N mark alone (left 38 % of the logo)
  if (!LOGO) return;
  const sw = LOGO.width * 0.385, sh = LOGO.height, w = h * sw / sh;
  c.drawImage(LOGO, 0, 0, sw, sh, x - w / 2, y - h / 2, w, h);
}
function bug(c) { logoSticker(c, W - 150, 70, 170, 1, { sh: 6, lw: 5 }); }

// ------------------------------------------------------------------ the cast: one bean construction
const BODY_D = ('M -80 -20 C -88 -112 -52 -172 0 -172 C 52 -172 88 -112 80 -20 C 72 -2 -72 -2 -80 -20 Z');
const MOUSTACHE_D = ('M 0 -92 C -14 -104 -34 -96 -46 -110 C -48 -98 -30 -84 0 -88 C 30 -84 48 -98 46 -110 C 34 -96 14 -104 0 -92 Z');
const CAST = {
  neha: { color: K.blue, belly: '#7CC8FF', name: 'SPEEDY NEHA', tag: K.blue },
  suresh: { color: K.lime, belly: '#E4FFAF', name: 'SLOOOW SURESH', tag: K.limeD },
  chai: { color: K.cream2, belly: '#FFF6E5', name: 'CHAIWALA', tag: K.orangeD },
};
// o: {x, y, s, hey 0..1 or armsL/armsR degrees, open, sq, lean, face 'x'|'up'|'sad', beard 0..1, phone:'neu'|'old'|null, phoneScreen, tag}
function bean(c, who, o) {
  const C = CAST[who], s = o.s ?? 1, sq = o.sq ?? 1;
  c.save(); c.translate(o.x, o.y); c.scale(s, s);
  c.save(); c.globalAlpha = 0.25; c.fillStyle = K.ink; c.beginPath(); c.ellipse(0, 4, 90, 14, 0, 0, Math.PI * 2); c.fill(); c.restore();
  c.save(); c.rotate((o.lean || 0) * Math.PI / 180); c.scale(1 / Math.sqrt(sq), sq);
  const aL = o.armsL ?? lerp(18, 158, o.hey || 0), aR = o.armsR ?? lerp(18, 158, o.hey || 0);
  const arm = (sx, a) => { c.save(); c.translate(sx * 72, -98); c.rotate((sx < 0 ? a : -a) * Math.PI / 180); inked(c, rr(-14, -4, 28, 70, 14), C.color); inked(c, circ(0, 70, 17), K.white, { lw: 6 }); c.restore(); };
  arm(-1, aL);
  // feet
  for (const x of [-34, 34]) inked(c, ell(x, -8, 30, 15), C.color);
  // ponytail behind (Neha)
  if (who === 'neha') { inked(c, P('M 50 -150 C 110 -170 130 -110 104 -70 C 96 -100 80 -120 52 -126 Z'), '#2B1B4A'); }
  const BODY = P(BODY_D); inked(c, BODY, C.color);
  c.save(); c.clip(BODY); c.fillStyle = C.belly; c.beginPath(); c.ellipse(0, -48, 44, 32, 0, 0, Math.PI * 2); c.fill(); c.restore();
  // hair / hats
  if (who === 'neha') { inked(c, P('M -70 -130 C -60 -180 60 -185 72 -128 C 40 -150 -20 -150 -70 -130 Z'), '#2B1B4A', { lw: 6 }); inked(c, rr(40, -168, 26, 18, 8), K.mag, { lw: 5 }); }
  if (who === 'chai') { inked(c, P('M -56 -160 L -48 -196 L 48 -196 L 56 -160 Z'), K.white, { lw: 6 }); }
  if (who === 'suresh') { inked(c, P('M -64 -146 C -50 -186 50 -186 64 -146 C 30 -160 -30 -160 -64 -146 Z'), '#4A3B2A', { lw: 6 }); }
  // eyes
  const face = o.face;
  c.lineCap = 'round'; c.strokeStyle = K.ink; c.lineWidth = 7;
  if (face === 'x') { c.beginPath(); for (const x of [-28, 28]) { c.moveTo(x - 12, -124); c.lineTo(x + 12, -100); c.moveTo(x + 12, -124); c.lineTo(x - 12, -100); } c.stroke(); }
  else if (face === 'up') { c.beginPath(); for (const x of [-28, 28]) { c.moveTo(x - 12, -108); c.quadraticCurveTo(x, -124, x + 12, -108); } c.stroke(); }
  else if (face === 'sad') { for (const x of [-28, 28]) { c.fillStyle = K.ink; c.beginPath(); c.ellipse(x, -108, 10, 9, 0, 0, Math.PI * 2); c.fill(); } c.beginPath(); c.moveTo(-42, -128); c.lineTo(-16, -120); c.moveTo(42, -128); c.lineTo(16, -120); c.stroke(); }
  else for (const x of [-28, 28]) { c.fillStyle = K.ink; c.beginPath(); c.ellipse(x, -112, 11, 16, 0, 0, Math.PI * 2); c.fill(); c.fillStyle = K.white; c.beginPath(); c.arc(x + 4, -118, 4, 0, Math.PI * 2); c.fill(); }
  for (const x of [-54, 54]) { c.fillStyle = K.pink; c.globalAlpha = 0.85; c.beginPath(); c.ellipse(x, -86, 14, 8, 0, 0, Math.PI * 2); c.fill(); c.globalAlpha = 1; }
  // beard grows (Suresh's wait)
  const bd = o.beard || 0;
  if (bd > 0) inked(c, P(`M -62 -96 C -60 ${-60 + bd * 150} -20 ${-30 + bd * 230} 0 ${-30 + bd * 250} C 20 ${-30 + bd * 230} 60 ${-60 + bd * 150} 62 -96 C 30 -80 -30 -80 -62 -96 Z`), '#F2F2F2', { lw: 6 });
  if (who === 'suresh' || who === 'chai') inked(c, P(MOUSTACHE_D), who === 'suresh' && bd > 0.3 ? '#F2F2F2' : K.ink, { lw: 0 });
  if (o.open) { inked(c, ell(0, -72, 16, 18), K.ink, { lw: 0 }); c.fillStyle = K.red; c.beginPath(); c.ellipse(0, -62, 9, 6, 0, 0, Math.PI * 2); c.fill(); }
  else if (face === 'sad') { c.beginPath(); c.moveTo(-14, -68); c.quadraticCurveTo(0, -80, 14, -68); c.stroke(); }
  else { c.beginPath(); c.moveTo(-14, -80); c.quadraticCurveTo(0, -68, 14, -80); c.stroke(); }
  // front arm + prop in the mitten
  arm(1, aR);
  if (o.phone) {
    const a = aR * Math.PI / 180, hx = 72 + Math.sin(a) * 70, hy = -98 + Math.cos(a) * 70;
    phone(c, hx + 16, hy - 50, o.phone, o.phoneScreen, o.t || 0);
    inked(c, circ(hx, hy, 17), K.white, { lw: 6 });
  }
  if (o.cup) { const a = aR * Math.PI / 180, hx = 72 + Math.sin(a) * 70, hy = -98 + Math.cos(a) * 70; chaiCup(c, hx + 6, hy - 6, 0.9); inked(c, circ(hx, hy, 17), K.white, { lw: 6 }); }
  if (o.kettle) { const hx = -72 - Math.sin(aL * Math.PI / 180) * 70, hy = -98 + Math.cos(aL * Math.PI / 180) * 70; kettle(c, hx - 20, hy + 30); }
  c.restore();
  if (o.tag !== false && C.name) {
    const w = measure(c, C.name, 30) + 36;
    inked(c, rr(-w / 2, 22, w, 46, 23), C.tag, { lw: 4 }); c.strokeStyle = K.white;
    telop(c, C.name, 0, 55, 30, { sw: 0 });
  }
  c.restore();
}
function phone(c, x, y, kind, screen, t) {
  c.save(); c.translate(x, y);
  if (kind === 'neu') {
    inked(c, rr(-36, -62, 72, 124, 14), K.ink, { lw: 0, sh: 6 });
    inked(c, rr(-30, -54, 60, 106, 8), screen === 'paid' ? '#22C55E' : K.white, { lw: 0 });
    if (screen === 'paid') { c.strokeStyle = K.white; c.lineWidth = 9; c.lineCap = 'round'; c.beginPath(); c.moveTo(-14, 0); c.lineTo(-3, 12); c.lineTo(16, -14); c.stroke(); }
    else markImg(c, 0, -2, 54);
  } else {
    inked(c, rr(-30, -76, 60, 140, 12), K.grayD, { sh: 6, lw: 6 });
    inked(c, rr(-20, -60, 40, 46, 4), '#BFD8A0', { lw: 4 });
    c.save(); c.translate(0, -37); c.rotate(Math.floor(t * 2) * Math.PI / 2 * 0.5);   // the hourglass flips
    inked(c, P('M -10 -14 L 10 -14 L 0 0 L 10 14 L -10 14 L 0 0 Z'), K.yellow, { lw: 3 }); c.restore();
    for (let i = 0; i < 6; i++) inked(c, rr(-18 + (i % 3) * 13, 6 + Math.floor(i / 3) * 16, 10, 10, 3), K.gray, { lw: 3 });
    c.strokeStyle = K.ink; c.lineWidth = 5; c.beginPath(); c.moveTo(16, -76); c.lineTo(16, -104); c.stroke();
  }
  c.restore();
}
function chaiCup(c, x, y, s = 1) {
  c.save(); c.translate(x, y); c.scale(s, s);
  inked(c, P('M -24 -40 L 24 -40 L 18 10 L -18 10 Z'), K.white, { lw: 6 });
  c.fillStyle = '#C47A3A'; c.fillRect(-21, -36, 42, 10);
  c.strokeStyle = K.white; c.lineWidth = 4; c.lineCap = 'round';
  for (const dx of [-10, 6]) { c.beginPath(); c.moveTo(dx, -50); c.bezierCurveTo(dx - 8, -62, dx + 8, -70, dx, -82); c.stroke(); }
  c.restore();
}
function kettle(c, x, y) {
  c.save(); c.translate(x, y);
  inked(c, P('M -40 0 C -46 -50 46 -50 40 0 Z'), K.gray, { lw: 6 });
  inked(c, P('M 36 -16 L 70 -40 L 74 -32 L 40 -6 Z'), K.gray, { lw: 5 });
  inked(c, rr(-10, -46, 20, 12, 5), K.ink, { lw: 0 });
  c.restore();
}
function coin(c, x, y, r = 34, rot = 0) {
  c.save(); c.translate(x, y); c.scale(Math.abs(Math.cos(rot)) * 0.8 + 0.2, 1);
  inked(c, circ(0, 0, r), K.orange, { lw: 6 }); inked(c, circ(0, 0, r * 0.72), K.orangeL, { lw: 0 });
  c.strokeStyle = K.white; c.lineWidth = r * 0.2; c.lineCap = 'round'; c.lineJoin = 'round';
  c.beginPath(); c.moveTo(-r * 0.32, r * 0.3); c.lineTo(-r * 0.2, -r * 0.3); c.lineTo(r * 0.12, r * 0.3); c.lineTo(r * 0.32, -r * 0.3); c.stroke();
  c.restore();
}
function icon(c, kind, x, y, s = 1) {
  c.save(); c.translate(x, y); c.scale(s, s);
  if (kind === 'groceries') { inked(c, P('M -60 -10 L 60 -10 L 46 56 L -46 56 Z'), K.orange); inked(c, circ(-26, -30, 22), K.red, { lw: 6 }); inked(c, ell(16, -34, 14, 30, 0.4), K.lime, { lw: 6 }); inked(c, P('M -40 -10 C -40 -70 40 -70 40 -10'), null, { lw: 8 }); }
  if (kind === 'gadgets') { inked(c, P('M -56 20 C -60 -70 60 -70 56 20'), null, { lw: 14 }); inked(c, rr(-74, 0, 34, 60, 14), K.blue); inked(c, rr(40, 0, 34, 60, 14), K.blue); }
  if (kind === 'fashion') { inked(c, P('M -30 -56 L -70 -30 L -54 0 L -36 -10 L -36 60 L 36 60 L 36 -10 L 54 0 L 70 -30 L 30 -56 C 20 -40 -20 -40 -30 -56 Z'), K.mag); }
  if (kind === 'flights') { c.rotate(-0.4); inked(c, P('M -80 0 C -80 -12 70 -14 80 0 C 70 14 -80 12 -80 0 Z'), K.white); inked(c, P('M -10 -8 L -40 -70 L -20 -70 L 30 -8 Z'), K.blue, { lw: 6 }); inked(c, P('M -10 8 L -40 70 L -20 70 L 30 8 Z'), K.blue, { lw: 6 }); inked(c, P('M -70 -4 L -84 -40 L -70 -40 L -54 -6 Z'), K.blue, { lw: 6 }); }
  if (kind === 'hotels') { inked(c, rr(-56, -70, 112, 130, 8), K.violet); for (let i = 0; i < 6; i++) inked(c, rr(-38 + (i % 2) * 48, -54 + Math.floor(i / 2) * 32, 28, 20, 4), K.yellow, { lw: 4 }); inked(c, rr(-14, 30, 28, 30, 4), K.white, { lw: 4 }); }
  if (kind === 'pharmacy') { c.rotate(-0.6); inked(c, rr(-66, -24, 132, 48, 24), K.white); c.save(); c.clip(rr(-66, -24, 132, 48, 24)); c.fillStyle = K.red; c.fillRect(0, -30, 70, 60); c.restore(); inked(c, rr(-66, -24, 132, 48, 24), null); }
  c.restore();
}

// ------------------------------------------------------------------ camera (beat punches) + cut flashes
let PUNCH = [];
function punchAt(t) { let z = 0; for (const [t0, a] of PUNCH) if (t >= t0 && t < t0 + 0.4) z += a * Math.exp(-(t - t0) / 0.08); return Math.min(z, 0.06); }

// ------------------------------------------------------------------ scenes
function sOpen(c, t) {
  setBg(c, K.violet); rays(c, K.violetL, t, W / 2, 520);
  floor(c, K.violetD, 930);
  const title = 'NEU OR NEVER!';
  c.save(); c.font = FONT(190); const total = c.measureText(title).width; c.restore();
  let x = W / 2 - total / 2;
  for (let i = 0; i < title.length; i++) {
    const ch = title[i], w = measure(c, ch, 190), t0 = 0.25 + i * 0.125, k = pop(t, t0, 0.22);
    if (k > 0) { c.save(); c.translate(x + w / 2, 440 + hopY(t, 10, i * 0.25)); c.scale(k, k); c.rotate((i % 2 ? 1 : -1) * 0.05);
      telop(c, ch, 0, 0, 190, { fill: i < 3 ? K.yellow : K.white, sw: 26, shadow: 12 }); c.restore(); }
    x += w;
  }
  if (t > 2.0) TX.push({ id: 'title', text: title, x0: W / 2 - total / 2, y0: 290, x1: W / 2 + total / 2, y1: 480 });
  const kb = pop(t, 2.0, 0.3);
  if (kb > 0) { c.save(); c.translate(W / 2, 620); c.scale(kb, kb); c.rotate(-0.03);
    inked(c, rr(-470, -48, 940, 96, 48), K.mag, { sh: 10, lw: 7 }); telop(c, 'THE SHOW WHERE PAYING IS A SPORT', 0, 18, 46, { sw: 7, id: t > 2.3 ? 'sub' : null }); c.restore(); }
  logoSticker(c, W / 2, 810, 260, pop(t, 3.0, 0.3));
  // the studio crowd: silhouettes along the floor hop on the off-beat and shout NEU! at 5.5
  for (let i = 0; i < 9; i++) { const x0 = 120 + i * 210, hy = hopY(t, 12, i % 2 ? 0.5 : 0) + (t >= 5.5 && t < 6 ? -30 : 0); c.fillStyle = K.violetD; c.beginPath(); c.ellipse(x0, 1060 + hy, 80, 110, 0, 0, Math.PI * 2); c.fill(); }
  burst(c, t, 5.5, 400, 300, K.yellow); burst(c, t, 5.5, 1520, 300, K.mag);
  if (t >= 5.5) { const k = pop(t, 5.5, 0.15); telop(c, 'NEU!', 330, 760, 120 * k, { fill: K.yellow, sw: 18, shadow: 8 }); telop(c, 'NEU!', 1590, 760, 120 * k, { fill: K.yellow, sw: 18, shadow: 8 }); }
}
function sCast(c, t) {
  setBg(c, K.mag); dots(c, K.magL, t);
  floor(c, K.magD, 850);
  // Neha drops fast on the beat (7.5); Suresh floats down on a parachute, slowly (lands 9.5)
  const ny = t < 7.0 ? -400 : lerp(-400, 850, eIn(seg(t, 7.0, 7.5)));
  const sq = hitSq(t, 7.5, 0.25);
  bean(c, 'neha', { x: 620, y: ny, s: 1.5, phone: 'neu', armsR: 100, hey: t > 7.5 && t < 8.0 ? 1 : 0, armsL: t > 7.5 && t < 8.0 ? 158 : 18, open: t > 7.5 && t < 8.0, sq, t, tag: t > 7.5 });
  const sy = lerp(-300, 850, seg(t, 7.6, 9.5));
  if (t > 7.6) {
    if (t < 9.5) {   // parachute
      c.save(); c.translate(1300, sy - 520);
      inked(c, P('M -220 0 C -220 -200 220 -200 220 0 C 160 -30 60 -30 0 0 C -60 -30 -160 -30 -220 0 Z'), K.orange, { sh: 8 });
      c.strokeStyle = K.ink; c.lineWidth = 4; for (const dx of [-220, -80, 80, 220]) { c.beginPath(); c.moveTo(dx, -6); c.lineTo(dx * 0.3, 300); c.stroke(); }
      c.restore();
    }
    bean(c, 'suresh', { x: 1300, y: sy + hopY(t, 0), s: 1.5, phone: 'old', armsR: 100, armsL: t < 9.5 ? 150 : 18, sq: hitSq(t, 9.5, 0.2), t, face: t > 9.5 ? null : 'up', tag: t > 9.5 });
  }
  bug(c);
  if (t > 7.6) telop(c, 'VS', W / 2 - 10, 600, 140 * pop(t, 8.5, 0.2), { fill: K.yellow, sw: 20, shadow: 10 });
}
function card(c, t, t0, num, name, col, colL, iconFn) {
  setBg(c, col); stripes(c, colL, t, 70, -0.44, 300);
  const t1 = t0 + 2, kin = eBack(seg(t, t0, t0 + 0.25)), kout = eIn(seg(t, t1 - 0.18, t1));
  c.save(); c.translate(lerp(2600, W / 2, kin) - 2200 * kout, 560); c.scale(1 + 0.03 * Math.exp(-frac(t) * 7), 1 + 0.03 * Math.exp(-frac(t) * 7)); c.rotate(lerp(0.14, -0.035, kin));
  inked(c, rr(-620, -230, 1240, 460, 50), K.cream, { sh: 14, lw: 10 });
  const tw = measure(c, num, 52) + 60;
  inked(c, rr(-tw / 2, -270, tw, 80, 40), col); telop(c, num, 0, -212, 52, { sw: 10 });
  c.save(); c.translate(-420, 30 + hopY(t, 22)); c.rotate(Math.sin(t / B * Math.PI) * 0.1); iconFn(c); c.restore();
  const px = Math.min(130, 130 * 760 / measure(c, name, 130));
  telop(c, name, 140, 50, px, { fill: K.ink, sw: 0, id: kin > 0.95 && kout === 0 ? 'card' + num : null });
  c.restore();
  bug(c);
}
// Round 1: the chai dash. Chaiwala calls on beat 1, Neha pays on beat 2; Suresh's payment never comes.
const R1 = { calls: [12, 14, 16, 18, 19, 20, 21], pays: [12.5, 14.5, 16.5, 18.5, 19.5, 20.5, 21.5] };
function sR1(c, t) {
  const zoom = t >= 18.25 && t < 21.0;        // snap zoom onto Suresh's phone
  setBg(c, K.orange); stripes(c, K.orangeL, t, 60, -0.44, 80);
  // split stage: a white divider stripe
  c.save();
  if (zoom) { c.translate(W / 2, H / 2); c.scale(2.2, 2.2); c.translate(-1460, -620); }
  floor(c, K.orangeD);
  const lp = lastIn(R1.pays, t), lc = lastIn(R1.calls, t), payN = R1.pays.filter(x => x <= t).length;
  // Neha's tower of chai cups
  for (let i = 0; i < payN; i++) chaiCup(c, 110 + (i % 2) * 30, 860 - i * 54, 0.9);
  bean(c, 'chai', { x: 820, y: 880 + hopY(t, 10), s: 1.25, kettle: true, armsL: 30, open: near(R1.calls, t, 0.3), hey: 0, armsR: near(R1.calls, t, 0.4) ? 110 : 30, cup: near(R1.calls, t, 0.45), t, sq: hitSq(t, lc, 0.12) });
  bean(c, 'neha', { x: 360, y: 880 + hopY(t, 14, 0.5), s: 1.25, phone: 'neu', phoneScreen: near(R1.pays, t, 0.35) ? 'paid' : null, armsR: near(R1.pays, t, 0.2) ? 120 : 100, armsL: near(R1.pays, t, 0.3) ? 158 : 18, open: near(R1.pays, t, 0.3), sq: hitSq(t, lp, 0.18), t });
  // PAID stickers pop over Neha on every pay
  if (lp > 0 && t - lp < 0.45) { burst(c, t, lp, 400, 420, K.yellow, 0.8); const k = pop(t, lp, 0.18); c.save(); c.translate(400, 420); c.scale(k, k); c.rotate(-0.08); inked(c, rr(-120, -50, 240, 100, 30), '#22C55E', { sh: 8, lw: 7 }); telop(c, 'PAID ✓', 0, 22, 56, { sw: 8 }); c.restore(); }
  // divider
  c.fillStyle = K.white; c.fillRect(1035, 0, 14, 880); c.fillStyle = K.ink; c.fillRect(1029, 0, 6, 880); c.fillRect(1049, 0, 6, 880);
  // Suresh: still processing; a beard grows bar by bar; a cobweb appears
  const beard = clamp(seg(t, 13, 21.5) * 1.0);
  bean(c, 'suresh', { x: 1460, y: 880, s: 1.25, phone: 'old', armsR: 100, beard, face: t > 21 && t < 22.4 ? 'sad' : null, open: t >= 21 && t < 22.2, t, sq: 1 });
  if (t > 16) { c.save(); c.globalAlpha = seg(t, 16, 17); c.strokeStyle = K.white; c.lineWidth = 3; c.translate(1880, 60);
    for (let i = 0; i < 6; i++) { const a = Math.PI / 2 + i * Math.PI / 10; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * -220, Math.sin(a) * 220); c.stroke(); }
    for (let r = 40; r <= 200; r += 40) { c.beginPath(); for (let i = 0; i <= 5; i++) { const a = Math.PI / 2 + i * Math.PI / 10, rr2 = r * (i % 2 ? 0.9 : 1); i ? c.lineTo(Math.cos(a) * -rr2, Math.sin(a) * rr2) : c.moveTo(Math.cos(a) * -rr2, Math.sin(a) * rr2); } c.stroke(); }
    c.restore(); }
  const dotsN = Math.floor(t * 2) % 4;
  if (!zoom) telop(c, 'Processing' + '.'.repeat(dotsN), 1460, 470, 50, { fill: K.white, sw: 8, id: null });
  c.restore();
  if (!zoom) banner(c, t, 12.6, 18.2, 'ROUND 1 · CHAI DASH', 'One of the fastest UPI apps around', K.blue, 60, 48, 'r1b');
  if (zoom) telop(c, 'STILL PROCESSING…', W / 2, 180, 90 * pop(t, 18.25, 0.15), { fill: K.yellow, sw: 14, shadow: 8, id: t > 18.4 ? 'still' : null });
  if (t >= 21.0 && t < 22.4) { c.save(); c.translate(1460, 330); const k = pop(t, 21.0); c.scale(k, k); inked(c, rr(-250, -56, 500, 100, 50), K.white, { sh: 8, lw: 6 }); inked(c, P('M -20 40 L 10 40 L -10 80 Z'), K.white, { lw: 6 }); telop(c, 'Is it… loading?', 0, 16, 50, { fill: K.ink, sw: 0 }); c.restore(); }
  judge(c, t, 22.5, 'SUPERFAST!', 520, 300, K.yellow, 1.5);
  burst(c, t, 22.5, 520, 300, K.mag, 1.4);
  bug(c);
}
// Round 2: the coin shower. Every tap → coins fall into Neha's jar; Suresh gets a paper receipt.
const R2taps = []; for (let b = 1; b < 16; b++) R2taps.push(26 + b * B);
function sR2(c, t) {
  setBg(c, K.violet); dots(c, K.violetL, t, 90, 14);
  floor(c, K.violetD);
  const lt = lastIn(R2taps, t), n = R2taps.filter(x => x <= t).length;
  // the jar fills
  const jx = 1000, jy = 880, fill = clamp(n / 15);
  const jar = rr(jx - 150, jy - 360, 300, 360, 40);
  c.save(); c.clip(jar); c.fillStyle = '#EDE3FF'; c.fillRect(jx - 160, jy - 370, 320, 380);
  const R = rng(42); for (let i = 0; i < Math.floor(fill * 34); i++) { const row = Math.floor(i / 6), col = i % 6; coin(c, jx - 120 + col * 48 + (row % 2) * 20, jy - 30 - row * 46 + R() * 6, 26, 0); }
  c.restore(); inked(c, jar, null, { lw: 8 });
  inked(c, rr(jx - 170, jy - 390, 340, 50, 16), K.white, { sh: 6, lw: 7 });
  telop(c, 'NEUCOINS', jx, jy - 355, 34, { fill: K.violet, sw: 0 });
  // falling coins per tap
  for (const tp of R2taps) { if (t < tp || t > tp + 0.7) continue; for (let k = 0; k < 3; k++) { const u = (t - tp) / 0.6, R2 = rng(Math.round(tp * 100) + k); coin(c, jx - 100 + R2() * 200, lerp(-80, jy - 320 + (1 - fill) * 200, eIn(u)), 30, t * 9 + k); } }
  bean(c, 'neha', { x: 560, y: 880 + hopY(t, 18), s: 1.3, phone: 'neu', phoneScreen: near(R2taps, t, 0.2) ? 'paid' : null, armsR: near(R2taps, t, 0.15) ? 125 : 100, armsL: 158 * (n % 2), open: n % 2 === 1, sq: hitSq(t, lt, 0.15), t });
  // Suresh: one sad paper receipt
  const rk = seg(t, 28, 29.5);
  bean(c, 'suresh', { x: 1500, y: 880, s: 1.2, phone: 'old', armsR: 100, beard: 1, face: 'sad', t });
  if (rk > 0) { c.save(); c.translate(1500 + Math.sin(t * 5) * 40 * (1 - rk), lerp(-100, 520, eOut(rk))); c.rotate(Math.sin(t * 4) * 0.3 * (1 - rk));
    inked(c, P('M -50 -70 L 50 -70 L 50 70 L 35 60 L 20 70 L 5 60 L -10 70 L -25 60 L -40 70 L -50 60 Z'), K.white, { lw: 5, sh: 5 });
    c.fillStyle = K.ink; for (let i = 0; i < 4; i++) c.fillRect(-34, -48 + i * 22, 60 - (i % 2) * 20, 6); c.restore(); }
  // the fact plate
  const kf = pop(t, 30.0, 0.3);
  if (kf > 0) { c.save(); c.translate(W / 2, 140); c.scale(kf, kf); c.rotate(-0.02); inked(c, rr(-400, -70, 800, 130, 40), K.orange, { sh: 12, lw: 8 }); coin(c, -320, -5, 40, 0); telop(c, '1 NeuCoin = ₹1', 30, 28, 84, { sw: 12, id: kf > 0.95 ? 'fact' : null }); c.restore(); }
  judge(c, t, 34.0, 'JACKPOT!', 1000, 470, K.yellow, 2.0, 150);
  if (t > 34 && t < 35) for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, u = eOut(seg(t, 34, 34.8)); coin(c, 1000 + Math.cos(a) * 520 * u, 560 + Math.sin(a) * 360 * u, 28, t * 8 + i); }
  burst(c, t, 34.0, 1000, 470, K.mag, 1.6);
  telop(c, 'T&C apply', W - 30, H - 22, 22, { align: 'right', sw: 0, w: 500 });
  bug(c);
}
// Round 3: the spending spree — a remix board; each named category takes centre stage, then shrinks into its slot.
const R3 = [['groceries', 'Groceries', 38.75], ['gadgets', 'Gadgets', 39.25], ['fashion', 'Fashion', 39.75], ['flights', 'Flights', 40.25], ['hotels', 'Hotels', 40.75], ['pharmacy', 'Pharmacy', 41.25]];
function sR3(c, t) {
  setBg(c, K.mag); stripes(c, K.magL, t, 50, -0.44, 100);
  floor(c, K.magD, 930);
  banner(c, t, 38.3, 44.2, 'Earn & spend NeuCoins', 'across Tata brands', K.violet, 60, 48, 'r3b');
  const slotX = i => 300 + i * 264, slotY = 790;
  R3.forEach(([k, label, t0], i) => {
    // slot plate
    inked(c, rr(slotX(i) - 110, slotY - 110, 220, 220, 30), K.cream, { sh: 8, lw: 6 });
    if (t < t0) return;
    const u = seg(t, t0 + 0.25, t0 + 0.5), center = [W / 2, 470], to = [slotX(i), slotY];
    const x = lerp(center[0], to[0], eOut(u)), y = lerp(center[1], to[1], eOut(u)), s = lerp(2.2, 0.95, eOut(u)) * pop(t, t0, 0.2);
    const bounce = t > 43.0 ? hopY(t, 18, i % 2 ? 0.5 : 0) : 0;
    icon(c, k, x, y + bounce, s);
    if (u >= 1) telop(c, label, slotX(i), slotY + 92, 30, { sw: 6, id: 'slot' + i });
    // a coin flies into the item as it lands
    if (t > t0 - 0.2 && t < t0 + 0.1) coin(c, lerp(200, center[0], seg(t, t0 - 0.2, t0)), lerp(900, center[1], seg(t, t0 - 0.2, t0)), 34, t * 10);
  });
  // Neha rides the wave on the side
  bean(c, 'neha', { x: 1730, y: 560 + hopY(t, 20), s: 0.9, phone: 'neu', armsR: 100, hey: frac(t) < 0.3 ? 1 : 0, open: true, t, tag: false });
  judge(c, t, 43.0, 'LOYALTY LEGEND!', W / 2, 380, K.yellow, 1.0, 120);
  burst(c, t, 43.0, 440, 300, K.yellow, 1.2); burst(c, t, 43.0, 1480, 300, K.orange, 1.2);
  telop(c, 'T&C apply', W - 30, H - 22, 22, { align: 'right', sw: 0, w: 500 });
  bug(c);
}
// Finale: Suresh finally switches. Drums only, a half-beat silence, then PING and the beard pops off.
function sFin(c, t) {
  setBg(c, K.orange); rays(c, K.orangeL, t, W / 2, 600, 28, 0.1);
  floor(c, K.orangeD);
  const sw = t >= 46.5, beardOff = seg(t, 46.5, 47.0);
  const screen = sw && t < 47.2 ? 'paid' : null;
  const ph = t >= 45.0 ? 'neu' : 'old';
  if (beardOff > 0 && beardOff < 1) { c.save(); c.translate(1000 + 260 * beardOff, 760 - 380 * Math.sin(beardOff * Math.PI) + 400 * beardOff * beardOff); c.rotate(beardOff * 2.5); c.scale(1.6, 1.6);
    inked(c, P('M -62 -40 C -60 40 -20 120 0 140 C 20 120 60 40 62 -40 C 30 -24 -30 -24 -62 -40 Z'), '#F2F2F2', { lw: 6 }); c.strokeStyle = '#C9C9C9'; c.lineWidth = 3; for (const dx of [-30, 0, 30]) { c.beginPath(); c.moveTo(dx, -20); c.lineTo(dx * 0.5, 100); c.stroke(); } c.restore(); }
  if (t > 45.0 && t < 45.4) { burst(c, t, 45.0, 1060, 560, K.white, 0.8); }
  bean(c, 'suresh', { x: 960, y: 880 + (sw ? hopY(t, 22) : 0), s: 1.6, phone: ph, phoneScreen: screen, armsR: 100, armsL: sw ? 158 : 18, hey: 0, beard: sw ? 0 : 1, face: t > 45.4 && !sw ? null : sw ? 'up' : 'sad', open: sw, t, sq: hitSq(t, 46.5, 0.3) });
  // Neha drops in beside him on 47.0
  if (t >= 46.5) bean(c, 'neha', { x: 1450, y: lerp(-300, 880, eIn(seg(t, 46.5, 47.0))) + (t > 47 ? hopY(t, 22, 0.5) : 0), s: 1.3, phone: 'neu', hey: t > 47 ? 1 : 0, open: t > 47, t, sq: hitSq(t, 47.0, 0.25), tag: t >= 47.0 });
  if (sw && t < 47.3) { const k = pop(t, 46.5, 0.15); c.save(); c.translate(960, 330); c.scale(k, k); inked(c, rr(-150, -60, 300, 120, 34), '#22C55E', { sh: 10, lw: 8 }); telop(c, 'PING!', 0, 28, 80, { sw: 10 }); c.restore(); }
  burst(c, t, 46.5, 960, 330, K.yellow, 1.5);
  judge(c, t, 47.0, 'SWITCHED!', 960, 300, K.yellow, 1.0, 140);
  bug(c);
}
function sEnd(c, t) {
  setBg(c, K.violet); rays(c, K.violetL, t, W / 2, 470, 28, 0.06);
  const k = pop(t, 48.1, 0.35);
  logoSticker(c, W / 2, 400, 640, k, { sh: 16, lw: 9 });
  const k2 = pop(t, 49.5, 0.3);
  if (k2 > 0) { c.save(); c.translate(W / 2, 760); c.scale(k2, k2); telop(c, 'Pay fast. Earn NeuCoins.', 0, 0, 92, { fill: K.white, sw: 14, shadow: 10, id: k2 > 0.95 ? 'tag' : null }); c.restore(); }
  const k3 = pop(t, 50.5, 0.3);
  if (k3 > 0) { c.save(); c.translate(W / 2, 880); c.scale(k3, k3); inked(c, rr(-330, -56, 660, 104, 52), K.orange, { sh: 10, lw: 7 }); telop(c, 'Download Tata Neu', 0, 20, 54, { sw: 8, id: k3 > 0.95 ? 'dl' : null }); c.restore(); }
  telop(c, 'NeuCoins can be earned & redeemed across participating Tata brands. T&C apply.', W / 2, H - 8, 20, { sw: 0, w: 500, fill: K.white });
}
function sContact(c, t) {
  setBg(c, K.mag); dots(c, K.magL, t, 90, 14);
  const k1 = pop(t, 54.7, 0.3), k2 = pop(t, 55.1, 0.3);
  if (k1 > 0) { c.save(); c.translate(W / 2, 330); c.scale(k1, k1); c.rotate(-0.03); telop(c, 'Want an ad like this?', 0, 0, 110, { fill: K.yellow, sw: 16, shadow: 10, id: k1 > 0.95 ? 'c1' : null }); c.restore(); }
  if (k2 > 0) { c.save(); c.translate(W / 2, 540); c.scale(k2, k2);
    inked(c, rr(-640, -90, 1280, 160, 50), K.white, { sh: 14, lw: 9 }); telop(c, 'technickel69@gmail.com', 0, 24, 84, { fill: K.ink, sw: 0, id: k2 > 0.95 ? 'c2' : null }); c.restore(); }
  bean(c, 'neha', { x: 360, y: 900 + hopY(t, 16), s: 0.9, phone: 'neu', hey: frac(t) < 0.5 ? 1 : 0.4, open: true, t, tag: false });
  bean(c, 'suresh', { x: 1560, y: 900 + hopY(t, 16, 0.5), s: 0.9, phone: 'neu', hey: frac(t) >= 0.5 ? 1 : 0.4, open: true, t, tag: false });
}

// ------------------------------------------------------------------ captions: telop plates at the bottom
function caption(c, t) {
  const cue = srtCues().find(s => t >= s.t0 && t < s.t1); if (!cue) return;
  const px = 40, w = Math.min(1700, measure(c, cue.text, px, 600) + 70), x = W / 2 - w / 2, y = H - 104;
  c.save(); c.globalAlpha = 0.96;
  inked(c, rr(x, y, w, 70, 35), K.ink, { lw: 0 });
  c.font = FONT(px, 600); c.textAlign = 'center'; c.fillStyle = K.white;
  const tw = c.measureText(cue.text).width; if (tw > w - 50) { c.translate(W / 2, 0); c.scale((w - 50) / tw, 1); c.translate(-W / 2, 0); }
  c.fillText(cue.text, W / 2, y + 49);
  c.restore();
}

// ------------------------------------------------------------------ render
const DRAW = { open: sOpen, cast: sCast, card1: (c, t) => card(c, t, 10, 'ROUND 1', 'CHAI DASH', K.orange, K.orangeL, g => { chaiCup(g, 0, 40, 2.4); }),
  r1: sR1, card2: (c, t) => card(c, t, 24, 'ROUND 2', 'COIN SHOWER', K.violet, K.violetL, g => { coin(g, -40, 0, 70, 0); coin(g, 50, -60, 60, 0.6); coin(g, 40, 70, 50, 1.2); }),
  r2: sR2, card3: (c, t) => card(c, t, 36, 'ROUND 3', 'SPENDING SPREE', K.mag, K.magL, g => { icon(g, 'groceries', 0, 0, 1.6); }),
  r3: sR3, fin: sFin, end: sEnd, contact: sContact };
export function renderFilm(c, t, Q) {
  TX = [];
  const s = section(t), z = 1 + punchAt(t);
  c.save(); c.translate(W / 2, H / 2); c.scale(z, z); c.translate(-W / 2, -H / 2);
  DRAW[s.id](c, t);
  c.restore();
  // a very short white flash on every hard cut
  const f = 1 - seg(t, s.t0, s.t0 + 0.08); if (s.t0 > 0 && f > 0) { c.save(); c.globalAlpha = f * 0.85; c.fillStyle = K.white; c.fillRect(0, 0, W, H); c.restore(); }
  if (!(Q && Q.has('nosubs'))) caption(c, t);
}
export function texts() { return TX; }

// ------------------------------------------------------------------ events (sound + punches), from the same timeline
let EVS = [];
const ev = (t, s, o = {}) => EVS.push({ t: +t.toFixed(4), s, ...o });
function buildEvents() {
  EVS = []; PUNCH = [];
  const pu = (t, a = 0.02) => PUNCH.push([t, a]);
  VO.forEach(v => ev(v.t, 'vo', { id: v.id }));
  'NEU OR NEVER!'.split('').forEach((ch, i) => { if (ch !== ' ') ev(0.25 + i * 0.125, 'pop', { f: 600 + i * 60 }); });
  ev(2.0, 'stamp'); pu(2.0); ev(3.0, 'pop', { f: 1200 }); pu(3.0, 0.015);
  ev(5.5, 'crowd_neu'); ev(5.5, 'crash'); pu(5.5, 0.05);
  // cast
  ev(7.0, 'whoosh_down'); ev(7.5, 'land'); pu(7.5, 0.03); ev(7.6, 'slide_down'); ev(8.5, 'stamp'); pu(8.5, 0.02); ev(9.5, 'plop');
  // round cards
  for (const t0 of [10, 24, 36]) { ev(t0, 'card'); pu(t0, 0.03); }
  // round 1
  R1.calls.forEach((x, i) => { ev(x, 'shout_chai', { g: i === 0 ? 1 : 0.35 }); ev(x, 'clink'); });
  R1.pays.forEach((x, i) => { ev(x, 'ping'); pu(x, 0.012); if (i === 0) ev(x, 'shout_paid'); });
  for (let x = 12.0; x < 21; x += 1) ev(x, 'tick', { n: Math.round(x) % 2 });
  ev(18.25, 'zoom'); ev(21.0, 'zoom'); ev(21.0, 'shout_load'); ev(22.5, 'judge'); pu(22.5, 0.05);
  // round 2
  R2taps.forEach((x, i) => { ev(x, 'coin', { n: i }); });
  ev(28.0, 'paper'); ev(30.0, 'stamp'); pu(30.0, 0.02); ev(34.0, 'judge'); ev(34.0, 'coins_burst'); pu(34.0, 0.05);
  // round 3
  ev(38.3, 'whoosh_up');
  R3.forEach(([, , t0], i) => { ev(t0, 'pop', { f: 700 + i * 110 }); ev(t0 + 0.5, 'plop'); ev(t0 - 0.2, 'coin', { n: i * 2 }); });
  ev(43.0, 'judge'); pu(43.0, 0.05);
  // finale
  ev(45.0, 'pop', { f: 1500 }); ev(46.5, 'ping_big'); ev(46.5, 'boing'); pu(46.5, 0.05); ev(47.0, 'land'); ev(47.0, 'crowd_neu'); ev(47.0, 'crash'); pu(47.0, 0.04);
  // end + contact
  ev(48.1, 'stamp_big'); pu(48.1, 0.04); ev(49.5, 'pop', { f: 900 }); ev(50.5, 'pop', { f: 1100 });
  ev(54.5, 'whoosh_up'); ev(54.7, 'pop', { f: 900 }); ev(55.1, 'stamp'); pu(55.1, 0.02);
  EVS.sort((a, b) => a.t - b.t);
}
export function events() { return EVS; }
