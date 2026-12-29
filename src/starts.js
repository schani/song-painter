// Ready-made drawings. Each row: brush, player, style, size, then u,p pairs
// (u = half bars from the start, p = pitch), drawn with a slightly unsteady hand.
const STARTS = [
	{
		name: 'First sketch', mood: 'sunny', beat: 'straight', bpm: 126, art: [
			['tune', 'piano', 0, 1, 0, 65, 16, 67], ['ripple', 'harp', 0, 2, 8, 74, 12, 80, 16, 76],
			['tune', 'flute', 0, 1, 16, 78, 23.4, 79], ['chords', 'strings', 0, 2, 16, 57, 23.4, 60],
			['tune', 'trumpet', 0, 2, 23.6, 75, 32, 76], ['bass', 'dbass', 0, 1, 24, 42, 32, 42], ['drums', 'orchestra', 0, 4, 24, 56, 32, 57]
		]
	},
	{
		name: 'Orchestra', mood: 'sunny', beat: 'straight', bpm: 138, art: [
			['tune', 'strings', 2, 1, 0, 42, 8, 43], ['tune', 'strings', 2, 1, 8, 54, 16, 55], ['partner', 'clarinet', 1, 1, 8, 66, 16, 70], ['bass', 'dbass', 0, 1, 8, 41, 16, 42],
			['tune', 'violin', 2, 2, 16, 77, 23.4, 79], ['chords', 'choir', 0, 2, 16, 62, 23.4, 64], ['bass', 'dbass', 1, 1, 16, 43, 24, 41], ['partner', 'flute', 2, 1, 16, 88, 24, 86],
			['tune', 'trumpet', 0, 3, 23.6, 67, 32, 67], ['chords', 'choir', 0, 3, 24, 60, 32, 62], ['runs', 'violin', 3, 2, 24, 82, 32, 86], ['bass', 'strings', 0, 2, 24, 40, 32, 42], ['drums', 'orchestra', 0, 4, 22, 56, 32, 57]
		]
	},
	{
		name: 'Music box', mood: 'dreamy', beat: 'waltz', bpm: 112, art: [
			['tune', 'musicbox', 0, 1, 0, 78, 32, 79], ['ripple', 'harp', 3, 2, 0, 62, 16, 66, 32, 60], ['fancy', 'bells', 1, 1, 16, 90, 24, 89], ['chords', 'choir', 0, 2, 8, 58, 32, 62], ['bass', 'harp', 0, 1, 8, 44, 32, 43], ['ripple', 'musicbox', 5, 2, 24, 91, 32, 92]
		]
	},
	{
		name: 'Jazz club', mood: 'jazzy', beat: 'swing', bpm: 144, art: [
			['fancy', 'piano', 4, 2, 0, 67, 16, 68], ['bass', 'dbass', 1, 1, 0, 42, 32, 44], ['drums', 'band', 3, 4, 0, 57, 32, 57],
			['free', 'clarinet', 4, 1, 16, 70, 18, 80, 20, 72, 22, 84, 24, 74], ['chords', 'piano', 4, 2, 8, 62, 24, 64], ['tune', 'trumpet', 1, 2, 24, 66, 32, 67], ['fancy', 'piano', 4, 1, 24, 79, 32, 80], ['partner', 'clarinet', 3, 1, 24, 74, 32, 76]
		]
	},
	{
		name: 'Campfire', mood: 'sunny', beat: 'straight', bpm: 118, art: [
			['tune', 'whistle', 0, 0, 0, 78, 16, 79], ['chords', 'guitar', 3, 3, 0, 58, 32, 60], ['partner', 'choir', 0, 1, 16, 70, 32, 72], ['tune', 'accordion', 0, 2, 16, 66, 32, 67], ['drums', 'hands', 4, 4, 8, 57, 32, 57], ['bass', 'dbass', 2, 1, 16, 43, 32, 43]
		]
	},
	{
		name: 'Arcade', mood: 'sunny', beat: 'straight', bpm: 168, art: [
			['tune', 'chip', 0, 1, 0, 78, 16, 79], ['bass', 'chip', 3, 1, 0, 44, 32, 45], ['chords', 'chip', 0, 2, 4, 62, 24, 64], ['ripple', 'chip', 1, 2, 24, 68, 32, 66], ['drums', 'sid', 1, 4, 4, 57, 32, 57], ['fancy', 'chip', 2, 1, 16, 78, 24, 79], ['shadow', 'chip', 1, 1, 24, 90, 32, 91], ['tune', 'chip', 0, 2, 24, 78, 32, 79]
		]
	},
	{
		name: 'Nightclub', mood: 'sad', beat: 'straight', bpm: 124, art: [
			['drums', 'machine', 2, 4, 0, 57, 15, 57], ['bass', 'synth', 3, 1, 0, 42, 32, 42], ['chords', 'synth', 2, 2, 4, 62, 32, 64], ['tune', 'synth', 1, 1, 8, 78, 16, 78], ['ripple', 'synth', 0, 2, 16, 70, 20, 80, 24, 88], ['chords', 'strings', 0, 2, 16, 56, 24, 58], ['drums', 'machine', 2, 4, 20, 57, 32, 57], ['tune', 'synth', 3, 3, 24, 78, 32, 79]
		]
	},
	{
		name: 'Sad film', mood: 'sad', beat: 'straight', bpm: 72, art: [
			['tune', 'piano', 2, 1, 0, 66, 16, 67], ['ripple', 'piano', 3, 2, 0, 54, 32, 56], ['partner', 'violin', 1, 1, 8, 76, 16, 80, 24, 74], ['chords', 'strings', 0, 3, 16, 58, 32, 60], ['tune', 'violin', 2, 1, 16, 78, 32, 79], ['bass', 'dbass', 0, 1, 16, 42, 32, 42], ['shadow', 'choir', 0, 1, 24, 66, 32, 67]
		]
	},
	{
		name: 'Desert', mood: 'desert', beat: 'straight', bpm: 104, art: [
			['bass', 'strings', 4, 2, 0, 44, 32, 44], ['fancy', 'clarinet', 1, 1, 4, 66, 16, 67], ['drums', 'hands', 4, 4, 8, 57, 32, 57], ['free', 'flute', 3, 1, 16, 74, 18, 86, 20, 78, 22, 88, 24, 76], ['ripple', 'guitar', 3, 2, 8, 62, 32, 64], ['tune', 'violin', 2, 2, 24, 66, 32, 67], ['fancy', 'clarinet', 0, 1, 24, 78, 32, 79]
		]
	},
	{
		name: 'Baroque', mood: 'sunny', beat: 'straight', bpm: 108, art: [
			['fancy', 'harpsi', 0, 1, 0, 66, 8, 67], ['fancy', 'harpsi', 2, 1, 8, 66, 24, 67], ['bass', 'harpsi', 1, 1, 0, 46, 32, 45], ['chords', 'strings', 0, 1, 8, 58, 32, 60], ['shadow', 'violin', 0, 1, 16, 78, 32, 79], ['tune', 'trumpet', 0, 1, 24, 78, 32, 78], ['ripple', 'harpsi', 0, 2, 24, 64, 32, 66]
		]
	},
	{
		name: 'Cat choir', mood: 'sunny', beat: 'waltz', bpm: 156, art: [
			['tune', 'cats', 0, 2, 0, 66, 32, 67], ['bass', 'accordion', 2, 1, 0, 45, 32, 45], ['drums', 'kitchen', 1, 4, 8, 57, 32, 57], ['partner', 'cats', 2, 1, 8, 82, 32, 84], ['fancy', 'whistle', 3, 1, 16, 90, 32, 90]
		]
	},
	{ name: 'Empty page', art: [] }
]
function drawStart(def, seed0) {
	return def.art.map(([b, i, s, z, ...xy], k) => {
		const pts = [], seed = seed0 + k * 17, sway = b === 'drums' ? 0.8 : [2.4, 2.2, 1.6, 1.2, 1][z]
		for (let j = 0; j + 3 < xy.length; j += 2) {
			const [u0, p0, u1, p1] = xy.slice(j, j + 4)
			for (let u = u0; u < u1; u += 0.25) { const f = (u - u0) / (u1 - u0), e = f * f * (3 - 2 * f); pts.push([u, p0 + (p1 - p0) * e + sway * (Math.sin(u * 0.62 + seed) + 0.35 * Math.sin(u * 1.7 + seed * 2))]) }
		}
		pts.push(xy.slice(-2))
		// Keep the ends inside the bars the drawing means to cover.
		pts[0][0] += 0.15; pts[pts.length - 1][0] -= 0.15
		return { b, i, s, z, seed, pts }
	})
}

// ---- Shuffle: a whole new version every time ----
// The lowest and highest note each player takes before its recordings sound stretched.
const REACH = {
	piano: [28, 100], musicbox: [69, 100], harpsi: [32, 88], guitar: [38, 84], harp: [33, 98], dbass: [26, 59], violin: [53, 97], strings: [34, 89], flute: [57, 99], clarinet: [48, 92],
	trumpet: [51, 87], choir: [43, 82], organ: [34, 99], accordion: [44, 82], marimba: [38, 99], bells: [57, 106], synth: [26, 100], chip: [26, 100], whistle: [72, 99], cats: [57, 87]
}
const EVERYONE = Object.keys(REACH), WIDTHS = { tune: [1, 2, 2, 3], fancy: [1, 1, 2], free: [1, 1, 2], chords: [1, 2, 2, 3], ripple: [1, 2, 2, 3], bass: [1, 1, 1, 2], drums: [4] }
const any = (R, list) => list[Math.floor(R() * list.length)]
// A random style, size and player for a stroke. The player can reach every note, and comes from the first of the bands where someone can.
function dress(st, G, key, R, bands = [EVERYONE], kits = KITS.map((k) => k.id)) {
	const not = st.i
	st.s = Math.floor(R() * BRUSHES.find((b) => b.id === st.b).styles.length); st.z = any(R, WIDTHS[st.b] || [0, 1, 1])
	st.seed = 1 + Math.floor(R() * 9999); st.notes = compile(st, G)
	if (st.b === 'drums') { st.i = any(R, kits.filter((id) => id !== not)); return st }
	const can = (list) => any(R, list.filter((id) => id !== not && st.notes.every((n) => n.m + key >= REACH[id][0] && n.m + key <= REACH[id][1])))
	st.i = 'piano'; for (const band of bands) { const id = can(band); if (id) { st.i = id; break } }
	return st
}
// How many beats two parts grind: notes a semitone apart, in any octave, that the chord does not ask for.
function grind(a, b, G) {
	let sum = 0
	for (const x of a) for (const y of b) {
		if (x.t + x.d - y.t < 0.75) break // notes come in order, so the rest begin later still
		const t = Math.max(x.t, y.t), o = Math.min(x.t + x.d, y.t + y.d) - t; if (o < 0.75) continue
		const iv = mod(x.m - y.m, 12); if (iv !== 1 && iv !== 11) continue
		const { tones } = G.at(t); if (!tones.includes(x.m) || !tones.includes(y.m)) sum += o
	}
	return sum
}
// The Tune brush runs from the first bar to the last, handed from player to player; the backing joins in phrase by phrase (8 half bars each).
// A fancy tune or a free solo only ever comes on top, painted thin and so played softly, so the song can always be recognised.
function compose(seed, now) {
	const R = rand(seed), pick = (...list) => any(R, list), some = (lo, hi) => lo + R() * (hi - lo)
	const mood = any(R, MOODS.filter((m) => m.id !== now.mood)).id, tune = now.tune || 'ode', beat = SONG[tune].of === 3 ? pick('waltz', 'waltz', 'waltz', 'straight') : pick('straight', 'straight', 'swing', 'waltz')
	const bpm = 2 * Math.round(some(beat === 'straight' ? 38 : 48, 86)), key = any(R, [-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5].filter((k) => k !== now.key))
	const G = makeSong({ tune, mood, beat }), arcade = R() < 0.12, band = EVERYONE.map((id) => [R(), id]).sort((a, b) => a[0] - b[0]).slice(0, 5).map((x) => x[1])
	const strokes = [], ms = G.mel.map((n) => n.m), at = (up) => { while (Math.max(...ms) + up > 100) up -= 12; while (Math.min(...ms) + up < 36) up += 12; return G.mid + up } // an octave of this tune that players can reach
	const add = (b, ...xy) => { // of a few tries, keep the one that sits best with what is already there
		let best = null, least = Infinity
		const bands = arcade ? [['chip']] : [band.filter((id) => !strokes.some((s) => s.i === id)), band, EVERYONE], kits = arcade ? ['sid'] : undefined
		for (let k = 0; k < 6 && least > 0.5; k++) {
			const st = dress(drawStart({ art: [[b, '', 0, 1, ...xy]] }, 1 + Math.floor(R() * 999))[0], G, key, R, bands, kits), bad = b === 'drums' ? 0 : strokes.reduce((sum, o) => sum + (o.b === 'drums' ? 0 : grind(st.notes, o.notes, G)), 0)
			if (bad < least && st.notes.length) { best = st; least = bad }
		}
		if (best) strokes.push(best)
	}
	const cuts = pick([0, 16, 32], [0, 8, 16, 32], [0, 16, 24, 32], [0, 8, 24, 32], [0, 8, 16, 24, 32]), high = []
	cuts.slice(1).forEach((to, i) => {
		const from = cuts[i], p = at(pick(from ? 0 : -12 /* low only before the backing joins */, 0, 12, 12, 12, 24)); for (let u = from; u < to; u += 8) high.push(p)
		add('tune', from, p, to, p + 1)
	})
	const layer = (from, one) => { const mid = pick(0, 16, 24); if (mid > from) { one(from, mid); one(mid, 32) } else one(from, 32) }
	layer(pick(0, 8, 8, 16), (a, b) => add('bass', a, some(40, 46), b, some(40, 46)))
	layer(pick(0, 0, 8, 8), (a, b) => { if (R() < 0.6) add('chords', a, some(56, 64), b, some(56, 64)); else add('ripple', a, some(58, 72), b, some(58, 76)) })
	if (R() < 0.8) layer(pick(0, 8, 8, 16), (a, b) => add('drums', a, 57, b, 57))
	for (const a of [8, 16, 24]) if (R() < 0.7 && strokes.reduce((n, s) => n + s.notes.length, 0) < 900) {
		const p = any(R, [0, 12, 24].map(at).filter((x) => x !== high[a / 8])), b = pick('partner', 'partner', 'fancy', 'fancy', 'free', 'shadow', 'runs', 'ripple')
		add(b, a, p, ...(b === 'free' ? [a + 2, p + some(5, 11), a + 4, p + some(-4, 4), a + 6, p + some(5, 11)] : []), a + 8, p + some(-3, 3))
		if (b === 'fancy' || b === 'free') { const st = strokes[strokes.length - 1]; st.z = 0; st.notes = compile(st, G) }
	}
	return { tune, mood, beat, bpm, key, strokes }
}
