"""'Neu or Never!' score + SFX + voices -> ../out/mix.wav. All synthesized from events.json (the picture's own timeline).
120 BPM, 30 bars, bright pop loop I–V–vi–IV in C, each round its own flavour; finale: drums only, a half-beat of silence, then up a whole step.
Run: python music/music.py   (LIB env var = lemo-opuscar library, for numpy/scipy/soxr in its .venv)"""
import json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
import numpy as np, soundfile as sf, soxr
import synth_lib as S
from synth_lib import SR, mtof, lp, hp, bp, env, kick, snare, clap, snap, hat, pluck, bell, bass, pizz, pad, stamp, boing, pop, clink, whoosh, plop, key_click, sparkle

EVJ = json.load(open(os.path.join(ROOT, 'events.json'))); TOTAL = EVJ['dur']; EV = EVJ['ev']
N = int(TOTAL * SR) + SR
rng = np.random.default_rng(1664)
B = 0.5
at = lambda bar, beat=0: (bar * 4 + beat) * B
MUS = np.zeros((N, 2)); BUS = np.zeros((N, 2))
def put(buf, sig, t0, gain=1.0, pan=0.0):
    i = int(t0 * SR)
    if i >= N or i < 0 or len(sig) == 0: return
    sig = sig[: N - i] * gain; l = np.cos((pan + 1) * np.pi / 4); r = np.sin((pan + 1) * np.pi / 4)
    buf[i:i + len(sig), 0] += sig * l * 1.414; buf[i:i + len(sig), 1] += sig * r * 1.414
m_ = lambda sig, t0, g=1.0, p=0.0: put(MUS, sig, t0, g, p)
v_ = lambda sig, t0, g=1.0, p=0.0: put(BUS, sig, t0, g, p)

# ---------------- extra instruments ----------------
def square_lead(m, dur=0.2, vib=0.004):
    n = int(dur * SR); t = np.arange(n) / SR; f = mtof(m) * (1 + vib * np.sin(2 * np.pi * 6 * t)); ph = np.cumsum(f) / SR
    s = lp(np.sign(np.sin(2 * np.pi * ph)) * 0.5 + 0.5 * np.sin(2 * np.pi * ph), 3500)
    return s * np.minimum(1, t / 0.005) * np.clip((dur - t) / 0.03, 0, 1) * 0.45
def brass_stab(ms, dur=0.16):
    n = int(dur * SR); t = np.arange(n) / SR; s = np.zeros(n)
    for m in ms:
        for d in (-0.08, 0.08): ph = np.cumsum(np.full(n, mtof(m) * (1 + d / 100))) / SR; s += 2 * (ph % 1) - 1
    s /= len(ms) * 2; k = np.exp(-t * 25)
    return (lp(s, 4000) * k + lp(s, 900) * (1 - k)) * np.minimum(1, t / 0.004) * np.clip((dur - t) / 0.04, 0, 1) * 0.8
def slap(m, dur=0.2):
    n = int(dur * SR); t = np.arange(n) / SR; f = mtof(m); ph = 2 * np.pi * f * t
    s = np.sin(ph) + 0.5 * np.sin(2 * ph) * np.exp(-t * 30) + 0.3 * (2 * ((f * t) % 1) - 1) * np.exp(-t * 20)
    return lp(s, 1600) * np.minimum(1, t / 0.003) * np.exp(-t * 7) * 0.7
def arp(m, dur=0.1):
    n = int(dur * SR); t = np.arange(n) / SR; return lp(np.sign(np.sin(2 * np.pi * mtof(m) * t)), 5000) * np.exp(-t * 28) * 0.3
def crash(dur=1.4):
    n = int(dur * SR); t = np.arange(n) / SR; return hp(rng.standard_normal(n), 3500) * np.exp(-t * 2.8) * 0.35
def woodblock(f=1100):
    n = int(0.12 * SR); t = np.arange(n) / SR; return (np.sin(2 * np.pi * f * t) + 0.4 * np.sin(2 * np.pi * f * 1.6 * t)) * np.exp(-t * 55) * 0.8
def ping(hi=False):
    a = bell(91 if not hi else 96, 0.8) * 0.6; b = bell(96 if not hi else 100, 0.9) * 0.6; o = int(0.07 * SR)
    x = np.zeros(o + len(b)); x[:len(a)] += a; x[o:] += b; return x
def slide(f0, f1, dur):
    n = int(dur * SR); t = np.arange(n) / SR; f = np.linspace(f0, f1, n)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / dur) ** 0.5 * 0.5
def paper(dur=0.3):
    n = int(dur * SR); t = np.arange(n) / SR; return bp(rng.standard_normal(n), 1800, 8000) * np.sin(np.pi * t / dur) ** 2 * 0.5

# ---------------- harmony + arrangement ----------------
LOOP = [(60, [48, 60, 64, 67]), (67, [43, 59, 62, 67]), (69, [45, 60, 64, 69]), (65, [41, 57, 60, 65])]   # C G Am F (root, voicing)
def chord(bar, up=0): r, v = LOOP[bar % 4]; return r + up, [m + up for m in v]
PLAN = {}
for b in range(0, 3): PLAN[b] = 'open'
for b in range(3, 5): PLAN[b] = 'cast'
for b in range(6, 12): PLAN[b] = 'funk'
for b in range(13, 18): PLAN[b] = 'quiz'
for b in range(19, 22): PLAN[b] = 'electro'
PLAN[22] = 'drums'
for b in range(24, 27): PLAN[b] = 'finale'
for b in range(27, 30): PLAN[b] = 'outro'
for b in (5, 12, 18): PLAN[b] = 'card'
PLAN[23] = 'finale'
THEME = [(0, 72, .5), (.5, 74, .5), (1, 76, 1), (2, 79, .5), (2.5, 76, .5), (3, 74, 1)]
def jingle(t):
    m_(crash(1.6), t, 0.9, 0.2)
    for i, m in enumerate([60, 64, 67, 72]): m_(brass_stab([m, m + 4]), t + i * 0.125, 0.55)
    m_(brass_stab([72, 76, 79], 0.5), t + 0.5, 0.7)

for bar in range(30):
    mode = PLAN.get(bar, 'open'); t0 = at(bar); up = 2 if bar >= 23 else 0
    root, voi = chord(bar, up)
    if mode == 'card':
        jingle(t0); m_(kick(), t0); m_(pad(voi[1:], 2.0), t0, 0.25)
        for k in range(8): m_(snare(), t0 + 1.0 + k * 0.125, 0.12 + k * 0.04)
        continue
    if mode == 'drums':                              # Suresh thinks: drums only, then the stop
        for bt in range(4): m_(kick(), t0 + bt * B, 0.9)
        for bt in (1, 3): m_(clap(), t0 + bt * B, 0.7)
        for e in range(8): m_(hat(), t0 + e * B / 2, 0.5)
        continue
    # drums
    for bt in range(4):
        m_(kick(), t0 + bt * B, 0.85 if mode != 'quiz' else 0.6)
        if bt in (1, 3): m_(clap() if mode in ('funk', 'electro', 'finale', 'open') else snare(), t0 + bt * B, 0.6)
        for h in (0, 0.5): m_(hat(open_=(h == .5 and mode == 'electro')), t0 + (bt + h) * B, 0.35)
    # bass
    for bt in range(8):
        tt = t0 + bt * B / 2
        if mode == 'funk': m_(slap(root - 24 + (12 if bt % 4 == 3 else 0), 0.18), tt, 0.7)
        elif mode in ('electro', 'finale', 'open'): m_(bass(root - 24 + (12 if bt % 2 else 0), 0.2), tt, 0.6)
        elif bt % 2 == 0: m_(pizz(root - 12, 0.2), tt, 0.6)
    # chords / colour per round
    if mode in ('open', 'finale', 'cast'):
        for bt in (0, 1.5, 3): m_(brass_stab(voi[1:], 0.18), t0 + bt * B, 0.35)
    if mode == 'funk':
        for bt in (0.5, 1.5, 2.5, 3.5): m_(brass_stab(voi[1:], 0.1), t0 + bt * B, 0.22)
        m_(woodblock(1100 if bar % 2 else 900), t0 + 3.5 * B, 0.3)
    if mode == 'quiz':
        for e in range(8): m_(bell(voi[1 + e % 3] + 12, 0.5), t0 + e * B / 2, 0.16)
    if mode == 'electro':
        for e in range(16): m_(arp(voi[1 + e % 3] + 12, 0.1), t0 + e * B / 4, 0.45)
    if mode == 'outro':
        m_(pad(voi[1:], 2.0), t0, 0.3)
        for e in range(4): m_(pluck(voi[1 + e % 3] + 12, 0.4), t0 + e * B, 0.3)
    # the theme: in the open and the finale (square lead), and the quiz round (pluck)
    if mode in ('open', 'finale') and bar % 2 == 0:
        for b, m, d in THEME: m_(square_lead(m + up, d * B * 0.9), t0 + b * B, 0.5)
    if mode == 'quiz' and bar % 2 == 1:
        for b, m, d in THEME: m_(pluck(m + 12, 0.3), t0 + b * B, 0.35)
m_(crash(2.0), at(24), 0.8); jingle(at(24) - 0.0)

# hard silence for the music: 46.0–46.5 (before Suresh's PING); a soft tail at the very end
mask = np.ones(N)
s0, s1 = int(46.0 * SR), int(46.5 * SR); mask[s0:s1] = 0; mask[s0 - 300:s0] = np.linspace(1, 0, 300)
fe = int((TOTAL - 1.5) * SR); mask[fe:] *= np.clip(np.linspace(1, 0, N - fe) * 1.0, 0, 1)
MUS *= mask[:, None]

# ---------------- voices ----------------
def load(path):
    y, sr = sf.read(path)
    if y.ndim > 1: y = y.mean(1)
    if sr != SR: y = soxr.resample(y, sr, SR)
    return y / (np.abs(y).max() + 1e-9)
def comp(y, thr=0.3, ratio=3.0):
    a = np.abs(y); env_ = np.maximum.accumulate(a[:1]) if len(a) == 0 else np.convolve(a, np.ones(441) / 441, 'same')
    g = np.where(env_ > thr, (thr + (env_ - thr) / ratio) / (env_ + 1e-9), 1.0); return y * g
VDIR = os.path.join(ROOT, 'voices'); SDIR = os.path.join(ROOT, 'voices_s')
voice_env = np.zeros(N)
for e in EV:
    if e['s'] == 'vo':
        y = comp(load(os.path.join(VDIR, e['id'] + '.wav'))) * 0.95
        put(BUS, y, e['t'], 0.95); i = int(e['t'] * SR); voice_env[i:i + len(y)] = 1
def shout(name, t, g=1.0, p=0.0): put(BUS, load(os.path.join(SDIR, name + '.wav')), t - 0.03, g, p)

# ---------------- SFX from picture events ----------------
for e in EV:
    t, s = e['t'], e['s']
    if s == 'pop': v_(pop(e.get('f', 900)), t, 0.45, 0.2)
    elif s == 'stamp': v_(stamp(), t, 0.55)
    elif s == 'stamp_big': v_(stamp(True), t, 0.6)
    elif s == 'crash': m_(crash(1.6), t, 0.8, -0.2)
    elif s == 'crowd_neu':
        for k, (nm, p) in enumerate([('s_neu1', -0.6), ('s_neu2', -0.2), ('s_neu3', 0.2), ('s_neu4', 0.6)]): shout(nm, t + k * 0.008, 0.55, p)
    elif s == 'whoosh_down': v_(whoosh(0.5, False), t, 0.4)
    elif s == 'whoosh_up': v_(whoosh(0.45, True), t, 0.35)
    elif s == 'land': v_(plop(), t, 0.7); v_(boing(), t, 0.3)
    elif s == 'slide_down': v_(slide(1400, 500, 1.8), t, 0.25, 0.4)
    elif s == 'plop': v_(plop(), t, 0.6, 0.3)
    elif s == 'card': v_(whoosh(0.3, True), t - 0.15, 0.4)
    elif s == 'shout_chai': shout('s_chai', t, 0.8 * e.get('g', 1), 0.1)
    elif s == 'shout_paid': shout('s_paid', t + 0.1, 0.7, -0.3)
    elif s == 'shout_load': shout('s_load', t, 0.9, 0.4)
    elif s == 'clink': v_(clink(2400), t + 0.25, 0.4, 0.1)
    elif s == 'ping': v_(ping(), t, 0.4, -0.3)
    elif s == 'ping_big': v_(ping(True), t, 0.7)
    elif s == 'tick': v_(woodblock(1300 if e.get('n') else 900), t, 0.25, 0.5)
    elif s == 'zoom': v_(whoosh(0.25, True), t - 0.1, 0.35)
    elif s == 'judge': v_(stamp(True), t, 0.5); m_(brass_stab([72, 76, 79, 84], 0.4), t, 0.6)
    elif s == 'coin': v_(clink(2000 + 90 * (e.get('n', 0) % 12)), t, 0.35, 0.1); v_(pluck(84 + [0, 2, 4, 7, 9, 12][e.get('n', 0) % 6], 0.2), t, 0.2)
    elif s == 'paper': v_(paper(0.6), t, 0.4, 0.5)
    elif s == 'coins_burst': v_(sparkle(), t, 0.5); [v_(clink(1800 + 300 * k), t + k * 0.04, 0.25, (k - 4) / 5) for k in range(9)]
    elif s == 'boing': v_(boing(200, 600, 0.5), t + 0.05, 0.45)

# ---------------- mix ----------------
k = int(0.12 * SR); sm = np.convolve(voice_env, np.ones(k) / k, 'same')
MUS *= (1 - sm * (1 - 10 ** (-9 / 20)))[:, None]
mix = MUS * 0.7 + BUS
mix = mix[: int(TOTAL * SR)]
mix = np.tanh(mix / (np.percentile(np.abs(mix), 99.95) + 1e-9) * 0.9) * 0.95
os.makedirs(os.path.join(ROOT, 'out'), exist_ok=True)
sf.write(os.path.join(ROOT, 'out', 'mix.wav'), mix.astype(np.float32), SR)
print('mix.wav', mix.shape, 'peak', float(np.abs(mix).max()))
