# build-rec.py [ids…]: turns the raw recordings in /tmp/lib (see fetch.sh) into one compact strip per instrument.
# Every note is trimmed, tuned, looped where it has to last, matched in loudness and packed as MP3 (the one format
# every browser decodes). sound/<id>.mp3 holds the sound, sound/<id>.json where each note sits and what it is.
# Needs numpy, scipy, pyworld and ffmpeg.
import sys, os, re, json, glob, subprocess, numpy as np
from scipy.signal import lfilter, butter, sosfiltfilt, correlate, fftconvolve
HERE = os.path.dirname(os.path.abspath(__file__)); LIB = '/tmp/lib/'; OUT = os.environ.get('OUT', HERE + '/../../sound') + '/'; SR = 44100
os.makedirs(OUT, exist_ok=True)
VS, VC = LIB + 'VSCO-2-CE/', LIB + 'VCSL/'
ST, ME = VC + 'Idiophones/Struck Idiophones/', VC + 'Membranophones/Struck Membranophones/'
VD = LIB + 'virtuosity_drums/Samples/'
NOTE = dict(C=0, D=2, E=4, F=5, G=7, A=9, B=11)

def load(p, ch): # p may end in @from-to, in seconds
    cut = re.search(r'@([\d.]+)-([\d.]+)$', p); p = p[:cut.start()] if cut else p
    b = subprocess.run(['ffmpeg', '-v', 'error', '-i', p, *(['-af', f'atrim={float(cut[1])}:{float(cut[2])}'] if cut else []), '-f', 'f32le', '-ac', str(ch), '-ar', str(SR), '-'], capture_output=True)
    if b.returncode or not b.stdout: raise SystemExit('cannot read ' + p + ' ' + b.stderr.decode()[:200])
    return np.frombuffer(b.stdout, np.float32).astype(np.float64).reshape(-1, ch).T.copy()
def named(p, off): # midi number from a file name such as "_F#3_" plus the library's own octave offset
    m = re.findall(r'(?:^|[_ /])([A-Ga-g])(#|s|b)?(-?\d)(?=[_. v]|$)', p.split('/')[-1])
    l, a, o = m[-1]; return NOTE[l.upper()] + (1 if a in ('#', 's') else -1 if a == 'b' else 0) + 12 * (int(o) + 1) + off
hz = lambda m: 440 * 2 ** ((m - 69) / 12)

def kweight(x):
    y = lfilter([1.5308412300503478, -2.6509799951547297, 1.169079079921587], [1, -1.6636551132560204, .7125954280732254], x)
    return lfilter([1, -2, 1], [1, -1.9891696736297957, .9891990357870394], y)
def loud(x, sec=.25): # the loudest quarter second, as the ear weighs it
    k = kweight(x); W = min(k.shape[1], int(sec * SR)); H = max(1, W // 4)
    return 10 * np.log10(max(np.mean(k[:, s:s + W] ** 2) for s in range(0, k.shape[1] - W + 1, H)) + 1e-12)
def env(x, ms): # smooth level
    n = max(1, int(ms * SR / 1000)); p = fftconvolve(np.mean(x ** 2, axis=0), np.ones(n) / n, 'same'); return np.sqrt(np.maximum(p, 0) + 1e-14)

def cents_off(x, m, a, b, span=70): # how far the note really is from midi m, from its first harmonics
    s = x.mean(axis=0)[int(a * SR):int(b * SR)]; n = 1 << 18; S = np.abs(np.fft.rfft(s * np.hanning(len(s)), n)); f0 = hz(m)
    H = [h for h in range(1, 9) if h * f0 < 6000]; best = (-1e9, 0)
    pk = [S[int(h * f0 * .97 * n / SR):int(h * f0 * 1.03 * n / SR) + 2].max() for h in H]
    for c in np.arange(-span, span + .1, 1):
        f = f0 * 2 ** (c / 1200); v = sum((S[np.clip(int(round(h * f * n / SR)) + np.arange(-1, 2), 0, len(S) - 1)].max() * (1 if h < 4 else .5)) / (1 + .15 * h) for h in H)
        if v > best[0]: best = (v, c)
    return best[1]
def centre(x, m, a, b): # the middle of a trembling pitch, in cents from midi m
    import pyworld as pw
    f0 = hz(m); f, _ = pw.harvest(x.mean(axis=0)[int(a * SR):int(b * SR)].copy(), SR, f0_floor=f0 * .8, f0_ceil=f0 * 1.25, frame_period=5); return 1200 * np.mean(np.log2(f[f > 0] / f0)) if (f > 0).mean() > .5 else cents_off(x, m, a, b)
def octave_check(x, m, a, b): # strongest repeat period, in semitones from m (0 is right; ±12 means the octave is wrong)
    s = x.mean(axis=0)[int(a * SR):int(b * SR)]; s = s * np.hanning(len(s)); n = 1 << int(np.ceil(np.log2(len(s) * 2)))
    r = np.fft.irfft(np.abs(np.fft.rfft(s, n)) ** 2); r /= r[0]; c = []
    for o in (-24, -12, 0, 12, 24):
        l = SR / hz(m + o); lo, hi = int(l * .97), int(l * 1.03) + 2
        if hi < len(r) // 2 and lo > 4: c.append((r[lo:hi].max() - (.03 * (o < 0)) * abs(o) / 12, o))
    return max(c)[1], {o: round(v, 2) for v, o in c}
def warp(x, ratio): # play faster (>1) or slower; ratio may change over time
    pos = np.concatenate([[0], np.cumsum(np.broadcast_to(ratio, x.shape[1]))]); n = np.searchsorted(pos, x.shape[1] - 2); return np.stack([np.interp(pos[:n], np.arange(x.shape[1]), c) for c in x])

def flatten(x, keep, top): # pull a gliding call towards its own middle pitch
    import pyworld as pw
    f, t = pw.harvest(x.mean(axis=0), SR, f0_floor=250, f0_ceil=top, frame_period=5); lv = env(x, 10)[np.minimum((t * SR).astype(int), x.shape[1] - 1)]; ok = (f > 0) & (lv > lv.max() * .15)
    m = 69 + 12 * np.log2(np.maximum(f, 1) / 440); mid = np.median(m[ok]); c = np.interp(np.arange(x.shape[1]) / SR, t[ok], np.convolve(np.pad(m[ok], 4, 'edge'), np.ones(9) / 9, 'valid'))
    return warp(x, 2 ** ((mid - c) * (1 - keep) / 12)), round(float(mid), 2)
def onset(x, pre): # cut the wait before the note; returns the sound and when it speaks (seconds from the new start)
    e = env(x, 4); top = e[:int(.6 * SR)].max() if x.shape[1] > .6 * SR else e.max()
    speak = int(np.argmax(e > top * .5)); first = speak
    while first > 0 and e[first] > top * .012: first -= 1
    a = max(0, first - 60, speak - int(pre * SR)); y = x[:, a:].copy(); n = min(110, max(30, (speak - a) // 3)); y[:, :n] *= np.linspace(0, 1, n) ** 2
    return y, (speak - a) / SR
def fade(x, sec, out):
    n = int(sec * SR); x = x[:, :n].copy(); k = min(x.shape[1], int(out * SR)); x[:, -k:] *= .5 + .5 * np.cos(np.linspace(0, np.pi, k)); return x

def loop(x, a, sec, X=.35): # a steady stretch that repeats without a seam; a is where it may begin
    n = x.shape[1]; e = env(x, 260); s0 = int(a * SR); X = int(X * SR)
    # hold the level steady from the loop on, so it neither pumps nor dies away
    ref = np.median(e[s0:s0 + int(.4 * SR)]); g = np.ones(n); g[s0:] = np.clip(ref / e[s0:], .4, 2.8); g = fftconvolve(np.pad(g, 2000, 'edge'), np.ones(4001) / 4001, 'valid')[:n]
    x = x * g; mono = x.mean(axis=0); L0 = min(int(sec * SR), n - s0 - X - 200)
    if L0 < int(.35 * SR): return None
    # the loop ends where the sound looks most like the moment before its start
    W = min(X, int(.12 * SR)); seg = mono[s0 - W:s0]; lo = s0 + int(L0 * .72); hi = s0 + L0; part = mono[lo - W:hi]
    c = correlate(part, seg, 'valid', 'fft') / (np.sqrt(np.sum(seg ** 2)) * np.sqrt(fftconvolve(part ** 2, np.ones(W), 'valid')) + 1e-12); q = int(np.argmax(c)); c0, end = float(c[q]), lo + q
    X = min(X, s0 - 10); k = np.linspace(0, 1, X); r = max(0, c0); A, B = np.cos(k * np.pi / 2), np.sin(k * np.pi / 2)
    norm = np.sqrt(A * A + B * B + 2 * r * A * B); y = x[:, :end].copy(); y[:, end - X:] = (y[:, end - X:] * A + x[:, s0 - X:s0] * B) / norm
    tail = int(.06 * SR); return np.concatenate([y, x[:, s0:s0 + tail]], axis=1), s0 / SR, end / SR, c0

# Loudness each note should have, by pitch: what the mix was balanced for.
LEVEL = lambda m: float(np.interp(m, [36, 60, 72, 84, 96], [-16, -15, -14.3, -13.4, -12]))
DRUM = dict(K=-14.5, S=-15.6, H=-21.5, P=-24, R=-23, O=-21, C=-14.4, T=-15.2, U=-15.6, V=-16)

SETS = {}
def tuned(id, ch, q, groups, credit): SETS[id] = dict(ch=ch, q=q, groups=groups, credit=credit)
def pick(folder, pat, off, want): # the files nearest to the notes we want
    fs = [(named(f, off), f) for f in sorted(glob.glob(glob.escape(LIB + folder if not folder.startswith('/') else folder) + '/' + pat))]
    if not fs: raise SystemExit('no files: ' + folder + '/' + pat)
    out = []
    for w in want:
        f = min(fs, key=lambda t: (abs(t[0] - w), t[1]))
        if f not in out: out.append(f)
    return out
R = range
# art: 'l' long, 's' short (used for quick notes); v: 0 soft … 1 loud (upper end of the layer); n: take number
def G(files, art='l', v=1, n=0, sec=2.5, out=.6, loop=None, pre=.05, X=.35): return dict(files=files, art=art, v=v, n=n, sec=sec, out=out, loop=loop, pre=pre, X=X)

P = LIB + 'SalamanderGrandPiano/Samples'
secs = lambda m: float(np.interp(m, [30, 48, 60, 72, 84, 96, 108], [3, 2.8, 2.5, 2, 1.5, 1, .7]))
tuned('piano', 2, 6, [G(pick(P, '*v9.flac', 0, [30, 38, 45, 51, 57, 63, 69, 75, 81, 90, 99]), v=.76, sec=secs, out=1), G(pick(P, '*v13.flac', 0, [36, 42, 48, 54, 60, 66, 72, 78, 84, 93]), v=1, sec=secs, out=1)], 'Yamaha C5 grand: Salamander Grand Piano by Alexander Holm (CC BY 3.0)')
tuned('harpsi', 1, 5, [G(pick(VC + 'Chordophones/Zithers/Harpsichord, French', 'Sustains/*Normal*rr1*' if os.path.isdir(VC + 'Chordophones/Zithers/Harpsichord, French/Sustains') else '*/*Normal*rr1*', 12, R(33, 99, 6)), sec=1.8, out=.8)], 'VCSL')
tuned('guitar', 1, 5, [], 'Meta Open Sound')
tuned('harp', 1, 5, [G(pick(VC + 'Chordophones/Composite Chordophones/Concert Harp', '*_mf*', 0, [36, 41, 47, 52, 57, 62, 66, 70, 74, 78, 82, 86, 91, 97]), sec=lambda m: float(np.interp(m, [36, 60, 84, 100], [2.5, 2.2, 1.6, .9])), out=1)], 'VCSL')
tuned('dbass', 1, 5, [G(pick(LIB + 'karoryfer.sneakybass/Samples/pluck', f'*rr{k + 1}.wav', -12, R(28, 57, 4)), n=k, sec=1.5, out=.6) for k in R(2)], 'Karoryfer Samples, Sneakybass')
SV = VS + 'Strings/Solo Violin/'
tuned('violin', 1, 5, [G(pick(SV + 'Arco Vib', '*_f.wav', 0, [55, 60, 64, 67, 69, 72, 76, 79, 81, 84, 88, 93]), loop=1.35, X=.07, sec=2.8), *[G(pick(SV + 'spic', f'*_v2_rr{k + 1}.wav', 12, [57, 64, 69, 76, 81, 88]), art='s', n=k, sec=.5, out=.2) for k in R(1)]], 'VS Chamber Orchestra CE')
S1 = [(m, f) for m, f in pick(VS + 'Strings/Cello Section/susvib', 'susvib_*_v3_*.wav', 12, [36, 41, 46, 50, 55])]
S2 = pick(VS + 'Strings/Viola Section/susvib', '*_v2_*.wav', 12, [60, 64]); S3 = pick(VS + 'Strings/Violin Section/susVib', '*_v2.wav', 12, [67, 72, 77, 81, 86])
tuned('strings', 2, 6, [G(S1 + S2 + S3, loop=1.35, sec=2.8, pre=.07), *[G(pick(VS + 'Strings/Cello Section/spic', f'spic_*_v2_RR{k + 1}.wav', 12, [36, 43, 50, 57]) + pick(VS + 'Strings/Violin Section/Spic', f'*_v2_rr{k + 1}.wav', 12, [62, 69, 76, 83]), art='s', n=k, sec=.55, out=.25) for k in R(1)]], 'VS Chamber Orchestra CE')
tuned('flute', 1, 5, [G(pick(VS + 'Woodwinds/Flute/susvib', '*_1.wav', 12, [60, 64, 69, 72, 76, 81, 84, 88, 93, 96]), loop=1.3, X=.07, sec=2.7), *[G(pick(VS + 'Woodwinds/Flute/stac', f'*_v2_rr{k + 1}.wav', 12, [64, 72, 79, 86, 93]), art='s', n=k, sec=.45, out=.15) for k in R(1)]], 'VS Chamber Orchestra CE')
tuned('clarinet', 1, 5, [G(pick(VS + 'Woodwinds/Clarinet/susLong', '*_v2_*.wav', 12, [50, 53, 58, 62, 65, 70, 74, 77, 82, 86]) + [(89, VS + 'Woodwinds/Clarinet/susLong/DCClar_susLong_F#5_v2_rr1_sum.wav')], loop=1.3, X=.07, sec=2.7), *[G(pick(VS + 'Woodwinds/Clarinet/stac', f'*_v2_rr{k + 1}_*.wav', 12, [53, 62, 70, 77, 86]), art='s', n=k, sec=.45, out=.15) for k in R(1)]], 'VS Chamber Orchestra CE')
TP = VS + 'Brass/Trumpet/'
tuned('trumpet', 1, 5, [G(pick(TP + 'susvib', '*_v2_*.wav', 12, [53, 58, 63, 67, 70, 74, 77, 81, 84]), loop=1.35, X=.07, sec=2.8), *[G(pick(TP + 'stac', f'*_v2_rr{k + 1}.wav', 12, [53, 60, 67, 74, 81]), art='s', n=k, sec=.45, out=.15) for k in R(2)]], 'VS Chamber Orchestra CE')
CH = LIB + 'choir/samples/'
tuned('choir', 2, 6, [G(pick(CH + 'B', 'B_ah_mf_*', 0, [46, 50, 54, 58]) + pick(CH + 'T', 'T_ah_mf_*', 0, [62]) + pick(CH + 'A', 'A_ah_mf_*', 0, [66, 70]) + pick(CH + 'S', 'S_ah_mf_*', 0, [74, 78]), loop=1.35, sec=2.8, pre=.07)], 'epic-choir by thepok, sung by the 20 singers of VocalSet (CC BY 4.0)')
tuned('organ', 1, 5, [G(pick(VC + 'Aerophones/Edge-blown Aerophones/Pipe Organ/Loud', '*.wav', 12, [36, 42, 48, 54, 60, 66, 72, 78, 84, 90, 96]), loop=1, sec=2)], 'VCSL')
tuned('marimba', 1, 5, [G(pick(ST + 'Marimba', '*_soft_*', 12, [41, 55, 65, 79, 96]), v=.62, sec=lambda m: float(np.interp(m, [40, 60, 84, 96], [1.6, 1.1, .7, .5])), out=.4), G(pick(ST + 'Marimba', '*_loud_*', 12, [41, 48, 55, 59, 65, 72, 79, 83, 89, 96]), sec=lambda m: float(np.interp(m, [40, 60, 84, 96], [1.6, 1.1, .7, .5])), out=.4)], 'VCSL')
tuned('bells', 1, 5, [], 'VCSL'); tuned('accordion', 1, 5, [], 'Hohner accordion, FreePats')

def role(id, r, files, sec, out=.3, v=1, n=0, tune=None, rate=1): SETS[id]['groups'].append(dict(role=r, files=files, sec=sec, out=out, v=v, n=n, tune=tune, rate=rate))

def zones(id):
    S = SETS[id]
    for g in S['groups']:
        for f in g['files']: yield g, f
def process(id):
    S = SETS[id]; ch = S['ch']; strip = [np.zeros((ch, int(.05 * SR)))]; strip[0][:, 998:1003] = [.2, .6, .85, .6, .2]; at = strip[0].shape[1]; Z = []; log = []
    for g, item in zones(id):
        if 'role' in g: # a drum
            files = item if isinstance(item, list) else [item]; x = None
            for f, gain in ((t if isinstance(t, tuple) else (t, 1)) for t in files):
                y = load(f, ch) * gain
                if x is None: x = y
                else: n = min(x.shape[1], y.shape[1]); x = x[:, :n] + y[:, :n]
            if g['rate'] != 1: x = warp(x, g['rate'])
            x, lead = onset(x, .02); x = fade(x, g['sec'], g['out']); x *= 10 ** ((DRUM[g['role']] - loud(x, .06 if g['role'] not in 'CR' else .25) + (3 if id == 'orchestra' and g['role'] in 'KTUV' else 0)) / 20); root = g['tune'] or 0; rec = dict(r=g['role'], v=g['v'], n=g['n'], m=root)
        else:
            m, f = item[:2]; x = load(f, ch)
            if 'flat' in S: x, m = flatten(x, *S['flat'])
            x = sosfiltfilt(butter(2, max(28, hz(m) * .4), 'hp', fs=SR, output='sos'), x) # rumble below the note belongs to the room
            y, lead = onset(x, g['pre'])
            sec = g['sec'](m) if callable(g['sec']) else g['sec']; dur = y.shape[1] / SR
            a, b = (min(.35, dur * .3), min(1.8, dur * .8)) if g['loop'] else (.04, min(.35 if g['art'] == 's' else .7, dur * .8))
            octv, _ = octave_check(y, m, a, b); c = item[2] if len(item) > 2 else cents_off(y, m, a, b); lp = None
            if g['loop'] and dur > 1.1:
                lp = loop(y, min(max(.55, lead + .35), dur * .4), min(g['loop'], sec - .5), g['X'])
            if lp:
                y = lp[0]
                if len(item) < 3: c = cents_off(y, m, .15, lp[2]) if id == 'organ' else centre(y, m, .15, lp[2]) # tune what will actually be heard: the attack and the loop
            else: y = fade(y, sec, g['out'])
            y *= 10 ** ((LEVEL(m) - loud(y)) / 20); x = y; root = m + c / 100; rec = dict(m=round(root, 2), a=g['art'], v=g['v'], n=g['n'], **({'l': [round(lp[1], 5), round(lp[2], 5)]} if lp else {}))
            log.append(f"{m}{'!' + str(octv) if octv else ''}{c:+.0f}¢ {dur:.1f}s" + (f" loop {lp[2] - lp[1]:.2f}s r{lp[3]:.2f}" if lp else ' NOLOOP' if g['loop'] else '') + f" lead{lead * 1000:.0f}")
        top = np.abs(x).max(); k = .89 / top; rec.update(t=round(at / SR, 5), d=round(x.shape[1] / SR, 5), g=round(min(1 / k, 1.6), 4), w=round(lead, 4)); Z.append(rec)
        gap = np.zeros((ch, int(.05 * SR))); strip += [x * k, gap]; at += x.shape[1] + gap.shape[1]
    y = np.concatenate(strip, axis=1); raw = y.T.astype(np.float32).tobytes(); p = OUT + id + '.mp3'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ac', str(ch), '-ar', str(SR), '-i', '-', '-ar', '32000', '-c:a', 'libmp3lame', '-q:a', str(S['q']), '-compression_level', '0', '-map_metadata', '-1', p], input=raw, check=True)
    json.dump(dict(ch=ch, z=Z, credit=S['credit']), open(OUT + id + '.json', 'w'), separators=(',', ':'))
    print(f"{id:10} {len(Z):3} notes {at / SR:6.1f}s {os.path.getsize(p) / 1024:6.0f} KB"); [print('    ', l) for l in ([' | '.join(log)] if log else [])]
exec(open(HERE + '/more-sets.py').read())
if __name__ == '__main__':
    for id in (sys.argv[1:] or SETS): process(id)
