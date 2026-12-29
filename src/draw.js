// ---- drawing ----
const glc = $('paint')
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
const mix = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k)
// Each brush's oil colour, the second colour streaked through it, its notes, how loaded the brush is, how much light a note throws.
const OILS = Object.fromEntries(Object.entries({
	tune: ['#dd2f12', '#ff8a1e', '#ffe3c2', 1, 1], fancy: ['#cf1767', '#ff6f9c', '#ffdfeb', 1, 0.8], shadow: ['#5a33c6', '#a27bff', '#e9e1ff', 0.95, 0.7],
	partner: ['#ea9006', '#ffd63f', '#fff6d2', 1, 0.8], free: ['#7ea80e', '#dbe63c', '#fbffd4', 1, 1], chords: ['#1a45cc', '#3d92ff', '#c9dfff', 0.94, 0.3],
	ripple: ['#07929f', '#41e3d0', '#dafffa', 0.95, 0.6], runs: ['#0b8748', '#6cdb6a', '#e0ffdf', 0.97, 0.55], bass: ['#87391b', '#d97a32', '#ffd3a1', 0.97, 0.5],
	drums: ['#7d849c', '#d9d3c6', '#fffbf2', 0.7, 0.5]
}).map(([k, [a, b, c, load, power]]) => [k, { c1: rgb(a), c2: rgb(b), pale: rgb(c), bed: rgb(a).map((x) => x * 0.5), load, power }]))
// Every mood has its own sky: top, bottom, accent, lamp and playhead light, by night and by day.
const SKIES = Object.fromEntries(Object.entries({
	sunny: ['#1c4266 #6b3f18 #f0ad45', '#bcdcf2 #ffe2a8 #ffc65c', [1.04, 0.98, 0.88], [1, 0.8, 0.46]],
	sad: ['#16233f #2f4358 #7da3c9', '#bccadb #dde4ea #8fadcb', [0.9, 0.97, 1.08], [0.72, 0.86, 1]],
	dreamy: ['#2b1c5a #6a2c5e #d49af0', '#d2c5f3 #fad3e2 #bd9cf2', [1.0, 0.94, 1.06], [1, 0.7, 0.95]],
	folk: ['#123c32 #57491a #b5c655', '#c0dcc6 #f0e2a6 #a9c45f', [1.0, 1.0, 0.9], [1, 0.88, 0.5]],
	desert: ['#2b1d55 #8a3a1c #ff9548', '#dcc8ea #ffc794 #f79350', [1.06, 0.95, 0.88], [1, 0.62, 0.32]],
	jazzy: ['#46102c #0b3a44 #e4546a', '#f0c3ce #bfdce0 #e47f90', [1.02, 0.95, 0.95], [1, 0.62, 0.58]]
}).map(([k, [night, day, lamp, beam]]) => [k, { night, day, lamp, beam }]))

let P = null, V = null, quality = 1, pinned = false // the painter, the big view, and how finely it is drawn
let W = 0, H = 0, dpr = 1, geo = null, page = document.createElement('canvas'), stale = true, bare = true, lit = true, C = {}, night = true
let lag = 0, house = 0, beatHit = 0, last = 0, slow = 0, sparks = []
let lively = 2, clock = 40, creep = 0, tick3 = 0, paced = false, tuneLine = null, noteList = null, pokes = [], owed = 0 // how much moves (2 all, 1 less, 0 nothing), the world's own time, and knocks on the wet paint
const alive = () => V && lively > 0 && !still.matches, rowOfY = (y) => clamp(Math.floor(y / geo.rowH), 0, geo.rows - 1)
function readColours() {
	const probe = $('say'), out = {}
	for (const k of ['wall', 'text', 'muted', ...BRUSHES.map((b) => b.id)]) { probe.style.color = `var(--${k})`; out[k] = getComputedStyle(probe).color }
	probe.style.color = ''
	const changed = JSON.stringify(out) !== JSON.stringify(C); C = out
	night = +C.text.match(/[\d.]+/)[0] > (C.text.startsWith('rgb') ? 128 : 0.5)
	return changed
}
const grid = (W, H, rows, edge, inner, top, foot, inset) => {
	const padX = edge + inner, cpr = CELLS / rows, rowH = H / rows
	return { W, H, rows, edge, padX, cpr, rowH, ppc: (W - padX * 2) / cpr, top, foot, inset, pps: (rowH - top - foot - inset * 2) / (HIGH - LOW) }
}
function layout() {
	const r = $('stage').getBoundingClientRect(); W = r.width; H = r.height; dpr = Math.min(2, devicePixelRatio || 1)
	if (W < 50 || H < 50) return
	const rows = W / CELLS >= 30 && H < W * 0.32 ? 1 : W >= 620 ? 2 : 4, edge = W < 620 ? 8 : 16, inner = W < 620 ? 7 : 14
	const ppc = (W - (edge + inner) * 2) / (CELLS / rows), words = G.score.words && ppc / 2 > 17 && H / rows > 96
	geo = { ...grid(W, H, rows, edge, inner, 17, words ? 25 : 7, 9), words, big: ppc > 62 }
	for (const c of [canvas, page]) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr) }
	if (P) { V?.free(); V = null; try { V = P.view(W, H, dpr * quality, true); glc.width = Math.max(V.pw, 480); glc.height = Math.max(V.ph, 220); glc.style.width = (W * glc.width) / V.pw + 'px'; glc.style.height = (H * glc.height) / V.ph + 'px' } catch { P = null } }
	bare = stale = true; placePill(); need()
}
const rowOf = (u) => clamp(Math.floor(u / geo.cpr), 0, geo.rows - 1)
const X = (u, r = rowOf(u)) => geo.padX + (u - r * geo.cpr) * geo.ppc
const Y = (p, r) => r * geo.rowH + geo.top + geo.inset + (HIGH - p) * geo.pps
const panel = (r) => [geo.edge, r * geo.rowH + geo.top, geo.W - geo.edge * 2, geo.rowH - geo.top - geo.foot]
const at = (x, y, lock) => {
	const r = lock ?? clamp(Math.floor(y / geo.rowH), 0, geo.rows - 1)
	return { r, u: clamp(r * geo.cpr + (x - geo.padX) / geo.ppc, r * geo.cpr + 0.13, (r + 1) * geo.cpr - 0.13), p: clamp(HIGH - (y - r * geo.rowH - geo.top - geo.inset) / geo.pps, LOW, HIGH) }
}
const onRuler = (y, r) => y - r * geo.rowH < geo.top
const noteH = () => clamp(geo.pps * 2, 3.8, 13)
function box(n) { // where a note sits on the page
	const u = n.t / G.bpc, r = rowOf(u), end = Math.min((n.t + n.d) / G.bpc, (r + 1) * geo.cpr)
	return { r, x: X(u, r), y: Y(n.m, r), w: Math.max(3, (end - u) * geo.ppc - 2) }
}
// Wide strokes lie at the bottom, so thin ones stay visible and easy to pick.
const ordered = (list) => [...list].sort((a, b) => b.z - a.z || Z.indexOf(a.b) - Z.indexOf(b.b)), inOrder = () => ordered(strokes)
const reachOf = (st) => { const r = Math.max(4.5, SIZES[st.z] * geo.pps); return [r, Math.min(r, geo.ppc * 0.42)] }

function trail(st, row, k = 1) { // the painted line in pixels, rounded where the hand turned; k: how much of it is painted so far
	const P = (k < 1 ? st.pts.slice(0, Math.max(2, Math.ceil(k * st.pts.length))) : st.pts).map(([u, p]) => [X(u, row), Y(p, row)]), xs = P.map((p) => p[0])
	if (Math.max(...xs) - Math.min(...xs) < geo.ppc * 0.2) return [[P[0][0] - geo.ppc * 0.3, P[0][1]], [P[0][0] + geo.ppc * 0.3, P[P.length - 1][1] + 0.01]]
	const out = [P[0]]
	for (let i = 1; i < P.length - 1; i++) {
		const a = out[out.length - 1], b = P[i], c = [(P[i][0] + P[i + 1][0]) / 2, (P[i][1] + P[i + 1][1]) / 2], n = clamp(Math.round(Math.hypot(c[0] - a[0], c[1] - a[1]) / 5), 1, 6)
		for (let j = 1; j <= n; j++) { const k = j / n, l = 1 - k; out.push([l * l * a[0] + 2 * l * k * b[0] + k * k * c[0], l * l * a[1] + 2 * l * k * b[1] + k * k * c[1]]) }
	}
	out.push(P[P.length - 1]); return out
}
function rowsOf(st) { const us = st.pts.map((p) => p[0]), out = []; for (let r = rowOf(Math.min(...us)); r <= rowOf(Math.max(...us)); r++) out.push(r); return out }
// Every brush leaves its own kind of note: [centre x, centre y, half width, half height, shape]
function shapeOf(b, n, q, h) {
	const bar = (k, hh) => [q.x + q.w / 2, q.y, q.w / 2, hh, k]
	if (b === 'tune') return bar(0, h / 2)
	if (b === 'fancy') return n.deco ? [q.x + h * 0.6, q.y, h * 0.6, h * 0.66, 1] : bar(9, h / 2)
	if (b === 'shadow') return bar(2, h * 0.6)
	if (b === 'partner') return bar(3, h * 0.78)
	if (b === 'free') return bar(4, h * 0.52)
	if (b === 'chords') return bar(5, h * 0.4)
	if (b === 'ripple') return [q.x + h * 0.5, q.y, h * 0.55, h * 0.55, 6]
	if (b === 'runs') return [q.x + h * 0.6, q.y, h * 0.62, h * 0.66, 7]
	if (b === 'bass') return bar(8, h * 0.72)
	const s = h * (0.5 + 0.55 * n.v), [k, a, c] = { K: [6, 0.95, 0.95], S: [5, 0.72, 0.72], H: [0, 0.2, 0.9], R: [10, 0.85, 0.85], C: [11, 1.6, 1.6] }[n.r] || [12, 0.85, 0.85]
	return [q.x + 2, q.y, s * a, s * c, k]
}
function noteMarks(out, st, now) {
	const oil = OILS[st.b], h = noteH(), pop = now && !still.matches, last = {}
	const size = (n) => (pop ? 1 - Math.pow(1 - clamp((now - n.born) / 220, 0, 1), 3) : 1)
	if (st.b === 'ripple' || st.b === 'runs') for (const n of st.notes) { // a thread through the beads
		const q = box(n), x = q.x + h * 0.5, o = last[n.l]
		if (o && o.r === q.r && n.t - o.t < 0.8) { const dx = x - o.x, dy = q.y - o.y; out.push((x + o.x) / 2, (q.y + o.y) / 2, Math.hypot(dx, dy) / 2, 0.8, Math.atan2(dy, dx), 5, 1, 0, ...mix(oil.c2, oil.pale, 0.5), 0.9 * size(n), ...oil.bed, 0) }
		last[n.l] = { x, y: q.y, r: q.r, t: n.t }
	}
	for (const n of st.notes) { const q = box(n), [x, y, a, b, k] = shapeOf(st.b, n, q, h), g = size(n); if (g > 0.02) out.push(x, y, a, b, 0, k, 0.4 + 0.6 * g, 0, ...mix(oil.c2, oil.pale, 0.55 + 0.45 * n.v), g, ...oil.bed, 1.1) }
	return out
}
const GROW = 650, grown = (st, now) => (st.from ? 1 - Math.pow(1 - clamp((now - st.from) / GROW, 0, 1), 2) : 1) // a ready-made version paints itself, stroke by stroke
function lay(V, to, list, now = 0) { // paint first, then every note on top, so nothing hides a note
	for (const st of list) { const oil = OILS[st.b], [r, rx] = reachOf(st), k = grown(st, now); if (k > 0) for (const row of rowsOf(st)) { const [, y, , h] = panel(row); V.stroke(to, trail(st, row, k), r, rx / r, { ...oil, seed: (st.seed % 97) + 1 }, [0, y, geo.W, h]) } }
}
const notesOf = (list, now = 0) => { const m = []; for (const st of [...list].sort((a, b) => Z.indexOf(a.b) - Z.indexOf(b.b))) noteMarks(m, st, now); return m }
function contour() { // the hidden tune as a smooth line, for the ground to follow
	let a = Float32Array.from({ length: 1024 }, (_, i) => (G.mel.findLast((n) => n.t <= (i / 1023) * G.T + 1e-6) || G.mel[0]).m)
	for (let k = 0; k < 3; k++) { const s = a; a = s.map((_, i) => { let e = 0; for (let j = -12; j <= 12; j++) e += s[clamp(i + j, 0, 1023)]; return e / 25 }) }
	return a
}
const ruled = () => ({ uGrid: [geo.padX, geo.ppc, geo.rowH, geo.cpr], uPanel: [geo.edge, geo.top, geo.foot, geo.inset], uPitch: [geo.pps, HIGH] })
const lamp = (mood, amb = night ? 1.15 : 0.98) => ({ ...ruled(), uAmb: amb, uNight: night ? 1 : 0, uLamp: SKIES[mood].lamp, uHeadC: SKIES[mood].beam, uHead: [0, 0, 0, 0], uFrame: 1 })
const wetness = (free, tune = song.tune) => ({ uTime: clock, uPhase: creep, uBend: WORLDS[tune].wave[2], uFree: free, uFinish: WORLDS[tune].finish || [0, 0, 0, 0], uHead: [0, 0, 0, 0] })
const css = (c) => `rgb(${c.map((x) => Math.round(x * 255))})`
function dusk(c, tune, mood, x, y, w, h) { // the sky without WebGL
	const k = c.createLinearGradient(0, y, 0, y + h), s = skyOf(tune, mood); k.addColorStop(0, css(s.uHi)); k.addColorStop(1, css(s.uLo)); c.fillStyle = k; c.fillRect(x, y, w, h)
}
let laid = [], spot = [0, 0, 0] // small pictures that lie side by side on the big canvas, and where the next one goes: x, y, height of this row
function fetchSmall() { for (const [c, x, y, w, h] of laid) c.getContext('2d').drawImage(glc, x, y, w, h, 0, 0, w, h); laid = []; spot = [0, 0, 0] }
let mini = null // the buffers of the last small picture, for the next one of its size
// Paints a small picture with the same oils and copies it into another canvas. `plain` draws it without WebGL.
function picture(out, w, h, g, mood, list, plain, tune = song.tune) {
	const keep = geo; geo = g; out.width = w * 2; out.height = h * 2
	if (P) {
		if (mini?.w !== w || mini.h !== h) { mini?.free(); mini = P.view(w, h, 2) } else mini.wipe('base')
		const v = mini; v.ground(tune, mood && { ...ruled(), ...skyOf(tune, mood), mel: contour(), uTime: 40, uBeat: 0 })
		const look = { ...wetness(0, tune), uFinish: mood ? WORLDS[tune].finish || [0, 0, 0, 0] : [0, 0, 0, 0] }, m = typeof list === 'function' ? list(v) : list ? (lay(v, 'base', list), notesOf(list)) : []
		v.wet('base', look); v.marks(m, look)
		v.light({ ...lamp(mood || 'sunny'), uFrame: mood ? 1 : 0, uFree: 0 })
		if (spot[0] + v.pw > glc.width) spot = [0, spot[1] + spot[2], 0]
		if (spot[1] + v.ph > glc.height) fetchSmall()
		v.show(spot[0], spot[1]); laid.push([out, spot[0], glc.height - spot[1] - v.ph, v.pw, v.ph]); spot[0] += v.pw; spot[2] = Math.max(spot[2], v.ph); lit = true
	} else { const c = out.getContext('2d'); c.scale(2, 2); if (mood) dusk(c, tune, mood, 0, 0, w, h); if (plain) plain(c); else for (const s of list || []) flat(c, s, 1) }
	geo = keep
}

// The flat version, for selection outlines, the brush under the pointer, and browsers without WebGL.
function wash(c, st, colour, alpha, grow = 0) {
	const [r, rx] = reachOf(st), k = (rx + grow) / (r + grow)
	for (const row of rowsOf(st)) {
		c.save(); c.beginPath(); c.rect(...panel(row)); c.clip(); c.globalAlpha = alpha; c.strokeStyle = colour; c.lineWidth = (r + grow) * 2; c.lineCap = c.lineJoin = 'round'
		c.scale(k, 1); c.beginPath(); trail(st, row).forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](p[0] / k, p[1])); c.stroke(); c.restore()
	}
}
function flat(c, st, alpha) {
	wash(c, st, C[st.b], 0.3 * alpha); c.fillStyle = c.strokeStyle = C[st.b]; c.globalAlpha = alpha
	for (const n of st.notes) { const [x, y, a, b, k] = shapeOf(st.b, n, box(n), noteH()); c.beginPath(); if (k === 6 || k === 10) c.arc(x, y, a, 0, TAU); else c.roundRect(x - a, y - b, a * 2, b * 2, k ? 1 : b); c[k === 2 || k === 10 ? 'stroke' : 'fill']() }
	c.globalAlpha = 1
}
const SANS = '"Avenir Next", Avenir, "Nunito Sans", "Segoe UI", system-ui, sans-serif', SERIF = '"Iowan Old Style", "Palatino Linotype", Palatino, Gelasio, Georgia, serif'
// Words sit under their notes. A word that needs more room than its note has pushes the next one along instead of being crushed.
function setWords(c) {
	const list = G.mel.filter((n) => n.word && n.word !== '*'), at = list.map(box); let row = -1, end = 0
	list.forEach((n, i) => {
		const q = at[i], e = at[i + 1], full = c.measureText(n.word).width; if (q.r !== row) { row = q.r; end = -99 }
		let x = Math.max(q.x, end + 2.5); const w = Math.min(full, Math.max((e && e.r === row ? e.x - 3 : W - 5) - x, full * 0.8)); x = Math.min(x, W - 5 - w)
		n.place = [x, (q.r + 1) * geo.rowH - 9, w]; end = x + w
	})
	for (let i = list.length - 1; i > 0; i--) if (at[i - 1].r === at[i].r) list[i - 1].place[0] = Math.min(list[i - 1].place[0], list[i].place[0] - 2.5 - list[i - 1].place[2]) // at the end of a row there is nowhere to push, so the words before it make room
	return list
}
const verse = () => (geo.big ? 15 : geo.ppc > 44 ? 13 : 11.5)
function drawPage() { // what stays put above the paint: bar numbers and words
	const c = page.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H); c.fillStyle = C.muted
	c.font = `600 11px ${SANS}`
	for (let b = 0; b < CELLS / 2; b++) { const r = rowOf(b * 2); c.fillText(b + 1, X(b * 2, r) - 1, r * geo.rowH + geo.top - 5) }
	if (geo.words) { c.font = `italic 500 ${verse()}px ${SERIF}`; for (const n of setWords(c)) c.fillText(n.word, ...n.place) }
	if (!V) { for (let r = 0; r < geo.rows; r++) dusk(c, song.tune, song.mood, ...panel(r)); for (const st of inOrder()) flat(c, st, 1) }
}
const ringLayer = document.createElement('canvas')
function outline(st) {
	if (ringLayer.width !== canvas.width || ringLayer.height !== canvas.height) { ringLayer.width = canvas.width; ringLayer.height = canvas.height }
	const c = ringLayer.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, W, H)
	wash(c, st, night ? '#fff' : '#15161c', 1, 5); c.globalCompositeOperation = 'destination-out'; wash(c, st, '#000', 1, 3)
	cx.setTransform(1, 0, 0, 1, 0, 0); cx.globalAlpha = 1; cx.drawImage(ringLayer, 0, 0); cx.setTransform(dpr, 0, 0, dpr, 0, 0)
}

// Small pictures wait here, by canvas, until frame() has a moment. They borrow the big picture's canvas, so they are painted right before it.
const small = new Map(), later = (c, go, ready) => { small.set(c, [go, ready]); need() }
function paintSmall() { // as many as make up one picture of the gallery
	let area = 0, late = 0
	for (const [c, [go, ready]] of small) {
		try { if (ready && !ready()) { if (++late > 2) break; continue } } catch { small.delete(c); continue } // asking starts a ground, and a few at a time are enough; one that does not work here stays blank
		small.delete(c)
		if (c.isConnected) { go(c); area += c.width * c.height } if (area > 7e4) return fetchSmall()
	}
	fetchSmall(); mini?.free(); mini = null
}
let asked = 0
const need = () => { if (!asked) asked = requestAnimationFrame(frame) }
const dirty = () => { stale = true; need() }
function burst(st, n, q) { // sparks fly off a note as it sounds
	const oil = OILS[st.b], many = n.r ? (n.r === 'C' ? 26 : n.r === 'S' ? 5 : 1) : { tune: 7, fancy: n.deco ? 2 : 6, free: 7, partner: 5, shadow: 4, chords: 1 }[st.b] ?? 2, v = geo.rowH * 0.55
	const fly = (x, y, a, s, life, c, r) => { if (sparks.length < 600) sparks.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, age: 0, life, c, r }) }
	if (WORLDS[song.tune].life.rocket && LEADS.includes(st.b) && !n.deco) { // New Year: every note of the tune is a firework
		const s = skyOf(song.tune, song.mood), y = Math.max(panel(q.r)[1] + 14, q.y - geo.rowH * (0.12 + 0.25 * Math.random())), c = [s.uAcc, oil.c2, oil.pale, [1, 0.5, 0.45]][Math.floor(Math.random() * 4)], k = 18 + Math.round(12 * n.v), out = v * (0.35 + 0.4 * n.v)
		for (let i = 0; i < k; i++) fly(q.x, y, (i / k) * TAU, out * (i % 2 ? 1 : 0.62), 0.6 + 0.5 * Math.random(), i % 2 ? c : oil.pale, 1.3)
		return
	}
	for (let i = 0; i < many; i++) { const a = -Math.PI / 2 + (Math.random() - 0.5) * (n.r === 'C' ? 5 : 2.2), s = v * (0.25 + Math.random() * 0.85); fly(q.x + Math.random() * Math.min(q.w, 10), q.y, a, s, 0.45 + Math.random() * 0.75, Math.random() < 0.4 ? oil.pale : oil.c2, 0.9 + Math.random() * 1.3) }
}
function knock(st, n, q) { // ripples run out from where it sounds
	const big = { K: 74, S: 44, C: 90, T: 60, U: 50, V: 44 }[n.r] || (st.b === 'bass' ? 46 : 26), power = (n.r ? { K: 3.4, S: 2, C: 2.4, H: 0.4, R: 0.6 }[n.r] ?? 2 : 1 + 2.6 * OILS[st.b].power) * (0.3 + n.v) * (n.deco ? 1.5 : 3)
	if (pokes.length < 480) pokes.push(q.x + 3, q.y, big, big, power, 0, 0, 0)
	startle(q.x, q.y, 130 * n.v, n.r === 'K' ? 260 : 80)
}
let stirred = null
function stir(x, y, firm) { // the brush drags the paint along
	if (!alive()) return
	if (stirred) { const dx = clamp((x - stirred[0]) * 0.55, -9, 9), dy = clamp((y - stirred[1]) * 0.55, -9, 9), r = firm ? 34 : 26; if (Math.hypot(dx, dy) > 0.3) { pokes.push(x, y, r, r, firm ? -0.9 : -0.35, 0, -dx * (firm ? 1 : 0.6), dy * (firm ? 1 : 0.6)); startle(x, y, firm ? 90 : 60, 70) } }
	stirred = [x, y]
}
function glowing(dt, playX, row) { // light thrown by everything that is sounding now
	const t = g ? g.ctx.currentTime - (g.ctx.outputLatency || 0) : 0, h = noteH(), glow = [], shining = []
	flashes = flashes.filter((f) => f.time + f.dur + 0.7 > t)
	for (const f of flashes) {
		if (f.time > t) continue
		const { st, n } = f, a = t - f.time, hidden = st.id === -1, q = box(n), oil = OILS[st.b]
		const e = (a < f.dur ? 0.5 + 0.5 * Math.exp(-a / 0.16) : 0.5 * Math.exp(-(a - f.dur) / 0.15)) * (0.5 + 0.5 * n.v)
		if (!f.seen) { f.seen = true; if (a < 0.2 && !still.matches) { if (!hidden) burst(st, n, q); if (alive()) knock(st, n, q); beatHit = Math.max(beatHit, n.r === 'K' ? n.v : LEADS.includes(st.b) && !n.deco ? 0.4 * n.v : 0) } }
		if (e < 0.02) continue
		const x = row === q.r ? clamp(playX, q.x + 2, q.x + Math.max(2, q.w)) : q.x + q.w / 2, R = clamp(geo.rowH * 0.5, 46, 190) * (0.65 + 0.5 * n.v) * (n.r === 'K' ? 1.4 : n.r === 'H' ? 0.6 : 1)
		glow.push(x, q.y, R, R, ...mix(hidden ? SKIES[song.mood].beam : oil.c2, oil.c1, 0.25), e * oil.power * (night ? 2.1 : 0.7))
		if (hidden) continue
		const [sx, sy, sa, sb, k] = shapeOf(st.b, n, q, h), grow = still.matches ? 1.15 : 1 + 0.35 * e
		const glint = (more, c, e) => shining.push(sx, sy, sa * (1 + (grow - 1) * 0.15) + more, sb * grow + more, 0, k, 1, e, ...c, 1, 0, 0, 0, 0)
		if (night) glint(0, mix(oil.c2, oil.pale, 0.45), e); else { glint(3, oil.c1, Math.min(1, e * 1.4)); glint(0, mix(oil.pale, [1, 1, 1], 0.6), 1) } // by day a bright note needs a ring of its own colour
	}
	let sum = 0; for (let i = 7; i < glow.length; i += 8) sum += glow[i]
	const share = Math.min(1, (night ? 3.2 : 1.1) / sum); for (let i = 7; i < glow.length; i += 8) glow[i] *= share // many notes at once share the light, so none is lost in the glare
	const flying = []
	for (const s of sparks) { s.age += dt; s.vy += geo.rowH * 1.5 * dt; s.x += s.vx * dt; s.y += s.vy * dt; const k = 1 - s.age / s.life; if (k > 0) flying.push(s.x, s.y, s.r * (1.4 + Math.hypot(s.vx, s.vy) / 60), s.r, Math.atan2(s.vy, s.vx), 0, 1, k * (night ? 1.3 : 1), ...s.c, 1, 0, 0, 0, 0) }
	sparks = sparks.filter((s) => s.age < s.life)
	return { glow, shining, flying }
}
function frame(now) {
	asked = 0; if (!geo || !begun) return
	if (P && !sure) try { if (!(sure = P.ready(song.tune))) return need() } catch { P = V = null } // the shaders are still being compiled, or do not work here
	const gap = now - last, busy = small.size || playing || painting || press || stale || bare || lit || sparks.length || flashes.length || pokes.length
	if (alive() && gap < (busy ? 12 : 30)) return need() // 60 pictures a second at most, and half that at rest
	if (small.size) { paintSmall(); need(); if (!shown) return void (shown = !small.size) } // at the start they come first, then the big picture
	const dt = clamp(gap, 0, 60) / 1000; last = now; if (paced) lag = Math.max(Math.min(gap / 1000, 0.3), lag * 0.96)
	if (paced && gap < 3000 && !pinned && V) { // keep up on slow machines: coarser paint first, then less movement
		slow = Math.max(0, slow + (gap > 400 ? 8 : gap > (playing ? 42 : 62) ? 1 : -0.5)); if (slow > 30) { slow = 0; if (quality > 0.5) { quality *= 0.75; layout() } else if (lively) { lively--; bare = true } }
	}
	const live = strokes.filter((s) => s.live > now); if (painting?.notes) live.push(painting)
	for (const s of strokes) if (s.live && s.live <= now) { s.live = s.from = 0; stale = true }
	const b = beatNow(), u = clamp(b / G.bpc, 0, CELLS - 0.001), row = rowOf(u), x = X(u, row), [, y0, , ph] = panel(row)
	house += ((playing && !still.matches ? 1 : 0) - house) * (1 - Math.exp(-dt / 0.28)); if (Math.abs(house - (playing ? 1 : 0)) < 0.01 || still.matches) house = playing ? 1 : 0
	beatHit *= Math.exp(-dt / 0.12); if (beatHit < 0.02) beatHit = 0
	const L = glowing(dt, x, row), moving = playing || live.length || sparks.length || flashes.length || beatHit || (house > 0 && house < 1), flow = alive()
	if (stale) drawPage()
	if (V && (moving || flow || stale || bare || lit)) {
		if (flow) { clock += dt * (0.5 + 0.7 * house + 1.4 * beatHit); creep += dt * (0.16 + 0.3 * house + 0.5 * beatHit) }
		if (bare) { tuneLine = contour(); stale = true; settle() }
		if (bare || (flow && (lively > 1 || ++tick3 % 3 === 0))) V.ground(song.tune, { ...ruled(), ...skyOf(song.tune, song.mood), mel: tuneLine, uTime: clock, uBeat: still.matches ? 0 : beatHit })
		if (stale) { const list = inOrder().filter((s) => !(s.live > now)); V.wipe('base'); lay(V, 'base', list); noteList = new Float32Array(notesOf(list)) }
		if (live.length) { V.copy('base', 'wet'); lay(V, 'wet', live, now) }
		const wave = WORLDS[song.tune].wave; owed += dt * 60; if (flow) V.ripple({ ...ruled(), uWave: wave.slice(0, 2) }, pokes, owed | 0); owed %= 1; pokes = []
		const dim = still.matches ? 0 : house, amb = (night ? 1.15 - 0.6 * dim : 0.98 - 0.2 * dim) * (1 + 0.09 * beatHit), head = [x, y0, y0 + ph, house * (night ? 0.95 : 0.35)], look = { ...wetness(flow ? 1 : 0), uHead: [x, y0, y0 + ph, flow ? house : 0] }
		V.wet(live.length ? 'wet' : 'base', look); V.marks(herdMarks(flow ? dt : 0, x, row), { ...look, uOwn: WORLDS[song.tune].life.glow || 0.1 })
		V.marks(noteList, look); if (live.length) V.marks(notesOf(live, now), look)
		V.light({ ...lamp(song.mood, amb), uHead: head, uBend: wave[2], uFree: flow ? 1 : 0 }, L.glow); V.shine(L.shining, L.flying, night, look); lit = bare = false
	}
	stale = false
	cx.setTransform(1, 0, 0, 1, 0, 0); cx.globalAlpha = 1; cx.clearRect(0, 0, canvas.width, canvas.height); cx.drawImage(page, 0, 0); cx.setTransform(dpr, 0, 0, dpr, 0, 0)
	if (!V) for (const st of live) flat(cx, st, 1)
	if (chosen && !painting) outline(chosen)
	if (hover && !painting) {
		if (cur === 'erase') { for (const [c, w] of [['#000a', 4], ['#fff', 2]]) { cx.strokeStyle = c; cx.lineWidth = w; cx.beginPath(); cx.arc(hover.x, hover.y, 14, 0, TAU); cx.stroke() } }
		else if (!hover.over) { hover.st ||= prepare({ b: cur, ...brush[cur], seed: seedFor(hover.u, hover.p), pts: [[clamp(hover.u - 0.5, 0, 31.9), hover.p], [clamp(hover.u + 0.5, 0, 31.9), hover.p]] }); flat(cx, hover.st, 0.75) }
	}
	if (playing || head > 0) {
		const ink = night ? '#fff' : '#15161c', k = cx.createLinearGradient(0, y0, 0, y0 + ph); k.addColorStop(0, ink); k.addColorStop(0.5, night ? '#ffffff8c' : '#15161c99'); k.addColorStop(1, ink)
		cx.fillStyle = k; cx.fillRect(x - 0.75, y0, 1.5, ph); cx.fillStyle = ink; cx.beginPath(); cx.arc(x, y0 - 6, 5, 0, TAU); cx.fill()
		if (geo.words && playing) { const n = G.mel.findLast((n) => swingTime(G, n.t) <= b); if (n?.place) { const [x, y, room] = n.place, s = verse(); cx.font = `italic 700 ${s}px ${SERIF}`; const w = Math.min(cx.measureText(n.word).width, room + 3); cx.fillStyle = ink; cx.beginPath(); cx.roundRect(x - 4, y - s - 1, w + 7, s + 7, 6); cx.fill(); cx.fillStyle = C.wall; cx.fillText(n.word, x, y, w) } }
	}
	if (keys) { const kx = X(keys.u), ky = Y(keys.p, rowOf(keys.u)); for (const [c, w] of [['#000b', 5], ['#fff', 2]]) { cx.strokeStyle = c; cx.lineWidth = w; cx.beginPath(); cx.moveTo(kx - 10, ky); cx.lineTo(kx + 10, ky); cx.moveTo(kx, ky - 10); cx.lineTo(kx, ky + 10); cx.stroke() } }
	paced = moving || flow; if (paced) need()
}
let begun = false, sure = false, shown = false // the page is on screen, the shaders work, and the first big picture is painted
function setUpPaint() { begun = true; sure = false; try { P = makePainter(glc) } catch { P = null } }
glc.addEventListener('webglcontextlost', (e) => { e.preventDefault(); P = V = mini = null; dirty() })
glc.addEventListener('webglcontextrestored', () => { setUpPaint(); layout(); pictures() })
