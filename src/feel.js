// ---- how it is played ----
// The score says when a note is due; the players decide when it comes. breathe() bends the pulse that all parts share,
// and touch() moves single notes a few hundredths of a second off it. The sizes follow measurements of good pianists:
// the last beat before a resting note takes a quarter longer, inside a phrase the pulse wanders by a few percent,
// and the tune comes slightly before its chords.
const LEADS = ['tune', 'fancy', 'free']
// How far a drummer lets the others bend the pulse. Without drums they are free.
const LOOSE = { machine: 0.12, sid: 0.3, band: 0.35, kitchen: 0.45, hands: 0.5, orchestra: 0.65 }
const SLICES = 8 // per beat
const PULL = [0.1, 0.24, 0.1, 0.32, 0.1, 0.24, 0.1, 0.5], REST = [0.04, 0.12, 0.04, 0.18, 0.04, 0.12, 0.04, 0.35], BREATH = [0.04, 0.14, 0.04, 0.24, 0.04, 0.14, 0.04, 0.55] // after 2, 4, 6 … 16 bars
// Slow music bends more than fast music. A waltz is felt in whole bars, so it is slower than it looks.
const ease4 = (G, bpm) => clamp(1.5 - (bpm * (G.waltz ? 0.6 : 1)) / 180, 0.6, 1.15)
// A smooth random line between -1 and 1. Players drift, they do not jitter.
const wave = (seed, x) => { const i = Math.floor(x), f = x - i, s = f * f * (3 - 2 * f); return 2 * (hash(seed, i) * (1 - s) + hash(seed, i + 1) * s) - 1 }

// A pulse: how many steady beats have gone by at each slice of the song. pass counts the rounds, because nobody plays a song the same way twice.
function breathe(G, strokes, bpm, pass = 0) {
	const n = G.T * SLICES, unit = G.bpc / 2, soft = ease4(G, bpm), free = new Float64Array(n).fill(soft), slow = new Float64Array(n), { breaks, score } = G
	for (const s of strokes) if (s.b === 'drums') for (const L of s.lanes) for (let i = L.t0 * SLICES; i < L.t1 * SLICES; i++) free[i] = Math.min(free[i], soft * LOOSE[s.i])
	const mean = free.reduce((a, b) => a + b, 0) / n; let k = 0, sum = 0, count = 0
	for (let i = 0; i < n; i++) {
		const t = (i + 0.5) / SLICES; while (k < 8 && t >= breaks[k].over) k++
		const b = breaks[k], from = k ? breaks[k - 1].over : 0, f = k === 7 ? Math.sqrt(free[i]) : free[i] // even a dance band slows down at the very end
		let s = 0.1 * (k % 2 ? 0.3 : 1) * Math.exp((from - t) / (1.2 * unit)) + 0.03 * wave(pass * 8 + 1, t / G.bpc) + 0.025 * wave(pass * 8 + 2, t)
		if (b) {
			s += t < b.t ? PULL[k] * Math.exp((t - b.t) / (1.2 * unit)) - 0.05 * Math.sin((Math.PI * (t - from)) / (b.t - from)) : REST[k] * Math.min(1, (3 * unit) / (b.over - b.t))
			if (t > b.over - 0.25) s += BREATH[k] * unit * 4
			const near = Math.abs(t - G.phrases[k >> 1].peak) / (0.8 * unit); if (near < 1 && t > 1) s += 0.07 * (1 + Math.cos(Math.PI * near)) // lingers on the highest note
		}
		slow[i] = (1 + f * s) * (score.lilt && G.waltz ? 1 + score.lilt * [-1, 1, 0][Math.floor(mod(t, 3))] : 1) * Math.exp((score.rush || 0) * Math.sqrt(mean) * (0.5 - t / G.T))
		if (!b || t < breaks[7].t) { sum += slow[i]; count++ }
	}
	const pulse = new Float64Array(n + 1); for (let i = 0; i < n; i++) pulse[i + 1] = pulse[i] + (slow[i] * count) / sum / SLICES // the ending aside, the song keeps its tempo
	return pulse
}
// From beats to pulse and back.
const pulseAt = (pulse, t) => { const x = t * SLICES, i = clamp(Math.floor(x), 0, pulse.length - 2); return x > pulse.length - 1 ? pulse[pulse.length - 1] + t - (pulse.length - 1) / SLICES : pulse[i] + (pulse[i + 1] - pulse[i]) * (x - i) }
function beatAt(pulse, p) {
	let lo = 0, hi = pulse.length - 1; if (p >= pulse[hi]) return hi / SLICES + p - pulse[hi]
	while (hi - lo > 1) { const m = (lo + hi) >> 1; if (pulse[m] <= p) lo = m; else hi = m }
	return (lo + (p - pulse[lo]) / (pulse[hi] - pulse[lo])) / SLICES
}

// Seconds between the notes of a held chord, for players who spread it from the bottom up.
const ROLL = { harp: 0.045, guitar: 0.03, harpsi: 0.026, musicbox: 0.026, piano: 0.013, marimba: 0.013 }
// How late one note comes, in seconds, and how much louder or softer than written.
function touch(G, st, n, bpm, pass = 0) {
	if ((KIT[st.i] || INST[st.i]).exact) return { late: 0, firm: 1 }
	const seed = st.seed + pass * 101, solo = LEADS.includes(st.b), soft = ease4(G, bpm), f = mod(n.t, 1), own = hash(seed, n.t, n.m) - 0.5, drift = wave(seed, n.t / 1.5)
	const firm = 1 + 0.1 * own + 0.07 * wave(seed + 7, n.t)
	if (st.b === 'drums') return { late: 0.006 * own + 0.004 * drift + (n.r === 'S' ? 0.007 : 0), firm }
	let late = 0.008 * own + (solo ? 0.018 : 0.009) * soft * drift
	if (solo) late += (n.under ? 0.014 : 0) + (G.swing ? 0.04 * Math.max(0, 1 - 2 * f) : -0.012) // a jazz soloist leans back on the beat and meets the drummer off it
	else if (st.b === 'chords' || st.b === 'bass') late += n.up * (ROLL[st.i] || 0.004) * (n.d >= G.bpc * 0.9 ? 1.2 * soft : 0.3)
	else if ((st.b === 'ripple' || st.b === 'runs') && n.d < 0.45 && !G.swing) late += 0.04 * soft * Math.sin(Math.PI * f) * (60 / bpm) // fast notes rest on the first of each group, then catch up
	return { late, firm }
}
