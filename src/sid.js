// ---- the C64 ----
// A model of that computer's sound chip, the SID 6581: a few crude waves counted out in whole steps, a stepped loudness
// curve and a growling filter. Its music programs changed the settings 50 times a second, and that is where the
// character comes from: chords made by one voice hopping between notes, a buzz that widens and narrows, a crackle of
// noise as a note starts.
const CLOCK = 985248, FRAME = SR / 50, OVER = 4
const PACE = [9, 32, 63, 95, 149, 220, 267, 313, 392, 977, 1954, 3126, 3907, 11720, 19532, 31251] // chip ticks per loudness step, for its 16 speeds
const SMOOTH = Float32Array.from({ length: 64 }, (_, i) => { const x = i - 31.5, w = 0.42 + 0.5 * Math.cos((Math.PI * x) / 32) + 0.08 * Math.cos((TAU * x) / 32); return (w * Math.sin(TAU * x * 0.112)) / (Math.PI * x) })
// play(k) gives frame k's settings: w wave (p pulse, s saw, t triangle, n noise), f pitch in Hz, pw pulse width of 4096,
// cut and res filter, f2 a second oscillator that restarts the first (sync).
function sid(frames, [attack, decay, sustain], play, seam) {
	const fs = SR * OVER, step = CLOCK / fs, x = new Float32Array(frames * FRAME * OVER + 64), out = new Float32Array(frames * FRAME), all = Array.from({ length: frames }, (_, k) => play(k))
	if (seam != null) for (const key of ['f', 'f2']) { // whole waves between the loop's ends, so it repeats without a click
		const turns = all.slice(seam).reduce((s, p) => s + (p[key] || 0) / 50, 0); if (turns) for (const p of all) p[key] *= Math.round(turns) / turns
	}
	let a = 0, b = 0, env = 0, wait = 0, slow = 0, rising = true, reg = 0x7ffff8, lo = 0, mid = 0, hiss = 0, i = 30, every = PACE[attack]
	const floor = sustain * 17, open = TAU / fs / 255, turn = 16777216, last = PACE[decay]
	for (const { w, f, f2 = 0, pw, cut: hzCut, res = 0, sync } of all) {
		const da = (f * turn) / fs, db = (f2 * turn) / fs, cut = hzCut ? 2 * Math.sin((Math.PI * Math.min(hzCut, 16000)) / fs) : 0, damp = 1 / (0.7 + (res / 15) * 1.5), kind = 'pstn'.indexOf(w)
		for (let j = 0; j < FRAME * OVER; j++) {
			const was = a; a += da
			if (kind === 3 && ((a / 1048576) | 0) !== ((was / 1048576) | 0)) {
				reg = ((reg << 1) | (((reg >> 22) ^ (reg >> 17)) & 1)) & 0x7fffff
				hiss = ((reg >> 11) & 2048) | ((reg >> 10) & 1024) | ((reg >> 7) & 512) | ((reg >> 5) & 256) | ((reg >> 4) & 128) | ((reg >> 1) & 64) | ((reg << 1) & 32) | ((reg << 2) & 16)
			}
			if (a >= turn) a -= turn
			if (db) { b += db; if (b >= turn) { b -= turn; if (sync) a = (b / db) * da } }
			const acc = a | 0, y = kind === 0 ? (acc >> 12 >= pw ? 4095 : 0) : kind === 1 ? acc >> 12 : kind === 3 ? hiss : ((acc & 0x800000 ? ~acc : acc) >> 11) & 0xfff
			for (wait += step; wait >= every; ) {
				wait -= every
				if (rising) { if (++env === 255) { rising = false; every = last } } else if (env > floor && ++slow >= (env > 93 ? 1 : env > 54 ? 2 : env > 26 ? 4 : env > 14 ? 8 : env > 6 ? 16 : 30)) { slow = 0; env-- }
			}
			let v = ((y - 2048) * env) / 522240
			if (cut) { const c = cut + open * (330 * env + 51000 * lo); mid += c * (v - lo - damp * mid); lo += c * mid; v = lo } // louder opens the filter: the 6581's growl
			x[i++] = v
		}
	}
	let dc = 0, soft = 0
	for (let n = 0, at = 0; n < out.length; n++, at += OVER) { let s = 0; for (let t = 0; t < 32; t++) s += SMOOTH[t] * (x[at + t] + x[at + 63 - t]); dc += 0.0025 * (s - dc); soft += 0.86 * (s - dc - soft); out[n] = soft }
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
