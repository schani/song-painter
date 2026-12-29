// ---- how it is played ----
// The score says when a note is due; the players decide when it comes. breathe() bends the pulse that all parts share,
// and touch() moves single notes a few hundredths of a second off it. The shape is that of 22 pianists playing Mozart and
// Schubert (the Vienna 4x22 recordings), at about half their strength: they hold the beat nearly flat, slow only into
// the end of a four-bar line, and are back in tempo with the next note.
const LEADS = ['tune', 'fancy', 'free']
// How much of that freedom is left when somebody keeps the beat.
const HOLD = { machine: 0, sid: 0, band: 0.08, kitchen: 0.1, hands: 0.1, orchestra: 0.25 }
const SLICES = 8 // per beat
const SLOWING = [0.14, 0.2, 0.14, 0.24] // at the very end of each line
// A smooth random line between -1 and 1. Players drift, they do not jitter.
const wave = (seed, x) => { const i = Math.floor(x), f = x - i, s = f * f * (3 - 2 * f); return 2 * (hash(seed, i) * (1 - s) + hash(seed, i + 1) * s) - 1 }

// One player who keeps the beat keeps it for the whole song. Slow music is freer than fast music, and jazz swings on a steady beat.
function freedom(G, strokes, bpm) {
	if (strokes.length && strokes.every((s) => (KIT[s.i] || INST[s.i]).exact)) return 0
	const own = clamp(1.35 - (bpm * (G.waltz ? 0.6 : 1)) / 250, 0.6, 1) * (G.swing ? 0.3 : 1) // a waltz is felt in whole bars, so it is slower than it looks
	return Math.min(own, ...strokes.filter((s) => s.b === 'drums').map((s) => HOLD[s.i]))
}
// A pulse: how many steady beats have gone by at each slice of the song. pass counts the rounds, because nobody plays a song the same way twice.
function breathe(G, strokes, bpm, pass = 0) {
	const n = G.T * SLICES, free = freedom(G, strokes, bpm), slow = new Float64Array(n); let sum = 0
	for (let i = 0; i < n; i++) {
		const t = (i + 0.5) / SLICES, k = G.phrases.findIndex((p) => t < p.over), p = G.phrases[k]
		let s = 0.012 * wave(pass * 8 + 1, t / G.bpc) + 0.012 * wave(pass * 8 + 2, t)
		if (p) s += SLOWING[k] * Math.max(0, 1 - (p.over - t) / (1.5 * G.bpc)) ** 2 - 0.02 * Math.sin((Math.PI * (t - p.from)) / (p.over - p.from))
		sum += slow[i] = (1 + free * s) * Math.exp(free ? (G.score.rush || 0) * (0.5 - t / G.T) : 0)
	}
	const pulse = new Float64Array(n + 1); for (let i = 0; i < n; i++) pulse[i + 1] = pulse[i] + (slow[i] * G.T) / sum // what is lost at the end of a line is made up inside it
	return pulse
}
// From beats to pulse and back.
const pulseAt = (pulse, t) => { const x = t * SLICES, i = clamp(Math.floor(x), 0, pulse.length - 2); return x > pulse.length - 1 ? pulse[pulse.length - 1] + t - (pulse.length - 1) / SLICES : pulse[i] + (pulse[i + 1] - pulse[i]) * (x - i) }
function beatAt(pulse, p) {
	let lo = 0, hi = pulse.length - 1; if (p >= pulse[hi]) return hi / SLICES + p - pulse[hi]
	while (hi - lo > 1) { const m = (lo + hi) >> 1; if (pulse[m] <= p) lo = m; else hi = m }
	return (lo + (p - pulse[lo]) / (pulse[hi] - pulse[lo])) / SLICES
}

// Seconds between the notes of a chord, from the bottom up: a hand never lands all at once, and a hand on strings less so.
const ROLL = { harp: 0.014, guitar: 0.012, harpsi: 0.008 }
// How late one note comes, in seconds, and how much louder or softer than written.
function touch(G, st, n, bpm, pass = 0) {
	if ((KIT[st.i] || INST[st.i]).exact) return { late: 0, firm: 1 }
	const seed = st.seed + pass * 101, own = hash(seed, n.t, n.m) - 0.5, firm = 1 + 0.1 * own + 0.07 * wave(seed + 7, n.t)
	let late = 0.008 * own + 0.005 * wave(seed, n.t / 1.5)
	if (st.b === 'drums') return { late: late / 2, firm }
	if (LEADS.includes(st.b)) late += (n.under ? 0.01 : 0) + (G.swing ? 0.02 * Math.max(0, 1 - 2 * mod(n.t, 1)) : -0.01) // a jazz soloist leans back on the beat and meets the drummer off it
	else if (st.b === 'chords' || st.b === 'bass') {
		late += 0.006 + n.up * (ROLL[st.i] || 0.004)
		if (G.score.lilt && G.waltz && Math.floor(mod(n.t, 3)) === 1) late -= (G.score.lilt * 60) / bpm // Vienna's early second beat: the band plays it, the tune sails over it
	}
	return { late, firm }
}
