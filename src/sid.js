// ---- the C64 ----
// A model of that computer's sound chip, the SID 6581: a few crude waves counted out in whole steps, a stepped loudness
// curve and a growling filter. Its music programs changed the settings 50 times a second, and that is where the
// character comes from: chords made by one voice hopping between notes, a buzz that widens and narrows, a crackle of
// noise as a note starts.
const CLOCK = 985248, FRAME = SR / 50, OVER = 4
const PACE = [9, 32, 63, 95, 149, 220, 267, 313, 392, 977, 1954, 3126, 3907, 11720, 19532, 31251] // chip ticks per loudness step, for its 16 speeds
const SMOOTH = Float32Array.from({ length: 64 }, (_, i) => { const x = i - 31.5, w = 0.42 + 0.5 * Math.cos((Math.PI * x) / 32) + 0.08 * Math.cos((TAU * x) / 32); return (w * Math.sin(TAU * x * 0.112)) / (Math.PI * x) })
// The same filter by two shorter ways. A pulse, a triangle or noise stands still between its jumps, so only they need work: JUMP is what one adds to each step of the sound it reaches.
const JUMP = Float64Array.from({ length: 67 }, (_, q) => { let s = 0; for (let t = Math.max(0, q - 3); t <= Math.min(63, q); t++) s += SMOOTH[Math.min(t, 63 - t)]; return s })
// A voice behind the chip's own filter has little left up high, and a saw not much more. For them every second tick is enough: with its neighbours added up 1 5 10 10 5 1, HALF, the first 15 of 30, does the rest.
const HALF = new Float64Array(15)
for (let k = 0; k < 64; k++) { const f = (TAU * (k + 0.5)) / 256; let h = 0; for (let t = 0; t < 32; t++) h += SMOOTH[t] * Math.cos(f * (31.5 - t)); for (let t = 0; t < 15; t++) HALF[t] += (h * Math.cos(f * (29 - 2 * t))) / Math.cos(f / 2) ** 5 / 1024 }
// The chip's state S goes from frame to frame. What happens now and then: the noise moves on, the loudness takes a step.
const TURN = 16777216, STEP = CLOCK / SR / OVER, OPEN = TAU / SR / OVER / 255, TICKS = FRAME * OVER
function rattle(S) {
	const r = (S.reg = ((S.reg << 1) | (((S.reg >> 22) ^ (S.reg >> 17)) & 1)) & 0x7fffff)
	S.hiss = ((r >> 11) & 2048) | ((r >> 10) & 1024) | ((r >> 7) & 512) | ((r >> 5) & 256) | ((r >> 4) & 128) | ((r >> 1) & 64) | ((r << 1) & 32) | ((r << 2) & 16)
}
function swell(S) {
	const e = S.env
	if (S.rising) { if (++S.env === 255) { S.rising = false; S.every = S.last } } else if (e > S.floor && ++S.slow >= (e > 93 ? 1 : e > 54 ? 2 : e > 26 ? 4 : e > 14 ? 8 : e > 6 ? 16 : 30)) { S.slow = 0; S.env-- }
}
const volt = (S, kind, a, edge) => (kind === 0 ? (a >= edge ? 4095 : 0) : kind === 1 ? a >> 12 : kind === 3 ? S.hiss : ((a & 0x800000 ? ~a : a) >> 11) & 0xfff)
const jump = (x, i, by) => { for (let q = i & 3, n = i >> 2; q < 67; q += 4) x[n--] += by * JUMP[q] }
// One frame of a voice that only jumps, into the jumps x.
function hop(S, x, kind, da, edge) {
	let { a, wait, env, every, held } = S, next = 0 // next: where the wave jumps again
	for (let i = 65; i < 65 + TICKS; i++) {
		while (a + da < next && wait + STEP < every && i < 65 + TICKS) { a += da; wait += STEP; i++ }
		if (i === 65 + TICKS) break
		const was = a; a += da; wait += STEP
		if (kind === 3 && a >> 20 !== was >> 20) rattle(S)
		if (a >= TURN) a -= TURN
		if (wait >= every) { wait -= every; swell(S); env = S.env; every = S.every }
		const y = volt(S, kind, a, edge), v = (y - 2048) * env
		next = kind === 0 ? (y ? TURN : edge) : kind === 3 ? ((a >> 20) + 1) << 20 : 0
		if (v !== held) { jump(x, i, v - held); held = v }
	}
	S.a = a; S.wait = wait; S.held = held
}
// One frame of a voice that goes through the filter, into the sums x.
function flow(S, x, kind, da, edge, db, sync, cut, damp) {
	let { a, b, wait, env, every, lo, mid, s0, s1, s2 } = S, c = cut + OPEN * (330 * env + 51000 * lo) // louder opens the filter: the 6581's growl
	const grow = 51000 * OPEN
	for (let i = 57; i < 57 + TICKS; i++) {
		const was = a; a += da; wait += STEP
		if (kind === 3 && a >> 20 !== was >> 20) rattle(S)
		if (a >= TURN) a -= TURN
		if (db) { b += db; if (b >= TURN) { b -= TURN; if (sync) a = (b / db) * da } }
		if (wait >= every) { wait -= every; swell(S); env = S.env; every = S.every; c = cut + OPEN * (330 * env + 51000 * lo) }
		let z = ((volt(S, kind, a, edge) - 2048) * env) / 522240
		if (cut) { const d = z - damp * mid - lo, p = c * mid, q = c * c * d; mid += c * d; z = lo = lo + p + q; c = c + grow * p + grow * q } // mid += c * d, lo += c * mid, c follows lo; written so that the processor waits least
		if (i & 1) { s0 += 5 * z; s1 += 10 * z; s2 = z } else { x[i >> 1] = s0 + z; s0 = s1 + 10 * z; s1 = s2 + 5 * z }
	}
	Object.assign(S, { a, b, wait, lo, mid, s0, s1, s2 })
}
// And x into the sound from step n on, without what is too low or too high to hear.
function smooth(S, x, out, n, many) {
	let { sum, dc, soft } = S
	for (let k = 0; k < many; k++, n++) {
		let s = 0
		if (S.jumpy) s = (sum += x[k]) / 522240; else for (let t = 0, i = 2 * k, j = i + 29; t < 15; t++) s += HALF[t] * (x[i++] + x[j--])
		if (n < 0) continue
		dc += 0.0025 * (s - dc); soft += 0.86 * (s - dc - soft); out[n] = soft
	}
	S.sum = sum; S.dc = dc; S.soft = soft
}
// play(k) gives frame k's settings: w wave (p pulse, s saw, t triangle, n noise), f pitch in Hz, pw pulse width of 4096,
// cut and res filter, f2 a second oscillator that restarts the first (sync).
function sid(frames, [attack, decay, sustain], play, seam) {
	const fs = SR * OVER, out = new Float32Array(frames * FRAME), all = Array.from({ length: frames }, (_, k) => play(k))
	if (seam != null) for (const key of ['f', 'f2']) { // whole waves between the loop's ends, so it repeats without a click
		const turns = all.slice(seam).reduce((s, p) => s + (p[key] || 0) / 50, 0); if (turns) for (const p of all) p[key] *= Math.round(turns) / turns
	}
	const jumpy = all.every((p) => !p.cut && p.w !== 's'), size = jumpy ? FRAME : 2 * FRAME, x = new Float64Array(size + 32)
	const S = { jumpy, a: 0, b: 0, wait: 0, env: 0, slow: 0, rising: true, every: PACE[attack], last: PACE[decay], floor: sustain * 17, reg: 0x7ffff8, hiss: 0, held: 0, lo: 0, mid: 0, s0: 0, s1: 0, s2: 0, sum: 0, dc: 0, soft: 0 }
	all.forEach(({ w, f, f2 = 0, pw = 0, cut = 0, res = 0, sync }, k) => {
		const kind = 'pstn'.indexOf(w), da = (f * TURN) / fs, edge = Math.ceil(pw) * 4096
		if (jumpy) hop(S, x, kind, da, edge); else flow(S, x, kind, da, edge, (f2 * TURN) / fs, sync, cut && 2 * Math.sin((Math.PI * Math.min(cut, 16000)) / fs), 1 / (0.7 + (res / 15) * 1.5))
		smooth(S, x, out, k * FRAME - 8, FRAME); x.copyWithin(0, size, size + 32).fill(0, 32) // a tick reaches into the next frame
	})
	if (jumpy) jump(x, 65, -S.held); else { x[29] = S.s0; x[30] = S.s1 }
	smooth(S, x, out, out.length - 8, 8)
	return out
}
const zig = (x) => 4 * Math.abs(x + 0.25 - Math.floor(x + 0.75)) - 1 // a triangle between −1 and 1, starting at 0
const HEAD = 48, ROUND = 96 // frames before the loop, and in it; every wobble below fits ROUND a whole number of times
const shake = (k, cents, from = 14) => (k < from ? 0 : (cents / 100) * zig((k - HEAD) / 8) * Math.min(1, (k - from) / 12))
const NOISE = 3840, fade = (k, n) => Math.exp(-k / n)
// One patch per brush, the way a C64 tune gives each voice its own.
const PATCHES = {
	tune: (m) => [[0, 9, 10], (k) => (k ? { w: 'p', f: hz(m + (k === 1 ? 12 : shake(k, 28))), pw: 1330 + 980 * zig(k / 48) } : { w: 'n', f: NOISE })],
	fancy: (m) => [[0, 8, 7], (k) => ({ w: 'p', f: hz(m + (k < 2 ? 12 : shake(k, 22))), pw: 760 + 330 * zig(k / 24) })],
	shadow: (m) => [[1, 8, 6], (k) => ({ w: 'p', f: hz(m + shake(k, 18)), pw: 420 + 120 * zig(k / 96) })],
	partner: (m) => [[2, 9, 9], (k) => ({ w: 's', f: hz(m + shake(k, 24)), cut: 1500 + hz(m) * 2 + 900 * zig(k / 96), res: 9 })],
	free: (m) => [[0, 9, 10], (k) => ({ w: 's', sync: true, f2: hz(m + shake(k, 30, 10)), f: hz(m + 11 + 17 * fade(k, 9) + 5 * zig(k / 48)) })],
	chords: (m, arp) => [[0, 9, 8], (k) => ({ w: 'p', f: hz(m + arp[k % arp.length]), pw: 1500 + 1100 * zig(k / 96) })],
	ripple: (m) => [[0, 10, 0], (k) => ({ w: 'p', f: hz(m + (k ? 0 : 12)), pw: 1000 + 700 * zig(k / 24), cut: 700 + hz(m) * 1.5 + 6000 * fade(k, 8), res: 9 }), 70],
	runs: (m) => [[0, 8, 6], (k) => ({ w: 's', f: hz(m + (k ? 0 : 12)), cut: 1600 + hz(m) * 2 + 5000 * fade(k, 7), res: 11 })],
	bass: (m) => [[0, 9, 9], (k) => (k ? { w: k === 1 ? 't' : 'p', f: hz(m + (k === 1 ? 12 : 0)), pw: 1500 + 900 * zig(k / 48), cut: 330 + hz(m) * 2.2 + 3200 * fade(k, 6), res: 13 } : { w: 'n', f: 2400 })]
}
const drop = (from, by, low) => (k) => Math.max(low, from * Math.pow(by, k))
const BEATS_8 = { // wave and pitch, frame by frame
	K: [14, 7, (k) => (k ? { w: k < 3 ? 'p' : 't', f: drop(330, 0.62, 42)(k - 1), pw: 2048 } : { w: 'n', f: 2600 })],
	S: [22, 8, (k) => (k === 1 || k === 2 ? { w: 'p', f: 270 - 60 * k, pw: 2048 } : { w: 'n', f: k ? Math.max(1500, 2900 - k * 90) : NOISE })],
	H: [8, 4, () => ({ w: 'n', f: NOISE })],
	R: [20, 8, () => ({ w: 'n', f: NOISE })],
	C: [105, 11, (k) => ({ w: 'n', f: k ? Math.max(1300, 3300 - k * 26) : NOISE })],
	T: [24, 8, (k) => (k ? { w: k < 3 ? 'p' : 't', f: drop(230, 0.88, 62)(k), pw: 2048 } : { w: 'n', f: 2200 })],
	U: [22, 8, (k) => (k ? { w: k < 3 ? 'p' : 't', f: drop(310, 0.88, 84)(k), pw: 2048 } : { w: 'n', f: 2400 })],
	V: [20, 8, (k) => (k ? { w: k < 3 ? 'p' : 't', f: drop(420, 0.88, 112)(k), pw: 2048 } : { w: 'n', f: 2700 })]
}
function chip(patch, m, arp) {
	const [adsr, play, once] = PATCHES[patch](m, arp)
	return once ? { ch: [ease(sid(once, adsr, play))] } : { ch: [sid(HEAD + ROUND, adsr, play, HEAD)], loop: [HEAD / 50, (HEAD + ROUND) / 50] }
}
