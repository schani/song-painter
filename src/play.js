// ---- state ----
const $ = (id) => document.getElementById(id)
const canvas = $('score'), cx = canvas.getContext('2d')
const still = matchMedia('(prefers-reduced-motion: reduce)')
const song = { tune: 'ode', mood: 'sunny', beat: 'straight', bpm: 126, key: 0 }
const brush = Object.fromEntries(BRUSHES.map((b) => [b.id, { i: b.inst, s: 0, z: b.z }]))
let G = makeSong(song), strokes = [], cur = 'tune', chosen = null, nextId = 1, painting = null, hover = null, touched = false
const history = []
const Z = ['chords', 'bass', 'drums', 'ripple', 'runs', 'shadow', 'partner', 'free', 'fancy', 'tune']
const byId = Object.fromEntries(BRUSHES.map((b) => [b.id, b]))

function prepare(st, born = 0) {
	const old = st.notes ? new Map(st.notes.map((n) => [n.key, n.born])) : null
	st.id ||= nextId++
	st.lanes = lanesOf(st, G); st.notes = compile(st, G, st.lanes)
	for (const n of st.notes) { n.st = swingTime(G, n.t); n.end = swingTime(G, n.t + n.d); n.born = (born && old?.get(n.key)) ?? born }
	st.notes.sort((a, b) => a.st - b.st)
	if (born) st.live = born + 320
	return st
}
function recompile(list = strokes) { const now = performance.now(); for (const s of list) prepare(s, now); if (list === strokes) bare = true; markLead(); warm(); dirty() }
let lead = new Uint8Array(200)
function markLead() {
	lead = new Uint8Array(200)
	for (const s of strokes) if (LEADS.includes(s.b)) for (const L of s.lanes) for (let t = L.t0; t < L.t1; t++) lead[t] = 1
	newPulse()
}
// The pulse follows what is painted: drums steady it. What is already on its way to the speakers keeps the old one.
let pulse = null, pass = 0
function newPulse() { pulse = breathe(G, cast(), song.bpm, pass); if (playing) mark() }
function mark() { if (marks.at(-1)?.time === sched.time) marks.pop(); marks.push({ ...sched, pulse }) }
const snapshot = () => JSON.stringify({ song, strokes: strokes.map(({ b, i, s, z, seed, pts }) => ({ b, i, s, z, seed, pts })) })
function restore(json) {
	const d = JSON.parse(json), cut = playing && (d.song.beat !== song.beat || d.song.bpm !== song.bpm), bpc = G.bpc; if (cut) pause()
	Object.assign(song, d.song); G = makeSong(song); strokes = d.strokes; chosen = null; if (cut) head = Math.floor(head / bpc / 2) * G.bar // same bar, new speed or metre
	recompile(); showSong(); showBrush(); fixLoop(); if (cut) play()
}
function remember() { history.push(snapshot()); if (history.length > 80) history.shift(); $('undo').disabled = false }
let saveTimer = 0
function save() { clearTimeout(saveTimer); saveTimer = setTimeout(() => { try { localStorage.setItem('ode-to-joy', snapshot()) } catch { /* no storage here */ } }, 400) }

// ---- playing ----
let g = null, playing = false, muted = false, timer = 0, head = 0 // head: beat to start from
let sched = null // { beat, time }: everything before this has been scheduled
let marks = [], flashes = [], jumpTo = null, loop = [0, G.T], startedByHand = false
const spb = () => 60 / song.bpm
const ghostTune = () => prepare({ b: 'tune', i: 'musicbox', s: 0, z: 0, seed: 1, pts: [[0, G.mid + 12], [32, G.mid + 12]], id: -1 })
let ghost = null
const cast = () => (strokes.length ? strokes : [(ghost ||= ghostTune())])

function wake() {
	if (!g) {
		if (navigator.audioSession) navigator.audioSession.type = 'playback' // play even when an iPhone is set to silent
		g = makeGraph(new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' })); g.out.gain.value = muted ? 0 : 1
	}
	if (g.ctx.state !== 'running') g.ctx.resume()
	return g
}
function fixLoop() {
	let a = Infinity, b = 0
	for (const s of strokes) for (const L of s.lanes) { a = Math.min(a, L.t0); b = Math.max(b, L.t1) }
	if (b <= 0) { a = 0; b = G.T }
	loop = [Math.floor(a / G.bar) * G.bar, Math.ceil(b / G.bar) * G.bar]
	head = clamp(head, 0, G.T - 0.01)
}
let tuning = 0 // counts up; nonzero while Play waits for recordings to decode
function play(from, sure) {
	wake(); if (from != null) head = from
	const late = sure ? [] : [...new Set(cast().map((s) => s.i))].filter((id) => !ready(id))
	if (late.length) {
		const me = (tuning = Math.random()); showPlay()
		Promise.race([Promise.all(late.map(load)), new Promise((ok) => setTimeout(ok, 6000))]).then(() => { if (tuning === me) { tuning = 0; play(null, true) } }); return
	}
	tuning = 0
	if (head < loop[0] || head >= loop[1]) head = loop[0]
	for (const st of cast()) if (!TAKES[playerOf(st.i)]) for (const n of st.notes) if (n.st >= head && (n.st - head) * spb() < 0.2 && !(n.hush && st.i === 'chip')) getSample(keyFor(st, n, song.key)) // before the clock starts, so the first notes are not late
	playing = true; jumpTo = null
	const now = g.ctx.currentTime + 0.09, slowly = 1.03 * spb(), first = head < 0.01 && !loop[0] ? cast().filter((s) => ['tune', 'fancy'].includes(s.b) && s.lanes[0]?.t0 === 0) : [], t = now + (first.length ? G.upbeat * slowly : 0)
	g.bus.gain.cancelScheduledValues(0); g.bus.gain.setValueAtTime(0.62, now - 0.04)
	for (const st of first) for (const n of G.lead) sound(g, st, { m: n.m + Math.round((st.lanes[0].c(0) - G.mid) / 12) * 12, v: 0.72, t: n.t - 9 }, now + n.t * slowly, n.d * 0.95 * slowly, song.key) // the notes a tune takes before its first bar
	sched = { beat: head, time: t }; marks = []; pass++; newPulse(); flashes = []
	clearInterval(timer); timer = setInterval(tick, 25); tick(); showPlay(); need()
}
function pause() {
	if (tuning) { tuning = 0; showPlay() }
	if (!playing) return
	head = clamp(beatNow(), 0, G.T - 0.01); playing = false; clearInterval(timer)
	const t = g.ctx.currentTime
	for (const v of [...g.voices]) hush(g, v, t)
	flashes = flashes.filter((f) => f.time <= t); for (const f of flashes) f.dur = Math.min(f.dur, t - f.time)
	showPlay(); need()
}
function beatNow() {
	if (!playing) return head
	const t = g.ctx.currentTime - (g.ctx.outputLatency || 0)
	let m = marks[0]
	for (const k of marks) if (k.time <= t) m = k
	marks.splice(0, marks.indexOf(m))
	return Math.max(m.beat, beatAt(m.pulse, pulseAt(m.pulse, m.beat) + (t - m.time) / spb()))
}
function tick() {
	const until = g.ctx.currentTime + (document.hidden ? 1.2 : clamp(lag * 3, 0.16, 0.8)) // look further ahead when pictures come slowly, so the sound never waits for the paint
	if (sched.time < g.ctx.currentTime - 0.3) { sched.time = g.ctx.currentTime + 0.05; mark() } // the page was asleep, so the playhead waits too
	let guard = 0
	while (sched.time < until && guard++ < 40) {
		const barEnd = (Math.floor(sched.beat / G.bar + 1e-6) + 1) * G.bar
		const at = pulseAt(pulse, sched.beat), after = (t) => (pulseAt(pulse, t) - at) * spb(), to = Math.min(barEnd, beatAt(pulse, at + (until - sched.time) / spb()) + 0.01)
		for (const st of cast()) {
			const N = st.notes; let lo = 0, hi = N.length
			while (lo < hi) { const m = (lo + hi) >> 1; if (N[m].st < sched.beat - 1e-9) lo = m + 1; else hi = m }
			for (; lo < N.length && N[lo].st < to - 1e-9; lo++) {
				const n = N[lo], { late, firm } = touch(G, st, n, song.bpm, pass), due = after(n.st), when = Math.max(g.ctx.currentTime, sched.time + due + late), sec = after(n.end) - due
				const back = stepBack(st.b, lead[Math.floor(n.t)])
				sound(g, st, n, when, Math.max(0.05, sec), song.key, back * firm * (st.id === -1 ? 0.7 : 1))
				flashes.push({ st, n, time: when, dur: sec })
			}
		}
		sched = { beat: to, time: sched.time + after(to) }
		if (to >= barEnd - 1e-6) {
			sched.beat = barEnd
			if (jumpTo != null) { sched.beat = jumpTo; jumpTo = null; mark() } else if (barEnd >= loop[1] || barEnd < loop[0]) { sched.beat = loop[0]; pass++; newPulse() }
		}
	}
	if (flashes.length > 400) flashes.splice(0, flashes.length - 400)
}
function setTempo(bpm) {
	const t = playing && g.ctx.currentTime, b = beatNow(); song.bpm = bpm
	if (playing) { pulse = breathe(G, cast(), bpm, pass); marks = [{ beat: b, time: t - (g.ctx.outputLatency || 0), pulse }]; sched.time = t + Math.max(0.02, (pulseAt(pulse, sched.beat) - pulseAt(pulse, b)) * spb()); mark() }
}
// Bring the music to what just changed, at the next bar line.
function visit(st) {
	if (!st.lanes.length) return
	const a = Math.min(...st.lanes.map((L) => L.t0)), b = Math.max(...st.lanes.map((L) => L.t1)), bar = Math.floor(a / G.bar) * G.bar
	if (!playing) { if (!startedByHand) play(bar); else head = bar; return }
	const now = beatNow()
	if (now >= bar - G.bar && now < b - 1) return
	jumpTo = bar
}
// While stopped, freshly uncovered notes sound as you paint them.
let nextTap = 0
function audition(st, notes) {
	if (playing || !g || !notes.length) return
	const t = g.ctx.currentTime; nextTap = Math.max(nextTap, t + 0.01)
	for (const n of notes.slice(0, 6)) { if (nextTap > t + 0.3) break; sound(g, st, n, nextTap, clamp((n.end - n.st) * spb(), 0.08, 0.5), song.key, 0.8); nextTap += 0.045 }
}
// Get the sounds a drawing needs ahead of time: decode recordings, compute the rest a few milliseconds at a go.
let warming = 0
function warm() {
	const keys = new Set()
	for (const st of strokes) { load(st.i); if (!TAKES[playerOf(st.i)]) for (const n of st.notes) if (!(n.hush && st.i === 'chip')) keys.add(keyFor(st, n, song.key)) } // a player whose recording got lost is asked for again, and has a stand-in until then
	if (samples.size > 60) for (const k of samples.keys()) if (!keys.has(k)) samples.delete(k) // half a megabyte each, or a whole one
	const todo = [...keys].filter((k) => !samples.has(k)); clearTimeout(warming)
	const go = () => { const t = performance.now(); while (todo.length && performance.now() - t < 9) getSample(todo.shift()); if (todo.length) warming = setTimeout(go, 12) }
	warming = setTimeout(go, 30)
}
