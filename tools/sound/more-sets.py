# more-sets.py: the instruments and drum kits whose recordings need special handling. Executed by build-rec.py.
# A file may be written as path@from-to (seconds) to use one part of it. An item is (midi, file[, cents]); cents skips the tuning measurement.
FS = LIB + 'hq/' # Freesound recordings, each checked to be CC0 on its own page
def partial(f, m, ratio=1, wait=.02): # tune by one partial: bells have no harmonic series to measure
    x = load(f, 1)[0]; a = int(np.abs(x).argmax()) + int(wait * SR); s = x[a:a + int(1.2 * SR)]; n = 1 << 18; S = np.abs(np.fft.rfft(s * np.hanning(len(s)), n)); f0 = hz(m) * ratio; lo = int(f0 * .955 * n / SR)
    return 1200 * np.log2((lo + S[lo:int(f0 * 1.047 * n / SR)].argmax()) * SR / n / f0)
def by_partial(items, ratio): return [(m, f, partial(f, m, ratio)) for m, f in items]

g = LIB + 'guitar/wav'
SETS['guitar']['groups'] += [
    G(pick(g, '*_Vel01Finger_*', 0, [40, 47, 53, 59, 64, 70, 76]), v=.62, sec=lambda m: float(np.interp(m, [40, 60, 84], [2.2, 2, 1.3])), out=.8),
    G(pick(g, '*_Vel02Pick_*', 0, [40, 44, 48, 52, 56, 60, 64, 68, 72, 76, 81]), v=1, sec=lambda m: float(np.interp(m, [40, 60, 84], [2.2, 2, 1.3])), out=.8)]
SETS['guitar']['credit'] = 'Meta Open Sound nylon guitar'
SETS['bells']['groups'] += [
    G(by_partial(pick(ST + 'Tubular Bells 2', '*_v4_*', 0, [60, 64, 67, 71, 74, 77]), 2), sec=2.6, out=1.4),
    G(by_partial(pick(ST + 'Glockenspiel', '*_medium_*', 12, [84, 91, 96, 103]), 1), sec=lambda m: float(np.interp(m, [79, 108], [2.4, 1.4])), out=1)]
AC = LIB + 'button-accordion-HN/' # two reeds a little apart sound each note, so its maker's tuning is a better guide than a measurement
SETS['accordion']['groups'] += [G([(int(k), AC + f, -int(t)) for f, k, t in reversed(list({k: (f, k, t) for f, k, t in reversed(re.findall(r'sample=(.*?\.flac) pitch_keycenter=(\d+) .*?tune=(-?\d+)', open(AC + 'PRESET Button Accordion HN tuned.sfz').read())) if int(k) not in (55, 59, 64, 66, 71)}.values()))], loop=1, X=.1, sec=2.2)] # the first sample of each key: the rest are key-release clicks

tuned('musicbox', 1, 5, [G([(76, FS + '832339.mp3@1.6-3.35'), (81, FS + '832332.mp3@.02-2.05'), (83, FS + '832334.mp3@.02-1.5'), (84, FS + '832336.mp3@.02-1.9'), (86, FS + '832338.mp3@.02-1.55'), (88, FS + '832392.mp3@2.98-4.4'), (89, FS + '832341.mp3'), (92, FS + '832342.mp3@.02-1.05'), (93, FS + '832333.mp3@1.55-2.5'), (95, FS + '832335.mp3@1.7-2.65'), (96, FS + '832337.mp3@.9-1.9')], sec=lambda m: float(np.interp(m, [76, 96], [1.7, .95])), out=.35)], 'hand-cranked music box: moodyfingers')
tuned('whistle', 1, 5, [G([(94, FS + '832320.mp3@1-6.3')], loop=2.6, sec=3.6, pre=.01, X=.05)], 'whistling: HOrvi64')
CATS = [(74.5, '110011@.12-1.4'), (75.1, '333916@0-1.4'), (75.9, '214759@1.42-2.35'), (76.1, '214759@5.5-6.5'), (74.4, '214759@10.65-11.6'), (67.7, '741166@.05-1.85'), (67.9, '741166@3.25-5'), (68.4, '741166@6.4-8.25'), (72.5, '757185@3.2-3.92'), (81.8, '479272')]
SHORT = [(77.9, '436541'), (75.7, '214759@8.4-8.8'), (71, '757185@0-.75'), (70.3, '757185@1.75-2.45')]
cats = lambda L: [(m, FS + f.replace('@', '.mp3@') if '@' in f else FS + f + '.mp3', 0) for m, f in L]
tuned('cats', 1, 5, [G(cats(CATS), sec=1.8, out=.1, pre=.12), G(cats(SHORT), art='s', sec=.75, out=.08, pre=.08)], 'cats: tuberatanka, lextrack, peridactyloptrix, Kinoton, steffcaffrey, Mafon2, HenKonen')
SETS['whistle']['flat'] = (0, 2400); SETS['cats']['flat'] = (.3, 1400) # keep a third of each miaow's own swoop, so the tune stays in tune

def kit(id, ch, q, credit): SETS[id] = dict(ch=ch, q=q, groups=[], credit=credit)
kit('band', 2, 6, 'Virtuosity Drums by Versilian Studios and Karoryfer Samples')
def vd(m2, d, name, a=1, b=.8): return [(f'{VD}mid/{d}/mid_{d}_{name}.flac', a), (f'{VD}{m2}/{d}/{m2}_{d}_{name}.flac', b)]
for n in R(2):
    role('band', 'K', [vd('kickmic', 'kick', f'snoff_vl{l}_rr{n + 1}', 1, 1.1) for l in (3,)], .6, .25, .7, n); role('band', 'K', [vd('kickmic', 'kick', f'snoff_vl4_rr{n + 1}', 1, 1.1)], .6, .25, 1, n)
    for l, v in ((9, .38), (20, .72), (31, 1)): role('band', 'S', [vd('snaremic', 'snare', f'center_vl{l + n}')], .55, .25, v, n)
    role('band', 'H', [vd('oh', 'hh', f'closed_vl2_rr{n + 1}')], .3, .12, .6, n); role('band', 'H', [vd('oh', 'hh', f'closed_vl4_rr{n + 1}')], .3, .12, 1, n)
    role('band', 'R', [vd('oh', 'ride', f'ride_vl{3 - n}_rr1')], 1.8, 1.2, 1 - .3 * n, 0)
    role('band', 'C', [vd('oh', 'crash', f'crash_vl{2 + n}_rr1')], 2.2, 1.5, 1, n)
    role('band', 'T', [vd('snaremic', 'ltom', f'center_vl{12 + n}')], .9, .4, 1, n); role('band', 'V', [vd('snaremic', 'htom', f'center_vl{12 + n}')], .8, .35, 1, n)
    role('band', 'U', [vd('snaremic', 'htom', f'center_vl{10 + n}')], .85, .4, 1, n, rate=.86)
kit('machine', 1, 5, 'Roland TR-808 recorded by Michael Fischer')
F8 = LIB + 'sounds-tr808-fischer/'
for r, f, sec, out in (('K', 'bd8/BD5050', .8, .35), ('H', 'ch8/CH', .12, .05), ('R', 'oh8/OH25', .45, .2), ('C', 'cy8/CY5050', 1.8, .9), ('T', 'lt8/LT50', .6, .25), ('U', 'mt8/MT50', .5, .2), ('V', 'ht8/HT50', .45, .2)): role('machine', r, [F8 + f + '.WAV'], sec, out)
role('machine', 'S', [[(F8 + 'sd8/SD5050.WAV', 1), (F8 + 'cp8/CP.WAV', .55)]], .4, .2)
kit('orchestra', 1, 5, 'VCSL')
TI = ME + 'Timpani 1/Hit/Timpani'
for k, m in ((1, 41.5), (2, 46.8), (3, 49.5), (4, 52.4), (5, 54.5)):
    for r in 'KT': role('orchestra', r, [f'{TI}{k}_Hit_v{4 if r == "K" else 3}_rr{1 if r == "K" or k > 1 else 3}_Sum.wav'], 1.7, 1.1, tune=m) if r == 'T' or k in (2, 3) else None
for n in R(2):
    role('orchestra', 'S', [f'{ME}Snare Drum, Rope Tension/Low/RopeSnare_low_tsn_Main_vl{2}_rr{n + 1}.wav'], .5, .25, .6, n); role('orchestra', 'S', [f'{ME}Snare Drum, Rope Tension/Low/RopeSnare_low_tsn_Main_vl3_rr{n + 1}.wav'], .5, .25, 1, n)
    role('orchestra', 'H', [f'{ST}Triangles/Triangle3_Hit_v2_rr{n + 1}_Mid.wav'], 1.6, 1, 1, n)
role('orchestra', 'R', [ST + 'Suspended Cymbal 1/susCymb1_hit_mp1.wav'], 2.2, 1.4)
role('orchestra', 'C', [[(ST + 'Clash Cymbals 1/cymbal_crash1_ff2.wav', 1), (ME + 'Bass Drum 1/BDrumNew_hit_v7_rr1_Sum.wav', .8)]], 2.6, 1.8)
kit('hands', 1, 5, 'VCSL')
for n in R(2):
    role('hands', 'K', [f'{ST}Cajon/Cajon_hit1_f_rr{n + 1}.wav'], .5, .25, 1, n)
    role('hands', 'H', [f'{ST}Shaker, Small/Mid_ShakerHighFaster_{"Down" if n == 0 else "Up"}_rr1.wav'], .25, .1, 1, n)
    role('hands', 'T', [f'{ME}Conga/Tumba_HitN_v3_rr{n + 1}_Sum.wav'], .7, .35, 1, n); role('hands', 'U', [f'{ME}Conga/Conga_HitN_v3_rr{n + 1}_Sum.wav'], .6, .3, 1, n); role('hands', 'V', [f'{ME}Conga/Quinto_HitN_v3_rr{n + 1}_Sum.wav'], .55, .3, 1, n)
for n in R(3): role('hands', 'S', [f'{ST}Claps/Clap_rr{n + 1}.wav'], .45, .25, 1, n)
role('hands', 'R', [ST + 'Tambourine 1/Tamb1_Hit_v2_rr1_Mid.wav'], .6, .3); role('hands', 'C', [[(ST + 'Tambourine 2/Tamb2_Hit_v2_rr2_Mid.wav', 1), (ST + 'Claps/Clap_rr5.wav', .8)]], 1, .5)
kit('kitchen', 1, 5, 'pots, pans, lids and a wine glass: ryancacophony, tbone1999, soundjoao, komit.wav, quatricise, deleted_user_2104797, fleurescence')
f = lambda s: FS + s.replace('@', '.mp3@') if '@' in s else FS + s + '.mp3'
role('kitchen', 'K', [[(f('401706'), 1), (f('679051'), .35)]], .6, .35, rate=.8)
for n, a in enumerate(('201998@.35-2', '201993@.4-2')): role('kitchen', 'S', [f(a)], .5, .3, 1, n)
for n, a in enumerate(('148993@.38-1', '202015@.12-.5')): role('kitchen', 'H', [f(a)], .2, .1, 1, n, rate=1 if n == 0 else 2)
role('kitchen', 'R', [f('573157')], 1.1, .7); role('kitchen', 'C', [f('791252@.36-2.7')], 1.8, 1)
for r, a in (('T', '329963'), ('U', '329962'), ('V', '329961')): role('kitchen', r, [f(a)], .5, .3)
