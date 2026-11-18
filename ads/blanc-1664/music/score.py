"""'How To Be French' score: an original West-Coast cool-jazz combo with one accordion gag.
vibraphone / flute / jazz double bass (walking) / brushes, ride / bassoon "womp womp" / accordion musette flourish.
120 BPM, 4/4, 50 s = 25 bars. F major, up to G major at the payoff (bar 17).
Run: $LIB/.venv/bin/python music/score.py  (from anywhere; LIB env var or default ~/lemo-opuscar)
"""
import sys, os, json
LIB = os.environ.get('LIB', os.path.expanduser('~/lemo-opuscar'))
sys.path.insert(0, LIB)
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt
from core.audio import sampler as S
from core.audio.sfx import SR, add

OUT = os.path.dirname(os.path.abspath(__file__))
S.seed(1664)
rng = np.random.default_rng(1664)
B = 0.5; BAR = 2.0; DUR = 50.0; N = int(round(DUR * SR)); SW = 0.62

def T(bar, beat=0.0):
    whole = np.floor(beat + 1e-9); frac = beat - whole
    if abs(frac - .5) < 1e-6: frac = SW
    return (bar - 1) * BAR + (whole + frac) * B
def M(p): return S.midi(p) if isinstance(p, str) else p
def jit(ms=6): return float(rng.uniform(-ms, ms)) / 1000
stems = {k: np.zeros((N, 2), np.float32) for k in ('drums', 'bass', 'vib', 'lead')}
def bp(x, lo, hi, o=2): return sosfilt(butter(o, [lo, hi], 'band', fs=SR, output='sos'), x)

def vib(t, pitches, dur, vel=.4, pan=-.25, hard=False, gain=1.0):
    for i, p in enumerate(pitches if isinstance(pitches, (list, tuple)) else [pitches]):
        add(stems['vib'], S.note('vibraphone_hard' if hard else 'vibraphone', M(p), dur, vel=vel), t + i * .008, gain, pan + (i - 1.5) * .08)
def vib_run(t0, pitches, step, v0=.3, v1=.6):
    for i, p in enumerate(pitches):
        add(stems['vib'], S.note('vibraphone_hard', M(p), 1.0, vel=v0 + (v1 - v0) * i / max(1, len(pitches) - 1)), t0 + i * step, 1, -.25 + .5 * i / len(pitches))
def flute(t, p, beats, vel=.5, pan=.2):
    x = S.note('flute_stac', M(p), .2, vel=vel) if beats <= .5 and M(p) >= 69 and rng.random() < .3 else S.note('flute', M(p), max(.12, beats * B * .9), vel=vel, release=.08)
    add(stems['lead'], x, t - .02, 1, pan)
def bass(t, p, beats=.9, vel=.6): add(stems['bass'], S.note('jazz_bass', M(p), max(.1, beats * B), vel=vel, release=.08), t - .012, 1, 0)
def dk(t, var, vel, dur=None, pan=.3, gain=1.0): add(stems['drums'], S.hit('drum_kit', var, vel, dur), t, gain, pan)
def brush_tap(t, v=.5, pan=-.1):
    d = .16; tt = np.arange(int(d * SR)) / SR; n = rng.standard_normal(len(tt))
    x = bp(n, 1500, 9000) * np.exp(-tt / .045) + .5 * bp(n, 300, 1200) * np.exp(-tt / .02) + .25 * np.sin(2 * np.pi * 190 * tt) * np.exp(-tt / .03)
    add(stems['drums'], (x / 3.2 * v).astype(np.float32), t, 1, pan)
def brush_sweep(t, d, v=.3, pan=-.15):
    tt = np.arange(int(d * SR)) / SR; n = rng.standard_normal(len(tt))
    add(stems['drums'], ((bp(n, 1800, 7500) + .35 * bp(n, 500, 1800)) * np.sin(np.pi * tt / d) ** 1.5 / 4 * v).astype(np.float32), t, 1, pan)
def snap(t, v=.5):
    d = .06; tt = np.arange(int(d * SR)) / SR; n = rng.standard_normal(len(tt))
    add(stems['drums'], (bp(n, 1800, 6000) * np.exp(-tt / .008) / 2 * v).astype(np.float32), t, 1, .45)
def brushes(b0, b1, v=.3):
    for bar in range(b0, b1):
        for h in (0, 2): brush_sweep(T(bar, h) + jit(4), 2 * B * 1.05, v * .8)
        for bt in (1, 3): brush_tap(T(bar, bt) + jit(4), v * 1.25)
def ride(b0, b1, vel=.3):
    for bar in range(b0, b1):
        for b in [0, 1, 1.5, 2, 3, 3.5]:
            dk(T(bar, b) + jit(4), 'ride_right', vel * (1.0 if b in (1, 3) else .7), dur=1.4, pan=.35, gain=.55)

V = {'F6': ['A3', 'C4', 'D4', 'F4'], 'Dm9': ['F3', 'A3', 'C4', 'E4'], 'Gm7': ['F3', 'Bb3', 'D4'], 'C13': ['Bb3', 'E4', 'A4'],
     'Bbmaj7': ['Bb3', 'D4', 'F4', 'A4'], 'C9': ['Bb3', 'D4', 'E4', 'G4'], 'G6': ['B3', 'D4', 'E4', 'G4'], 'G69': ['G3', 'B3', 'E4', 'A4', 'D5'],
     'Em9': ['G3', 'B3', 'D4', 'F#4'], 'Am7': ['G3', 'C4', 'E4'], 'D13': ['F#3', 'C4', 'E4', 'B4'], 'D9': ['F#3', 'C4', 'E4', 'A4']}
ROOT = {'F6': 'F2', 'Dm9': 'D2', 'Gm7': 'G2', 'C13': 'C2', 'Bbmaj7': 'Bb1', 'C9': 'C2', 'G6': 'G1', 'G69': 'G1', 'Em9': 'E2', 'Am7': 'A1', 'D13': 'D2', 'D9': 'D2'}
CH = {1: 'F6', 2: 'Dm9', 3: 'Gm7', 4: 'C13', 5: 'F6', 6: 'Dm9', 7: 'Gm7', 8: 'C13', 9: 'Bbmaj7', 10: 'C9', 11: 'C9', 12: 'F6', 13: 'C9', 14: 'C9',
      15: 'F6', 16: 'D9', 17: 'G6', 18: 'Em9', 19: 'Am7', 20: 'D13', 21: 'G69', 22: 'Em9', 23: 'Am7', 24: 'D9', 25: 'G69'}
def walk(bar, vel=.6, beats=(0, 1, 2, 3)):
    """root, a chord tone, the fifth, then a chromatic approach to the next bar's root"""
    r = M(ROOT[CH[bar]]); nxt = M(ROOT[CH.get(bar + 1, CH[bar])])
    tones = [r, r + (3 if 'm' in CH[bar] and 'maj' not in CH[bar] else 4), r + 7, nxt + (1 if nxt <= r else -1)]
    for i in beats: bass(T(bar, i) + jit(4), tones[i], .9, vel * (1.0 if i == 0 else .85))
def comp(bar, vel=.3, charleston=True):
    vib(T(bar, 0) + jit(3), V[CH[bar]], 1.4 * B, vel)
    if charleston: vib(T(bar, 1.5) + jit(3), V[CH[bar]], .6 * B, vel * .8)

THEME = [(0, 'C5', .5), (.5, 'D5', .5), (1, 'F5', 1), (2, 'E5', .5), (2.5, 'C5', .5), (3, 'A4', 1),
         (4, 'Bb4', .5), (4.5, 'C5', .5), (5, 'D5', .5), (5.5, 'F5', .5), (6, 'G5', 1.5), (7.5, 'F5', .5)]
def theme(bar, transpose=0, vel=.5):
    for b, p, ln in THEME: flute(T(bar, b) + jit(4), M(p) + transpose, ln, vel)

# ---- intro (bars 1-2): vibes + walking bass + brushes + finger snaps, under the voice
for bar in (1, 2): comp(bar, .26); walk(bar, .55)
brushes(1, 3, .25)
for bar in (1, 2):
    for bt in (1, 3): snap(T(bar, bt), .55)
# ---- title (bars 3-4, half of 5): TA-DA on FRENCH (4.45 ≈ bar 3 beat .5 → land on 4.5), flute theme
vib(5.0, V['F6'] + ['C5'], 1.6, .62, hard=True); dk(5.0, 'crash_right', .4, dur=2.4, gain=.5); bass(5.0, 'F1', 1.5, .8)
theme(3, 0, .48)
for bar in (3, 4): walk(bar, .55); vib(T(bar, 2), V[CH[bar]], .6, .22)
brushes(3, 6, .28)
# ---- step 1 (bar 5 beat 2 → bar 8): F6 step chord on the cut at 9.0
vib(9.0, V['F6'] + ['D5'], 1.5, .55, hard=True)
walk(5, .55, (2, 3))
for bar in (6, 7, 8): comp(bar, .27); walk(bar, .55)
brushes(6, 9, .28)
# ---- step 2 (bar 9 →): Bb step chord at 16.0, then the STOP at 18.5
vib(16.0, V['Bbmaj7'] + ['C5'], 1.4, .55, hard=True); walk(9, .58)
comp(10, .27, charleston=False); bass(T(10, 0), 'C2', .9, .55); bass(T(10, 1), 'E2', .9, .5); brushes(9, 10, .28)
brush_tap(T(10, 0), .3)
# "No, Kevin. No." — a sad bassoon womp-womp (20.9 → 21.4), then the can's vibes glissando up into 22.0
for i, (p, tt, d) in enumerate([('Bb2', 20.06, .35), ('A2', 20.5, .35), ('Ab2', 20.95, .8)]):
    add(stems['lead'], S.note('bassoon', M(p), d, vel=.55, release=.12), tt, .9, .1)
vib_run(21.5, ['C4', 'E4', 'G4', 'Bb4', 'C5', 'E5', 'G5'], .07, .3, .6)
vib(22.0, V['F6'] + ['A4'], 1.4, .5, hard=True)
for bar in (12, 13): comp(bar, .27); walk(bar, .55)
brushes(12, 14, .26)
# ---- step 3: C9 chord at 25.5 then only bass + brush taps until the SILENCE 26.5–27.0; band back on bar 15 (28.0)
vib(25.5, V['C9'] + ['A4'], 1.0, .5, hard=True)
bass(25.5, 'C2', .9, .55); bass(26.0, 'Bb1', .9, .5)
brush_tap(25.5, .4); brush_tap(26.0, .35)
vib(27.15, ['G5'], .9, .25)                                     # a tiny sparkle answer to PSSHT
for bar in (15, 16): comp(bar, .26); walk(bar, .52)
brushes(15, 17, .26)
for b, p, ln in [(0, 'A4', .5), (.5, 'C5', .5), (1, 'D5', 1.5), (3, 'C5', 1)]: flute(T(15, b), p, ln, .4)   # pour: a lazy flute phrase
# ---- payoff (bar 17 →, key up to G): the sip, then the ACCORDION flourish on "now French" (34.5)
for bar in (17, 18): comp(bar, .28); walk(bar, .58)
ride(17, 19, .26); brushes(17, 19, .18)
run = ['G3', 'B3', 'D4', 'G4', 'B4', 'D5', 'G5']
for i, p in enumerate(run): add(stems['lead'], S.note('accordion', M(p), .14, vel=.6, release=.04), 34.5 + i * .0625, .85, .25)
for k in range(6): add(stems['lead'], S.note('accordion', M('G5') if k % 2 == 0 else M('F#5'), .07, vel=.55, release=.02), 34.95 + k * .07, .8, .25)
for p in ('G4', 'B4', 'D5'): add(stems['lead'], S.note('accordion', M(p), .9, vel=.55, release=.2), 35.4, .7, .25)
add(stems['lead'], S.note('bassoon', M('D3'), .3, vel=.5), 36.0, .6, .1); add(stems['lead'], S.note('bassoon', M('G2'), .5, vel=.55), 36.35, .6, .1)   # "approximately" shrug
# ---- product (bars 19-21): the theme in G on flute + vibes, ride for lift
vib(37.0, V['G69'], 1.6, .55, hard=True); dk(37.0, 'crash_right', .35, dur=2.5, gain=.45)
for bar in (19, 20, 21): comp(bar, .3); walk(bar, .6)
ride(19, 22, .3); brushes(19, 22, .2)
theme(20, 2, .5)
for b, p, ln in [(0, 'A5', 1), (1, 'G5', 1)]: add(stems['vib'], S.note('vibraphone', M(p), ln * B * 1.5, vel=.35), T(20, b), 1, .2)
# ---- contact (bars 22-25): half-time, a fragment of the theme, final G6/9 ring
for bar in (22, 23, 24):
    vib(T(bar, 0), V[CH[bar]], 2.6 * B, .26); bass(T(bar, 0), ROOT[CH[bar]], 1.8, .55); bass(T(bar, 2), M(ROOT[CH[bar]]) + 7, 1.8, .45)
    brush_sweep(T(bar, 0), 4 * B, .2); brush_tap(T(bar, 2), .3)
for b, p, ln in THEME[:6]: flute(T(23, b) + jit(4), M(p) + 2, ln, .36)
vib_run(47.6, ['D4', 'G4', 'B4', 'D5', 'E5', 'G5'], .065, .25, .5)
vib(48.0, V['G69'] + ['B5'], 2.0, .5, hard=True); bass(48.0, 'G1', 3.5, .65)
add(stems['lead'], S.note('glockenspiel', M('D6'), 1.5, vel=.35), 48.0, .5, .3)

# ---- the stops: everything off 18.5–19.95 (the lemon) and 26.5–27.0 (before PSSHT); fade the very end
mask = np.ones(N, np.float32)
for a, b in ((18.5, 19.95), (26.5, 27.0)):
    s, e, f = int(a * SR), int(b * SR), int(.015 * SR)
    mask[s:e] = 0; mask[s - f:s] = np.linspace(1, 0, f)
fs = int(49.0 * SR); mask[fs:] *= np.linspace(1, 0, N - fs)
for k in stems: stems[k] *= mask[:, None]
mix = sum(stems.values())
pk = np.abs(mix).max(); g = 0.89 / max(pk, 1e-9)
for k in stems: stems[k] *= g
mix = sum(stems.values())
os.makedirs(f'{OUT}/stems', exist_ok=True)
sf.write(f'{OUT}/score.wav', mix.astype(np.float32), SR, subtype='PCM_24')
for k, x in stems.items(): sf.write(f'{OUT}/stems/{k}.wav', x.astype(np.float32), SR, subtype='PCM_24')
used = ['vibraphone', 'vibraphone_hard', 'flute', 'flute_stac', 'jazz_bass', 'drum_kit', 'bassoon', 'accordion', 'glockenspiel']
open(f'{OUT}/CREDITS_music.txt', 'w').write('Music: "How To Be French" — original score, generated in code\n' + '\n'.join(S.credits(used)) + '\n')
print('score.wav', mix.shape, 'peak', float(np.abs(mix).max()))
