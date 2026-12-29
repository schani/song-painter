// The hidden song. Everything here is a pure function of (song settings, stroke),
// so the same paint in the same place always uncovers the same notes.
// Time t is in beats. A "cell" is half a bar: 2 beats, or 3 in a waltz.
const CELLS = 32, TONIC = 62, LOW = 33, HIGH = 99
const mod = (a, n) => ((a % n) + n) % n
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x)
function hash(a, b = 0, c = 0) {
	let h = Math.imul(a | 0, 374761393) ^ Math.imul((b * 1000) | 0, 668265263) ^ Math.imul((c * 1000) | 0, 1440662683)
	h = Math.imul(h ^ (h >>> 13), 1274126177)
	h = Math.imul(h ^ (h >>> 15), 2246822519)
	return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}

// Chords, one per quarter note: semitones above the home note, then a kind.
const KINDS = {
	M: [0, 4, 7], m: [0, 3, 7], d: [0, 4, 7, 10], j: [0, 4, 7, 11], n: [0, 3, 7, 10],
	t: [0, 4, 7, 10, 14], h: [0, 3, 6, 10], s: [0, 3, 7, 9], o: [0, 3, 6, 9], x: [0, 4, 7, 9, 14], a: [0, 4, 8]
}
const MOODS = [
	{
		id: 'sunny', name: 'Sunny', scale: [0, 2, 4, 5, 7, 9, 11],
		a: '0M 0M 0M 0M|7d 7d 0M 7d|0M 0M 7d 0M', a2: '0M 0M 0M 0M|7d 7d 0M 7d|9m 9m 7d 0M',
		half: '0M 0M 7M 7M', full: '7d 7d 0M 0M',
		b: '7d 7d 0M 0M|7d 7d 0M 0M|7d 7d 4d 4d|9m 2d 7d 7d'
	},
	{
		id: 'sad', name: 'Sad', scale: [0, 2, 3, 5, 7, 8, 10],
		a: '0m 0m 0m 0m|7d 7d 0m 7d|0m 0m 7d 0m', a2: '0m 0m 5m 0m|7d 7d 0m 7d|8M 8M 7d 0m',
		half: '0m 0m 7M 7M', full: '7d 7d 0m 0m',
		b: '10M 10M 3M 8M|10M 10M 3M 8M|10M 10M 3M 7d|5m 2h 7d 0m'
	},
	{
		id: 'dreamy', name: 'Dreamy', scale: [0, 2, 4, 6, 7, 9, 11],
		a: '0j 0j 2M 0j|7j 7j 9n 2M|9n 9n 2M 4n', a2: '0j 0j 2M 0j|7j 7j 9n 2M|0j 0j 2M 4n',
		half: '0j 0j 2M 2M', full: '2M 2M 0j 0j',
		b: '7j 7j 0j 0j|2M 2M 9n 9n|7j 7j 4n 4n|9n 2M 7j 7j'
	},
	{
		id: 'folk', name: 'Folky', scale: [0, 2, 3, 5, 7, 9, 10],
		a: '0m 0m 5M 0m|0m 5M 0m 10M|0m 0m 10M 0m', a2: '0m 0m 5M 0m|0m 5M 0m 10M|5M 5M 10M 0m',
		half: '0m 0m 10M 10M', full: '10M 10M 0m 0m',
		b: '10M 10M 3M 5M|10M 10M 3M 5M|10M 10M 3M 7m|5M 10M 7m 0m'
	},
	{
		id: 'desert', name: 'Desert', scale: [0, 1, 4, 5, 7, 8, 10],
		a: '0M 0M 5m 0M|0M 5m 0M 1M|0M 0M 1M 0M',
		half: '0M 0M 1M 1M', full: '1M 1M 0M 0M',
		b: '1M 1M 0M 0M|1M 1M 0M 0M|10m 10m 0M 1M|5m 1M 0M 0M'
	},
	{
		id: 'jazzy', name: 'Jazzy', scale: [0, 2, 4, 5, 7, 9, 11],
		a: '0j 0j 2n 7t|4n 10t 9t 2n|2n 8t 7t 0j', a2: '0x 9n 2n 7t|4n 10t 9t 2n|2n 8t 7t 0x',
		half: '9n 9n 2n 7t', full: '2n 7t 0x 0x',
		b: '2n 7t 0j 0j|2n 7t 4n 9n|2n 7t 11h 4t|9n 2t 7t 7t'
	}
]
const BEATS = [{ id: 'straight', name: 'Straight' }, { id: 'swing', name: 'Swing' }, { id: 'waltz', name: 'Waltz' }]

const ladder = (pcs) => {
	const out = []
	for (let m = 20; m <= 112; m++) if (pcs.includes(mod(m - TONIC, 12))) out.push(m)
	return out
}
const nearIdx = (list, x) => {
	let best = 0
	for (let i = 1; i < list.length; i++) if (Math.abs(list[i] - x) < Math.abs(list[best] - x)) best = i
	return best
}
const near = (list, x) => list[nearIdx(list, x)]
const step = (list, m, n) => list[clamp(nearIdx(list, m) + n, 0, list.length - 1)]

function makeSong(S) {
	const mood = MOODS.find((m) => m.id === S.mood) || MOODS[0]
	const waltz = S.beat === 'waltz', bpc = waltz ? 3 : 2, T = CELLS * bpc
	// A waltz stretches the first quarter of every pair to two beats.
	const warp = (q) => { if (!waltz) return q; const k = Math.floor(q / 2), r = q - 2 * k; return 3 * k + (r < 1 ? 2 * r : 1 + r) }
	const unwarp = (t) => (waltz ? squeeze(t) : t)
	const squeeze = (t) => { const k = Math.floor(t / 3), r = t - 3 * k; return 2 * k + (r < 2 ? r / 2 : r - 1) } // and three beats fold into two
	const cache = {}
	const chordOf = (tok) => {
		if (cache[tok]) return cache[tok]
		const r = parseInt(tok, 10), pcs = KINDS[tok.replace(/\d+/, '')].map((x) => mod(r + x, 12))
		// Bend the scale to the chord: a chord note outside it replaces its neighbour.
		const sc = mood.scale.slice()
		for (const pc of pcs) if (!sc.includes(pc)) {
			const i = sc.findIndex((s) => (mod(s - pc, 12) === 1 || mod(pc - s, 12) === 1) && !pcs.includes(s))
			if (i >= 0) sc[i] = pc; else sc.push(pc)
		}
		return (cache[tok] = { tok, r, pcs, tones: ladder(pcs), scale: ladder(sc), roots: ladder([r]), fifths: ladder([r, mod(r + (pcs.includes(mod(r + 6, 12)) && !pcs.includes(mod(r + 7, 12)) ? 6 : 7), 12)]) })
	}
	const home = ladder(mood.scale), score = SONG[S.tune] || SONGS[0]
	const place = score.of === 2 ? warp : (t) => (waltz ? t : squeeze(t)), pitch = (n) => TONIC + mood.scale[mod(n.deg, 7)] + 12 * Math.floor(n.deg / 7) - n.flat
	const mel = score.notes.map((n) => { const t = place(n.q); return { t, d: place(n.q + n.d) - t, m: pitch(n), deg: n.deg, word: n.word } })
	const cell = (list) => (list.length === 64 ? list : list.flatMap((c) => [c, c]))
	const chords = (score.id === 'ode' ? [mood.a, mood.half, mood.a2 || mood.a, mood.full, mood.b, mood.a, mood.full].join(' ').split(/[ |]+/)
		: cell(mood.id === score.home ? score.chords.split(' ') : harmonise(mel, mood, bpc, chordOf))).map(chordOf)
	const at = (t) => chords[clamp(Math.floor(unwarp(t) + 1e-6), 0, 63)]
	// Runs of one chord, cut at bar lines.
	const segs = []
	for (let q = 0; q < 64; q++) {
		const last = segs[segs.length - 1]
		if (last && last.ch === chords[q] && q % 4) last.q1 = q + 1
		else segs.push({ ch: chords[q], q0: q, q1: q + 1 })
	}
	for (const s of segs) { s.t = warp(s.q0); s.d = warp(s.q1) - s.t }
	const lead = (score.lead || []).map((n) => ({ t: place(n.q), d: place(n.q + n.d) - place(n.q), m: pitch(n) }))
	// Where the tune comes to rest, about every two bars: on a long note (t) that is over when the next line begins, sometimes a few notes before the bar does.
	const bar = bpc * 2, breaks = [1, 2, 3, 4, 5, 6, 7, 8].map((k) => {
		const end = k * bar * 2; let best = null, top = -Infinity
		mel.forEach((n, i) => {
			const over = mel[i + 1]?.t ?? T; if (n.t < end - bar * (k === 8 ? 2.25 : 1.25) || n.t > end || over > end + bar) return
			const sum = over - n.t + 2 * (over - n.t - n.d) - (over <= end ? end - over : n.t === end ? 1.1 : 0); if (sum >= top) { top = sum; best = { t: n.t, over } }
		})
		return best
	})
	// Four lines, each loudest at its highest note.
	const phrases = [1, 3, 5, 7].map((k) => {
		const from = k > 1 ? breaks[k - 2].over : 0, high = mel.filter((n) => n.t >= from && n.t < breaks[k].t).reduce((a, b) => (b.m > a.m || (b.m === a.m && b.d > a.d) ? b : a))
		return { from, peak: high.t, over: breaks[k].over }
	})
	return { score, lead, breaks, phrases, upbeat: score.lead ? place(score.leadTime) : 0, mid: TONIC + [0, 2, 4, 5, 7, 9, 11][mod(score.mid, 7)] + 12 * Math.floor(score.mid / 7), mood, bpc, T, waltz, swing: S.beat === 'swing', mel, at, segs, home, chords, warp, unwarp, bar }
}

// ---- paint → lanes ----
const SIZES = [1.6, 3.2, 5.5, 8.5, 13], FORCE = [0.8, 0.93, 1, 1.04, 1.08] // thin is soft, fat is loud
const STEPS = 8 // per cell
function lanesOf(stroke, G) {
	const w = SIZES[stroke.z], pts = stroke.pts, cover = Array.from({ length: CELLS * STEPS }, () => [])
	const add = (k, a, b) => { if (k >= 0 && k < cover.length) cover[k].push([Math.min(a, b) - w, Math.max(a, b) + w]) }
	const seg = (u0, p0, u1, p1) => {
		if (u1 < u0) [u0, p0, u1, p1] = [u1, p1, u0, p0]
		for (let k = Math.floor(u0 * STEPS); k <= Math.floor(u1 * STEPS); k++) {
			const f = (u) => (u1 - u0 < 1e-6 ? p1 : p0 + ((p1 - p0) * (clamp(u, u0, u1) - u0)) / (u1 - u0))
			if (u1 - u0 < 1e-6) add(k, p0, p1); else add(k, f(k / STEPS), f((k + 1) / STEPS))
		}
	}
	for (let i = 1; i < pts.length; i++) seg(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1])
	let a = pts[0], b = pts[0]
	for (const p of pts) { if (p[0] < a[0]) a = p; if (p[0] > b[0]) b = p }
	const reach = pts.length < 2 || b[0] - a[0] < 0.2 ? 0.45 : 0.12 // a dab covers about a cell
	seg(a[0] - reach, a[1], a[0], a[1]); seg(b[0], b[1], b[0] + reach, b[1])
	// Merge what overlaps at each step, then link steps into lanes.
	const lanes = []
	let open = []
	cover.forEach((list, k) => {
		list.sort((x, y) => x[0] - y[0])
		const merged = []
		for (const iv of list) {
			const last = merged[merged.length - 1]
			if (last && iv[0] <= last[1]) last[1] = Math.max(last[1], iv[1]); else merged.push(iv.slice())
		}
		const next = []
		for (const iv of merged) {
			let best = null, gain = 0
			for (const L of open) if (!next.includes(L)) {
				const e = L.lo.length - 1, o = Math.min(L.hi[e], iv[1]) - Math.max(L.lo[e], iv[0])
				if (o > gain) { gain = o; best = L }
			}
			if (!best) { best = { k0: k, lo: [], hi: [] }; lanes.push(best) }
			best.lo.push(iv[0]); best.hi.push(iv[1]); next.push(best)
		}
		open = next
	})
	const solid = lanes.filter((L) => L.lo.length >= 3)
	return (solid.length ? solid : lanes).map((L, i) => {
		const n = L.lo.length, idx = (t) => clamp(Math.floor((t / G.bpc) * STEPS + 1e-6) - L.k0, 0, n - 1)
		return {
			i,
			t0: clamp(Math.floor((L.k0 / STEPS) * G.bpc + 0.05), 0, G.T), t1: clamp(Math.ceil(((L.k0 + n) / STEPS) * G.bpc - 0.05), 0, G.T),
			c: (t) => { const j = idx(t); return clamp((L.lo[j] + L.hi[j]) / 2, LOW, HIGH) },
			w: (t) => { const j = idx(t); return (L.hi[j] - L.lo[j]) / 2 }
		}
	}).filter((L) => L.t1 > L.t0)
}

// ---- what each brush uncovers ----
const inRange = (list, lo, hi) => list.filter((m) => m >= lo && m <= hi)
function spread(ch, c, w, min) {
	let list = inRange(ch.tones, c - w, c + w)
	for (let g = 1; list.length < min && g < 24; g++) list = inRange(ch.tones, c - w - g, c + w + g)
	// Close-packed low notes turn to mud, so only roots and fifths live down there.
	return list.filter((m, i) => m > 50 || ch.fifths.includes(m) || i === list.length - 1)
}
const beatVel = (G, t) => (mod(t, G.bar) < 0.01 ? 0.08 : mod(t, G.bpc) < 0.01 ? 0.03 : mod(t, 1) < 0.01 ? 0 : -0.08)
// Each line of the song swells toward its highest note and fades as it comes to rest.
const arc = (G, t) => {
	const p = G.phrases.find((p) => t < p.over); if (!p) return -0.03
	const x = clamp(t < p.peak ? (t - p.from) / (p.peak - p.from) : (p.over - t) / (p.over - p.peak), 0, 1); return 0.24 * x * (2 - x) - 0.12
}
const DIG = (s) => [...s].map((c) => (c === '.' ? 0 : +c / 9))

// Octave of the tune nearest to the paint. It is decided once per bar, and it stays
// where it was until the paint has clearly moved, so a wobbly line never breaks the tune.
function tuneAt(L, G) {
	const memo = [], first = Math.floor(L.t0 / G.bar + 1e-6), mid = G.mid
	for (let b = first; b * G.bar < L.t1 || b === first; b++) {
		const a = Math.max(L.t0, b * G.bar), z = Math.min(L.t1, (b + 1) * G.bar)
		let c = 0, w = 0, n = 0
		for (let x = a; x < z || !n; x += 0.25) { c += L.c(x); w += L.w(x); n++ }
		c /= n; w /= n
		const was = memo[b - first - 1], main = was && Math.abs(c - mid - was.main) < 8.5 ? was.main : Math.round((c - mid) / 12) * 12, octs = [main]
		if (w > 14) for (let o = -36; o <= 36; o += 12) if (o !== main && Math.abs(mid + o - c) < w - 5) octs.push(o)
		memo.push({ main, octs, w })
	}
	return (t) => memo[clamp(Math.floor(t / G.bar + 1e-6) - first, 0, memo.length - 1)]
}
const melIn = (L, G) => G.mel.filter((n) => n.t + n.d > L.t0 + 0.4 && n.t < L.t1).map((n) => (n.t < L.t0 ? { ...n, t: L.t0, d: n.t + n.d - L.t0 } : n))
// How long a backing note may ring before the chord under it moves away.
const fits = (G, t, d, m) => { for (let x = Math.floor(t) + 1; x < t + d - 0.01; x++) if (!G.at(x).tones.includes(m)) return x - t; return d }
const consonant = (G, m, t) => { const ch = G.at(t); return ch.tones.includes(m) ? m : near(ch.tones, m) }

const GEN = {
	tune(L, G, st, R, put) {
		const oct = tuneAt(L, G), notes = melIn(L, G)
		notes.forEach((n, i) => {
			const o = oct(n.t), ch = G.at(n.t), v = 0.8 + beatVel(G, n.t) + arc(G, n.t)
			// Notes lean on each other; a repeated one is struck anew, and at the end of a line there is time to breathe.
			const len = st === 1 ? Math.min(n.d, 0.5) * 0.55 : st === 2 ? n.d * 1.06 : n.d * (notes[i + 1]?.m === n.m ? 0.86 : G.phrases.some((p) => p.over === n.t + n.d) ? 0.9 : 0.99)
			for (const oc of o.octs) {
				const top = n.m + oc
				const put1 = (m, vv, back) => {
					if (st === 3) { // Pulse: the note repeated as quick taps
						for (let x = 0; x < n.d - 0.01; x += 0.5) put(n.t + x, 0.42, m, vv - (x % 1 ? 0.14 : 0))
					} else put(n.t, back ? Math.min(len, fits(G, n.t, len, m)) : len, m, vv)
				}
				put1(top, v)
				if (o.w > 4.6 && n.d >= 0.5) {
					const below = ch.tones.filter((m) => m <= top - 3).reverse()
					put1(below[0], v - 0.22, true)
					if (o.w > 7.5 && n.d >= 1) put1(below[1], v - 0.26, true)
					if (o.w > 11) put1(top - 12, v - 0.2)
					if (o.w > 15) put1(top + 12, v - 0.22)
				}
			}
		})
	},

	fancy(L, G, st, R, put) {
		const oct = tuneAt(L, G), notes = melIn(L, G)
		notes.forEach((n, i) => {
			const o = oct(n.t), sc = G.at(n.t).scale, m = n.m + o.main, v = 0.78 + beatVel(G, n.t) + arc(G, n.t)
			const nx = notes[i + 1], goal = nx ? nx.m + oct(nx.t).main : m
			const S = (k) => step(sc, m, k)
			const thick = (t, d, mm, vv) => { put(t, d, mm, vv); if (o.w > 5) put(t, d, mm - 12, vv - 0.2); if (o.w > 9) put(t, d, step(sc, mm, -2), vv - 0.25) }
			if (st === 0) { // Trills
				if (n.d >= 1 && (n.d > 1 || R(n.t) < 0.55)) {
					const k = Math.round(n.d / 0.125) - 2
					for (let j = 0; j < k; j++) put(n.t + j * 0.125, 0.13, j % 2 ? S(1) : m, v - 0.12 + (0.12 * j) / k, 1)
					thick(n.t + k * 0.125, 0.25, m, v)
				} else { put(n.t - 0.09, 0.09, S(1), v - 0.2, 1); thick(n.t, n.d * 0.85, m, v) }
			} else if (st === 1) { // Twirls: a turn around each note
				if (n.d >= 1) {
					const turn = R(n.t) < 0.5 ? [0, 1, 0, -1] : [1, 0, -1, 0]
					for (let j = 0; j < 4; j++) put(n.t + j * 0.25, 0.25, S(turn[j]), v - (j ? 0.12 : 0), 1)
					if (n.d > 1) thick(n.t + 1, n.d - 1, m, v - 0.05)
				} else thick(n.t, n.d, m, v)
			} else if (st === 2) { // Runs: fill the way to the next note
				const k = clamp(nearIdx(sc, goal) - nearIdx(sc, m), -9, 9), total = Math.round(n.d / 0.25)
				const fig = k === 0 ? [0, 1, 2, 1] : k === 1 ? [0, 1, -1, 0] : k === -1 ? [0, -1, 1, 0] : k === 2 ? [0, 1, 0, 1] : k === -2 ? [0, -1, 0, -1] : [0, Math.sign(k), 2 * Math.sign(k), k - Math.sign(k)]
				for (let j = 0; j < total; j++) {
					const f = total > 4 && j < total - 4 ? [0, 2, 4, 2][j % 4] : fig[(j + 8 - total) % 4]
					put(n.t + j * 0.25, 0.24, S(total === 2 ? (j ? Math.sign(k) * 0 + (k ? Math.sign(k) : 1) : 0) : f), v - (j % 4 ? 0.12 : 0), 1)
				}
				if (o.w > 5) put(n.t, n.d * 0.9, m - 12, v - 0.2)
			} else if (st === 3) { // Gallop
				for (let x = 0; x < n.d - 0.3; x += 1) {
					thick(n.t + x, 0.42, m, v)
					if (n.d - x >= 1) { put(n.t + x + 0.5, 0.2, m, v - 0.2, 1); put(n.t + x + 0.75, 0.2, R(n.t + x) < 0.4 ? S(1) : m, v - 0.14, 1) }
				}
			} else { // Lazy: push notes early and slide into them
				const early = (x) => (x.t > L.t0 && mod(x.t, G.bpc) > 0.9 && R(x.t) < 0.7 ? 0.5 : 0), push = early(n), until = nx ? nx.t - early(nx) - 0.14 : n.t + n.d
				put(n.t - push - 0.12, 0.12, m - 1, v - 0.25, 1)
				thick(n.t - push, Math.min(n.d >= 1.5 ? n.d - 1 + push : 9, until - (n.t - push)), m, v)
				if (n.d >= 1.5) { const ch = G.at(n.t + n.d - 1); for (let j = 0; j < 3; j++) if (n.t + n.d - 1 + j * 0.33 < until) put(n.t + n.d - 1 + j * 0.33, 0.3, near(ch.tones, m + 4 - 3 * j), v - 0.2, 1) }
			}
		})
	},

	shadow(L, G, st, R, put) {
		const oct = tuneAt(L, G), bend = (m, t, d) => (d >= 0.75 || mod(t, 1) < 0.01 ? consonant(G, m, t) : near(G.at(t).scale, m))
		const say = (t, d, m, v) => {
			if (t < L.t0 - 0.01 || t >= L.t1 - 0.01) return
			const o = oct(t), mm = bend(m, t, d) + o.main
			put(t, d * 0.92, mm, v)
			if (o.w > 5) put(t, d * 0.92, near(G.at(t).tones, mm - 4), v - 0.2)
			if (o.w > 9) put(t, d * 0.92, mm - 12, v - 0.18)
		}
		if (st === 0) for (const n of G.mel) say(n.t + G.bar, n.d, n.m, 0.66 + beatVel(G, n.t))
		else if (st === 1) for (const n of G.mel) { // Echo
			say(n.t, n.d * 0.6, n.m, 0.66); say(n.t + 0.75, 0.45, n.m + 12, 0.42); say(n.t + 1.5, 0.45, n.m, 0.28)
		} else if (st === 2) for (const n of G.mel) { // Upside down, around the step the tune hovers on
			const d = 2 * G.score.mid - n.deg; say(n.t, n.d, TONIC + G.mood.scale[mod(d, 7)] + 12 * Math.floor(d / 7), 0.68 + beatVel(G, n.t))
		} else {
			const f = st === 3 ? 2 : 0.5, span = G.bar * 4 // half speed, double speed
			for (let p = 0; p < 4; p++) for (const n of G.mel) {
				if (st === 3) { const src = Math.floor(p / 2) * span * 2; if (p % 2 === 0 && n.t >= src && n.t < src + span) say(src + (n.t - src) * f, n.d * f, n.m, 0.66) }
				else { const src = p * span; if (n.t >= src && n.t < src + span) for (let r = 0; r < 2; r++) say(src + ((n.t - src) + r * span) * f, n.d * f, n.m, 0.64 + beatVel(G, n.t) / 2) }
			}
		}
	},

	chords(L, G, st, R, put) {
		const hit = (t, d, v, strum = 0, up = false) => {
			if (t < L.t0 - 0.01 || t >= L.t1 - 0.01) return
			const list = spread(G.at(t), L.c(t), Math.max(L.w(t), 4), 3)
			list.forEach((m, i) => put(t + strum * (up ? list.length - 1 - i : i), d, m, v - (list.length > 4 ? 0.06 : 0) - (up ? 0.08 : 0)))
		}
		if (st === 0) { // Held
			for (const s of G.segs) { const a = Math.max(s.t, L.t0), z = Math.min(s.t + s.d, L.t1); if (z - a > 0.2) hit(a, z - a + (z === L.t1 ? 0.5 : 0.04), 0.58 + arc(G, a)) }
		} else if (st === 1) { // Pulse
			for (let t = L.t0; t < L.t1; t += 0.5) hit(t, 0.34, 0.5 + beatVel(G, t) * 1.6)
		} else if (st === 2) { // Offbeat
			for (let t = L.t0; t < L.t1; t++) if (!G.waltz) hit(t + 0.5, 0.26, 0.64); else if (mod(t, 3)) hit(t, 0.4, 0.62)
		} else if (st === 3) { // Strum
			const pat = G.waltz ? ['D.D.DU', 'D.DUDU', 'D.DUD.'] : ['D.DU.UDU', 'D.DUD.DU', 'D..UDUDU', 'D.D.D.DU']
			const p = pat[Math.floor(R(1) * pat.length)], len = p.length
			for (let t = L.t0; t < L.t1; t += 0.5) {
				const c = p[mod(Math.round(t * 2), len)]
				if (c !== '.') hit(t, 0.7, 0.56 + beatVel(G, t), 0.028, c === 'U')
			}
		} else { // Stabs
			const pat = G.waltz ? ['8..5..7.....', '8.....7...6.'] : ['8.....8.....7...', '..8...8...7.....', '8..7......8..7..', '8...........7.8.']
			for (let b = Math.floor(L.t0 / G.bar) * (G.waltz ? 2 : 1); b * pat[0].length * 0.25 < L.t1; b++) {
				const p = DIG(pat[Math.floor(R(3 + (b % 2)) * pat.length)])
				p.forEach((v, i) => v && hit((b * p.length + i) * 0.25, 0.3, v * 0.82))
			}
		}
	},

	ripple(L, G, st, R, put) {
		if (st === 4) { // Harp sweep: one glide per chord
			let up = R(2) < 0.7
			for (const s of G.segs) {
				if (s.t < L.t0 - 0.01 || s.t >= L.t1 || s.d < 1) continue
				const list = spread(s.ch, L.c(s.t), Math.max(L.w(s.t) * 1.4, 11), 5), g = Math.min(0.11, (s.d * 0.8) / list.length)
				list.forEach((_, i) => { const j = up ? i : list.length - 1 - i; put(s.t + i * g, Math.min(1.2, s.d - i * g), list[j], 0.46 + (0.2 * i) / list.length) })
				if (R(s.t) < 0.6) up = !up
			}
			return
		}
		const slow = st === 3, rate = slow ? 0.5 : 0.25
		for (let t = L.t0; t < L.t1 - 0.01; t += rate) {
			const ch = G.at(t), w = 4 + L.w(t) * 0.85, list = spread(ch, L.c(t), w, 3), n = list.length
			const i = Math.round(mod(t, G.bpc) / rate), v = 0.5 + beatVel(G, t) * 1.3 + arc(G, t)
			let k
			if (st === 0) { const p = 2 * n - 2, j = mod(Math.round(t / rate), p); k = j < n ? j : p - j }
			else if (st === 1) k = i % n
			else if (st === 2) k = n - 1 - (i % n)
			else if (st === 3) k = (G.waltz ? [0, 2, 1, 2, 1, 2] : [0, 2, 1, 2])[i % (G.waltz ? 6 : 4)]
			else { if (R(t) > 0.62) continue; k = Math.floor(R(t + 0.1) * n); if (R(t + 0.2) < 0.25) { put(t, 0.5, list[k] + 12, v - 0.1); continue } }
			put(t, slow ? 0.55 : 0.4, list[Math.min(k, n - 1)], v)
		}
		if (L.t1 < G.T) put(L.t1, 1.2, near(G.at(L.t1).tones, L.c(L.t1 - 0.1)), 0.55) // land
	},

	runs(L, G, st, R, put) {
		const reach = (t) => 4 + L.w(t) * 0.95, lo = (t) => L.c(t) - reach(t), hi = (t) => L.c(t) + reach(t)
		if (st === 0) { // Zigzag
			let m = near(G.at(L.t0).tones, lo(L.t0)), dir = 1
			for (let t = L.t0; t < L.t1 - 0.01; t += 0.25) {
				const ch = G.at(t)
				if (t > L.t0) {
					if (m >= hi(t)) dir = -1; else if (m <= lo(t)) dir = 1
					const i = nearIdx(ch.scale, m); m = ch.scale[clamp(i + dir, 0, ch.scale.length - 1)]
					if (mod(t, 1) < 0.01 && !ch.tones.includes(m)) { const x = step(ch.scale, m, dir); m = ch.tones.includes(x) ? x : near(ch.tones, m) }
				}
				put(t, 0.24, m, 0.5 + beatVel(G, t) * 1.4)
			}
			if (L.t1 < G.T) put(L.t1, 1, near(G.at(L.t1).tones, m), 0.6)
		} else if (st === 1 || st === 2) { // Climb, Fall: one run per cell
			const n = G.bpc * 4
			for (let c = Math.floor(L.t0 / G.bpc) * G.bpc; c < L.t1; c += G.bpc) {
				const x = Math.max(c, L.t0), start = st === 1 ? lo(x) : hi(x)
				let m = near(G.at(x).tones, start)
				for (let j = 0; j < n; j++) {
					const t = c + j * 0.25, ch = G.at(clamp(t, 0, G.T - 0.01))
					if (j) m = step(ch.scale, m, st === 1 ? 1 : -1)
					if (t >= L.t0 - 0.01 && t < L.t1 - 0.01 && m > 24 && m < 108) put(t, 0.24, m, 0.44 + (0.18 * (st === 1 ? j : n - j)) / n)
				}
			}
		} else { // Flourish, Slide: rush into each strong beat
			const every = R(4) < 0.5 || st === 4 ? G.bar : G.bpc, n = st === 3 ? 8 : 10, g = st === 3 ? 0.125 : 0.09
			for (let b = Math.ceil((L.t0 + 0.9) / every) * every; b <= L.t1; b += every) {
				if (b >= G.T) break
				const x = b - 0.01, ch = G.at(b), up = st === 4 ? L.c(b - 1) <= L.c(Math.min(b, L.t1 - 0.1)) + 0.5 : R(b) < 0.6
				const target = near(ch.tones, up ? L.c(x) + 5 : L.c(x) - 5), sc = G.at(x).scale
				for (let j = 1; j <= n; j++) {
					const k = (up ? -1 : 1) * j
					put(b - j * g, g * 1.1, st === 3 ? step(sc, target, k) : target + k, 0.58 - j * 0.025)
				}
				put(b, 1.4, target, 0.72); if (L.w(x) > 5) put(b, 1.4, near(ch.tones, target - 5), 0.55)
			}
		}
	},

	bass(L, G, st, R, put) {
		const c = (t) => Math.min(L.c(t), 60), fat = (t) => L.w(t) > 5
		const root = (t) => near(G.at(t).roots, c(t))
		const low = (t, d, m, v) => { put(t, d, m, v); if (fat(t)) put(t, d, m + 12, v - 0.2) }
		if (st === 0) { // Long
			for (const s of G.segs) { const a = Math.max(s.t, L.t0), z = Math.min(s.t + s.d, L.t1); if (z - a > 0.2) low(a, (z - a) * 0.96, root(a), 0.76) }
		} else if (st === 1) { // Walking
			let m = root(L.t0)
			for (let t = L.t0; t < L.t1; t++) {
				const ch = G.at(t), nxt = t + 1 < G.T ? near(G.at(t + 1).roots, m) : m
				if (t === L.t0 || mod(t, G.bpc) < 0.01) m = Math.abs(near(ch.roots, m) - c(t)) > 9 ? near(ch.roots, c(t)) : near(ch.roots, m)
				else if (mod(t, G.bpc) > G.bpc - 1.01) { // approach the next root from a step away
					const g = near(G.at(Math.min(t + 1, G.T - 0.01)).roots, m), opts = [step(ch.scale, g, 1), step(ch.scale, g, -1), near(ch.fifths, m + 7), ...(G.swing || G.mood.id === 'jazzy' ? [g - 1, g + 1] : [])]
					m = G.at(t) !== G.at(Math.max(0, t - 1)) && R(t) < 0.5 ? near(ch.roots, m) : opts[Math.floor(R(t) * opts.length)]
				} else m = near(ch.tones, m + (nxt >= m ? 4 : -4))
				low(t, 0.88, m, 0.72 + beatVel(G, t))
				if (R(t + 0.3) < 0.16) put(t + 0.5, 0.3, m, 0.5)
			}
		} else if (st === 2) { // Oom-pah
			for (let t = L.t0; t < L.t1; t++) {
				const ch = G.at(t), b = mod(t, G.bpc), alt = mod(Math.floor(t / G.bpc), 2)
				if (b < 0.01) low(t, 0.7, alt ? near(ch.fifths.filter((m) => !ch.roots.includes(m)), root(t) - 5) : root(t), 0.78)
				else spread(ch, clamp(c(t) + 14, 55, 69), 4, 3).slice(0, 3).forEach((m) => put(t, 0.36, m, 0.46))
			}
		} else if (st === 3) { // Bounce
			for (let t = L.t0; t < L.t1; t += 0.5) low(t, 0.4, root(t) + (mod(t, 1) > 0.4 ? 12 : 0), 0.7 + beatVel(G, t))
		} else { // Drone: the home note and its fifth, whatever the chords do
			const r = near(ladder([0]), c(L.t0))
			for (let t = L.t0; t < L.t1; t += G.bar) { const d = Math.min(G.bar, L.t1 - t) + 0.1; put(t, d, r, 0.62); put(t, d, r + 7, 0.5); if (fat(t)) put(t, d, r + 12, 0.46) }
		}
	},

	partner(L, G, st, R, put) {
		const c = L.c
		if (st === 0) { // Harmony: sings along a third or sixth away
			for (const n of melIn(L, G)) {
				const ch = G.at(n.t), o = Math.round((c(n.t) - n.m) / 12) * 12, base = n.m + o, above = c(n.t) >= base
				const list = (n.d >= 1 ? ch.tones : ch.scale).filter((m) => (above ? m - base >= 3 : base - m >= 3))
				const sing = (m, v) => put(n.t, Math.min(n.d * 0.94, fits(G, n.t, n.d * 0.94, m)), m, v)
				sing(above ? list[0] : list[list.length - 1], 0.66 + arc(G, n.t))
				if (L.w(n.t) > 5) sing(above ? list[1] : list[list.length - 2], 0.5)
			}
		} else if (st === 1) { // Slow line, leaning against the tune's direction
			let prev = near(G.at(L.t0).tones, c(L.t0)), last = null
			for (let t = Math.floor(L.t0 / G.bpc) * G.bpc; t < L.t1; t += G.bpc) {
				const a = Math.max(t, L.t0), ch = G.at(a), tune = G.mel.filter((n) => n.t <= a + 0.01).pop(), then = G.mel.filter((n) => n.t <= a - G.bpc + 0.01).pop()
				const dir = tune && then ? Math.sign(tune.m - then.m) : 0
				const cost = (m) => { const j = m - prev; return Math.abs(Math.abs(j) - 2) * 0.8 + Math.abs(m - c(a)) * 0.45 + (tune && mod(tune.m - m, 12) === 0 ? 3 : 0) + (dir && Math.sign(j) === dir ? 1.4 : 0) + (j === 0 ? 1.5 : 0) + R(a + m) }
				const m = inRange(ch.tones, c(a) - 11, c(a) + 11).sort((x, y) => cost(x) - cost(y))[0]
				const half = a + G.bpc - 1, swap = G.at(half) !== ch && !G.at(half).tones.includes(m)
				if (last && last.m === m && a - (last.t + last.d) < 0.2 && last.d < G.bar) last.d += G.bpc
				else last = put(a, (swap ? G.bpc - 1 : G.bpc) * 0.98, m, 0.62 + arc(G, a))
				prev = m
				if (swap && half < L.t1) { prev = near(G.at(half).tones, m); last = put(half, 0.98, prev, 0.58) }
				if (L.w(a) > 5) put(a, G.bpc * 0.95, near(ch.tones, m - 5), 0.44)
			}
		} else if (st === 2) { // Answers: speaks up when the tune rests on a note
			const figs = [[0, 1, 2, 4], [4, 2, 1, 2], [2, 3, 2, 0], [0, 2, 4, 5], [5, 4, 2, 4]]
			for (let b = Math.floor(L.t0 / G.bar) * G.bar; b < L.t1; b += G.bar) {
				const holds = G.mel.some((n) => n.t >= b && n.t < b + G.bar && n.d >= 2 * (G.waltz ? 1.5 : 1)), from = b + G.bpc
				if (!holds && R(b) < 0.45) continue
				const f = figs[Math.floor(R(b + 0.5) * figs.length)], base = near(G.at(from).tones, c(clamp(from, L.t0, L.t1 - 0.1)) - 3)
				f.forEach((k, j) => {
					const t = from + 0.5 * j + (j === 3 ? 0 : 0), ch = G.at(t); let m = step(ch.scale, base, k)
					if (j % 2 === 0) m = near(ch.tones, m)
					if (t >= L.t0 && t < L.t1) { put(t, 0.46, m, 0.64 - j * 0.02); if (L.w(t) > 5) put(t, 0.46, near(ch.tones, m - 5), 0.46) }
				})
			}
		} else { // Dance
			const masks = ['1011', '1110', '0111', '1101', '1010']
			let m = near(G.at(L.t0).tones, c(L.t0))
			for (let t = L.t0; t < L.t1; t += 0.5) {
				const j = mod(Math.round(t * 2), 4), mask = masks[Math.floor(R(Math.floor(t / 2) % 4) * masks.length)], ch = G.at(t)
				if (mask[j] === '0') continue
				const strong = mod(t, 1) < 0.01, aim = c(t) + 4.5 * Math.sin(t * 1.3 + R(7) * 6)
				m = strong ? near(ch.tones, (m + aim * 2) / 3) : step(ch.scale, m, aim > m ? 1 : -1)
				put(t, 0.42, m, 0.58 + beatVel(G, t)); if (L.w(t) > 5 && strong) put(t, 0.42, near(ch.tones, m - 5), 0.42)
			}
		}
	},

	free(L, G, st, R, put) {
		const blues = ladder([0, 3, 5, 6, 7, 10]), rates = [0.5, 1, 0.25, 0.25, 1 / 3], rate = rates[st]
		const skip = ['1001001010010010', '1001101000101010', '1010011010100110'][Math.floor(R(5) * 3)]
		let prev = null, flip = 1
		const n = Math.round((L.t1 - L.t0) / rate)
		for (let i = 0; i < n; i++) {
			const t = L.t0 + i * rate, beat = Math.abs(t - Math.round(t)) < 0.01, ch = G.at(t)
			if (st === 3 && skip[mod(Math.round(t * 4), 16)] === '0') continue
			if (st === 4 && !beat && R(t) < 0.35) continue
			const list = st === 4 ? (beat && mod(t, G.bpc) < 0.01 ? ch.tones : blues) : beat ? ch.tones : ch.scale
			const x = L.c(t + rate / 2)
			let m = near(list, x)
			if (m === prev && st !== 1) { m = step(list, m, flip); flip = -flip }
			prev = m
			const d = st === 3 ? 0.5 : rate * 0.94, v = 0.7 + beatVel(G, t) + arc(G, t)
			if (st === 4 && beat && R(t + 0.4) < 0.4) put(t - 0.08, 0.08, m - 1, v - 0.2)
			put(t, d, m, v)
			if (L.w(t) > 5) put(t, d, near(ch.tones, m - 4), v - 0.22)
			if (L.w(t) > 9) put(t, d, m - 12, v - 0.2)
		}
		if (L.t1 < G.T) put(L.t1, 1.5, near(G.at(L.t1).tones, prev || L.c(L.t1 - 0.1)), 0.7)
	},

	drums(L, G, st, R, put) {
		const Y = { K: 43, T: 47, S: 52, U: 56, V: 60, H: 64, R: 69, C: 74 }, mains = ['K', 'S', 'H', 'R']
		const has = (r, t) => {
			const c = L.c(t), w = L.w(t) * 1.25, y = Y[r]
			if (y >= c - w - 1.5 && y <= c + w + 1.5) return true
			if (r === 'C') return c + w > 67
			return !mains.some((k) => Y[k] >= c - w - 1.5 && Y[k] <= c + w + 1.5) && r === mains.reduce((a, b) => (Math.abs(Y[b] - c) < Math.abs(Y[a] - c) ? b : a))
		}
		const hit = (r, t, v) => {
			if (t < L.t0 - 0.01 || t > L.t1 + 0.01 || t >= G.T) return
			const x = Math.min(t, L.t1 - 0.1); if (!has(r, x)) return
			const n = put(t, 0.25, clamp(Y[r], L.c(x) - L.w(x) + 0.5, L.c(x) + L.w(x) - 0.5), v)
			if (n) { n.r = r; n.p = near(G.at(t).roots, 'TUV'.includes(r) ? 50 : 44) }
		}
		const P = G.waltz ? WALTZ_DRUMS[st] : DRUMS[st], len = G.waltz ? 12 : 16, bars = len / 4
		const end = L.t1 - L.t0 >= G.bar ? L.t1 - (L.t1 - L.t0 >= G.bar * 2 ? Math.min(2, G.bpc) : 1) : L.t1
		for (let b = Math.floor(L.t0 / bars); b * bars < L.t1; b++) {
			for (const r in P) DIG(P[r]).forEach((v, i) => {
				const t = b * bars + i / 4
				if (!v || t >= end - 0.01) return
				const turn = mod(t, G.bar * 4) >= G.bar * 4 - 1 && 'KS'.includes(r) && L.t1 > t + 1
				if (!turn) hit(r, t, v * 0.9)
			})
			if (st === 3 || st === 5) for (let i = 2; i < len; i += 2) if (R(b * 31 + i) < 0.13) hit('S', b * bars + i / 4, 0.28) // ghost taps
		}
		// A fill where a phrase or the stroke ends, then a crash where the next one starts.
		const fill = (a, z, seed) => {
			const kinds = ['SSUUVVTT', 'SUSVSTST', 'S.SSV.VT', 'VVUUTTKK'], f = kinds[Math.floor(R(seed) * kinds.length)], n = Math.round((z - a) * 4)
			for (let i = 0; i < n; i++) { const r = f[Math.floor((i / n) * 8)]; if (r !== '.') { hit(r, a + i / 4, 0.5 + (0.4 * i) / n); if (r !== 'S' && !has(r, a)) hit('S', a + i / 4, 0.4 + (0.3 * i) / n) } }
			hit('C', z, 0.85); hit('K', z, 0.9)
		}
		for (let p = G.bar * 4; p < L.t1; p += G.bar * 4) if (p - 1 >= L.t0) fill(p - 1, p, p)
		if (end < L.t1) fill(end, L.t1, 3)
		if (L.t0 === 0 || mod(L.t0, G.bar) === 0) hit('C', L.t0, 0.7)
	}
}
// K kick, S snare, H hi-hat, R ride, C crash; digits are loudness on a sixteenth-note grid.
const DRUMS = [
	{ S: '8..56.5.8..56.55', K: '9...7...9...7...', R: '....5.......5...' },
	{ K: '9.....6.9.......', S: '....9.......9...', H: '7.4.7.4.7.4.7.4.' },
	{ K: '9...9...9...9...', S: '....8.......8...', H: '3.8.3.8.3.8.3.83', R: '..6...6...6...6.' },
	{ R: '7...7.5.7...7.5.', H: '....6.......6...', K: '4...3...4...3...' },
	{ K: '8..68..68..68..6', S: '7..7..7...7..7..', H: '5.6.5.6.5.6.5.6.' },
	{ K: '9..5..9...5.....', S: '....9.......9...', H: '7.5.7.557.5.7.55' }
]
const WALTZ_DRUMS = [
	{ K: '9...........', S: '....7...7.55', R: '....4...4...' },
	{ K: '9.........5.', S: '....8...8...', H: '7.4.6.4.6.4.' },
	{ K: '9...6...6...', S: '....7...7...', H: '..8...8...8.' },
	{ R: '7...7.5.7...', H: '....6...6...', K: '4...........' },
	{ K: '8.....6.....', S: '7..7..7.7...', H: '5.6.5.6.5.6.' },
	{ K: '9....5......', S: '....8...8...', H: '7.5.7.557.5.' }
]

const BRUSHES = [
	{ id: 'tune', name: 'Tune', hint: 'The melody itself. A fatter brush adds singers underneath.', styles: ['Plain', 'Short', 'Smooth', 'Tapped'], inst: 'piano', z: 1, y: 66 },
	{ id: 'fancy', name: 'Fancy tune', hint: 'The melody, dressed up with extra notes.', styles: ['Trills', 'Twirls', 'Runs', 'Gallop', 'Lazy'], inst: 'flute', z: 1, y: 78 },
	{ id: 'shadow', name: 'Shadow', hint: 'The melody again, but late, flipped or at another speed.', styles: ['Round', 'Echo', 'Upside down', 'Half speed', 'Double speed'], inst: 'clarinet', z: 1, y: 66 },
	{ id: 'partner', name: 'Partner', hint: 'A second tune that fits around the first.', styles: ['Harmony', 'Slow line', 'Answers', 'Dance'], inst: 'violin', z: 1, y: 74 },
	{ id: 'free', name: 'Free hand', hint: 'A new tune in the shape you draw. It always fits.', styles: ['Steady', 'Slow', 'Quick', 'Skippy', 'Bluesy'], inst: 'whistle', z: 1, y: 80 },
	{ id: 'chords', name: 'Chords', hint: 'Several notes at once: the harmony behind the tune.', styles: ['Held', 'Pulse', 'Offbeat', 'Strum', 'Stabs'], inst: 'strings', z: 2, y: 60 },
	{ id: 'ripple', name: 'Ripple', hint: 'Chords spilled one note at a time (arpeggios). Fatter reaches wider.', styles: ['Up and down', 'Up', 'Down', 'Broken', 'Harp sweep', 'Rain'], inst: 'harp', z: 2, y: 74 },
	{ id: 'runs', name: 'Runs', hint: 'Fast scales racing through the paint.', styles: ['Zigzag', 'Climb', 'Fall', 'Flourish', 'Slide'], inst: 'violin', z: 2, y: 80 },
	{ id: 'bass', name: 'Bass', hint: 'The floor everything stands on.', styles: ['Long', 'Walking', 'Oom-pah', 'Bounce', 'Drone'], inst: 'dbass', z: 1, y: 43 },
	{ id: 'drums', name: 'Drums', hint: 'Paint low for the big drum, high for cymbals, fat for everything.', styles: ['March', 'Rock', 'Disco', 'Jazz', 'Latin', 'Hip hop'], inst: 'band', z: 4, y: 56 }
]

function compile(stroke, G, lanes = lanesOf(stroke, G)) {
	const out = [], seen = new Map(), gen = GEN[stroke.b]
	for (const L of lanes) {
		const R = (x) => hash(stroke.seed, x, L.i)
		gen(L, G, stroke.s, R, (t, d, m, v, deco) => {
			if (m == null || t < -0.001 || t >= G.T - 0.001) return null
			t = Math.max(0, t); while (m > HIGH + 5) m -= 12; while (m < LOW - 5) m += 12
			const key = Math.round(t * 48) + ':' + Math.round(m * 4) + (stroke.b === 'drums' ? 'd' : ''), had = seen.get(key)
			if (had) { had.v = Math.max(had.v, v * FORCE[stroke.z]); had.d = Math.max(had.d, d); return had }
			const n = { t, d: Math.max(0.05, d), m, v: clamp(v * FORCE[stroke.z], 0.1, 1), l: L.i, deco: !!deco, key }
			seen.set(key, n); out.push(n); return n
		})
	}
	out.sort((a, b) => a.t - b.t || a.m - b.m)
	out.forEach((n, i) => { const was = out[i - 1]; n.up = was?.t === n.t ? was.up + 1 : 0; if (n.up) was.under = true }) // its place in a chord, and whether another note is on top
	if (stroke.b === 'chords') { // for the 8-bit player: the lowest note carries the whole chord, the rest keep quiet
		let low = null
		for (const n of out) if (low && n.t - low.t < 0.13) { n.hush = true; const up = n.m - low.m; if (up > 0 && low.arp.length < 4 && !low.arp.includes(up)) low.arp.push(up) } else { low = n; n.arp = [0] }
	}
	return out
}
const swingTime = (G, t) => {
	if (!G.swing) return t
	const b = Math.floor(t + 1e-6), f = t - b, s = 0.64
	return b + (f < 0.5 ? f * 2 * s : s + (f - 0.5) * 2 * (1 - s))
}
