// The players. Most are recordings (see audio.js); the C64 (sid.js) and the synthesizer below are computed here, sample by sample.
const SR = 44100, TAU = Math.PI * 2
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12)
function rand(seed) {
	let a = (seed * 2654435761) >>> 0 || 1
	return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}
// r release (seconds), g loudness, wet reverb, ring: keeps sounding this long after a short note,
// loose: how far (semitones) it may reach for another recording, so repeated notes differ, exact: plays without human timing.
const INSTRUMENTS = [
	{ id: 'piano', name: 'Piano', r: 0.2, g: 0.71, wet: 0.16, loose: 2 },
	{ id: 'musicbox', name: 'Music box', r: 0.5, g: 1.5, wet: 0.3, ring: 1.8, loose: 1.5 },
	{ id: 'harpsi', name: 'Harpsichord', r: 0.12, g: 0.95, wet: 0.2, loose: 2 },
	{ id: 'guitar', name: 'Guitar', r: 0.2, g: 1, wet: 0.16, loose: 2 },
	{ id: 'harp', name: 'Harp', r: 0.8, g: 0.8, wet: 0.28, ring: 2.4, loose: 2 },
	{ id: 'dbass', name: 'Double bass', r: 0.12, g: 1.15, wet: 0.08, loose: 1 },
	{ id: 'violin', name: 'Violin', r: 0.16, g: 0.72, wet: 0.3, loose: 1 },
	{ id: 'strings', name: 'Strings', r: 0.36, g: 0.72, wet: 0.28, loose: 1 },
	{ id: 'flute', name: 'Flute', r: 0.12, g: 0.8, wet: 0.3, loose: 1 },
	{ id: 'clarinet', name: 'Clarinet', r: 0.1, g: 0.75, wet: 0.26, loose: 1 },
	{ id: 'trumpet', name: 'Trumpet', r: 0.11, g: 0.78, wet: 0.28, loose: 1 },
	{ id: 'choir', name: 'Choir', r: 0.36, g: 0.62, wet: 0.4, loose: 1 },
	{ id: 'organ', name: 'Organ', r: 0.12, g: 0.64, wet: 0.36, loose: 0 },
	{ id: 'accordion', name: 'Accordion', r: 0.09, g: 0.64, wet: 0.16, loose: 0 },
	{ id: 'marimba', name: 'Marimba', r: 0.3, g: 1.05, wet: 0.2, ring: 1.2, loose: 2 },
	{ id: 'bells', name: 'Bells', r: 1, g: 0.7, wet: 0.36, ring: 3, loose: 0 },
	{ id: 'synth', name: 'Synth', r: 0.18, g: 0.7, wet: 0.2, exact: true, make: (b, m) => analog(b === 'bass' ? 'bass' : b === 'chords' ? 'pad' : b === 'ripple' || b === 'runs' ? 'pluck' : 'lead', m) },
	{ id: 'chip', name: '8-bit', r: 0.09, g: 0.68, wet: 0.03, exact: true, make: (b, m, arp) => chip(b, m, arp) },
	{ id: 'whistle', name: 'Whistling', r: 0.1, g: 0.75, wet: 0.3, loose: 0, wobble: true },
	{ id: 'cats', name: 'Cats', r: 0.1, g: 0.85, wet: 0.2, ring: 0.7, loose: 5 }
]
const INST = Object.fromEntries(INSTRUMENTS.map((i) => [i.id, i]))
const KITS = [
	{ id: 'band', name: 'Drum kit', g: 0.71, wet: 0.1 },
	{ id: 'machine', name: 'Drum machine', g: 1, wet: 0.07, exact: true },
	{ id: 'orchestra', name: 'Orchestra', g: 1.05, wet: 0.32, tuned: true },
	{ id: 'hands', name: 'Claps, shakers', g: 1, wet: 0.16 },
	{ id: 'kitchen', name: 'Pots and pans', g: 0.9, wet: 0.14 },
	{ id: 'sid', name: '8-bit drums', g: 1.05, wet: 0.03, exact: true, make: (r) => { const [frames, decay, play] = BEATS_8[r]; return { ch: [ease(sid(frames, [0, decay, 0], play))] } } }
]
const KIT = Object.fromEntries(KITS.map((k) => [k.id, k]))

const ease = (o, sec = 0.02) => { const n = Math.floor(sec * SR); for (let i = 0; i < n; i++) o[o.length - 1 - i] *= i / n; return o }
// Steady sounds return a loop, so notes can last as long as they like. Its end melts into the moment before its start.
function hold(ch, pre, loop, melt = 0.3) {
	const X = Math.floor(melt * SR), a = Math.floor(pre * SR), end = Math.floor((pre + loop) * SR), C = Math.cos(Math.PI / 2 / X), S = Math.sin(Math.PI / 2 / X)
	for (const o of ch) for (let i = 0, c = 1, s = 0; i < X; i++) { o[end - X + i] = o[end - X + i] * c + o[a - X + i] * s; const was = c; c = c * C - s * S; s = s * C + was * S } // c and s: cosine and sine, turned a little further each time
	return { ch, loop: [pre, pre + loop] }
}
// The synthesizer: detuned saws and a square an octave below, through a four-stage filter that closes after each attack.
// osc: [detune in cents, loudness, place −1…1]; cut: the filter in Hz over time.
const DESK = {
	lead: { osc: [[-19.5, 0.6, -0.8], [-11, 0.62, 0.7], [-4, 0.66, -0.45], [0, 1, 0], [4.3, 0.66, 0.45], [11.5, 0.62, -0.7], [20, 0.6, 0.8]], sub: 0.35, bite: 0.7, cut: (f, t) => 1300 + f * 4 + (4200 + f * 3) * Math.exp(-t / 0.24) },
	pad: { osc: [[-13, 1, -0.9], [-5, 0.8, 0.5], [6, 0.8, -0.5], [14, 1, 0.9]], sub: 0.5, bite: 0.5, cut: (f, t) => 700 + f * 2 + 2600 * Math.exp(-t / 0.4) * (1 - Math.exp(-t / 0.02)) },
	pluck: { osc: [[-8, 1, -0.6], [0, 0.8, 0], [9, 1, 0.6]], sub: 0.3, bite: 1.6, cut: (f, t) => 350 + f * 1.6 + 7500 * Math.exp(-t / 0.085), amp: (t) => 0.22 + 0.78 * Math.exp(-t / 0.22) },
	bass: { osc: [[-6, 1, 0], [6, 1, 0]], sub: 1.1, bite: 2.3, cut: (f, t) => 170 + f * 2.5 + 2400 * Math.exp(-t / 0.13), amp: (t) => 0.75 + 0.25 * Math.exp(-t / 0.2) }
}
const BEND = Float64Array.from({ length: 2050 }, (_, i) => Math.tanh(i / 256 - 4)) // read between its steps; nothing in the synthesizer gets as far as 4
function analog(patch, m) {
	const P = DESK[patch], f = hz(m), fs = SR * 2, N = Math.ceil(2.7 * SR), R = rand(m + 7), stereo = patch !== 'bass', L = new Float32Array(N), Rt = new Float32Array(N)
	const gain = (256 * 0.9) / Math.sqrt(P.osc.reduce((s, o) => s + o[1] * o[1], 0)), sub = P.sub * 0.6 * gain, bite = P.bite * 256 // 256 and 1024: loudness counted in steps of BEND
	let l = 1024 + sub, r = l, dl = 0, dr = 0, g = 0, h = 0, g2 = 0, g3 = 0, g4 = 0, amp = 1, pl = 0, pr = 0, a0 = 0, a1 = 0, a2 = 0, a3 = 0, b0 = 0, b1 = 0, b2 = 0, b3 = 0
	// The waves are straight lines with a jump now and then. All lines together are one line, l and r, and only the jumps are worked out one by one, rounded, so they do not whistle.
	const jl = new Float64Array(64), jr = new Float64Array(64), jumps = [{ at: fs / f, every: fs / f, left: -sub, right: -sub, turn: -1 }] // the square goes down, up, down
	for (const [c, loud, p] of P.osc) {
		const d = (f * Math.pow(2, (c + R() * 2 - 1) / 1200)) / fs, x = R(), left = gain * loud * Math.cos(((p + 1) * Math.PI) / 4), right = gain * loud * Math.sin(((p + 1) * Math.PI) / 4)
		l += left * (2 * x - 1); r += right * (2 * x - 1); dl += 2 * d * left; dr += 2 * d * right
		jumps.push({ at: (1 - x) / d, every: 1 / d, left: -left, right: -right, turn: 1 })
	}
	for (let i = 0; i < N * 2; i++) {
		if (!(i & 31)) {
			const t = i / fs; g = 1 - Math.exp((-TAU * Math.min(P.cut(f, t), 18000)) / fs); h = 1 - g; g2 = g * g; g3 = g2 * g; g4 = g3 * g; amp = P.amp ? P.amp(t) : 1
			for (const J of jumps) for (; J.at <= i + 33; J.at += J.every, J.left *= J.turn, J.right *= J.turn) {
				const n = Math.ceil(J.at), a = (n - J.at) ** 2, b = (1 - n + J.at) ** 2, c = 2 - a - b, j = (n - 1) & 63, k = n & 63, e = (n + 1) & 63
				jl[j] += J.left * a; jl[k] += J.left * c; jl[e] += J.left * b; jr[j] += J.right * a; jr[k] += J.right * c; jr[e] += J.right * b
			}
			if (!i) { l += jl[0]; r += jr[0]; jl[0] = jr[0] = 0 }
		}
		// Four times a += g * (what comes in - a), one stage after the other, written so that the processor waits least.
		const j = (i + 1) & 63; l += dl + jl[j]; jl[j] = 0
		const x = l - bite * a3, k = x | 0, y = BEND[k] + (x - k) * (BEND[k + 1] - BEND[k]), p = a1 + g * a0, q = a2 + g * p
		a3 = h * (a3 + g * q) + g4 * y; a2 = h * q + g3 * y; a1 = h * p + g2 * y; a0 = h * a0 + g * y
		if (i & 1) L[i >> 1] = (a3 + pl) * amp; else pl = a3
		if (!stereo) continue
		r += dr + jr[j]; jr[j] = 0
		const v = r - bite * b3, n = v | 0, w = BEND[n] + (v - n) * (BEND[n + 1] - BEND[n]), s = b1 + g * b0, u = b2 + g * s
		b3 = h * (b3 + g * u) + g4 * w; b2 = h * u + g3 * w; b1 = h * s + g2 * w; b0 = h * b0 + g * w
		if (i & 1) Rt[i >> 1] = (b3 + pr) * amp; else pr = b3
	}
	return hold(stereo ? [L, Rt] : [L], 0.9, 1.8)
}

// Even out loudness, as the ear weighs it: the loudest quarter second of every sound lands on the level its pitch calls for.
const LEVEL = [[36, -16], [60, -15], [72, -14.3], [84, -13.4], [96, -12]], ROLE_LEVEL = { K: -14.5, S: -15.6, H: -21.5, R: -23, C: -14.4, T: -15.2, U: -15.6, V: -16 }
function levelAt(m) { let a = LEVEL[0], b = a; for (const p of LEVEL) { b = p; if (p[0] >= m) break; a = p } return b[0] === a[0] ? a[1] : a[1] + (b[1] - a[1]) * clamp((m - a[0]) / (b[0] - a[0]), 0, 1) }
function heard(ch, sec) {
	const W = Math.min(ch[0].length, Math.floor(sec * SR)), H = Math.max(1, W >> 2), sums = []
	for (const c of ch) {
		let x1 = 0, x2 = 0, y1 = 0, y2 = 0, z1 = 0, z2 = 0, e = 0, n = 0
		for (let i = 0; i < c.length; i++) {
			const x = c[i], y = 1.5308412300503478 * x - 2.6509799951547297 * x1 + 1.169079079921587 * x2 + 1.6636551132560204 * y1 - 0.7125954280732254 * y2
			const z = y - 2 * y1 + y2 + 1.9891696736297957 * z1 - 0.9891990357870394 * z2
			x2 = x1; x1 = x; y2 = y1; y1 = y; z2 = z1; z1 = z; e += z * z
			if ((i + 1) % H === 0) { sums[n] = (sums[n] || 0) + e / ch.length; n++; e = 0 }
		}
	}
	let best = 0; for (let i = 0; i + 4 <= Math.max(4, sums.length); i++) best = Math.max(best, (sums[i] || 0) + (sums[i + 1] || 0) + (sums[i + 2] || 0) + (sums[i + 3] || 0))
	return 10 * Math.log10(best / (H * 4) + 1e-12)
}
function level(ch, target, sec = 0.25) {
	let top = 0; for (const c of ch) for (let i = 0; i < c.length; i++) { const v = Math.abs(c[i]); if (v > top) top = v }
	const k = Math.min(Math.pow(10, (target - heard(ch, sec)) / 20), 1.6 / (top || 1))
	for (const c of ch) for (let i = 0; i < c.length; i++) c[i] *= k
	return ch
}
// A computed sound's name: who/brush/pitch/chord, or kit/drum.
function computeSample(key) {
	const [id, a, m, arp] = key.split('/')
	if (KIT[id]) { const s = KIT[id].make(a); level(s.ch, ROLE_LEVEL[a], 0.06); return s }
	const s = INST[id].make(a, +m, arp ? arp.split('.').map(Number) : [0]); level(s.ch, levelAt(+m)); s.root = +m; return s
}
