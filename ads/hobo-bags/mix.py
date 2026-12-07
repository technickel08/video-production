"""Mix: score + Kokoro narration + material-true foley + room tone -> out/mix.wav
Needs events.json (core/render/events.mjs), voices/ (core/tts/tts.py), music/score.wav (music/score.py).
Silences: 34.5–35.0 (before the baguette) and 48.6–49.06 (before ALL THREE) — everything off, ambience too."""
import sys, os, json
LIB = os.environ.get('LIB', os.path.expanduser('~/lemo-opuscar'))
sys.path.insert(0, LIB)
import numpy as np, soundfile as sf, soxr
from core.audio.sfx import SR, t_, env_exp, bp, lp, hp, norm, brown, click, clack, whoosh, thump, ding, pop, add, compress, limit
D = os.path.dirname(os.path.abspath(__file__))
E = json.load(open(os.path.join(D, 'events.json')))
DUR = E['dur']; N = int(round(DUR * SR)); EV = E['ev']
rng = np.random.default_rng(2611)
def nz(d): return rng.standard_normal(len(t_(d)))
def M(*xs): n = max(len(x) for x in xs); return sum(np.pad(x, (0, n - len(x))) for x in xs)
def sine(f, d): return np.sin(2 * np.pi * np.cumsum(np.broadcast_to(f, len(t_(d))).astype(float)) / SR)
def env_ad(d, a=.004, tau=.1):
    x = env_exp(d, tau); n = int(a * SR)
    if n: x[:n] *= np.linspace(0, 1, n)
    return x

def stamp():
    d = .3; tt = t_(d); return norm(sine(140 * (1 - .4 * tt), d) * env_exp(d, .035) + lp(nz(d), 1800) * env_exp(d, .012) * .9)
def paper_swish(d=.3): return norm(bp(nz(d), 1800, 8000)) * np.sin(np.pi * t_(d) / d) ** 2
def slide_whistle(up=True, d=.34):
    f = np.linspace(650, 1500, len(t_(d))) if up else np.linspace(1700, 500, len(t_(d)))
    return norm(sine(f * (1 + .012 * np.sin(2 * np.pi * 6 * t_(d))), d) + .1 * bp(nz(d), 1000, 3000)) * np.sin(np.pi * t_(d) / d) ** .6
def boing():
    d = .5; tt = t_(d); f = 180 * (1 + .25 * np.sin(2 * np.pi * 14 * tt) * np.exp(-tt / .15))
    return norm(sine(f, d) * env_exp(d, .18) + .3 * sine(f * 2.7, d) * env_exp(d, .05))
def cloth(d=.25): return norm(bp(nz(d), 600, 4000) * (0.5 + .5 * rng.random(len(t_(d))) ** 4)) * np.sin(np.pi * t_(d) / d) ** .8
def squelch():
    d = .35; tt = t_(d); f = 300 + 900 * tt / d
    return norm(bp(nz(d), 400, 2500) * (0.5 + .5 * np.sin(2 * np.pi * 38 * tt)) * np.sin(np.pi * tt / d) + .4 * sine(f, d) * env_exp(d, .1))
def splat():
    d = .4; return norm(M(lp(nz(d), 1500) * env_exp(d, .05), bp(nz(d), 2000, 7000) * env_exp(d, .015) * .5, sine(110, d) * env_exp(d, .05) * .6))
def drip(n=0):
    d = .14; tt = t_(d); f = (900 + n * 180) * (1 + 1.4 * tt / d); return norm(sine(f, d) * env_ad(d, .002, .03))
def metal_can(p=1.0, d=.35):
    tt = t_(d); parts = [(520, .09), (1370, .05), (2410, .03), (3720, .02)]
    return norm(sum(sine(f * p, d) * env_exp(d, tau) * a for (f, tau), a in zip(parts, (1, .7, .5, .35))) + hp(nz(d), 3000) * env_exp(d, .004) * .6)
def can_land(): return norm(M(metal_can(.9, .4), thump(.5, 90)[:int(.4 * SR)] * .7))
def can_lift(): return norm(M(metal_can(1.1, .15) * .4, paper_swish(.2) * .5))
def pssht():
    d = .9; tt = t_(d); a = norm(clack(1.2, 1)[:int(.05 * SR)])
    x = bp(nz(d), 2500, 11000) * np.exp(-tt / .28) * np.minimum(1, tt / .01); x[:len(a)] += a * .8
    return norm(x)
def pour(d):
    tt = t_(d); x = bp(nz(d), 300, 3000) * (0.6 + .4 * np.abs(np.sin(2 * np.pi * 7 * tt)))
    blub = np.zeros(len(tt))
    for k in range(int(d / .23)):
        s1 = sine(380 + 120 * (k % 3), .06) * env_exp(.06, .02); o = int(k * .23 * SR); blub[o:o + len(s1)] += s1[:len(blub) - o]
    return norm(x * np.minimum(1, tt / .08) * np.minimum(1, (d - tt) / .2) + .5 * blub)
def fizz(d):
    tt = t_(d); x = hp(nz(d), 4000) * (rng.random(len(tt)) > .985) * 3 + hp(nz(d), 6000) * .08
    return norm(x) * np.minimum(1, tt / .2) * np.exp(-tt / (d * .6))
def sip():
    d = .5; tt = t_(d); return norm(bp(nz(d), 800, 5000) * np.sin(np.pi * tt / d) ** 2 * (0.7 + .3 * np.sin(2 * np.pi * 20 * tt)))
def pen(d=.5): x = bp(nz(d), 2000, 7000) * (0.5 + .5 * np.abs(np.sin(2 * np.pi * 11 * t_(d)))); return norm(x) * np.sin(np.pi * t_(d) / d)
def beret(): return norm(M(lp(nz(.25), 700) * env_exp(.25, .04), thump(.5, 120)[:int(.25 * SR)] * .5))
def sparkle():
    out = np.zeros(int(.6 * SR))
    for k, f in enumerate((2093, 2637, 3136, 4186)):
        s = sine(f, .3) * env_ad(.3, .002, .08); o = int(k * .06 * SR); out[o:o + len(s)] += s[:len(out) - o] * .5
    return norm(out)
def iris(d): tt = t_(d); return norm(bp(nz(d), 1000, 6000) * np.linspace(1, .2, len(tt))) * np.sin(np.pi * tt / d)


def leather_thump(): return norm(M(thump(.5, 85)[:int(.45 * SR)], lp(nz(.45), 900) * env_exp(.45, .05) * .6, bp(nz(.45), 1500, 5000) * env_exp(.45, .015) * .25))
def clink(n=0):
    out = np.zeros(int(.5 * SR))
    for k in range(4):
        s1 = metal_can(1.9 + .23 * ((k + n) % 3), .25) * .6; o = int((k * .045 + rng.random() * .02) * SR); out[o:o + len(s1)] += s1[:len(out) - o]
    return norm(out)
def jingle(d):
    out = np.zeros(int(d * SR)); k = 0; t = 0.0
    while t < d - .3:
        s1 = metal_can(2.0 + .3 * (k % 4), .2) * np.exp(-t / (d * .4)); o = int(t * SR); out[o:o + len(s1)] += s1[:len(out) - o]
        t += .05 + .12 * (t / d) + rng.random() * .03; k += 1
    return norm(out)
def squeak(n=0):
    d = .32; tt = t_(d); f = (900 + 90 * (n % 3)) * (1 + .35 * np.sin(np.pi * tt / d)) * (1 + .03 * np.sin(2 * np.pi * 34 * tt))
    return norm(sine(f, d) * np.sin(np.pi * tt / d) ** .7 + .25 * sine(f * 2, d) * np.sin(np.pi * tt / d) + .1 * bp(nz(d), 800, 4000) * env_exp(d, .05))
def tick(): return norm(clack(1.4, 1)[:int(.06 * SR)])
def flick(): d = .12; return norm(bp(nz(d), 2000, 8000) * env_exp(d, .01) + sine(1800, d) * env_exp(d, .012) * .4)
def plop(n=0):
    d = .3; tt = t_(d); f = 260 + 40 * (n % 4)
    return norm(M(sine(f * (1 - .5 * tt / d), d) * env_ad(d, .003, .06), lp(nz(d), 1200) * env_exp(d, .03) * .7))
def shloop(d):
    tt = t_(d); f0 = np.linspace(2600, 500, len(tt))
    x = np.zeros(len(tt)); n = nz(d)
    for i in range(0, len(tt), int(.05 * SR)):
        seg_ = n[i:i + int(.05 * SR)]; x[i:i + len(seg_)] = bp(seg_, max(200, f0[i] * .6), min(10000, f0[i] * 1.6))
    return norm(x * np.sin(np.pi * tt / d) ** .5 + .3 * sine(f0 * .25, d) * np.sin(np.pi * tt / d))

fx = np.zeros((N, 2)); vo = np.zeros((N, 2)); amb = np.zeros((N, 2))
for e in EV:
    t, ty, gn = e['t'], e['type'], e.get('gain', 1.0)
    if ty == 'stamp': add(fx, stamp(), t, .7 * gn)
    elif ty == 'boing': add(fx, boing(), t + .02, .22 * gn, .2)
    elif ty == 'pop': add(fx, pop(1), t, .28 * gn, .3)
    elif ty == 'paper_swish': add(fx, paper_swish(.3), t, .32 * gn, .3)
    elif ty == 'whoosh': add(fx, whoosh(e.get('dur', .35), 1), t, .28 * gn)
    elif ty == 'whistle_up': add(fx, slide_whistle(True), t - .1, .2 * gn, .3)
    elif ty == 'whistle_down': add(fx, slide_whistle(False, .4), t, .2 * gn, -.1)
    elif ty == 'cloth': add(fx, cloth(), t - .05, .3 * gn)
    elif ty == 'squelch': add(fx, squelch(), t - .05, .45 * gn, .15)
    elif ty == 'splat': add(fx, splat(), t, .6 * gn)
    elif ty == 'drip': add(fx, drip(e.get('n', 0)), t, .22, -.1 + .1 * e.get('n', 0))
    elif ty == 'can_land': add(fx, can_land(), t, .5 * gn, .25)
    elif ty == 'can_lift': add(fx, can_lift(), t, .3 * gn)
    elif ty == 'sparkle': add(fx, sparkle(), t, .18 * gn, .3)
    elif ty == 'pssht': add(fx, pssht(), t, .8 * gn, -.1)
    elif ty == 'pour': add(fx, pour(e.get('dur', 1.5)), t, .4 * gn, .2)
    elif ty == 'fizz': add(fx, fizz(e.get('dur', 2)), t, .25 * gn, .2)
    elif ty == 'sip': add(fx, sip(), t, .4 * gn)
    elif ty == 'pen': add(fx, pen(e.get('dur', .5)), t, .18 * gn, -.2)
    elif ty == 'beret': add(fx, beret(), t, .6 * gn)
    elif ty == 'bag_land': add(fx, leather_thump(), t, .7 * gn, 0)
    elif ty == 'clink': add(fx, clink(), t, .3 * gn, .1)
    elif ty == 'jingle': add(fx, jingle(e.get('dur', 1.2)), t, .32 * gn, .15)
    elif ty == 'squeak': add(fx, squeak(e.get('n', 0)), t, .3 * gn, .2)
    elif ty == 'tick': add(fx, tick(), t, .25 * gn, -.3)
    elif ty == 'flick': add(fx, flick(), t, .4 * gn, -.2)
    elif ty == 'plop': add(fx, plop(e.get('n', 0)), t, .55 * gn, .05)
    elif ty == 'shloop': add(fx, shloop(e.get('dur', 1.0)), t, .4 * gn, 0)
    elif ty == 'iris': add(fx, iris(e.get('dur', .5)), t, .25 * gn)

voice_env = np.zeros(N)
for e in EV:
    if e['type'] != 'vo': continue
    y, sr = sf.read(os.path.join(D, 'voices', e['id'] + '.wav'))
    if y.ndim > 1: y = y.mean(1)
    y = soxr.resample(y, sr, SR) if sr != SR else y
    y = compress(norm(y, .9), thr=.3, ratio=3.0)
    add(vo, y, e['t'], .9, 0)
    s = int(e['t'] * SR); voice_env[s:s + len(y)] = 1

room = lp(brown(DUR), 900) * .018
amb += np.stack([room, np.roll(room, 311)], 1)
for k in range(int(DUR / 1.0)):          # a quiet mantel clock on the half-note grid
    add(amb, norm(clack(1.1, 1)[:int(.1 * SR)]), k * 1.0, .03, -.6)

mus, msr = sf.read(os.path.join(D, 'music', 'score.wav'))
if msr != SR: mus = soxr.resample(mus, msr, SR)
mus = mus[:N] if len(mus) >= N else np.pad(mus, ((0, N - len(mus)), (0, 0)))
k = int(.12 * SR); sm = np.convolve(voice_env, np.ones(k) / k, 'same')
mus = mus * (1 - sm * (1 - 10 ** (-8 / 20)))[:, None]

def gate(buf, a, b, keep=0.0, fade=.02):
    s, e, f = int(a * SR), int(b * SR), int(fade * SR)
    m = np.ones(N); m[s:e] = keep; m[s - f:s] = np.linspace(1, keep, f); m[e:e + f] = np.linspace(keep, 1, f)
    buf *= m[:, None]
for a, b in ((34.5, 34.98), (48.6, 49.04)):
    gate(amb, a, b); gate(fx, a, b)

mix = mus * .85 + fx * .9 + vo + amb
mix = limit(mix, .95)
os.makedirs(os.path.join(D, 'out'), exist_ok=True)
sf.write(os.path.join(D, 'out', 'mix.wav'), mix.astype(np.float32), SR)
print('mix.wav', mix.shape, 'peak', float(np.abs(mix).max()))
