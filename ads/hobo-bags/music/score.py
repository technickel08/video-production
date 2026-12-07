"""'Operating Instructions' score: an original West-Coast cool-jazz combo .
vibraphone / flute / jazz double bass (walking) / brushes, ride / bassoon "womp womp" / accordion musette flourish.
120 BPM, 4/4, 60 s = 30 bars. F major, up to G major at the product card (bar 26).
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
S.seed(2611)
rng = np.random.default_rng(2611)
B = 0.5; BAR = 2.0; DUR = 60.0; N = int(round(DUR * SR)); SW = 0.62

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
CH = {1:'F6',2:'Dm9',3:'Gm7',4:'C13',5:'F6',6:'F6',7:'Dm9',8:'Gm7',9:'C13',10:'C9',11:'Bbmaj7',12:'C9',13:'F6',14:'C9',15:'C9',16:'F6',17:'Dm9',18:'Gm7',19:'C13',20:'C9',21:'Bbmaj7',22:'C9',23:'Dm9',24:'Gm7',25:'D9',26:'G6',27:'Em9',28:'Am7',29:'D13',30:'G69'}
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


# ---- intro (bars 1-3): snaps + vibes + walking bass under the voice; a vibes hit on the landing (0.5)
vib(0.5, V['F6'] + ['C5'], 1.4, .55, hard=True); bass(0.5, 'F1', 1.2, .75)
for bar in (1, 2, 3): comp(bar, .25); walk(bar, .52)
brushes(1, 4, .24)
for bar in (1, 2, 3):
    for bt in (1, 3): snap(T(bar, bt), .55)
# ---- title (bars 4-5): crash + flute theme
vib(6.5, V['F6'] + ['A4'], 1.4, .55, hard=True); dk(6.9, 'crash_right', .35, dur=2.0, gain=.45)
theme(4, 0, .48)
for bar in (4, 5): walk(bar, .55); vib(T(bar, 2), V[CH[bar]], .6, .22)
brushes(4, 6, .26)
# ---- step chords on the irises: 10.0 F6, 20.0 Bbmaj7, 29.0 C9
vib(10.0, V['F6'] + ['D5'], 1.5, .55, hard=True)
for bar in range(6, 11): comp(bar, .26); walk(bar, .53)
brushes(6, 11, .26)
for b, p, ln in [(0, 'A4', .5), (.5, 'C5', .5), (1, 'D5', 1.5), (3, 'C5', 1)]: flute(T(8, b), p, ln, .38)   # under "more crunches"
vib(20.0, V['Bbmaj7'] + ['C5'], 1.4, .55, hard=True)
for bar in range(11, 15): comp(bar, .26); walk(bar, .53)
brushes(11, 15, .26)
vib_run(21.05, ['C5', 'E5', 'G5', 'C6', 'E6'], .05, .3, .55)                  # the chain sparkle
add(stems['lead'], S.note('glockenspiel', M('C6'), 1.0, vel=.35), 25.6, .5, .3)  # FANCY
vib(29.0, V['C9'] + ['A4'], 1.2, .52, hard=True)
# step 3: thin to bass + brush taps for the item rain, full stop 34.5–35.0, a bassoon slide for the baguette
for bar in (15, 16): comp(bar, .24, charleston=False); walk(bar, .5)
brushes(15, 17, .22)
for k in range(5): bass(32.0 + k * .5, ['C2', 'E2', 'G2', 'A2', 'Bb2'][k], .9, .55); brush_tap(32.0 + k * .5, .35)
for i, (p, tt, d) in enumerate([('F3', 36.0, .3), ('E3', 36.33, .3), ('Eb3', 36.66, .3), ('D3', 37.0, .7)]):
    add(stems['lead'], S.note('bassoon', M(p), d, vel=.5, release=.12), tt, .85, .1)
for bar in (19, 20): comp(bar, .25); walk(bar, .52)
brushes(19, 21, .24)
# ---- pick (bars 21-25): a chord per colour, the dithering vibes, stop 48.6–49.06, tutti on the stamp
for bar in range(21, 25): comp(bar, .25); walk(bar, .52)
brushes(21, 25, .25)
for tt, ch in ((43.0, 'Bbmaj7'), (44.7, 'C9'), (45.84, 'Dm9')): vib(tt, V[ch] + ['D5'], 1.2, .5, hard=True)
for i in range(6): add(stems['vib'], S.note('vibraphone_hard', M('A5') if i % 2 else M('F5'), .2, vel=.35), 47.0 + i * .27, 1, -.2 + .08 * i)
vib(49.06, V['D9'] + ['F#5'], 1.6, .62, hard=True); dk(49.06, 'crash_right', .45, dur=2.0, gain=.55); bass(49.06, 'D2', 1.5, .8)
# ---- product (bars 26-30, key up to G): theme on flute, ride for lift, final G6/9 under the iris
vib(51.45, V['G6'], 1.0, .45, hard=True)
for bar in range(26, 30): comp(bar, .28); walk(bar, .58)
ride(26, 29, .28); brushes(26, 29, .18)
theme(26, 2, .5)
for b, p, ln in THEME[:6]: flute(T(28, b) + jit(4), M(p) + 2, ln, .4)
vib_run(56.2, ['D4', 'G4', 'B4', 'D5', 'E5', 'G5'], .065, .25, .5)
vib(57.0, V['G69'] + ['B5'], 2.8, .5, hard=True); bass(57.0, 'G1', 2.9, .65)
add(stems['lead'], S.note('glockenspiel', M('D6'), 1.5, vel=.35), 57.0, .5, .3)

mask = np.ones(N, np.float32)
for a, b in ((34.5, 35.0), (48.6, 49.06)):
    s, e, f = int(a * SR), int(b * SR), int(.015 * SR)
    mask[s:e] = 0; mask[s - f:s] = np.linspace(1, 0, f)
fs = int(58.6 * SR); mask[fs:] *= np.linspace(1, 0, N - fs)
for k in stems: stems[k] *= mask[:, None]
mix = sum(stems.values())
pk = np.abs(mix).max(); g = 0.89 / max(pk, 1e-9)
for k in stems: stems[k] *= g
mix = sum(stems.values())
os.makedirs(f'{OUT}/stems', exist_ok=True)
sf.write(f'{OUT}/score.wav', mix.astype(np.float32), SR, subtype='PCM_24')
for k, x in stems.items(): sf.write(f'{OUT}/stems/{k}.wav', x.astype(np.float32), SR, subtype='PCM_24')
used = ['vibraphone', 'vibraphone_hard', 'flute', 'flute_stac', 'jazz_bass', 'drum_kit', 'bassoon', 'glockenspiel']
open(f'{OUT}/CREDITS_music.txt', 'w').write('Music: "Operating Instructions" — original score, generated in code\n' + '\n'.join(S.credits(used)) + '\n')
print('score.wav', mix.shape, 'peak', float(np.abs(mix).max()))
